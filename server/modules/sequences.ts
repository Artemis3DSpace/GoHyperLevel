import { asyncMap } from '../core/async.js';
import { smartListById } from '../services/smart-lists.js';
import type { Module } from '../core/app.js';
import { HttpError, bad, clampLimit, notFound, num, str, type Ctx } from '../core/http.js';
import { isValidTz } from '../core/time.js';
import { id, now } from '../core/util.js';
import { findContacts, getContact } from '../services/contacts.js';
import { contactScopeClause, maskContactFields, mustConfigure, canConfigure, resolve } from '../services/record-access.js';
import { DEFAULT_DAILY_LIMIT, MAX_DAILY_LIMIT, enroll, getSequence, meetingBooked, previewStep, replyReceived, senderMailbox, sequenceStats, stopContact, stopEnrollment, taskDone, runDue, type EnrollRow, type SeqRow } from '../services/sequence-engine.js';
import { DEFAULT_SETTINGS, MAX_STEPS, SequenceError, STEP_LABEL, STEP_TYPES, STOP_LABEL, cleanSettings, cleanSteps } from '../services/sequence-model.js';
import { registerActions, registerTriggers, type TriggerMeta } from '../services/wfx-kit.js';
import { peopleOf } from '../services/team-people.js';
import type { Tool } from './mcp.js';

/**
 * Sequenzen (docs/sales.md): multi-step outreach from a person's own mailbox – e-mails, tasks, calls, LinkedIn – with delays inside
 * business hours, personal fields, A/B variants, a daily limit per person, and an end as soon as the person answers, books a
 * meeting, a deal moves or they unsubscribe. The logic is in services/sequence-model.ts (pure) and sequence-engine.ts.
 */

const asHttp = <T>(fn: () => T): T => {
  try {
    return fn();
  } catch (e) {
    if (e instanceof SequenceError) throw bad(e.message);
    throw e;
  }
};

const TOKENS = ['{{contact.first_name}}', '{{contact.last_name}}', '{{contact.company}}', '{{contact.custom.<feld>}}', '{{user.first_name}}', '{{user.name}}', '{{sender.email}}', '{{deal.name}}', '{{deal.value}}', '{{location.name}}'];

const LOC = { location_id: { type: 'string', description: 'Sub-account/project ID (from ghl_list_projects); omit if using a sub-account key' } };
const TOOLS: Tool[] = [
  {
    name: 'ghl_sequence_list',
    title: 'Vertriebs-Sequenzen',
    description: 'Lists the sequences for a sub-account (name, status, mode, steps) with the following figures: recorded, active, replies, appointments. Read-only.',
    inputSchema: { type: 'object', properties: { ...LOC }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', '/api/sequences', { location: a.location_id }),
  },
  {
    name: 'ghl_sequence_stats',
    title: 'Sequence analysis',
    description: 'Figures for a sequence: recorded/active/completed (and why), sent, opened (real people only), replies, appointments, per step and per A/B variant. Read-only.',
    inputSchema: { type: 'object', properties: { ...LOC, sequence_id: { type: 'string' } }, required: ['sequence_id'], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/sequences/${encodeURIComponent(a.sequence_id)}`, { location: a.location_id }),
  },
  {
    name: 'ghl_sequence_enroll',
    title: 'Add contacts to a sequence',
    description: 'Adds contacts to an active sequence. The emails are subsequently sent from the mailbox of the person with user_id (must be linked to a key – they need a linked mailbox), during their sending times and subject to a daily limit. Contacts without an email address, with ‘Do Not Disturb’ enabled or (in advertising mode) without consent are skipped and listed.',
    inputSchema: { type: 'object', properties: { ...LOC, sequence_id: { type: 'string' }, contact_ids: { type: 'array', items: { type: 'string' } }, user_id: { type: 'string', description: 'Sender (person associated with the sub-account)' }, deal_id: { type: 'string' } }, required: ['sequence_id', 'contact_ids'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    run: (call, a) => call.api('POST', `/api/sequences/${encodeURIComponent(a.sequence_id)}/enroll`, { location: a.location_id, body: { contact_ids: a.contact_ids, user_id: a.user_id, deal_id: a.deal_id } }),
  },
];

const TRIGGERS: TriggerMeta[] = [
  { type: 'sequence.replied', label: 'Response to a sequence', category: 'sales', summary: 'A contact replies to an email or message as part of a sales sequence (the sequence then usually ends automatically).', doc: '{{event.sequenceId}} and {{event.enrollmentId}} refer to the sequence. A typical example would be assigning a ‘Read reply’ task to the person responsible or moving the deal forward.', fields: [], sample: { sequenceId: 's1', enrollmentId: 'e1' }, keywords: 'sequenz antwort reply vertrieb outreach' },
  { type: 'sequence.finished', label: 'Sequenz durchlaufen', category: 'sales', summary: 'A contact has gone through all the steps in a sales sequence without replying.', doc: '{{event.sequenceId}} refers to the sequence. Typical examples include moving a contact into a follow-up workflow or marking the deal as ‘no response’.', fields: [], sample: { sequenceId: 's1', enrollmentId: 'e1' }, keywords: 'run through sequence finished no reply sales' },
  { type: 'sequence.stopped', label: 'Sequenz beendet', category: 'sales', summary: 'An entry in a sequence ends prematurely (reply, appointment, deal changed, cancellation, error, etc.).', doc: '{{event.reason}} specifies the reason: reply, meeting, stage_change, deal_closed, unsubscribed, consent, manual, send_failed, contact_removed or paused_user.', fields: [], sample: { sequenceId: 's1', enrollmentId: 'e1', reason: 'reply' }, keywords: 'sequenz beendet gestoppt grund vertrieb' },
];

export const sequencesModule: Module = {
  name: 'sequences',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE sequences (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'draft',
        mode TEXT NOT NULL DEFAULT 'marketing', legal_ack_by TEXT, legal_ack_at TEXT, owner_user_id TEXT,
        steps TEXT NOT NULL DEFAULT '[]', settings TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX sequences_loc ON sequences(location_id, status);
      CREATE TABLE sequence_enrollments (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        sequence_id TEXT NOT NULL REFERENCES sequences(id) ON DELETE CASCADE,
        contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
        user_id TEXT, deal_id TEXT, status TEXT NOT NULL DEFAULT 'active', stop_reason TEXT NOT NULL DEFAULT '',
        step_index INTEGER NOT NULL DEFAULT 0, next_at TEXT, task_id TEXT, variants TEXT NOT NULL DEFAULT '{}',
        source TEXT NOT NULL DEFAULT 'manuell', note TEXT NOT NULL DEFAULT '', last_message_id TEXT, failures INTEGER NOT NULL DEFAULT 0,
        enrolled_at TEXT NOT NULL, updated_at TEXT NOT NULL, finished_at TEXT
      );
      CREATE UNIQUE INDEX sequence_enroll_open ON sequence_enrollments(sequence_id, contact_id) WHERE status IN ('active', 'waiting');
      CREATE INDEX sequence_enroll_due ON sequence_enrollments(status, next_at);
      CREATE INDEX sequence_enroll_contact ON sequence_enrollments(location_id, contact_id, status);
      CREATE INDEX sequence_enroll_task ON sequence_enrollments(task_id) WHERE task_id IS NOT NULL;
      CREATE TABLE sequence_events (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        sequence_id TEXT NOT NULL REFERENCES sequences(id) ON DELETE CASCADE,
        enrollment_id TEXT NOT NULL REFERENCES sequence_enrollments(id) ON DELETE CASCADE,
        contact_id TEXT, user_id TEXT, step_id TEXT, variant_id TEXT, kind TEXT NOT NULL, message_id TEXT,
        detail TEXT NOT NULL DEFAULT '', at TEXT NOT NULL
      );
      CREATE INDEX sequence_events_seq ON sequence_events(sequence_id, kind, at);
      CREATE INDEX sequence_events_enroll ON sequence_events(enrollment_id, kind);
      CREATE INDEX sequence_events_day ON sequence_events(location_id, user_id, kind, at);
      CREATE TABLE sequence_settings (
        location_id TEXT PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE,
        daily_limit INTEGER NOT NULL DEFAULT ${DEFAULT_DAILY_LIMIT}, user_limits TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL
      );
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];
    registerTriggers(app, TRIGGERS);

    // --- the tick: what is due is sent / created -------------------------------------------------------------------
    app.onTick(async () => void (await runDue(app)));
    app.services.sequences = { runDue: (at?: Date, limit?: number) => runDue(app, at, limit), stopContact: (loc: string, cid: string, reason: any, o?: any) => stopContact(app, loc, cid, reason, o) };

    // --- what ends or moves an enrolment ----------------------------------------------------------------------------
    app.events.on('message.inbound', async (e) => {
      const m = e.data?.message ?? {};
      if (!e.data?.contactId || m.channel === 'call') return;
      await replyReceived(app, e.locationId, e.data.contactId, { message: m.id ?? null, sinceOnly: typeof m.created_at === 'string' ? m.created_at : undefined, detail: String(m.subject ?? '').slice(0, 120) });
    });
    app.events.on('appointment.booked', (e) => e.data?.contactId && meetingBooked(app, e.locationId, e.data.contactId));
    app.events.on('opportunity.stage_changed', (e) => e.data?.contactId && stopContact(app, e.locationId, e.data.contactId, 'stage_change', { dealId: e.data.opportunity?.id }));
    app.events.on('opportunity.status_changed', async (e) => {
      if (e.data?.contactId && (e.data.status === 'won' || e.data.status === 'lost')) await stopContact(app, e.locationId, e.data.contactId, 'deal_closed', { dealId: e.data.opportunity?.id });
    });
    app.events.on('contact.unsubscribed', (e) => e.data?.contactId && stopContact(app, e.locationId, e.data.contactId, 'unsubscribed'));
    app.events.on('consent.revoked', async (e) => {
      if (e.data?.contactId && (e.data.channel === 'email' || e.data.channel === 'all')) await stopContact(app, e.locationId, e.data.contactId, 'unsubscribed', { detail: 'Consent revoked' });
    });
    app.events.on('contact.updated', async (e) => {
      if (e.data?.contactId && Array.isArray(e.data.changed) && e.data.changed.includes('dnd') && e.data.contact?.dnd) await stopContact(app, e.locationId, e.data.contactId, 'unsubscribed', { detail: 'Do not disturb' });
    });
    app.events.on('task.completed', async (e) => {
      if (e.data?.task?.id) await taskDone(app, e.locationId, e.data.task.id);
    });

    // --- reading --------------------------------------------------------------------------------------------------------
    const out = (s: SeqRow) => ({ ...s, step_labels: Object.fromEntries(STEP_TYPES.map((t) => [t, STEP_LABEL[t]])) });
    const brief = async (loc: string, s: SeqRow) => {
      const n = async (sql: string, ...p: any[]) => Number(Object.values((await db.get(sql, ...p)) ?? { n: 0 })[0] ?? 0);
      return {
        id: s.id,
        name: s.name,
        description: s.description,
        status: s.status,
        mode: s.mode,
        steps: s.steps.length,
        email_steps: s.steps.filter((x) => x.type === 'email').length,
        enrolled: (await n('SELECT COUNT(*) FROM sequence_enrollments WHERE sequence_id = ?', s.id)),
        active: (await n(`SELECT COUNT(*) FROM sequence_enrollments WHERE sequence_id = ? AND status IN ('active', 'waiting')`, s.id)),
        sent: (await n(`SELECT COUNT(*) FROM sequence_events WHERE sequence_id = ? AND kind = 'sent'`, s.id)),
        replied: (await n(`SELECT COUNT(DISTINCT enrollment_id) FROM sequence_events WHERE sequence_id = ? AND kind = 'reply'`, s.id)),
        meetings: (await n(`SELECT COUNT(DISTINCT enrollment_id) FROM sequence_events WHERE sequence_id = ? AND kind = 'meeting'`, s.id)),
        updated_at: s.updated_at,
      };
    };
    const loadAll = async (loc: string): Promise<SeqRow[]> =>
      (await asyncMap((await db.all<{ id: string }>('SELECT id FROM sequences WHERE location_id = ? ORDER BY updated_at DESC', loc)), async (r) => (await getSequence(app, loc, r.id))!));
    const must = async (ctx: Ctx): Promise<SeqRow> => {
      const s = (await getSequence(app, ctx.locationId, ctx.params.id));
      if (!s) throw notFound('Sequence not found');
      return s;
    };

    router.get('/api/sequences', 'location', async (ctx) => (await asyncMap((await loadAll(ctx.locationId)), async (s) => (await brief(ctx.locationId, s)))));
    router.get('/api/sequences/:id', 'location', async (ctx) => {
      const s = (await must(ctx));
      return { ...out(s), stats: (await sequenceStats(app, ctx.locationId, s)), stop_labels: STOP_LABEL, tokens: TOKENS };
    });

    // --- writing -----------------------------------------------------------------------------------------------------------
    const ack = (ctx: Ctx, mode: unknown, current?: SeqRow) => {
      if (mode !== 'individual') return {};
      if (current?.mode === 'individual' && current.legal_ack_at) return {};
      if (ctx.body?.legal_ack !== true) throw bad('Please explicitly confirm “private correspondence” (legal_ack): You confirm that the emails constitute personal one-to-one correspondence and that you accept legal responsibility for them');
      return { legal_ack_by: ctx.user?.id ?? null, legal_ack_at: now() };
    };
    const tzOk = (tz: string) => isValidTz(tz);

    router.post('/api/sequences', 'location', async (ctx) => {
      const b = ctx.body ?? {};
      const mode = b.mode === 'individual' ? 'individual' : 'marketing';
      const row = {
        id: id(),
        location_id: ctx.locationId,
        name: str(b.name, 'Name', { required: true, max: 120 }),
        description: str(b.description, 'Description', { max: 500 }),
        status: 'draft',
        mode,
        ...ack(ctx, mode),
        owner_user_id: ctx.user?.id ?? null,
        steps: asHttp(() => cleanSteps(b.steps ?? [{ type: 'email', delay_days: 0, subject: '', body: '' }], () => id(8))),
        settings: asHttp(() => cleanSettings(b.settings, tzOk, DEFAULT_SETTINGS)),
        created_at: now(),
        updated_at: now(),
      };
      await db.insert('sequences', row);
      return out((await getSequence(app, ctx.locationId, row.id))!);
    });

    router.patch('/api/sequences/:id', 'location', async (ctx) => {
      const s = (await must(ctx));
      const b = ctx.body ?? {};
      const patch: Record<string, any> = { updated_at: now() };
      if (b.name !== undefined) patch.name = str(b.name, 'Name', { required: true, max: 120 });
      if (b.description !== undefined) patch.description = str(b.description, 'Description', { max: 500 });
      if (b.mode !== undefined) {
        patch.mode = b.mode === 'individual' ? 'individual' : 'marketing';
        Object.assign(patch, ack(ctx, patch.mode, s));
      }
      if (b.steps !== undefined) patch.steps = asHttp(() => cleanSteps(b.steps, () => id(8)));
      if (b.settings !== undefined) patch.settings = asHttp(() => cleanSettings(b.settings, tzOk, s.settings));
      if (b.status !== undefined) {
        if (!['draft', 'active', 'paused'].includes(b.status)) throw bad('Status: draft, active or paused');
        if (b.status === 'active') asHttp(() => cleanSteps(patch.steps ?? s.steps, () => id(8)));
        patch.status = b.status;
      }
      await db.update('sequences', s.id, patch, ctx.locationId);
      return out((await getSequence(app, ctx.locationId, s.id))!);
    });

    router.delete('/api/sequences/:id', 'location', async (ctx) => {
      const s = (await must(ctx));
      await db.run('DELETE FROM sequences WHERE id = ? AND location_id = ?', s.id, ctx.locationId);
      return { ok: true };
    });

    // --- enrolling ------------------------------------------------------------------------------------------------------------
    /** The person whose mailbox sends: the caller; keys name a person. */
    const senderOf = async (ctx: Ctx): Promise<string> => {
      const people = new Set((await peopleOf(app, ctx.locationId, '')).map((p) => p.id));
      const wanted = typeof ctx.body?.user_id === 'string' && ctx.body.user_id ? ctx.body.user_id : undefined;
      if (wanted) {
        if (!people.has(wanted)) throw bad('This person is not associated with this sub-account');
        if (wanted !== ctx.user?.id && ctx.user?.role !== 'admin' && !ctx.viaApiKey && !(await canConfigure(app, ctx))) throw new HttpError(403, 'You can only add contacts for yourself');
        return wanted;
      }
      if (ctx.user && !ctx.viaApiKey) return ctx.user.id;
      throw bad('user_id is missing: The person from whose mailbox the message is being sent must be identified using a key');
    };

    router.post('/api/sequences/:id/enroll', 'location', async (ctx) => {
      const s = (await must(ctx));
      const b = ctx.body ?? {};
      const ids = new Set<string>(Array.isArray(b.contact_ids) ? b.contact_ids.map(String).slice(0, 1000) : []);
      // From a list: a tag or a saved smart list (what the person may open, as everywhere).
      if (b.tag || b.smart_list_id) {
        let tags: string[] = b.tag ? [String(b.tag)] : [];
        let exclude: string[] = [];
        let q = '';
        if (b.smart_list_id) {
          const list = (await smartListById(app, ctx.locationId, b.smart_list_id, ctx));
          if (!list) throw notFound('There is no such list');
          const f = list.filter;
          tags = [...tags, ...(Array.isArray(f.tags) ? f.tags : [])];
          exclude = Array.isArray(f.excludeTags) ? f.excludeTags : [];
          q = String(f.q ?? '');
        }
        for (const c of (await findContacts(app, ctx.locationId, { tags, excludeTags: exclude, q, limit: 1000, noTotal: true, who: ctx })).contacts) ids.add(c.id);
      }
      if (!ids.size) throw bad('No contacts specified (contact_ids, tag or smart_list_id)');
      const r = (await enroll(app, s, [...ids], { userId: (await senderOf(ctx)), source: ctx.viaApiKey ? 'API' : String(b.source ?? 'manuell').slice(0, 40), dealId: typeof b.deal_id === 'string' ? b.deal_id : null }));
      return { enrolled: r.enrolled.length, skipped: r.skipped, contact_ids: r.enrolled };
    });

    router.get('/api/sequences/:id/enrollments', 'location', async (ctx) => {
      const s = (await must(ctx));
      const where = ['e.sequence_id = ?'];
      const params: any[] = [s.id];
      const status = ctx.query.get('status');
      if (status && ['active', 'waiting', 'finished', 'stopped'].includes(status)) (where.push('e.status = ?'), params.push(status));
      const access = (await resolve(app, ctx));
      const scope = contactScopeClause(access, 'e.contact_id');
      if (scope) (where.push(scope.sql), params.push(...scope.params));
      return (await db
        .all(
          `SELECT e.id, e.contact_id, e.user_id, e.status, e.stop_reason, e.step_index, e.next_at, e.note, e.enrolled_at, e.finished_at, e.source, c.first_name, c.last_name, c.email, u.name AS user_name
           FROM sequence_enrollments e JOIN contacts c ON c.id = e.contact_id LEFT JOIN users u ON u.id = e.user_id WHERE ${where.join(' AND ')} ORDER BY e.enrolled_at DESC LIMIT ?`,
          ...params,
          clampLimit(ctx.query.get('limit'), 200, 1000),
        ))
        .map((r) => ({ ...maskContactFields(access, r), stop_label: r.stop_reason ? (STOP_LABEL as Record<string, string>)[r.stop_reason] ?? r.stop_reason : '', step_total: s.steps.length }));
    });

    router.post('/api/sequences/:id/preview', 'location', async (ctx) => {
      const s = (await must(ctx));
      const cid = str(ctx.body?.contact_id, 'Contact', { required: true, max: 64 });
      const p = (await previewStep(app, s, String(ctx.body?.step_id ?? ''), cid, ctx.user?.id ?? null, typeof ctx.body?.deal_id === 'string' ? ctx.body.deal_id : null));
      if (!p) throw notFound('Contact or step not found');
      return p;
    });

    /** A contact's sequences (the contact page): running and past. */
    router.get('/api/sequence-enrollments', 'location', async (ctx) => {
      const cid = str(ctx.query.get('contact_id'), 'Contact', { required: true, max: 64 });
      if (!(await getContact(app, ctx.locationId, cid))) throw notFound('Contact not found');
      return (await db
        .all(
          `SELECT e.id, e.sequence_id, e.status, e.stop_reason, e.step_index, e.next_at, e.note, e.enrolled_at, e.finished_at, s.name AS sequence_name, u.name AS user_name,
             (SELECT COUNT(*) FROM sequence_events v WHERE v.enrollment_id = e.id AND v.kind = 'sent') AS sent
           FROM sequence_enrollments e JOIN sequences s ON s.id = e.sequence_id LEFT JOIN users u ON u.id = e.user_id WHERE e.location_id = ? AND e.contact_id = ? ORDER BY e.enrolled_at DESC LIMIT 50`,
          ctx.locationId,
          cid,
        ))
        .map((r) => ({ ...r, stop_label: r.stop_reason ? (STOP_LABEL as Record<string, string>)[r.stop_reason] ?? r.stop_reason : '' }));
    });

    router.post('/api/sequence-enrollments/:id/stop', 'location', async (ctx) => {
      const row = (await db.get('SELECT * FROM sequence_enrollments WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId)) as EnrollRow | undefined;
      if (!row) throw notFound('Recording not found');
      const stopped = (await stopEnrollment(app, { ...row, variants: {} } as EnrollRow, 'manual', ctx.user ? `by ${ctx.user.name}` : ''));
      if (!stopped) throw new HttpError(409, 'This recording has already finished');
      return { ok: true };
    });

    // --- send limits and the person's own view ---------------------------------------------------------------------------------
    router.get('/api/sequence-settings', 'location', async (ctx) => {
      const row = (await db.get<{ daily_limit: number; user_limits: string }>('SELECT daily_limit, user_limits FROM sequence_settings WHERE location_id = ?', ctx.locationId));
      const mb = ctx.user ? (await senderMailbox(app, ctx.locationId, ctx.user.id, false)) : undefined;
      return {
        daily_limit: row?.daily_limit ?? DEFAULT_DAILY_LIMIT,
        user_limits: JSON.parse(row?.user_limits || '{}'),
        max_daily_limit: MAX_DAILY_LIMIT,
        max_steps: MAX_STEPS,
        tokens: TOKENS,
        people: (await peopleOf(app, ctx.locationId, '')).map((p) => ({ id: p.id, name: p.name })),
        my_mailbox: mb ? { connected: true, address: mb.shared_address || mb.address, tracking: !!mb.track_engagement } : { connected: false },
        can_configure: await canConfigure(app, ctx),
      };
    });
    router.put('/api/sequence-settings', 'location', async (ctx) => {
      await mustConfigure(app, ctx);
      const cur = (await db.get<{ daily_limit: number; user_limits: string }>('SELECT daily_limit, user_limits FROM sequence_settings WHERE location_id = ?', ctx.locationId));
      const limit = ctx.body?.daily_limit === undefined ? (cur?.daily_limit ?? DEFAULT_DAILY_LIMIT) : Math.round(num(ctx.body.daily_limit, NaN));
      if (!Number.isFinite(limit) || limit < 0 || limit > MAX_DAILY_LIMIT) throw bad(`Daily limit: 0 to ${MAX_DAILY_LIMIT} emails per person`);
      const people = new Set((await peopleOf(app, ctx.locationId, '')).map((p) => p.id));
      const per: Record<string, number> = cur ? JSON.parse(cur.user_limits || '{}') : {};
      if (ctx.body?.user_limits && typeof ctx.body.user_limits === 'object') {
        for (const [uid, v] of Object.entries<any>(ctx.body.user_limits)) {
          if (!people.has(uid)) throw bad('One of the people is not associated with this sub-account');
          if (v === null || v === '') delete per[uid];
          else {
            const n = Math.round(Number(v));
            if (!Number.isFinite(n) || n < 0 || n > MAX_DAILY_LIMIT) throw bad(`Daily limit: 0 to ${MAX_DAILY_LIMIT} emails per person`);
            per[uid] = n;
          }
        }
      }
      await db.run(
        `INSERT INTO sequence_settings (location_id, daily_limit, user_limits, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(location_id) DO UPDATE SET daily_limit = excluded.daily_limit, user_limits = excluded.user_limits, updated_at = excluded.updated_at`,
        ctx.locationId,
        limit,
        JSON.stringify(per),
        now(),
      );
      return { daily_limit: limit, user_limits: per };
    });

    // --- workflows: "Start sequence" ---------------------------------------------------------------------------------------------------
    registerActions(app, [
      {
        meta: {
          type: 'sequence_enroll',
          label: 'Enrol in sequence',
          category: 'sales',
          icon: 'workflows',
          summary: 'Enrols the contact in a sales sequence (emails from the inbox of the assigned owner).',
          doc: 'Sequence by name or ID. The sender is the person specified under ‘Sender’, otherwise the contact owner, otherwise the sequence creator – they must have a connected mailbox. Contacts without an email address, with ‘Do not disturb’ enabled, or without marketing consent (in marketing mode) are skipped.',
          keywords: 'sequenz sequence sales outreach cadence',
          fields: [
            { key: 'sequence', label: 'Sequence (name or ID)', type: 'text', required: true },
            { key: 'user_id', label: 'Sender (optional)', type: 'user' },
          ],
          sample: { sequence: 'New Customer Follow-up' },
        },
        run: async (run, step) => {
          const ref = String(step.sequence ?? '').trim();
          const row = (await db.get<{ id: string }>('SELECT id FROM sequences WHERE location_id = ? AND (id = ? OR lower(name) = lower(?)) ORDER BY updated_at DESC LIMIT 1', run.location_id, ref, ref));
          const seq = row && (await getSequence(app, run.location_id, row.id));
          if (!seq) throw new Error(ref ? `Sequence “${ref}” not found` : 'No sequence selected');
          const contact = (await getContact(app, run.location_id, run.contact_id));
          const userId = String(step.user_id || contact?.assigned_to || seq.owner_user_id || '') || null;
          const r = (await enroll(app, seq, [run.contact_id], { userId, source: 'Workflow' }));
          return r.enrolled.length ? `Enrolled in “${seq.name}”` : `Not enrolled: ${r.skipped[0]?.reason ?? 'unknown'}`;
        },
      },
    ]);
  },
};
