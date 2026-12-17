import { asyncFilter, asyncMap } from '../core/async.js';
import type { App } from '../core/app.js';
import { parseJson } from '../core/db.js';
import { render } from '../core/template.js';
import { id as newId, now, token } from '../core/util.js';
import { addTags, getContact, logActivity, removeTags } from '../services/contacts.js';
import { deliverSms, notifyTeam, sendToContact } from '../services/messaging.js';
import { AUTO_LOST_REASON, createOpportunity, updateOpportunity } from '../services/opportunities.js';
import { joinGroup } from '../services/community-actions.js';
import { contactVars } from '../services/contacts.js';
import { addToDate, fromWall, parseDate, parseNumber, wallClock } from '../services/formatters.js';
import { evalConditions, type ActionOutcome } from '../services/workflow-engine.js';
import { preview, requireText, rowsOf, text, tzOf, type ActionDef, type FieldDef } from '../services/wfx-kit.js';
import { bookAppointment, type CalendarRow } from './calendars.js';
import { createInvoice, sendInvoice } from './payments.js';
import { ensureFinal } from '../services/invoice-flow.js';

/**
 * CRM and business steps in their own module: update deal/task/appointment, DND per channel, tags with conditions,
 * assigning users (round robin with weights), internal notifications, invoices and payment links, contracts from a
 * template, community membership, social drafts and custom events. Everything goes through the same helpers the
 * regular screens use, so activity entries and events behave the same.
 */

const CONDITIONS: FieldDef[] = [
  { key: 'conditions', label: 'Conditions', type: 'conditions' },
  { key: 'expression', label: 'Or printout', type: 'code', placeholder: 'contact.custom.budget > 1000' },
];
const gate = (step: any, vars: Record<string, any>) => evalConditions({ id: step.id, type: step.type, conditions: step.conditions, match: step.match, expression: step.expression }, vars);

/** Users who work in a sub-account: members assigned to it, plus admins when nobody else is. */
export async function teamOf(app: App, locationId: string): Promise<{ id: string; name: string; email: string; role: string }[]> {
  const all = (await app.db.all<any>('SELECT id, name, email, role, locations FROM users ORDER BY created_at'));
  const members = all.filter((u) => u.role !== 'admin' && JSON.parse(u.locations || '[]').includes(locationId));
  return (members.length ? members : all.filter((u) => u.role === 'admin')).map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }));
}

/** Smooth weighted round robin (the algorithm nginx uses): picks the next of `candidates` and remembers the state. */
export async function nextWeighted(app: App, locationId: string, key: string, candidates: { id: string; weight: number }[]): Promise<string | null> {
  const list = candidates.filter((c) => c.weight > 0);
  if (!list.length) return null;
  const db = app.db;
  const total = list.reduce((a, c) => a + c.weight, 0);
  let best: { id: string; cur: number } | null = null;
  await db.tx(async () => {
    for (const c of list) {
      const row = (await db.get<{ current: number }>('SELECT current FROM wfx_rr WHERE location_id = ? AND key = ? AND user_id = ?', locationId, key, c.id));
      const cur = (row?.current ?? 0) + c.weight;
      await db.run('INSERT INTO wfx_rr (location_id, key, user_id, current) VALUES (?, ?, ?, ?) ON CONFLICT(location_id, key, user_id) DO UPDATE SET current = excluded.current', locationId, key, c.id, cur);
      if (!best || cur > best.cur) best = { id: c.id, cur };
    }
    if (best) await db.run('UPDATE wfx_rr SET current = current - ? WHERE location_id = ? AND key = ? AND user_id = ?', total, locationId, key, best.id);
  });
  return (best as { id: string } | null)?.id ?? null;
}

export function crmActions(app: App): ActionDef[] {
  const db = app.db;
  const defs: ActionDef[] = [];
  const add = (d: ActionDef) => defs.push(d);
  const userMap = async (loc: string) => new Map((await teamOf(app, loc)).map((u) => [u.id, u]));

  /** When something should happen "in X minutes/…" or "at <date>" – shared by appointment steps. */
  const whenFields = (prefix = ''): FieldDef[] => [
    { key: `${prefix}when`, label: 'Zeitpunkt', type: 'select', options: [['in', 'In … from now on'], ['at', 'As at a specific date']], default: 'in' },
    { key: `${prefix}amount`, label: 'Qty', type: 'number', default: 1, showIf: { field: `${prefix}when`, in: ['in'] } },
    { key: `${prefix}unit`, label: 'Unit', type: 'select', options: [['hours', 'Hours'], ['days', 'Days'], ['weeks', 'Weeks'], ['business_days', 'Werktage']], default: 'days', showIf: { field: `${prefix}when`, in: ['in'] } },
    { key: `${prefix}date`, label: 'Date / time', type: 'text', placeholder: '{{var.slot}}  ·  2026-12-01 14:00', showIf: { field: `${prefix}when`, in: ['at'] } },
    { key: `${prefix}time`, label: 'Time (HH:mm)', type: 'time', default: '10:00', help: 'Set to the calculated date (sub-account time zone).' },
  ];
  const whenDate = async (run: any, step: any, vars: Record<string, any>, prefix = ''): Promise<Date> => {
    const tz = (await tzOf(app, run.location_id));
    let d: Date | null;
    if (step[`${prefix}when`] === 'at') {
      d = parseDate(text(step[`${prefix}date`], vars), tz);
      if (!d) throw new Error('Invalid date/time');
    } else {
      d = addToDate(new Date(), Number(step[`${prefix}amount`] ?? 1) || 0, String(step[`${prefix}unit`] ?? 'days'), tz);
    }
    const time = String(step[`${prefix}time`] ?? '');
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      const w = wallClock(d, tz);
      const [h, m] = time.split(':').map(Number);
      d = fromWall({ ...w, h, mi: m, s: 0 }, tz);
    }
    return d;
  };

  // --- deal ---------------------------------------------------------------------------------------
  add({
    meta: {
      type: 'update_opportunity',
      label: 'Update deal',
      category: 'sales',
      icon: 'deal',
      summary: 'Changes the name, value, stage, status or owner of a contact’s deal.',
      doc: 'Finds the contact’s latest open deal (optionally in a pipeline) or accepts a deal ID (e.g. {{var.deal.id}} after ‘Search for deal’). The value can be set, increased or multiplied by a factor. Stage and status changes trigger the usual actions.',
      keywords: 'deal opportunity update change value stage',
      fields: [
        { key: 'source', label: 'Welcher Deal', type: 'select', options: [['current', 'The contact’s most recent open deal'], ['id', 'Deal-ID']], default: 'current' },
        { key: 'deal_id', label: 'Deal-ID', type: 'text', placeholder: '{{var.deal.id}}', showIf: { field: 'source', in: ['id'] } },
        { key: 'pipeline_id', label: 'Pipeline', type: 'pipeline' },
        { key: 'stage_id', label: 'Neue Stufe', type: 'stage' },
        { key: 'status', label: 'Neuer Status', type: 'select', options: [['', 'unchanged'], ['open', 'Open'], ['won', 'Gewonnen'], ['lost', 'Verloren'], ['abandoned', 'Aufgegeben']] },
        { key: 'lost_reason', label: 'Lost reason', type: 'text', placeholder: 'Price too high', showIf: { field: 'status', in: ['lost'] } },
        { key: 'name', label: 'Neuer Name', type: 'text' },
        { key: 'value', label: 'Wert', type: 'text', placeholder: '{{var.summe}}' },
        { key: 'currency', label: 'Currency', type: 'text', placeholder: 'EUR' },
        { key: 'expected_close_date', label: 'Erwarteter Abschluss (JJJJ-MM-TT)', type: 'text', placeholder: '{{var.abschluss}}' },
        { key: 'value_mode', label: 'Wert', type: 'select', options: [['set', 'setzen'], ['add', 'increase this amount by'], ['multiply', 'multiply by this factor']], default: 'set' },
        { key: 'assigned_to', label: 'Besitzer', type: 'user' },
        { key: 'if_missing', label: 'If there is no deal', type: 'select', options: [['continue', 'Next'], ['error', 'Error'], ['create', 'Add deal']], default: 'continue' },
      ],
      sample: { source: 'current', value: '{{var.summe}}', value_mode: 'set' },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      let opp: any;
      if (step.source === 'id') opp = (await db.get('SELECT * FROM opportunities WHERE id = ? AND location_id = ?', text(step.deal_id, vars).trim(), loc));
      else {
        opp = (await db.get(`SELECT * FROM opportunities WHERE contact_id = ? AND location_id = ? AND status = 'open' ${step.pipeline_id ? 'AND pipeline_id = ?' : ''} ORDER BY updated_at DESC LIMIT 1`, run.contact_id, loc, ...(step.pipeline_id ? [step.pipeline_id] : [])));
      }
      const patch: Record<string, any> = {};
      if (step.name) patch.name = text(step.name, vars);
      if (step.status) patch.status = step.status;
      // A lost deal needs a reason: the step's own, otherwise one that says "automation".
      if (step.status === 'lost') patch.lost_reason = text(step.lost_reason, vars).trim() || AUTO_LOST_REASON;
      if (step.currency) patch.currency = text(step.currency, vars).trim();
      if (step.expected_close_date) patch.expected_close_date = text(step.expected_close_date, vars).trim();
      if (step.assigned_to) patch.assigned_to = step.assigned_to;
      if (step.stage_id) patch.stage_id = step.stage_id;
      // A cleared field (null, as the editor saves it) means "leave the value alone".
      if (step.value !== undefined && step.value !== null && String(step.value).trim() !== '') {
        const n = parseNumber(text(step.value, vars));
        if (Number.isNaN(n)) throw new Error(text(step.value, vars).trim() ? `Value “${preview(text(step.value, vars), 30)}” is not a number` : 'Value is empty');
        patch.value = step.value_mode === 'add' ? Number(opp?.value ?? 0) + n : step.value_mode === 'multiply' ? Number(opp?.value ?? 0) * n : n;
      }
      if (!opp) {
        if (step.if_missing === 'create' && step.pipeline_id) {
          const o = (await createOpportunity(app, loc, { pipeline_id: step.pipeline_id, stage_id: step.stage_id, contact_id: run.contact_id, name: patch.name, value: patch.value, status: patch.status, lost_reason: patch.lost_reason, currency: patch.currency, expected_close_date: patch.expected_close_date, assigned_to: patch.assigned_to, source: 'Workflow' }));
          return { result: `Deal created: ${o.name}`, vars: { deal_id: o.id }, output: o };
        }
        if (step.if_missing === 'error') throw new Error('No deal found');
        return { result: 'No deal found – skipped' };
      }
      if (!Object.keys(patch).length) return { result: 'No change specified' };
      const next = (await updateOpportunity(app, loc, opp.id, patch));
      return { result: `Deal “${next.name}” updated: ${Object.keys(patch).join(', ')}`, vars: { deal_id: next.id }, output: next };
    },
  });

  // --- task ---------------------------------------------------------------------------------------
  add({
    meta: {
      type: 'update_task',
      label: 'Update / complete task',
      category: 'crm',
      icon: 'todo',
      summary: 'Ticks off the contact’s tasks, reopens them or changes the title, deadline or person responsible.',
      doc: 'Select the contact’s tasks: all open tasks, only those whose title contains a specific text, or a specific task ID. Ticking the box triggers the ‘Task completed’ trigger.',
      keywords: 'task: complete the task, update, deadline',
      fields: [
        { key: 'match', label: 'Which Tasks', type: 'select', options: [['open', 'All open items for this contact'], ['title', 'Title contains …'], ['id', 'Task ID']], default: 'open' },
        { key: 'title_contains', label: 'Title contains', type: 'text', showIf: { field: 'match', in: ['title'] } },
        { key: 'task_id', label: 'Task ID', type: 'text', showIf: { field: 'match', in: ['id'] } },
        { key: 'action', label: 'Action', type: 'select', options: [['complete', 'Complete'], ['reopen', 'Reopen'], ['update', 'Change']], default: 'complete' },
        { key: 'new_title', label: 'New title', type: 'text', showIf: { field: 'action', in: ['update'] } },
        { key: 'due_in_days', label: 'New due date in days', type: 'number', showIf: { field: 'action', in: ['update'] } },
        { key: 'assigned_to', label: 'Owner', type: 'user', showIf: { field: 'action', in: ['update'] } },
      ],
      sample: { match: 'title', title_contains: 'Quote', action: 'complete' },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      let tasks: any[];
      if (step.match === 'id') tasks = (await db.all('SELECT * FROM tasks WHERE id = ? AND location_id = ?', text(step.task_id, vars).trim(), loc));
      else {
        tasks = (await db.all('SELECT * FROM tasks WHERE contact_id = ? AND location_id = ? ORDER BY created_at DESC LIMIT 200', run.contact_id, loc));
        if (step.match === 'title') tasks = tasks.filter((t) => String(t.title).toLowerCase().includes(text(step.title_contains, vars).toLowerCase()));
        if (step.action !== 'reopen') tasks = tasks.filter((t) => !t.done);
        else tasks = tasks.filter((t) => t.done);
      }
      if (!tasks.length) return { result: 'No matching task' };
      let n = 0;
      for (const t of tasks) {
        const patch: Record<string, any> = {};
        if (step.action === 'complete') (patch.done = 1), (patch.completed_at = now());
        else if (step.action === 'reopen') (patch.done = 0), (patch.completed_at = null);
        else {
          if (step.new_title) patch.title = text(step.new_title, vars).slice(0, 300);
          if (step.due_in_days !== undefined && step.due_in_days !== '') patch.due_at = new Date(Date.now() + Number(step.due_in_days) * 864e5).toISOString();
          if (step.assigned_to) patch.assigned_to = step.assigned_to;
        }
        if (!Object.keys(patch).length) continue;
        await db.update('tasks', t.id, patch, loc);
        n++;
        if (step.action === 'complete') app.events.emit(loc, 'task.completed', { contactId: t.contact_id ?? undefined, task: { ...t, ...patch }, viaWorkflow: run.workflow_id, wfDepth: Number(run.event?.wfDepth ?? 0) + 1 });
      }
      return { result: `${n} task${n === 1 ? '' : 's'} ${step.action === 'complete' ? 'completed' : step.action === 'reopen' ? 'reopened' : 'updated'}` };
    },
  });

  // --- appointments -------------------------------------------------------------------------------
  add({
    meta: {
      type: 'create_appointment',
      label: 'Create appointment',
      category: 'sales',
      icon: 'calendars',
      summary: 'Book an appointment for the contact in a calendar.',
      doc: 'Time: in X hours/days/working days or on a specific date (e.g. {{var.slot}}), with the time shown in the sub-account’s time zone. The duration is taken from the calendar. Without ‘Check availability’, the appointment will be scheduled even outside booking hours. The confirmation email and calendar tags function as with a normal booking; {{var.appointment_id}} records the appointment.',
      keywords: 'booking an appointment calendar',
      fields: [
        { key: 'calendar_id', label: 'Calendar', type: 'calendar', required: true },
        ...whenFields(),
        { key: 'notes', label: 'Notes', type: 'textarea' },
        { key: 'check', label: 'Check availability (otherwise, always book)', type: 'bool' },
      ],
      provides: ['var.appointment_id'],
      sample: { when: 'in', amount: 2, unit: 'business_days', time: '10:00' },
    },
    run: async (run, step, vars) => {
      const cal = parseJson((await db.get<any>('SELECT * FROM calendars WHERE id = ? AND location_id = ?', step.calendar_id, run.location_id)), ['availability', 'settings']) as CalendarRow | undefined;
      if (!cal) throw new Error('Calendar not found');
      const start = (await whenDate(run, step, vars));
      const appt = (await bookAppointment(app, cal, { start: start.toISOString(), contact: { id: run.contact_id }, notes: text(step.notes, vars), source: 'Workflow', skipCheck: !step.check }));
      return { result: `Appointment booked: ${start.toISOString()}`, vars: { appointment_id: appt.id }, output: { id: appt.id, start_at: appt.start_at } };
    },
  });

  add({
    meta: {
      type: 'update_appointment',
      label: 'Update / cancel appointment',
      category: 'sales',
      icon: 'calendars',
      summary: 'Cancel, confirm, mark or reschedule the contact’s next appointment.',
      doc: 'Selects the contact’s next upcoming (or most recent) appointment or an appointment ID. Cancel, Confirm, ‘Attended’, ‘Did not attend’ or Reschedule. Rescheduling triggers the ‘Appointment rescheduled’ trigger; the others trigger ‘Appointment status changed’.',
      keywords: 'appointment: cancel, postpone, reschedule, no-show',
      fields: [
        { key: 'which', label: 'Which appointment', type: 'select', options: [['next', 'Next upcoming'], ['last', 'Latest'], ['id', 'Appointment ID']], default: 'next' },
        { key: 'appointment_id', label: 'Appointment ID', type: 'text', placeholder: '{{var.appointment_id}}', showIf: { field: 'which', in: ['id'] } },
        { key: 'action', label: 'Action', type: 'select', options: [['cancelled', 'Cancel'], ['confirmed', 'Confirm'], ['showed', 'Mark as attended'], ['noshow', 'Mark as no-show'], ['reschedule', 'Reschedule']], default: 'cancelled' },
        ...whenFields('new_').map((f) => ({ ...f, showIf: { field: 'action', in: ['reschedule'] } })),
      ],
      sample: { which: 'next', action: 'cancelled' },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      let a: any;
      if (step.which === 'id') a = (await db.get('SELECT * FROM appointments WHERE id = ? AND location_id = ?', text(step.appointment_id, vars).trim(), loc));
      else if (step.which === 'last') a = (await db.get(`SELECT * FROM appointments WHERE contact_id = ? AND location_id = ? AND status != 'blocked' ORDER BY start_at DESC LIMIT 1`, run.contact_id, loc));
      else a = (await db.get(`SELECT * FROM appointments WHERE contact_id = ? AND location_id = ? AND status = 'confirmed' AND start_at >= ? ORDER BY start_at LIMIT 1`, run.contact_id, loc, now()));
      if (!a) return { result: 'No matching appointment' };
      const action = String(step.action ?? 'cancelled');
      if (action === 'reschedule') {
        const start = (await whenDate(run, step, vars, 'new_'));
        const dur = Date.parse(a.end_at) - Date.parse(a.start_at);
        await db.update('appointments', a.id, { start_at: start.toISOString(), end_at: new Date(start.getTime() + dur).toISOString(), reminder_sent: 0 });
        const next = (await db.get<any>('SELECT * FROM appointments WHERE id = ?', a.id))!;
        await logActivity(app, loc, a.contact_id, 'appointment.rescheduled', `Appointment rescheduled to ${start.toISOString()}`);
        app.events.emit(loc, 'appointment.rescheduled', { contactId: a.contact_id, appointment: next, previousStart: a.start_at, calendarId: a.calendar_id, viaWorkflow: run.workflow_id, wfDepth: Number(run.event?.wfDepth ?? 0) + 1 });
        return { result: `Appointment rescheduled to ${start.toISOString()}`, output: next };
      }
      if (!['cancelled', 'confirmed', 'showed', 'noshow'].includes(action)) throw new Error('Unknown action');
      if (a.status === action) return { result: `Appointment is already “${action}”` };
      await db.update('appointments', a.id, { status: action });
      await logActivity(app, loc, a.contact_id, 'appointment.status_changed', `Appointment: ${action}`);
      app.events.emit(loc, 'appointment.status_changed', { contactId: a.contact_id, appointment: { ...a, status: action }, status: action, calendarId: a.calendar_id, viaWorkflow: run.workflow_id, wfDepth: Number(run.event?.wfDepth ?? 0) + 1 });
      return { result: `Appointment: ${action}` };
    },
  });

  // --- DND per channel ----------------------------------------------------------------------------
  const DND_CHANNELS: [string, string][] = [['all', 'All channels'], ['email', 'Email'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp'], ['call', 'Calls'], ['chat', 'Live chat']];
  add({
    meta: {
      type: 'update_dnd',
      label: 'DND per channel',
      category: 'crm',
      icon: 'dnd',
      summary: 'Enable or disable ‘Do Not Disturb’ for individual channels or all channels.',
      doc: '‘All channels’ sets the contact’s general ‘Do Not Disturb’ status. Individual channels (email, SMS, WhatsApp) are taken into account when sending messages from workflows, campaigns and the inbox; the contact records calls in the log. An explicit manual message can override DND.',
      keywords: 'DND (Do Not Disturb), opt out, unsubscribe',
      fields: [
        { key: 'value', label: 'Action', type: 'select', options: [['on', 'Switch on ‘Do Not Disturb’'], ['off', 'Switch off ‘Do Not Disturb’']], default: 'on' },
        { key: 'channels', label: 'Channels', type: 'tags', default: ['all'], help: 'Comma-separated: all, email, sms, whatsapp, call, chat' },
      ],
      sample: { value: 'on', channels: ['sms', 'whatsapp'] },
    },
    run: async (run, step) => {
      const on = step.value !== 'off';
      const chosen: string[] = (Array.isArray(step.channels) && step.channels.length ? step.channels : ['all']).map((c: unknown) => String(c).trim().toLowerCase()).filter((c: string) => DND_CHANNELS.some((d) => d[0] === c));
      if (!chosen.length) throw new Error('Not a valid channel (all, email, sms, whatsapp, call, chat)');
      for (const ch of chosen) {
        if (ch === 'all') {
          await db.update('contacts', run.contact_id, { dnd: on ? 1 : 0, updated_at: now() }, run.location_id);
          if (!on) await db.run('DELETE FROM wfx_dnd WHERE contact_id = ?', run.contact_id);
        } else if (on) await db.run('INSERT INTO wfx_dnd (contact_id, channel, at) VALUES (?, ?, ?) ON CONFLICT (contact_id, channel) DO UPDATE SET at = EXCLUDED.at', run.contact_id, ch, now());
        else await db.run('DELETE FROM wfx_dnd WHERE contact_id = ? AND channel = ?', run.contact_id, ch);
      }
      await logActivity(app, run.location_id, run.contact_id, 'dnd.changed', `Do Not Disturb ${on ? 'on' : 'off'}: ${chosen.join(', ')}`);
      return { result: `Do Not Disturb ${on ? 'on' : 'off'} (${chosen.join(', ')})` };
    },
  });

  // --- tags with conditions -----------------------------------------------------------------------
  add({
    meta: {
      type: 'tag_if',
      label: 'Tags by condition',
      category: 'crm',
      icon: 'tag',
      summary: 'Set or remove tags only if a condition is met – otherwise, use other tags.',
      doc: 'If the condition is met, ‘Add’ and ‘Remove’ are executed; otherwise, ‘Add otherwise’ and ‘Remove otherwise’. This saves an ‘If/Else’ statement for segmentations such as ‘Budget over 1000 → VIP, otherwise standard’.',
      keywords: 'tag segment bedingung conditional',
      fields: [
        ...CONDITIONS,
        { key: 'add', label: 'Add', type: 'tags' },
        { key: 'remove', label: 'Remove', type: 'tags' },
        { key: 'else_add', label: 'Add other items', type: 'tags' },
        { key: 'else_remove', label: 'Otherwise, remove', type: 'tags' },
      ],
      sample: { expression: 'number(contact.custom.budget) > 1000', add: ['vip'], else_add: ['standard'] },
    },
    run: async (run, step, vars) => {
      const ok = !((Array.isArray(step.conditions) && step.conditions.length) || String(step.expression ?? '').trim()) ? true : gate(step, vars);
      const addT = (ok ? step.add : step.else_add) ?? [];
      const rem = (ok ? step.remove : step.else_remove) ?? [];
      const clean = (l: unknown[]) => l.map((t) => text(t, vars).trim()).filter(Boolean);
      if (clean(addT).length) await addTags(app, run.location_id, run.contact_id, clean(addT));
      if (clean(rem).length) await removeTags(app, run.location_id, run.contact_id, clean(rem));
      return { result: `${ok ? 'Condition met' : 'Condition not met'}: +${clean(addT).join(', ') || '–'} −${clean(rem).join(', ') || '–'}` };
    },
  });

  // --- assign user (round robin with weights) -----------------------------------------------------
  add({
    meta: {
      type: 'assign_user',
      label: 'Nutzer zuweisen (Round-Robin)',
      category: 'crm',
      icon: 'contact',
      summary: 'Assigns contacts and/or deals to a team member on a round-robin basis (weighted).',
      doc: 'If no selection is made, all team members of the sub-account are included, each with a weight of 1. Weights control the proportion (2 = twice as often). The distribution remembers its status at each step – ensuring everyone receives their fair share, even after restarts. {{var.assigned_user.name}} contains the selected item.',
      keywords: 'round robin zuweisen assign owner besitzer verteilen',
      fields: [
        { key: 'rows', label: 'Team members and weights (blank = all, weight 1)', type: 'rows', addLabel: '+ Member', rows: [{ key: 'user_id', label: 'Nutzer', type: 'user' }, { key: 'weight', label: 'Gewicht', type: 'number', default: 1 }] },
        { key: 'target', label: 'Zuweisen an', type: 'select', options: [['contact', 'Contact'], ['opportunity', 'Contact’s open deal'], ['both', 'Contact and Deal']], default: 'contact' },
        { key: 'skip_if_assigned', label: 'Do not change if someone has already been assigned', type: 'bool' },
        { key: 'task_notify', label: 'Send a push notification to the selected user', type: 'bool' },
      ],
      provides: ['var.assigned_user'],
      sample: { target: 'both' },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      const team = (await userMap(loc));
      const rows = rowsOf<{ user_id: string; weight: number }>(step.rows, ['user_id']);
      const cands = (await asyncFilter((rows.length ? rows.map((r) => ({ id: String(r.user_id), weight: Math.max(0, Number(r.weight ?? 1)) })) : [...team.keys()].map((id) => ({ id, weight: 1 }))), async (c) => team.has(c.id) || (await db.get('SELECT 1 FROM users WHERE id = ?', c.id))));
      if (!cands.length) throw new Error('No team member to assign');
      const contact = (await getContact(app, loc, run.contact_id));
      if (step.skip_if_assigned && contact?.assigned_to) return { result: 'Already assigned – not changed' };
      const uid = (await nextWeighted(app, loc, `${run.workflow_id}:${step.id}`, cands));
      if (!uid) throw new Error('All weights are 0');
      const user = (await db.get<any>('SELECT id, name, email FROM users WHERE id = ?', uid))!;
      const target = String(step.target ?? 'contact');
      if (target === 'contact' || target === 'both') await db.update('contacts', run.contact_id, { assigned_to: uid, updated_at: now() }, loc);
      if (target === 'opportunity' || target === 'both') await db.run(`UPDATE opportunities SET assigned_to = ?, updated_at = ? WHERE contact_id = ? AND location_id = ? AND status = 'open'`, uid, now(), run.contact_id, loc);
      await logActivity(app, loc, run.contact_id, 'assigned', `Zugewiesen an ${user.name}`);
      if (step.task_notify) void Promise.resolve((await app.services.pushNotify?.({ userIds: [uid], kind: 'tasks', title: 'Neu zugewiesen', body: String(vars.contact?.name ?? ''), url: `/app/contacts/${run.contact_id}`, tag: `assign-${run.contact_id}` }))).catch(() => {});
      return { result: `Zugewiesen an ${user.name}`, vars: { assigned_user: { id: user.id, name: user.name, email: user.email } }, output: { id: user.id, name: user.name } };
    },
  });

  // --- remove from all workflows ------------------------------------------------------------------
  add({
    meta: {
      type: 'remove_all_workflows',
      label: 'Remove from all workflows',
      category: 'flow',
      icon: 'stop',
      summary: 'Stop all the contact’s current and pending workflows.',
      doc: 'Useful for ‘has purchased’, ‘has unsubscribed’ or ‘has booked an appointment’: all other follow-up sequences are terminated immediately. The current workflow remains unaffected by default.',
      keywords: 'stop remove all workflows log out',
      fields: [{ key: 'keep_current', label: 'Diesen Workflow weiterlaufen lassen', type: 'bool', default: true }],
      sample: { keep_current: true },
    },
    run: async (run, step) => {
      const keep = step.keep_current !== false;
      const r = (await db.run(`UPDATE workflow_runs SET status = 'stopped', updated_at = ? WHERE contact_id = ? AND location_id = ? AND status IN ('active','waiting') ${keep ? 'AND id != ?' : ''}`, now(), run.contact_id, run.location_id, ...(keep ? [run.id] : [])));
      return { result: `${r.changes} run${r.changes === 1 ? '' : 's'} stopped` };
    },
  });

  // --- internal notification ----------------------------------------------------------------------
  add({
    meta: {
      type: 'notify_user',
      label: 'Internal notification',
      category: 'messaging',
      icon: 'notify',
      summary: 'Notify the team (app, push notification, email, SMS) – e.g. the contact’s point of contact.',
      doc: 'Recipients: the contact’s point of contact (otherwise everyone), specific staff members or the whole team. Channels: mobile app notification, web push, email to staff and text message to landline numbers. Title and text with placeholders; the notification links to the contact.',
      keywords: 'intern notification benachrichtigung team mitarbeiter push sms mail',
      fields: [
        { key: 'recipients', label: 'Recipient', type: 'select', options: [['owner', 'Contact owner (otherwise all)'], ['users', 'Bestimmte Mitarbeiter'], ['all', 'Ganzes Team']], default: 'owner' },
        { key: 'user_ids', label: 'Mitarbeiter', type: 'users', showIf: { field: 'recipients', in: ['users'] } },
        { key: 'channels', label: 'Channels', type: 'tags', default: ['app', 'push'], help: 'app, push, email, sms' },
        { key: 'sms_to', label: 'SMS an Nummern (komma-getrennt)', type: 'text', showIf: { field: 'channels', in: ['sms'] } },
        { key: 'title', label: 'Title', type: 'text', default: 'Neuer Lead: {{contact.name}}' },
        { key: 'body', label: 'Text', type: 'textarea', default: '{{contact.name}} ({{contact.email}})' },
      ],
      sample: { recipients: 'owner', channels: ['app', 'push', 'email'], title: 'Neuer Lead: {{contact.name}}', body: '{{contact.email}}' },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      const title = text(step.title, vars).slice(0, 120) || 'Notification';
      const body = text(step.body, vars);
      const channels: string[] = (Array.isArray(step.channels) && step.channels.length ? step.channels : ['app']).map((c: unknown) => String(c).trim().toLowerCase());
      const team = (await userMap(loc));
      let ids: string[];
      if (step.recipients === 'users') ids = (Array.isArray(step.user_ids) ? step.user_ids : []).map(String).filter((u: string) => team.has(u));
      else if (step.recipients === 'all') ids = [...team.keys()];
      else {
        const owner = (await getContact(app, loc, run.contact_id))?.assigned_to;
        ids = owner && (await db.get('SELECT 1 FROM users WHERE id = ?', owner)) ? [owner] : [...team.keys()];
      }
      const done: string[] = [];
      const link = `/app/contacts/${run.contact_id}`;
      if (channels.includes('app') && ids.length) {
        let n = 0;
        for (const u of ids) n += Number((await app.services.mobileFeed?.({ locationId: loc, type: 'workflow', area: '', userId: u, title, body, link, ref: `wf:${run.id}:${step.id}:${u}` })) ?? 0);
        done.push(`App (${n})`);
      }
      if (channels.includes('push') && ids.length) {
        const r = await Promise.resolve((await app.services.pushNotify?.({ userIds: ids, kind: 'tasks', title, body, url: link, tag: `wf-${run.id}` }))).catch(() => undefined);
        done.push(`Push (${r?.sent ?? 0})`);
      }
      if (channels.includes('email')) {
        const emails = (await asyncMap(ids, async (u) => team.get(u)?.email ?? (await db.get<any>('SELECT email FROM users WHERE id = ?', u))?.email)).filter(Boolean);
        for (const e of emails.length ? emails : [undefined]) await notifyTeam(app, loc, title, `${body}\n\n${app.baseUrl()}${link}`, e);
        done.push(`Email (${emails.length || 1})`);
      }
      if (channels.includes('sms')) {
        const numbers = text(step.sms_to, vars).split(/[,;\s]+/).filter(Boolean);
        const l = (await app.location(loc));
        let sent = 0;
        for (const n of numbers.slice(0, 5)) {
          try {
            await deliverSms(l!, n, `${title}: ${body}`.slice(0, 480));
            sent++;
          } catch (e) {
            throw new Error(`SMS to ${n}: ${(e as Error).message}`);
          }
        }
        done.push(`SMS (${sent})`);
      }
      return { result: done.length ? `Notified via ${done.join(', ')}` : 'Nobody to notify', output: { users: ids.length, channels: done } };
    },
  });

  // --- custom event -------------------------------------------------------------------------------
  add({
    meta: {
      type: 'emit_event',
      label: 'Fire custom event',
      category: 'flow',
      icon: 'trigger',
      summary: 'Triggers its own event, which other workflows listen for using ‘Custom Event’.',
      doc: 'Name (e.g. ‘onboarding_complete’) and optional data as JSON. Other workflows with the ‘Custom Event’ trigger can be started for this contact – this allows workflows to be chained together and split. Chains are limited to 4 levels; a workflow cannot trigger itself.',
      keywords: 'event ereignis custom webhook trigger verketten',
      fields: [
        { key: 'name', label: 'Event name', type: 'text', placeholder: 'onboarding_fertig', required: true },
        { key: 'data', label: 'Data (JSON, optional)', type: 'code', placeholder: '{"plan": "{{var.plan}}"}' },
      ],
      sample: { name: 'onboarding_fertig', data: '{"plan":"pro"}' },
    },
    run: (run, step, vars) => {
      const name = requireText(text(step.name, vars), 'Name').toLowerCase().replace(/[^a-z0-9_.-]+/g, '_').slice(0, 60);
      let data: Record<string, unknown> = {};
      const raw = text(step.data, vars).trim();
      if (raw) {
        try {
          const j = JSON.parse(raw);
          if (j && typeof j === 'object' && !Array.isArray(j)) data = j;
          else throw new Error('x');
        } catch {
          throw new Error('The data is not a valid JSON object');
        }
      }
      app.events.emit(run.location_id, 'event.custom', { ...data, name, data, contactId: run.contact_id, viaWorkflow: run.workflow_id, wfDepth: Number(run.event?.wfDepth ?? 0) + 1 });
      return { result: `Event “${name}” triggered`, output: { name, data } };
    },
  });

  // --- invoices & payment links -------------------------------------------------------------------
  const euro = (v: unknown, vars: Record<string, any>) => {
    const n = parseNumber(text(v, vars));
    if (Number.isNaN(n)) throw new Error(text(v, vars).trim() ? `“${preview(text(v, vars), 30)}” is not a number` : 'Amount is missing');
    return Math.round(n * 100);
  };
  const invoiceUrl = (inv: any) => `${app.baseUrl()}/i/${inv.public_token}`;
  add({
    meta: {
      type: 'invoice_create',
      label: 'Create invoice / quote',
      category: 'payments',
      icon: 'invoices',
      summary: 'Create an invoice or a quotation for the contact and, if desired, send it straight away.',
      doc: 'Items with name, quantity, price (net, €) and tax rate (blank = sub-account default). The invoice number is taken from the invoice counter. Clicking ‘Send’ sends a link via email or text message; online payment can be made via Stripe. This is followed by {{var.invoice_url}}, {{var.invoice_number}} and {{var.invoice_id}}.',
      keywords: 'invoice, quotation, estimate, payment, send',
      fields: [
        { key: 'kind', label: 'Type', type: 'select', options: [['invoice', 'Invoice'], ['estimate', 'Quote']], default: 'invoice' },
        { key: 'title', label: 'Title', type: 'text', placeholder: 'Consultation {{contact.company}}' },
        { key: 'rows', label: 'Line items', type: 'rows', addLabel: '+ Line item', rows: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'qty', label: 'Qty', type: 'number', default: 1 }, { key: 'price', label: 'Net price (€)', type: 'text' }, { key: 'tax', label: 'Tax %', type: 'text' }] },
        { key: 'due_days', label: 'Payment terms (days)', type: 'number' },
        { key: 'send', label: 'Send now', type: 'bool', default: true },
        { key: 'channel', label: 'Channel', type: 'select', options: [['email', 'Email'], ['sms', 'SMS']], default: 'email', showIf: { field: 'send', in: ['true'] } },
        { key: 'subject', label: 'Subject (optional)', type: 'text' },
        { key: 'message', label: 'Message (optional)', type: 'textarea', help: '{{invoice.url}}, {{invoice.number}} and {{invoice.total}} are available.' },
      ],
      provides: ['var.invoice_url', 'var.invoice_number', 'var.invoice_id'],
      sample: { kind: 'invoice', title: 'Consultation', rows: [{ name: 'Initial consultation', qty: 1, price: '149', tax: '19' }], send: true },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      const items = rowsOf<any>(step.rows, ['name']).map((r) => ({ name: text(r.name, vars), qty: Number(text(r.qty ?? 1, vars)) || 1, price_cents: euro(r.price ?? 0, vars), ...(r.tax !== undefined && String(r.tax).trim() !== '' ? { tax_rate: Number(parseNumber(text(r.tax, vars))) } : {}) }));
      if (!items.length) throw new Error('Give at least one line item');
      const issued = now();
      let inv: any = await createInvoice(app, loc, { kind: step.kind === 'estimate' ? 'estimate' : 'invoice', contact_id: run.contact_id, title: text(step.title, vars), items, due_at: step.due_days ? new Date(Date.now() + Number(step.due_days) * 864e5).toISOString() : undefined, issued_at: issued });
      // Sending finalises the invoice (it gets its number then), so the outcome is read afterwards.
      if (step.send !== false) inv = await sendInvoice(app, loc, inv, { channel: step.channel, subject: step.subject ? text(step.subject, vars) : undefined, body: step.message ? text(step.message, vars) : undefined });
      const out: ActionOutcome = { result: `${inv.kind === 'estimate' ? 'Quote' : 'Invoice'}${inv.number ? ` ${inv.number}` : ''} created${step.send !== false ? ' and sent' : ''}`, vars: { invoice_url: invoiceUrl(inv), invoice_number: inv.number, invoice_id: inv.id }, output: { id: inv.id, number: inv.number, total_cents: inv.total_cents } };
      return out;
    },
  });

  add({
    meta: {
      type: 'payment_link',
      label: 'Create payment link',
      category: 'payments',
      icon: 'card',
      summary: 'Generates a link for payment (product purchase page or invoice for a specific amount).',
      doc: '‘Product’ takes the purchase page for a product (/buy/…) or its external payment link. ‘Amount’ creates an invoice for the amount; its link displays ‘Pay now’ once Stripe has been set up. The link is contained within {{var.payment_url}}; clicking ‘Send’ immediately sends it as a message to the contact.',
      keywords: 'payment link zahlungslink stripe bezahlen checkout',
      fields: [
        { key: 'mode', label: 'Type', type: 'select', options: [['amount', 'Amount (invoice)'], ['product', 'Product']], default: 'amount' },
        { key: 'product_id', label: 'Product', type: 'product', showIf: { field: 'mode', in: ['product'] } },
        { key: 'title', label: 'Description', type: 'text', placeholder: 'Deposit', showIf: { field: 'mode', in: ['amount'] } },
        { key: 'amount', label: 'Gross amount (€)', type: 'text', showIf: { field: 'mode', in: ['amount'] } },
        { key: 'send', label: 'Send the link straight away via message', type: 'bool' },
        { key: 'channel', label: 'Channel', type: 'select', options: [['email', 'Email'], ['sms', 'SMS']], default: 'email', showIf: { field: 'send', in: ['true'] } },
        { key: 'message', label: 'Message', type: 'textarea', default: 'Hello {{contact.first_name|}}\n,\n\nyou can pay easily here: {{var.payment_url}}\n\n\n{{location.name}}', showIf: { field: 'send', in: ['true'] } },
      ],
      provides: ['var.payment_url'],
      sample: { mode: 'amount', title: 'Deposit', amount: '250' },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      let url: string;
      const out: ActionOutcome = { result: '' };
      if (step.mode === 'product') {
        const p = (await db.get<any>('SELECT * FROM products WHERE (id = ? OR id = ?) AND location_id = ?', text(step.product_id, vars).trim(), String(step.product_id ?? ''), loc));
        if (!p) throw new Error('Product not found');
        url = p.payment_link || `${app.baseUrl()}/buy/${encodeURIComponent(p.id)}`;
      } else {
        const gross = euro(step.amount, vars);
        if (gross <= 0) throw new Error('The amount must be greater than 0');
        const settings = (await app.location(loc))?.settings.invoices ?? {};
        const rate = settings.small_business ? 0 : Number(settings.tax_rate ?? 19);
        const draft = (await createInvoice(app, loc, { kind: 'invoice', contact_id: run.contact_id, title: text(step.title, vars) || 'Payment', items: [{ name: text(step.title, vars) || 'Payment', qty: 1, price_cents: Math.round(gross / (1 + rate / 100)), tax_rate: rate }] }));
        // The customer sees this invoice: it is finalised now (number, freeze).
        const inv = (await ensureFinal(app, loc, draft.id));
        url = invoiceUrl(inv);
        out.vars = { payment_url: url, invoice_id: inv.id, invoice_number: inv.number };
        await app.db.run(`UPDATE invoices SET sent_at = ? WHERE id = ?`, now(), inv.id);
      }
      out.vars = { ...(out.vars ?? {}), payment_url: url };
      if (step.send) {
        const vv = { ...vars, var: { ...(vars.var ?? {}), payment_url: url } };
        const m = await sendToContact(app, loc, { contactId: run.contact_id, channel: step.channel === 'sms' ? 'sms' : 'email', subject: 'Payment link', body: render(String(step.message ?? 'You can pay here: {{var.payment_url}}'), vv), source: 'Payment link' });
        if (m.status === 'failed') throw new Error(m.error);
      }
      out.result = `Payment link created${step.send ? ' and sent' : ''}`;
      out.output = { url };
      return out;
    },
  });

  // --- contract from template ---------------------------------------------------------------------
  add({
    meta: {
      type: 'contract_send',
      label: 'Create contract from template',
      category: 'payments',
      icon: 'contracts',
      summary: 'Generates a document for the contact from a contract template and sends it for signature.',
      doc: 'The template (Contracts → Templates) is populated with the contact’s placeholders ({{contact.name}}, {{contact.company}}, {{var.…}}) and created as a new contract. Clicking ‘Send’ provides the contact with a link to view and sign the contract; if not sent, it remains a draft (e.g. for review). {{var.contract_url}} contains the link.',
      keywords: 'contract, document, template, signature',
      fields: [
        { key: 'template_id', label: 'Template', type: 'contract_template', help: 'Contract templates can be found under Contracts → Templates.', required: true },
        { key: 'title', label: 'Title (blank = template title)', type: 'text' },
        { key: 'send', label: 'Send for signature', type: 'bool', default: true },
        { key: 'channel', label: 'Channel', type: 'select', options: [['email', 'Email'], ['sms', 'SMS']], default: 'email', showIf: { field: 'send', in: ['true'] } },
      ],
      provides: ['var.contract_url', 'var.contract_id'],
      sample: { template_id: '', send: true },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      const tpl = (await db.get<any>(`SELECT * FROM contracts WHERE id = ? AND location_id = ? AND kind = 'template'`, String(step.template_id ?? ''), loc));
      if (!tpl) throw new Error('Contract template not found');
      const contact = (await getContact(app, loc, run.contact_id))!;
      const url = (c: any) => `${app.baseUrl()}/s/${c.public_token}`;
      const row = { id: newId(), location_id: loc, kind: 'contract', contact_id: contact.id, title: text(step.title || tpl.title, vars).slice(0, 200), content: render(tpl.content, vars), status: 'draft', public_token: token(24), created_at: now(), updated_at: now() };
      await db.insert('contracts', row);
      const out: ActionOutcome = { result: `Contract “${row.title}” created`, vars: { contract_url: url(row), contract_id: row.id }, output: { id: row.id, url: url(row) } };
      if (step.send !== false) {
        await db.update('contracts', row.id, { status: 'sent', sent_at: now(), updated_at: now() });
        const v = { contact: contactVars(contact), location: (await app.location(loc)), contract: { title: row.title, url: url(row) } };
        const m = await sendToContact(app, loc, { contactId: contact.id, channel: step.channel === 'sms' ? 'sms' : 'email', subject: render('Please sign: {{contract.title}}', v), body: render('Hello {{contact.first_name|}},\n\nhere is the contract “{{contract.title}}” to read and sign:\n{{contract.url}}\n\nKind regards\n{{location.name}}', v), source: 'Contract' });
        if (m.status === 'failed') throw new Error(m.error);
        await logActivity(app, loc, contact.id, 'contract.sent', `Contract “${row.title}” sent`);
        out.result += ' and sent';
      }
      return out;
    },
  });

  // --- community ----------------------------------------------------------------------------------
  const group = async (loc: string, gid: unknown) => (await db.get<any>('SELECT * FROM community_groups WHERE id = ? AND location_id = ?', String(gid ?? ''), loc));
  add({
    meta: {
      type: 'community_join',
      label: 'Add to community',
      category: 'content',
      icon: 'community',
      summary: 'Adds the contact to a community group.',
      doc: 'The contact becomes a member (trigger: ‘Member has joined group’). Whether they are permitted to view the group is determined by the group’s access settings (tag or course). For groups with ‘Join via the Community page’, a free membership is created at the selected tier (blank = first active tier), including the welcome automation.',
      keywords: 'community group add member level invite',
      fields: [{ key: 'group_id', label: 'Group', type: 'group', required: true }, { key: 'tier', label: 'Tier (name or ID, on joining only)', type: 'text', placeholder: 'blank = first active tier' }],
      sample: { group_id: '', tier: '' },
    },
    run: async (run, step) => {
      const g = (await group(run.location_id, step.group_id));
      if (!g) throw new Error('Community group not found');
      const contact = (await getContact(app, run.location_id, run.contact_id))!;
      // Groups that let people in by joining (page, tiers, payments) take a real membership.
      const kit = app.services.communityMembers;
      if (kit && (await kit.joinMode(g))) return { result: `${g.name}: ${await kit.add(g, contact, String(step.tier ?? '').trim())}` };
      const joined = (await joinGroup(app, g, contact));
      return { result: joined ? `Added to “${g.name}”` : `Already a member of “${g.name}”` };
    },
  });
  add({
    meta: {
      type: 'community_leave',
      label: 'Remove from community',
      category: 'content',
      icon: 'community',
      summary: 'Removes the contact from a community group.',
      doc: 'Posts and points are retained; the contact will no longer see the group until they are readmitted. For groups with an ‘Join’ option, membership is terminated (trigger: ‘Member has left the community’).',
      keywords: 'Remove community group, leave group',
      fields: [{ key: 'group_id', label: 'Group', type: 'group', required: true }],
      sample: { group_id: '' },
    },
    run: async (run, step) => {
      const g = (await group(run.location_id, step.group_id));
      if (!g) throw new Error('Community group not found');
      const kit = app.services.communityMembers;
      if (kit && (await kit.joinMode(g))) return { result: await kit.remove(g, { id: run.contact_id }) };
      const r = (await db.run('DELETE FROM community_members WHERE group_id = ? AND contact_id = ? AND location_id = ?', g.id, run.contact_id, run.location_id));
      return { result: r.changes ? `Removed from “${g.name}”` : `Not a member of “${g.name}”` };
    },
  });

  // --- social draft -------------------------------------------------------------------------------
  add({
    meta: {
      type: 'social_draft',
      label: 'Social post draft (with AI)',
      category: 'content',
      icon: 'social',
      summary: 'Creates a draft post in Social Planner – text written by yourself or by the AI.',
      doc: 'With ‘AI writes’, the AI assistant generates the text based on your prompt (e.g. ‘Thank-you post for the 5-star review from {{contact.first_name}}: {{event.comment}}’). The draft is sent to Postiz for approval and is not published. Requires linked channels in Social Planner; the AI counts towards the monthly limit.',
      keywords: 'social media post draft: Instagram, LinkedIn, etc.',
      fields: [
        { key: 'channels', label: 'Channels', type: 'social_channels' },
        { key: 'mode', label: 'Text', type: 'select', options: [['text', 'Write yourself'], ['ai', 'AI writes']], default: 'text' },
        { key: 'body', label: 'Text', type: 'textarea', showIf: { field: 'mode', in: ['text'] } },
        { key: 'prompt', label: 'Prompt for the AI', type: 'textarea', showIf: { field: 'mode', in: ['ai'] } },
      ],
      sample: { mode: 'ai', prompt: 'Write a short thank-you post for this review: {{event.comment}}' },
    },
    run: async (run, step, vars) => {
      if (!app.services.socialPost) throw new Error('The Social Planner is not available');
      let body = text(step.body, vars).trim();
      if (step.mode === 'ai') {
        if (!app.services.aiRun) throw new Error('The AI assistant is not available');
        const prompt = requireText(text(step.prompt, vars), 'Prompt');
        const r = await app.services.aiRun({ locationId: run.location_id, purpose: 'workflow', user: `Write a social media post in English. Output only the finished text, without explanations.\n\n${prompt}`, maxTokens: 700, contactId: run.contact_id });
        body = String(r.text ?? '').trim();
      }
      if (!body) throw new Error('No text for the post');
      const post = await app.services.socialPost(run.location_id, { integrationIds: Array.isArray(step.channels) ? step.channels : [], content: body, type: 'draft', source: 'Workflow' });
      return { result: `Draft created: ${preview(body, 60)}`, output: { id: post?.id, content: body } };
    },
  });

  return defs;
}
