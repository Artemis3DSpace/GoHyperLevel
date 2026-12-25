import { createHash } from 'node:crypto';
import type { App } from '../core/app.js';
import { ymdInTz } from '../core/time.js';
import { id as newId, now } from '../core/util.js';
import { FormatError, addToDate, nextInWindow, parseDate, tzOrDefault, wallClock, fromWall } from './formatters.js';
import { evalConditions, type ActionOutcome } from './workflow-engine.js';
import { readPath, requireText, resolve, toText, tzOf, type ActionDef, type FieldDef } from './wfx-kit.js';
import { toList } from './wfx-data.js';

/**
 * Flow steps: Go-to, "Ziel erreicht → springe", split test A/B/n, loop over a list, drip release, and the waits
 * "bis Bedingung", "Zeitfenster (Geschäftszeiten)", "Datum relativ zu einem Feld" and "auf Antwort warten".
 * Branching steps return where to go on (`goto`, `enter`, `wait_until`) and the engine does it; every jump and every
 * loop is capped, so a wrong workflow cannot run forever.
 */

export const HARD_MAX_JUMPS = 100;
export const HARD_MAX_LOOP_ITEMS = 500;
export const MAX_VARIANTS = 5;

const CONDITIONS: FieldDef[] = [
  { key: 'conditions', label: 'Conditions', type: 'conditions', help: 'Fields (contact.…, event.…, var.…) with comparisons – or a printout below.' },
  { key: 'expression', label: 'Or expression', type: 'code', placeholder: 'contact.custom.budget > 1000 && "vip" in contact.tags' },
];

const intervalMs = (amount: unknown, unit: unknown): number => {
  const n = Math.max(0, Number(amount) || 0);
  return n * (unit === 'days' ? 864e5 : unit === 'hours' ? 36e5 : 6e4);
};

/** Picks a variant index by weight; `r` is a number in [0, 1). */
export function pickVariant(weights: number[], r: number): number {
  const w = weights.map((x) => (Number.isFinite(x) && x > 0 ? x : 0));
  const total = w.reduce((a, b) => a + b, 0);
  if (!total) return Math.min(weights.length - 1, Math.floor(r * weights.length));
  let acc = 0;
  for (let i = 0; i < w.length; i++) {
    acc += w[i] / total;
    if (r < acc) return i;
  }
  return w.length - 1;
}

/** A stable number in [0, 1) from a text (the same contact gets the same split-test path every time). */
export function stableRandom(key: string): number {
  const h = createHash('sha256').update(key).digest();
  return h.readUIntBE(0, 6) / 2 ** 48;
}

/** The earliest slot of a drip with room left, or a new one `interval` after the last (never in the past). */
export function dripSlot(last: { slot_at: string; used: number } | undefined, batch: number, intervalMillis: number, nowMs: number): { slot: number; fresh: boolean } {
  if (last) {
    const t = Date.parse(last.slot_at);
    if (last.used < batch && (t > nowMs || t + intervalMillis > nowMs)) return { slot: t, fresh: false };
    return { slot: Math.max(t + intervalMillis, nowMs), fresh: true };
  }
  return { slot: nowMs, fresh: true };
}

export function flowActions(app: App): ActionDef[] {
  const db = app.db;
  const defs: ActionDef[] = [];
  const add = (d: ActionDef) => defs.push(d);
  const nowMs = () => (app.services.wfxNow ? Number(app.services.wfxNow()) : Date.now());
  const gate = (step: any, vars: Record<string, any>) => evalConditions({ id: step.id, type: step.type, conditions: step.conditions, match: step.match, expression: step.expression }, vars);
  const hasCondition = (step: any) => (Array.isArray(step.conditions) && step.conditions.some((c: any) => c?.field)) || !!String(step.expression ?? '').trim();
  const stepName = (fc: { find: (id: string) => (number | string)[] | null }, target: string) => {
    const c = fc.find(target);
    return c ? `Step ${c.filter((x): x is number => typeof x === 'number').map((x) => x + 1).join('.')}` : target;
  };

  /** Counts a jump at this step; null once the limit is used up (the flow then simply goes on). */
  const jumpCount = (run: any, stepId: string, max: number): { n: number; vars: Record<string, unknown> } | null => {
    const jumps = { ...(run.vars._jumps ?? {}) } as Record<string, number>;
    const n = (jumps[stepId] ?? 0) + 1;
    if (n > max) return null;
    jumps[stepId] = n;
    return { n, vars: { _jumps: jumps } };
  };
  const capJumps = (step: any) => Math.min(HARD_MAX_JUMPS, Math.max(1, Math.floor(Number(step.max_jumps) || 10)));

  // --- go to --------------------------------------------------------------------------------------
  add({
    meta: {
      type: 'goto',
      label: 'Go to step',
      category: 'flow',
      icon: 'move',
      summary: 'Jumps to a different step in the workflow – optionally, only if a condition is met.',
      doc: 'This allows you to set up repetitions (‘check again after 3 days’) and shortcuts. The target is any step in the workflow (including within an if/else branch). Each jump is limited: after the set number of jumps (maximum 100), the process simply continues, and there is an overall limit on the number of steps per run – thus preventing an infinite loop.',
      keywords: 'goto jump springen schleife wiederholen',
      pure: true,
      fields: [
        { key: 'target', label: 'Jump to', type: 'step', required: true },
        { key: 'max_jumps', label: 'No more than this many times', type: 'number', default: 10, help: 'After that, the text continues without a line break (max. 100).' },
        ...CONDITIONS.map((f) => ({ ...f, label: f.key === 'conditions' ? 'Only proceed if …' : f.label })),
      ],
      sample: { target: '', max_jumps: 3 },
    },
    run: (run, step, vars, fc) => {
      const target = requireText(step.target, 'Jump target');
      if (hasCondition(step) && !gate(step, vars)) return { result: 'Condition not met – no jump' };
      if (!fc.find(target)) throw new Error('Jump target not found; please choose the step again');
      const j = jumpCount(run, step.id, capJumps(step));
      if (!j) return { result: `Jump limit reached (${capJumps(step)} jumps) – no further jump, continuing workflow` };
      return { result: `Jump to ${stepName(fc, target)} (time ${j.n})`, goto: target, vars: j.vars };
    },
  });

  add({
    meta: {
      type: 'goal_jump',
      label: 'Goal reached → jump',
      category: 'flow',
      icon: 'goal',
      summary: 'Checks a target: achieved → jump to a step or finish; otherwise, continue.',
      doc: 'Similar to ‘Goal achieved? → End’, but with a choice: if the goal is achieved (e.g. the ‘appointment booked’ date or an invoice is paid), the workflow either jumps to a specific step (e.g. ‘thank you email’) or ends. If it has not yet been achieved, the process continues with the next step. The target counts as a success in the evaluation of a split test.',
      keywords: 'goal ziel conversion erreicht reached',
      pure: true,
      fields: [
        ...CONDITIONS.map((f) => ({ ...f, label: f.key === 'conditions' ? 'The objective is achieved when …' : f.label })),
        { key: 'on_reached', label: 'When achieved', type: 'select', options: [['goto', 'Jump to step'], ['end', 'Cancel process']], default: 'goto' },
        { key: 'target', label: 'Jump to', type: 'step', showIf: { field: 'on_reached', in: ['goto'] } },
        { key: 'max_jumps', label: 'No more than this many times', type: 'number', default: 10, showIf: { field: 'on_reached', in: ['goto'] } },
      ],
      sample: { conditions: [{ field: 'tag', op: 'has', value: 'termin-gebucht' }], on_reached: 'end' },
    },
    run: (run, step, vars, fc) => {
      if (!hasCondition(step)) throw new Error('Please give a condition for the target');
      if (!gate(step, vars)) return { result: 'Target not yet achieved' };
      if (step.on_reached === 'end') return { result: 'reached → end', end: true };
      const target = requireText(step.target, 'Jump target');
      if (!fc.find(target)) throw new Error('Jump target not found; please choose the step again');
      const j = jumpCount(run, step.id, capJumps(step));
      if (!j) return { result: `reached – jump limit (${capJumps(step)}) reached, continuing workflow` };
      return { result: `reached → ${stepName(fc, target)}`, goto: target, vars: j.vars };
    },
  });

  // --- split test ---------------------------------------------------------------------------------
  add({
    meta: {
      type: 'split_test',
      label: 'Split test (A/B/n)',
      category: 'flow',
      icon: 'branch',
      summary: 'Split contacts into up to 5 paths based on weightings and work out which one performs better.',
      doc: 'Each contact is randomly assigned to a path (weights in per cent, 50/50 or, for example, 70/20/10). With ‘Always the same path’, the same contact will end up on the same path again if the process is repeated. The paths are separate step lists within the workflow; after that, they continue together. The variable {{var.<Name>}} contains the path name. Analysis under ‘History → Split Tests’: assignments, ongoing, completed and targets achieved per path.',
      keywords: 'ab test split variant experiment',
      pure: true,
      container: true,
      fields: [
        { key: 'name', label: 'Test name', type: 'text', placeholder: 'Subject-line test' },
        { key: 'var_name', label: 'Variable for the path name', type: 'text', default: 'split' },
        { key: 'sticky', label: 'Always the same path for the same contact', type: 'bool', default: true },
        {
          key: 'variants',
          label: 'Paths',
          type: 'rows',
          addLabel: '+ Path',
          rows: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'weight', label: 'Share %', type: 'number', default: 50 }],
        },
      ],
      sample: { name: 'Subject test', variants: [{ name: 'A', weight: 50 }, { name: 'B', weight: 50 }], sticky: true },
    },
    run: async (run, step, _vars, fc) => {
      const variants: { name: string; weight: number }[] = (Array.isArray(step.variants) ? step.variants : []).slice(0, MAX_VARIANTS).map((v: any, i: number) => ({ name: String(v?.name || String.fromCharCode(65 + i)).slice(0, 40), weight: Math.max(0, Number(v?.weight) || 0) }));
      if (variants.length < 2) throw new Error('A split test needs at least two paths');
      const store = { ...(run.vars._split ?? {}) } as Record<string, number>;
      let index = store[step.id];
      if (index === undefined || index >= variants.length) {
        const prior = !fc.dry && step.sticky !== false ? (await db.get<{ variant: number }>('SELECT variant FROM wfx_split WHERE workflow_id = ? AND step_id = ? AND contact_id = ? ORDER BY created_at DESC LIMIT 1', run.workflow_id, step.id, run.contact_id)) : undefined;
        const rnd: () => number = app.services.wfxRandom ?? Math.random;
        index = prior && prior.variant < variants.length ? prior.variant : pickVariant(variants.map((v) => v.weight), step.sticky !== false && !fc.dry ? stableRandom(`${run.workflow_id}:${step.id}:${run.contact_id}`) : rnd());
        store[step.id] = index;
        if (!fc.dry) await db.run('INSERT OR IGNORE INTO wfx_split (id, workflow_id, step_id, run_id, contact_id, variant, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', newId(), run.workflow_id, step.id, run.id, run.contact_id, index, variants[index].name, now());
      }
      const total = variants.reduce((a, v) => a + v.weight, 0) || 1;
      const varName = /^[A-Za-z_]\w{0,40}$/.test(String(step.var_name ?? '')) ? String(step.var_name) : 'split';
      return { result: `Path ${variants[index].name} (${Math.round((variants[index].weight / total) * 100)}%)`, enter: `b${index}`, vars: { [varName]: variants[index].name, _split: store }, output: { variant: variants[index].name, index } };
    },
  });

  // --- loop ---------------------------------------------------------------------------------------
  add({
    meta: {
      type: 'loop',
      label: 'Loop (for each item)',
      category: 'flow',
      icon: 'repeat',
      summary: 'Performs the steps contained therein for each item in a list – with a fixed upper limit.',
      doc: 'The list is sourced from a variable ({{var.items}}), JSON ({{event.payload.lines}}) or text with one entry per line. Within the steps, {{var.item}} (the element) and {{var.index}} (position starting from 0) are available – the names are customisable. Security: a maximum of 100 elements (configurable up to 500); the list is cached on start-up; additionally, the step limit per pass restricts each loop.',
      keywords: 'loop for each loop iteration array list',
      pure: true,
      container: true,
      fields: [
        { key: 'items', label: 'List', type: 'text', placeholder: '{{var.items}}', required: true },
        { key: 'item_var', label: 'Variable for the element', type: 'text', default: 'item' },
        { key: 'index_var', label: 'Variable for the position', type: 'text', default: 'index' },
        { key: 'max_items', label: 'No more than this number of elements', type: 'number', default: 100, help: 'It is not possible to have more than 500.' },
      ],
      provides: ['var.item', 'var.index'],
      sample: { items: '{{var.items}}', item_var: 'item', max_items: 50 },
    },
    run: (run, step, vars) => {
      if (!Array.isArray(step.each) || !step.each.length) return { result: 'Loop without steps – skipped' };
      const itemVar = /^[A-Za-z_]\w{0,40}$/.test(String(step.item_var ?? '')) ? String(step.item_var) : 'item';
      const indexVar = /^[A-Za-z_]\w{0,40}$/.test(String(step.index_var ?? '')) ? String(step.index_var) : 'index';
      const loops = { ...(run.vars._loops ?? {}) } as Record<string, { i: number; items: unknown[] }>;
      let st = loops[step.id];
      if (!st) {
        const cap = Math.min(HARD_MAX_LOOP_ITEMS, Math.max(1, Math.floor(Number(step.max_items) || 100)));
        const all = toList(resolve(step.items, vars, { json: true }));
        if (JSON.stringify(all.slice(0, cap)).length > 100_000) throw new Error('The list is too large (over 100 KB)');
        st = { i: 0, items: all.slice(0, cap) };
        if (!st.items.length) return { result: 'List is empty – skipped' };
        loops[step.id] = st;
        const out: ActionOutcome = { result: `Item 1 of ${st.items.length}${all.length > cap ? ` (list truncated to ${cap}, ${all.length} present)` : ''}`, enter: 'each', vars: { [itemVar]: st.items[0], [indexVar]: 0, _loops: loops }, output: st.items[0] };
        return out;
      }
      const next = { ...st, i: st.i + 1 };
      if (next.i >= next.items.length) {
        delete loops[step.id];
        return { result: `Loop finished (${next.items.length} items)`, vars: { _loops: loops } };
      }
      loops[step.id] = next;
      return { result: `Item ${next.i + 1} of ${next.items.length}`, enter: 'each', vars: { [itemVar]: next.items[next.i], [indexVar]: next.i, _loops: loops }, output: next.items[next.i] };
    },
  });

  // --- drip ---------------------------------------------------------------------------------------
  add({
    meta: {
      type: 'drip',
      label: 'Drip release',
      category: 'flow',
      icon: 'pause',
      summary: 'Allows only a specific number of contacts to carry over per period.',
      doc: 'Example: 20 contacts per hour. New arrivals are allocated to a time slot; if it is full, the contact waits until the next one. This ensures that a sales team does not receive 500 leads all at once and reduces the load on the mail server. Without a rush, everyone can carry on straight away.',
      keywords: 'drip, batch, throttle, rate limit, approval',
      fields: [
        { key: 'batch_size', label: 'Contacts by time period', type: 'number', default: 10, required: true },
        { key: 'every', label: 'Period', type: 'number', default: 1 },
        { key: 'unit', label: 'Unit', type: 'select', options: [['minutes', 'Minutes'], ['hours', 'Hours'], ['days', 'Days']], default: 'hours' },
      ],
      sample: { batch_size: 20, every: 1, unit: 'hours' },
    },
    run: async (run, step, _vars, fc) => {
      const batch = Math.min(100_000, Math.max(1, Math.floor(Number(step.batch_size) || 10)));
      const ms = Math.max(60_000, intervalMs(step.every ?? 1, step.unit ?? 'hours'));
      const t = nowMs();
      let slot = t;
      if (!fc.dry) {
        await db.tx(async () => {
          const last = (await db.get<{ slot_at: string; used: number }>('SELECT slot_at, used FROM wfx_drip WHERE workflow_id = ? AND step_id = ? ORDER BY slot_at DESC LIMIT 1', run.workflow_id, step.id));
          const d = dripSlot(last, batch, ms, t);
          slot = d.slot;
          const at = new Date(slot).toISOString();
          if (d.fresh) await db.run('INSERT INTO wfx_drip (workflow_id, step_id, slot_at, used) VALUES (?, ?, ?, 1) ON CONFLICT (workflow_id, step_id, slot_at) DO UPDATE SET used = 1', run.workflow_id, step.id, at);
          else await db.run('UPDATE wfx_drip SET used = used + 1 WHERE workflow_id = ? AND step_id = ? AND slot_at = ?', run.workflow_id, step.id, at);
          await db.run('DELETE FROM wfx_drip WHERE workflow_id = ? AND step_id = ? AND slot_at < ?', run.workflow_id, step.id, new Date(t - 7 * 864e5).toISOString());
        });
      }
      return slot > t ? { result: `Wait until ${new Date(slot).toISOString()} (release in batches of ${batch})`, wait_until: new Date(slot).toISOString(), output: { slot: new Date(slot).toISOString() } } : { result: 'Approved immediately' };
    },
  });

  // --- waits --------------------------------------------------------------------------------------
  const timeoutMs = (step: any) => (Number(step.timeout_amount) > 0 ? intervalMs(step.timeout_amount, step.timeout_unit ?? 'hours') : 0);
  const waitState = (run: any, stepId: string) => ({ ...(run.vars._waits ?? {}) }) as Record<string, string>;

  add({
    meta: {
      type: 'wait_until',
      label: 'Wait until condition',
      category: 'flow',
      icon: 'wait',
      summary: 'Waits until a field or condition is met – with a time limit.',
      doc: 'Checks at fixed intervals (default 15 minutes) whether the condition applies, e.g. ‘Tag set to paid’ or ‘Status field = ready’. If it applies, the process continues immediately. With a time limit: continue afterwards, end or jump to a step. The time limit is calculated from the moment the step is first reached.',
      keywords: 'wait until warten bedingung feld polling',
      pure: true,
      fields: [
        ...CONDITIONS.map((f) => ({ ...f, label: f.key === 'conditions' ? 'Continue if …' : f.label })),
        { key: 'check_every', label: 'Check every … minutes', type: 'number', default: 15 },
        { key: 'timeout_amount', label: 'Time limit (blank = unlimited)', type: 'number' },
        { key: 'timeout_unit', label: 'Unit', type: 'select', options: [['minutes', 'Minutes'], ['hours', 'Hours'], ['days', 'Days']], default: 'days' },
        { key: 'on_timeout', label: 'Once the time limit has expired', type: 'select', options: [['continue', 'Next'], ['end', 'Cancel process'], ['goto', 'Jump to step']], default: 'continue' },
        { key: 'timeout_target', label: 'Jump to', type: 'step', showIf: { field: 'on_timeout', in: ['goto'] } },
      ],
      sample: { conditions: [{ field: 'tag', op: 'has', value: 'bezahlt' }], check_every: 30, timeout_amount: 7, timeout_unit: 'days', on_timeout: 'end' },
    },
    run: (run, step, vars, fc) => {
      if (!hasCondition(step)) throw new Error('Please give a condition');
      const states = waitState(run, step.id);
      const clear = () => {
        const { [step.id]: _drop, ...rest } = states;
        return { _waits: rest };
      };
      if (gate(step, vars)) return { result: 'Condition met', vars: clear() };
      const t = nowMs();
      const since = states[step.id] ? Date.parse(states[step.id]) : t;
      const limit = timeoutMs(step);
      if (limit && t - since >= limit) {
        if (step.on_timeout === 'end') return { result: 'Time limit reached → end', end: true, vars: clear() };
        if (step.on_timeout === 'goto' && step.timeout_target && fc.find(String(step.timeout_target))) return { result: 'Time limit reached → jump', goto: String(step.timeout_target), vars: clear() };
        return { result: 'Time limit reached – continue', vars: clear() };
      }
      const every = Math.max(1, Math.floor(Number(step.check_every) || 15)) * 60_000;
      let next = t + every;
      if (limit) next = Math.min(next, since + limit);
      return { result: `Condition not met yet – checking again at ${new Date(next).toISOString()}`, wait_until: new Date(Math.max(next, t + 1000)).toISOString(), stay: true, vars: { _waits: { ...states, [step.id]: states[step.id] ?? new Date(since).toISOString() } } };
    },
  });

  add({
    meta: {
      type: 'wait_window',
      label: 'Wait for time window',
      category: 'flow',
      icon: 'schedule',
      summary: 'Allows the system to continue running only on specific days and at specific times (e.g. during business hours).',
      doc: 'If it falls within the window (permitted days of the week, from–to in the sub-account’s time zone), the process continues immediately. Otherwise, the process waits until the next start time. Public holidays (YYYY-MM-DD, one per line) are skipped. Daylight saving time: 09:00 remains 09:00 local time.',
      keywords: 'business hours, business hours window, time slot, opening hours',
      pure: true,
      fields: [
        { key: 'days', label: 'Days', type: 'weekdays', default: ['mon', 'tue', 'wed', 'thu', 'fri'] },
        { key: 'from', label: 'From', type: 'time', default: '09:00' },
        { key: 'to', label: 'To', type: 'time', default: '17:00' },
        { key: 'holidays', label: 'Public holidays (YYYY-MM-DD per line)', type: 'textarea' },
        { key: 'tz', label: 'Time zone', type: 'tz', help: 'Blank = sub-account time zone.' },
      ],
      sample: { days: ['mon', 'tue', 'wed', 'thu', 'fri'], from: '09:00', to: '17:00' },
    },
    run: async (run, step) => {
      const tz = tzOrDefault(step.tz || (await tzOf(app, run.location_id)));
      let at: Date | null;
      try {
        at = nextInWindow(new Date(nowMs()), { days: Array.isArray(step.days) ? step.days : undefined, from: step.from || '09:00', to: step.to || '17:00', holidays: String(step.holidays ?? '').split(/[\s,;]+/).filter(Boolean) }, tz);
      } catch (e) {
        if (e instanceof FormatError) throw new Error(e.message);
        throw e;
      }
      if (!at) throw new Error('There is no allowed day in the time window in the next 8 weeks');
      if (at.getTime() <= nowMs()) return { result: 'Within the time window – continue' };
      return { result: `Waiting for next time window: ${at.toISOString()}`, wait_until: at.toISOString() };
    },
  });

  add({
    meta: {
      type: 'wait_date',
      label: 'Wait until date (relative)',
      category: 'flow',
      icon: 'calendars',
      summary: 'Waits until a date specified in a field – e.g. 3 days before a birthday at 09:00.',
      doc: 'The source is a date from the contact (date_of_birth, custom.contract_end), the event (event.appointment.start_at) or a variable. This is combined with an offset before or after in minutes, hours, days, weeks, months or working days, and optionally a time. ‘Every year’ takes the next anniversary (29 February becomes 28 February in other years). All calculations are based on the sub-account’s time zone and are daylight saving time-proof; if the time has already passed, the process continues immediately (or – in the case of ‘Every year’ – on the next anniversary).',
      keywords: 'wait date date of birth anniversary relative date',
      pure: true,
      fields: [
        { key: 'field', label: 'Date from', type: 'text', default: 'date_of_birth', placeholder: 'date_of_birth  ·  custom.contract_end  ·  event.appointment.start_at  ·  var.date', required: true },
        { key: 'direction', label: 'Offset', type: 'select', options: [['before', 'before'], ['after', 'after']], default: 'before' },
        { key: 'amount', label: 'Qty', type: 'number', default: 3 },
        { key: 'unit', label: 'Unit', type: 'select', options: [['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months'], ['business_days', 'Working days'], ['hours', 'Hours'], ['minutes', 'Minutes']], default: 'days' },
        { key: 'time', label: 'Time (HH:mm)', type: 'time', default: '09:00', help: 'Blank = time of day (09:00 for date-only entries).' },
        { key: 'yearly', label: 'Repeat every year (anniversary)', type: 'bool' },
        { key: 'if_missing', label: 'If the date is missing', type: 'select', options: [['continue', 'Next'], ['end', 'Cancel process'], ['error', 'Error']], default: 'continue' },
      ],
      sample: { field: 'date_of_birth', direction: 'before', amount: 3, unit: 'days', time: '09:00', yearly: true },
    },
    run: async (run, step, vars) => {
      const tz = (await tzOf(app, run.location_id));
      const raw = readPath(vars, requireText(step.field, 'Date field'));
      const base = parseDate(raw, tz);
      if (!base) {
        if (step.if_missing === 'end') return { result: 'No date – process completed', end: true };
        if (step.if_missing === 'error') throw new Error(`No date in ${step.field}`);
        return { result: `No date in ${step.field} – continue` };
      }
      const dateOnly = /^\d{4}-\d{2}-\d{2}$|^\d{1,2}\.\d{1,2}\.\d{4}$/.test(toText(raw).trim());
      const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(step.time ?? '')) ? String(step.time) : dateOnly ? '09:00' : '';
      const sign = step.direction === 'after' ? 1 : -1;
      const amount = Math.abs(Number(step.amount) || 0) * sign;
      const unit = String(step.unit ?? 'days');
      const at = (d: Date) => {
        let t = d;
        if (time) {
          const w = wallClock(t, tz);
          const [h, m] = time.split(':').map(Number);
          t = fromWall({ ...w, h, mi: m, s: 0 }, tz);
        }
        return addToDate(t, amount, unit, tz);
      };
      const t0 = new Date(nowMs());
      let target: Date;
      if (step.yearly) {
        const w = wallClock(base, tz);
        const year = Number(ymdInTz(t0, tz).slice(0, 4));
        let found: Date | null = null;
        for (const y of [year - 1, year, year + 1, year + 2]) {
          const day = w.mo === 2 && w.d === 29 && !((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 28 : w.d;
          const cand = at(fromWall({ ...w, y, d: day }, tz));
          if (cand > t0) {
            found = cand;
            break;
          }
        }
        target = found ?? at(base);
      } else target = at(base);
      if (target <= t0) return { result: `${target.toISOString()} is already a thing of the past – continue` };
      return { result: `Wait until ${target.toISOString()}`, wait_until: target.toISOString(), output: { at: target.toISOString() } };
    },
  });

  add({
    meta: {
      type: 'wait_reply',
      label: 'Wait for reply',
      category: 'flow',
      icon: 'conversations',
      summary: 'Wait until the contact replies – or until a time limit expires.',
      doc: 'Checks at fixed intervals (default 5 minutes) whether a message from the contact has been received since the step was reached (optionally, only one channel). Afterwards, {{var.replied}} is set to yes/no. Typical: “Wait 2 days for a reply, then if var.replied = no → follow-up email”.',
      keywords: 'reply antwort warten nachfassen follow-up',
      fields: [
        { key: 'channel', label: 'Channel', type: 'select', options: [['', 'Each channel'], ['email', 'E-Mail'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp'], ['chat', 'Live-Chat'], ['telegram', 'Telegram']] },
        { key: 'timeout_amount', label: 'Wait at most', type: 'number', default: 2 },
        { key: 'timeout_unit', label: 'Unit', type: 'select', options: [['minutes', 'Minutes'], ['hours', 'Hours'], ['days', 'Days']], default: 'days' },
        { key: 'check_every', label: 'Check every … minutes', type: 'number', default: 5 },
        { key: 'on_reply', label: 'When replying', type: 'select', options: [['continue', 'Next'], ['end', 'Cancel process']], default: 'continue' },
      ],
      provides: ['var.replied'],
      sample: { timeout_amount: 2, timeout_unit: 'days' },
    },
    run: async (run, step, _vars, fc) => {
      const states = waitState(run, step.id);
      const t = nowMs();
      const since = states[step.id] ?? new Date(t).toISOString();
      const clear = () => {
        const { [step.id]: _d, ...rest } = states;
        return rest;
      };
      const hit = fc.dry ? undefined : (await db.get('SELECT id FROM messages WHERE contact_id = ? AND location_id = ? AND direction = ? AND created_at > ?' + (step.channel ? ' AND channel = ?' : '') + ' LIMIT 1', run.contact_id, run.location_id, 'in', since, ...(step.channel ? [String(step.channel)] : [])));
      if (hit) return { result: 'Reply received', vars: { replied: true, _waits: clear() }, ...(step.on_reply === 'end' ? { end: true } : {}) };
      const limit = intervalMs(step.timeout_amount ?? 2, step.timeout_unit ?? 'days');
      if (limit && t - Date.parse(since) >= limit) return { result: 'No response within the time limit', vars: { replied: false, _waits: clear() } };
      const every = Math.max(1, Math.floor(Number(step.check_every) || 5)) * 60_000;
      const next = Math.min(t + every, limit ? Date.parse(since) + limit : t + every);
      return { result: `Waiting for a reply (until ${new Date(Date.parse(since) + limit).toISOString()})`, wait_until: new Date(Math.max(next, t + 1000)).toISOString(), stay: true, vars: { replied: false, _waits: { ...states, [step.id]: since } } };
    },
  });

  return defs;
}
