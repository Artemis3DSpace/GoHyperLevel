import type { App, Module } from '../core/app.js';
import { parseRows } from '../core/db.js';
import { HttpError, notFound } from '../core/http.js';
import { addDaysYmd, isValidTz, zonedToUtc } from '../core/time.js';
import { id as newId, normalizeEmail, normalizePhone, now } from '../core/util.js';
import { sliceTimer } from '../core/perf.js';
import { VISITOR_COOKIE, verifyVisitor } from '../services/attribution.js';
import { addTags, getContact, upsertContact } from '../services/contacts.js';
import { wallClock } from '../services/formatters.js';
import { daysOverdue, overdueBefore } from '../services/invoice-model.js';
import { processRun, startWorkflow, triggerFiltersPass } from '../services/workflow-engine.js';
import { cronFires, diffContact, dueDays, fieldChangeMatches, fromWallMinute, monthDaysForToday, parseCron, wallMinute, yearOf } from '../services/wfx-triggers.js';
import { registerTriggers, type FieldDef, type TriggerMeta } from '../services/wfx-kit.js';

/**
 * Additional workflow triggers: field changed (old → new), birthday, anniversary, schedule (cron in the sub-account's
 * time zone), form abandoned, page visited, payment failed/refunded, subscription ended, appointment no-show/cancelled/
 * rescheduled/starts soon, conversation unanswered, invoice overdue, custom event (API/MCP/workflow) and
 * more events that already existed but were not offered as triggers. Every trigger also accepts the generic filters
 * (`filters`, `filter_expression`) that the engine checks. Docs: docs/workflow-actions.md#triggers.
 */

const SCAN_EVERY_MS = 55_000;

const F = {
  form: { key: 'form_id', label: 'Form', type: 'form', help: 'Blank = any' } as FieldDef,
  calendar: { key: 'calendar_id', label: 'Calendar', type: 'calendar', help: 'Blank = everyone' } as FieldDef,
  product: { key: 'product_id', label: 'Product', type: 'text', help: 'Product ID, blank = any' } as FieldDef,
  time: { key: 'time', label: 'Time', type: 'time', default: '09:00' } as FieldDef,
  tz: { key: 'tz', label: 'Zeitzone', type: 'tz', help: 'Blank = sub-account time zone' } as FieldDef,
};

const contactSample = { id: 'c1', first_name: 'Erika', last_name: 'Muster', email: 'erika@example.com', tags: ['lead'], custom: {} };

export const NEW_TRIGGERS: TriggerMeta[] = [
  { type: 'field.changed', label: 'Field changed (old → new)', category: 'contact', summary: 'A contact field or custom field is assigned a new value.', doc: 'Triggers when a field actually changes – whether in a contact, via a form, import, API or through a workflow. Field empty = any field. Using ‘from’ and ‘to’ allows you to capture a specific transition (e.g. status from ‘open’ to ‘paid’). The old and new values are contained in {{event.old}} and {{event.new}}, whilst the field name is in {{event.field}}. A workflow does not trigger itself through its own changes; chains are limited to four stages.', fields: [{ key: 'field', label: 'Field', type: 'contact_field', help: 'Blank or * = any field; custom fields as custom.<key>' }, { key: 'from', label: 'Old value (optional)', type: 'text' }, { key: 'to', label: 'New value (optional)', type: 'text' }, { key: 'to_empty', label: 'Only if the field is currently empty', type: 'bool' }], sample: { field: 'custom.status', old: 'open', new: 'paid', contact: contactSample }, keywords: 'field changed field changed old new value custom' },
  { type: 'contact.owner_changed', label: 'Owner changed', category: 'contact', summary: 'A contact is assigned a different person in charge (owner).', doc: 'Triggers whenever the ‘Owner’ field is changed, e.g. to send a task or message to the new employee. {{event.old}} and {{event.new}} contain the user IDs.', fields: [], sample: { field: 'assigned_to', old: '', new: 'u1', contact: contactSample }, keywords: 'owner owner responsible assigned person in charge' },
  { type: 'contact.birthday', label: 'Birthday', category: 'time', summary: 'On the contact’s birthday – or X days before or after – at the selected time.', doc: 'Reads ‘Birthday’ in the contact (YYYY-MM-DD or DD.MM.YYYY). Offset: negative = days before the birthday, positive = after. Once a year per contact, in the sub-account’s time zone; 29 February counts as the 28th in other years. {{event.age}} is the age if the year is known. If the server was down at the relevant time, the day is made up – going back up to 3 days, never twice, only for contacts who already existed at that time, and not for days before the workflow was (re)activated; {{event.late_days}} then indicates how many days late.', fields: [{ key: 'offset_days', label: 'Days before (−) / after (+)', type: 'number', default: 0 }, F.time, F.tz], sample: { date: '1990-11-02', age: 36, contact: contactSample }, keywords: 'birthday geburtstag jahrestag' },
  { type: 'contact.anniversary', label: 'Anniversary (customer since …)', category: 'time', summary: 'Every year on the anniversary of a date – by default, ‘Contact since’.', doc: 'Date field: ‘Contact created’ (default), birthday or a custom date field (custom.<key>). At least N years (default 1), so that nothing happens on the day of creation. {{event.years}} specifies the years. A missed day (server down) is made up for up to 3 days back; {{event.late_days}} = days late.', fields: [{ key: 'field', label: 'Date from', type: 'text', default: 'created_at', placeholder: 'created_at  ·  date_of_birth  ·  custom.contract_start' }, { key: 'min_years', label: 'At least years', type: 'number', default: 1 }, { key: 'offset_days', label: 'Days before (−) / after (+)', type: 'number', default: 0 }, F.time, F.tz], sample: { years: 2, date: '2024-11-02', contact: contactSample }, keywords: 'anniversary, jubilee, customer since jahrestag' },
  { type: 'schedule.cron', label: 'Schedule (Cron)', category: 'time', summary: 'Runs according to schedule for all relevant contacts, e.g. on Mondays at 9 am.', doc: 'Five fields: minute, hour, day, month, day of the week, e.g. ‘0 9 * * 1-5’ (9.00 on weekdays), ‘*/30 * * * *’ (every 30 minutes), ‘0 8 1 * *’ (at 8:00 on the first of the month) or abbreviations such as @daily. Calculations are based on the sub-account’s time zone (or the selected one) – daylight saving time is fixed: a time that does not exist due to the changeover is processed immediately afterwards; a duplicate time is processed only once. On start-up, all contacts that match the filters (tags, additional filters) are processed, up to a maximum of the ‘Maximum’ limit (up to 5,000); a contact passes through the workflow only once, unless ‘multiple passes’ is permitted. Any missed runs (due to server downtime) are made up within 10 minutes.', fields: [{ key: 'cron', label: 'Schedule', type: 'text', default: '0 9 * * 1-5', required: true, placeholder: '0 9 * * 1-5' }, F.tz, { key: 'tags', label: 'Only contacts with all tags', type: 'tags' }, { key: 'any_tags', label: 'Only contacts with one of these tags', type: 'tags' }, { key: 'exclude_tags', label: 'Without these tags', type: 'tags' }, { key: 'max', label: 'Maximum number of contacts per run', type: 'number', default: 1000 }], sample: { cron: '0 9 * * 1', scheduled_for: '2026-11-02T08:00:00.000Z' }, keywords: 'cron schedule recurring regular zeitplan' },
  { type: 'form.abandoned', label: 'Form abandoned', category: 'marketing', summary: 'Someone has entered an email address or telephone number into a form but has not submitted it.', doc: 'As soon as this trigger is included in an active workflow, the form will remember the name, email address and telephone number as soon as they are entered (these fields only). If the form is not submitted within the set time, the workflow will start – either for the existing contact or for a new one created with the tag ‘form-aborted’, without triggering any ‘Contact created’ workflows. Data protection: Only use this if your form specifies this in the information text. Stored partial entries are deleted after 3 days.', fields: [F.form, { key: 'minutes', label: 'Aborted after … minutes without submitting', type: 'number', default: 30 }], sample: { formId: 'f1', form: { id: 'f1', name: 'Contact form' }, partial: { email: 'erika@example.com', first_name: 'Erika' } }, keywords: 'abandoned, cancelled, form, abgebrochen' },
  { type: 'page.visited', label: 'Page visited', category: 'marketing', summary: 'A known contact opens a page on your funnels/websites.', doc: 'The contact is identified via the attribution visitor cookie (set only with consent) – i.e. following a previous form submission, appointment or purchase. Filters: funnel, page or part of the path. A maximum of once every 30 minutes per contact and page.', fields: [{ key: 'funnel_id', label: 'Funnel', type: 'text', help: 'Funnel ID, blank = any' }, { key: 'page_id', label: 'Page', type: 'text', help: 'Page ID, blank = any' }, { key: 'path_contains', label: 'Path contains', type: 'text', placeholder: '/pricing' }], sample: { funnelId: 'fn1', pageId: 'p1', page: { name: 'Pricing', path: '/pricing' }, url: '/p/my-funnel/pricing' }, keywords: 'page visit, website visit, website funnel tracking' },
  { type: 'payment.failed', label: 'Payment failed', category: 'payments', summary: 'A payment or subscription renewal via Stripe has failed.', doc: 'Provided by Stripe (the webhook events `checkout.session.async_payment_failed` and `invoice.payment_failed` must be enabled in the Stripe webhook). Ideal for a reminder or update email. {{event.amount_cents}}, {{event.reason}} and – for subscriptions – {{event.attempt}} are available.', fields: [F.product], sample: { amount_cents: 4900, currency: 'EUR', reason: 'card_declined', attempt: 1, productId: 'p1' }, keywords: 'payment failed, Stripe subscription reminder' },
  { type: 'payment.refunded', label: 'Payment refunded', category: 'payments', summary: 'A Stripe payment will be refunded in full or in part.', doc: 'Webhook event: charge.refunded. ‘Full refunds only’ excludes partial refunds. {{event.amount_cents}} is the refunded amount.', fields: [F.product, { key: 'full_only', label: 'Full refunds only', type: 'bool' }], sample: { amount_cents: 4900, currency: 'EUR', full: true, productId: 'p1' }, keywords: 'refund' },
  { type: 'product.subscription_ended', label: 'Subscription cancelled / ended', category: 'payments', summary: 'A Stripe subscription is ending (cancellation or too many failed payments).', doc: 'Webhook event: customer.subscription.deleted. The purchase reference (tag, course access) is already removed at this stage; this is where, for example, a retention email can be sent.', fields: [F.product], sample: { productId: 'p1', subscription: 'sub_123' }, keywords: 'subscription, subscription cancelled, churn' },
  { type: 'appointment.noshow', label: 'Appointment no-show', category: 'sales', summary: 'An appointment is marked as ‘no-show’.', doc: 'Abbreviation for ‘Appointment status changed → did not attend’, with calendar filter. {{appointment.*}} is available.', fields: [F.calendar], sample: { status: 'noshow', calendarId: 'k1', appointment: { id: 'a1', title: 'Discovery call', start_at: '2026-11-02T09:00:00.000Z' } }, keywords: 'noshow no-show did not turn up' },
  { type: 'appointment.cancelled', label: 'Appointment cancelled', category: 'sales', summary: 'An appointment is cancelled (by the contact or by the team).', doc: 'Abbreviation for ‘Appointment status changed → cancelled’, with calendar filter.', fields: [F.calendar], sample: { status: 'cancelled', calendarId: 'k1', appointment: { id: 'a1', title: 'Discovery call' } }, keywords: 'cancelled cancelled cancelled' },
  { type: 'appointment.rescheduled', label: 'Appointment rescheduled', category: 'sales', summary: 'An appointment is rescheduled.', doc: '{{event.previousStart}} is the old start, {{appointment.start_at}} the new one.', fields: [F.calendar], sample: { previousStart: '2026-11-02T09:00:00.000Z', calendarId: 'k1', appointment: { id: 'a1', title: 'Discovery call', start_at: '2026-11-03T09:00:00.000Z' } }, keywords: 'rescheduled verschoben umgebucht' },
  { type: 'appointment.starts_soon', label: 'Appointment starts soon', category: 'sales', summary: 'X minutes before a confirmed appointment – for your own reminders.', doc: 'Runs once per appointment if the start time falls within the set number of minutes (default 60). Complements the built-in appointment reminder, e.g. via SMS or WhatsApp.', fields: [F.calendar, { key: 'minutes_before', label: 'Minutes before the start', type: 'number', default: 60 }], sample: { minutesToStart: 58, calendarId: 'k1', appointment: { id: 'a1', title: 'Discovery call', start_at: '2026-11-02T09:00:00.000Z' } }, keywords: 'reminder appointment coming up soon' },
  { type: 'task.overdue', label: 'Task overdue', category: 'sales', summary: 'A task relating to a contact has not been completed on time.', doc: 'Originates from project planning: once per task and due date, as soon as the deadline has passed and the task remains outstanding (deadlines without a specific time count from the following day); only tasks with a contact trigger the workflow. {{event.task.title}} refers to the task, {{event.projectId}} to the project. Typical use cases: reminding the person responsible or escalating the issue.', fields: [], sample: { task: { id: 't1', title: 'Follow up on a quotation', due_at: '2026-11-02T09:00:00.000Z', assigned_to: 'u1' }, projectId: 'p1' }, keywords: 'task, overdue, deadline, project' },
  { type: 'conversation.unanswered', label: 'Message unanswered', category: 'messages', summary: 'There was no reply to an incoming message for X minutes.', doc: 'Checks whether the most recent message in a conversation is from the contact and whether nobody has replied within the set time (default 60 minutes). Once per message; conversations older than 7 days are no longer flagged. Typical use: remind the team, note ‘we’ll be in touch’.', fields: [{ key: 'minutes', label: 'Unanswered for … minutes', type: 'number', default: 60 }, { key: 'channel', label: 'Channel', type: 'select', options: [['', 'Any'], ['email', 'Email'], ['sms', 'SMS'], ['chat', 'Live chat'], ['whatsapp', 'WhatsApp'], ['telegram', 'Telegram']] }], sample: { minutes: 65, message: { id: 'm1', channel: 'email', subject: 'Question', body: 'Hello, do you have a moment?' }, conversationId: 'cv1' }, keywords: 'unanswered unbeantwortet reaktionszeit sla antwort' },
  { type: 'invoice.overdue', label: 'Invoice overdue', category: 'payments', summary: 'An invoice that has been sent is X days past the payment due date.', doc: 'Once per invoice, if it remains unpaid and the payment term has been exceeded by the set number of days (default 1) – calendar days in the sub-account’s time zone: 1 means from the day after the due date, regardless of the time of day. {{event.invoice.number}} and {{event.invoice.total_cents}} are available – for payment reminders and dunning stages with multiple workflows.', fields: [{ key: 'days_overdue', label: 'Days past due', type: 'number', default: 1 }], sample: { invoice: { id: 'i1', number: 'RE-1001', total_cents: 11900, currency: 'EUR', due_at: '2026-10-20T00:00:00.000Z' }, daysOverdue: 3 }, keywords: 'invoice overdue, reminder, payment reminder, overdue invoice' },
  { type: 'event.custom', label: 'Custom event', category: 'system', summary: 'A custom event from an API, MCP, Zapier/Make or another workflow.', doc: 'Trigger: POST /api/custom-events {name, contact_id|email|phone, data}, MCP tool ghl_emit_event or the ‘Fire custom event’ step. Empty name = any. The data is available at {{event.<field>}}.', fields: [{ key: 'name', label: 'Event name', type: 'text', placeholder: 'order_shipped' }], sample: { name: 'order_shipped', data: { order_number: 'B-4711', total: 129 }, order_number: 'B-4711', total: 129 }, keywords: 'custom event ereignis api webhook mcp' },
  { type: 'invoice.created', label: 'Recurring invoice created', category: 'payments', summary: 'A subscription/recurring invoice is generated automatically.', doc: 'Occurs when a recurring invoice reaches its next due date. {{event.invoice.*}} is available.', fields: [], sample: { recurring: true, invoice: { id: 'i2', number: 'RE-1002', total_cents: 4900 } }, keywords: 'invoice recurring subscription invoice created' },
  { type: 'estimate.accepted', label: 'Quote accepted', category: 'payments', summary: 'A contact accepts a quotation.', doc: 'Created when the contact clicks ‘Accept’ in the quotation link. {{event.invoice.*}} contains the quotation.', fields: [], sample: { invoice: { id: 'a2', number: 'AN-1001', total_cents: 250000 } }, keywords: 'estimate quotation accepted' },
  { type: 'csat.received', label: 'Satisfaction rated (CSAT)', category: 'service', summary: 'A customer rates the support provided in response to a ticket.', doc: '{{event.score}} (1–5) and {{event.comment}}; with an additional filter, e.g. ‘event.score less than 3’ → follow-up task.', fields: [], sample: { score: 2, comment: 'Took too long', ticketId: 't1' }, keywords: 'CSAT satisfaction survey: ticket satisfaction' },
  { type: 'nps.received', label: 'NPS response received', category: 'service', summary: 'A contact completes an NPS survey.', doc: '{{event.score}} (0–10) and {{event.comment}}; separate by promoters and detractors using an additional filter.', fields: [], sample: { score: 9, comment: 'Happy to come back again', campaignId: 'n1' }, keywords: 'NPS (Net Promoter Score) survey' },
  { type: 'ads.lead', label: 'New lead from an ad (Meta Lead Ads)', category: 'marketing', summary: 'A lead from an instant form on Facebook or Instagram has been received as a contact.', doc: 'Appears in the Ad Manager (Marketing → Ads) as soon as a lead has been imported. Filters for form, campaign and platform; empty = all leads. {{event.campaignName}}, {{event.adName}}, {{event.formName}} and the form responses ({{event.answers}}) are included in the event; {{event.created}} indicates whether the contact was new.', fields: [{ key: 'form_id', label: 'Form ID', type: 'text', help: 'Blank = any form' }, { key: 'campaign_id', label: 'Campaign ID', type: 'text', help: 'Blank = any campaign' }, { key: 'platform', label: 'Platform', type: 'select', options: [['', 'All'], ['facebook', 'Facebook'], ['instagram', 'Instagram']] }], sample: { created: true, leadgenId: 'l1', platform: 'facebook', formId: 'f1', formName: 'Consultation', campaignId: 'c1', campaignName: 'Autumn campaign', adId: 'a1', adName: 'Ad A', adsetName: 'Audience 1', organic: false, answers: { Name: 'Erika Muster' }, contact: contactSample }, keywords: 'advert lead meta Facebook Instagram instant form ads' },
  { type: 'course.access_revoked', label: 'Course access revoked', category: 'content', summary: 'Access to a course has ended.', doc: 'Created upon removal (manual, workflow, subscription terminated). Course filter via the additional filters (event.courseId).', fields: [], sample: { courseId: 'k1', course: { id: 'k1', title: 'Onboarding' } }, keywords: 'course kurs zugang entzogen revoked' },
];

/** Event type → trigger filter (besides the generic `filters`). */
const FILTERS: Record<string, (c: Record<string, any>, d: Record<string, any>) => boolean> = {
  'field.changed': (c, d) => fieldChangeMatches(c, d),
  'event.custom': (c, d) => !String(c.name ?? '').trim() || String(c.name).trim().toLowerCase().replace(/[^a-z0-9_.-]+/g, '_') === d.name,
  'page.visited': (c, d) => (!c.funnel_id || c.funnel_id === d.funnelId) && (!c.page_id || c.page_id === d.pageId) && (!c.path_contains || String(d.url ?? d.page?.path ?? '').includes(String(c.path_contains))),
  'payment.failed': (c, d) => !c.product_id || c.product_id === d.productId,
  'payment.refunded': (c, d) => (!c.product_id || c.product_id === d.productId) && (!c.full_only || d.full === true),
  'product.subscription_ended': (c, d) => !c.product_id || c.product_id === d.productId,
  'appointment.noshow': (c, d) => !c.calendar_id || c.calendar_id === d.calendarId,
  'appointment.cancelled': (c, d) => !c.calendar_id || c.calendar_id === d.calendarId,
  'appointment.rescheduled': (c, d) => !c.calendar_id || c.calendar_id === d.calendarId,
};

const flowsOf = async (app: App, type: string): Promise<any[]> => parseRows((await app.db.all(`SELECT * FROM workflows WHERE status = 'active' AND json_extract(trigger, '$.type') = ?`, type)), ['steps', 'trigger', 'settings']);

export const wfxTriggersModule: Module = {
  name: 'wfx-triggers',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE wfx_fired (kind TEXT NOT NULL, key TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (kind, key));
      CREATE INDEX wfx_fired_at ON wfx_fired(at);
      CREATE TABLE wfx_cron (
        workflow_id TEXT PRIMARY KEY REFERENCES workflows(id) ON DELETE CASCADE,
        last_wall INTEGER NOT NULL, pending TEXT, updated_at TEXT NOT NULL
      );
      CREATE TABLE wfx_form_partials (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        form_id TEXT NOT NULL REFERENCES forms(id) ON DELETE CASCADE, key TEXT NOT NULL,
        data TEXT NOT NULL, page TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open',
        started_at TEXT NOT NULL, last_at TEXT NOT NULL, UNIQUE (form_id, key)
      );
      CREATE INDEX wfx_form_partials_open ON wfx_form_partials(status, last_at);
      CREATE INDEX IF NOT EXISTS tasks_open_due ON tasks(done, due_at);
      CREATE INDEX IF NOT EXISTS appointments_status_start ON appointments(status, start_at);
      CREATE INDEX IF NOT EXISTS invoices_status_due ON invoices(status, due_at);
      CREATE INDEX IF NOT EXISTS conversations_loc_last ON conversations(location_id, last_message_at);
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    registerTriggers(app, NEW_TRIGGERS);
    app.services.workflowTriggerFilters = { ...(app.services.workflowTriggerFilters ?? {}), ...FILTERS };
    const clock = () => (app.services.wfxNow ? new Date(Number(app.services.wfxNow())) : new Date());
    const tzOf = async (loc: string, override?: unknown) => (typeof override === 'string' && override && isValidTz(override) ? override : (await app.location(loc))?.timezone || 'Europe/Berlin');

    /** Starts one workflow for one contact (filters, re-entry rules and the run included). */
    const fire = async (wf: any, contactId: string, data: Record<string, unknown>): Promise<boolean> => {
      const type = wf.trigger?.type;
      const e = { locationId: wf.location_id, type, data: { contactId, ...data }, at: now() };
      if (!(await triggerFiltersPass(app, wf.trigger, e))) return false;
      const rid = (await startWorkflow(app, wf, contactId, e.data));
      if (!rid) return false;
      await processRun(app, rid);
      return true;
    };
    /** Remembers that something fired (one run per record); false when it had fired before. */
    const once = async (kind: string, key: string): Promise<boolean> => (await db.run('INSERT OR IGNORE INTO wfx_fired (kind, key, at) VALUES (?, ?, ?)', kind, key, now())).changes > 0;

    // --- events derived from existing ones --------------------------------------------------------
    app.events.on('contact.updated', (e) => {
      const prev = e.data.previous;
      const cur = e.data.contact;
      const contactId = e.data.contactId;
      if (!prev || !cur || !contactId) return;
      const changes = diffContact(prev, cur);
      if (!changes.length) return;
      const carry = { ...(e.data.viaWorkflow ? { viaWorkflow: e.data.viaWorkflow } : {}), wfDepth: Number(e.data.wfDepth ?? 0) };
      for (const ch of changes.slice(0, 25)) {
        app.events.emit(e.locationId, 'field.changed', { contactId, contact: cur, field: ch.field, old: ch.old, new: ch.new, ...carry });
        if (ch.field === 'assigned_to') app.events.emit(e.locationId, 'contact.owner_changed', { contactId, contact: cur, field: ch.field, old: ch.old, new: ch.new, ...carry });
      }
    });
    app.events.on('appointment.status_changed', (e) => {
      const derived = e.data.status === 'noshow' ? 'appointment.noshow' : e.data.status === 'cancelled' ? 'appointment.cancelled' : '';
      if (derived && e.data.contactId) app.events.emit(e.locationId, derived, { ...e.data });
    });

    // --- page visited -----------------------------------------------------------------------------
    const seen = new Map<string, number>();
    app.services.pageVisit = [
      ...(app.services.pageVisit ?? []),
      async (ctx: any, funnel: any, page: any, html: string) => {
        try {
          const vid = verifyVisitor(app.config.secret, ctx.cookies?.[VISITOR_COOKIE]);
          if (!vid) return html;
          const row = (await db.get<{ contact_id: string | null }>('SELECT contact_id FROM attribution_visitors WHERE location_id = ? AND visitor_id = ?', funnel.location_id, vid));
          if (!row?.contact_id) return html;
          const k = `${row.contact_id}:${page.id}`;
          if (Date.now() - (seen.get(k) ?? 0) < 30 * 60_000) return html;
          seen.set(k, Date.now());
          if (seen.size > 5000) seen.clear();
          app.events.emit(funnel.location_id, 'page.visited', { contactId: row.contact_id, funnelId: funnel.id, funnel: { id: funnel.id, name: funnel.name }, pageId: page.id, page: { id: page.id, name: page.name, path: page.path ?? page.slug ?? '' }, url: ctx.url?.pathname ?? '' });
        } catch {
          /* tracking must never break a page */
        }
        return html;
      },
    ];

    // --- form abandoned: partial entries -----------------------------------------------------------
    const partialKey = (data: { email?: string; phone?: string }) => (data.email ? `e:${normalizeEmail(data.email)}` : data.phone ? `p:${normalizePhone(data.phone)}` : '');
    const hits = new Map<string, number[]>();
    // Does an active workflow wait for abandoned entries of this form? The form page (forms.ts) only reports them then.
    const listening = async (locationId: string, formId: string) => (await flowsOf(app, 'form.abandoned')).some((w) => w.location_id === locationId && (!w.trigger.config?.form_id || w.trigger.config.form_id === formId));
    app.services.formAbandonListening = listening;
    router.post('/api/public/forms/:id/partial', 'public', async (ctx) => {
      const list = (hits.get(ctx.ip) ?? []).filter((t) => Date.now() - t < 60_000);
      list.push(Date.now());
      hits.set(ctx.ip, list);
      if (hits.size > 5000) hits.clear();
      if (list.length > 30) throw new HttpError(429, 'Too many requests');
      const form = (await db.get<any>('SELECT id, location_id, name FROM forms WHERE id = ?', ctx.params.id));
      if (!form) throw notFound();
      // Only while a workflow listens: no workflow, nothing is stored.
      if (!(await listening(form.location_id, form.id))) return { ok: true, tracked: false };
      const b = ctx.body ?? {};
      const email = typeof b.email === 'string' ? normalizeEmail(b.email) : '';
      const phone = typeof b.phone === 'string' ? normalizePhone(b.phone) : '';
      const okEmail = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email);
      const okPhone = phone.replace(/\D/g, '').length >= 7 && phone.length <= 20;
      if (!okEmail && !okPhone) return { ok: true, tracked: false };
      const data: Record<string, string> = {};
      if (okEmail) data.email = email;
      if (okPhone) data.phone = phone;
      for (const k of ['first_name', 'last_name', 'name', 'company']) if (typeof b[k] === 'string' && b[k].trim()) data[k] = b[k].trim().slice(0, 120);
      const key = partialKey(data);
      await db.run(
        `INSERT INTO wfx_form_partials (id, location_id, form_id, key, data, page, status, started_at, last_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)
         ON CONFLICT(form_id, key) DO UPDATE SET data = excluded.data, page = excluded.page, last_at = excluded.last_at, status = CASE WHEN wfx_form_partials.status = 'fired' THEN 'fired' ELSE 'open' END`,
        newId(),
        form.location_id,
        form.id,
        key,
        JSON.stringify(data),
        typeof b._page === 'string' ? b._page.slice(0, 300) : '',
        clock().toISOString(),
        clock().toISOString(),
      );
      return { ok: true, tracked: true };
    });
    // A submitted form is not abandoned (matched by the contact's e-mail/phone).
    app.events.on('form.submitted', async (e) => {
      const c = e.data.contactId ? (await getContact(app, e.locationId, e.data.contactId)) : undefined;
      const keys = [c?.email ? `e:${normalizeEmail(c.email)}` : '', c?.phone ? `p:${normalizePhone(c.phone)}` : ''].filter(Boolean);
      for (const k of keys) await db.run(`UPDATE wfx_form_partials SET status = 'submitted' WHERE form_id = ? AND key = ? AND status = 'open'`, e.data.formId, k);
    });

    // --- scheduled scans ----------------------------------------------------------------------------
    const dateScan = async (type: string, at: Date) => {
      for (const wf of (await flowsOf(app, type))) {
        const c = wf.trigger.config ?? {};
        const tz = (await tzOf(wf.location_id, c.tz));
        const time = /^\d{2}:\d{2}$/.test(c.time ?? '') ? c.time : '09:00';
        // today once its time has come, and the days the scanner missed (server off) – see dueDays for the rule
        const seen = (await db.get<{ at: string }>(`SELECT at FROM wfx_fired WHERE kind = 'date-seen' AND key = ?`, wf.id))?.at;
        for (const run of dueDays(at, tz, time, seen, wf.updated_at)) await dateScanDay(type, wf, run.day, run.late);
        await db.run(`INSERT INTO wfx_fired (kind, key, at) VALUES ('date-seen', ?, ?) ON CONFLICT(kind, key) DO UPDATE SET at = excluded.at`, wf.id, at.toISOString());
      }
    };
    /** One day of a birthday/anniversary workflow (`today`: the day it runs for; `late`: days it comes late, 0 = on time). */
    const dateScanDay = async (type: string, wf: any, today: string, late: number) => {
      const c = wf.trigger.config ?? {};
      if (!(await once('date-run', `${wf.id}:${today}`))) return;
      const offset = Math.trunc(Number(c.offset_days) || 0);
      // the day the date itself falls on: today minus the offset (3 days before → the date is 3 days ahead)
      const day = addDaysYmd(today, -offset);
      const mds = monthDaysForToday(day);
      const field = type === 'contact.birthday' ? 'date_of_birth' : String(c.field || 'created_at');
      const key = field.startsWith('custom.') ? field.slice(7) : '';
      if (key ? !/^[\w-]{1,60}$/.test(key) : !['date_of_birth', 'created_at'].includes(field)) return;
      const col = key ? `json_extract(custom, '$.${key}')` : field;
      const isoMd = `substr(${col}, 6, 5)`;
      const deMd = `substr(${col}, 4, 2) || '-' || substr(${col}, 1, 2)`;
      const rows = (await db.all<any>(
        `SELECT id, created_at, ${key ? `${col} AS d` : `${field} AS d`} FROM contacts WHERE location_id = ? AND COALESCE(${col}, '') != '' AND ((${col} LIKE '____-__-__%' AND ${isoMd} IN (${mds.map(() => '?').join(',')})) OR (${col} LIKE '__.__.____' AND ${deMd} IN (${mds.map(() => '?').join(',')}))) LIMIT 5000`,
        wf.location_id,
        ...mds,
        ...mds,
      ));
      // a day caught up late only counts for contacts that existed on it
      const due = late ? zonedToUtc(today, /^\d{2}:\d{2}$/.test(c.time ?? '') ? c.time : '09:00', (await tzOf(wf.location_id, c.tz))).toISOString() : '';
      const pause = sliceTimer(40);
      for (const r of rows) {
        if (late && String(r.created_at) > due) continue;
        const born = yearOf(r.d);
        const years = born ? Number(day.slice(0, 4)) - born : null;
        if (type === 'contact.anniversary' && (years === null || years < Math.max(0, Number(c.min_years ?? 1)))) continue;
        if (type === 'contact.birthday' && years !== null && (years < 0 || years > 130)) continue;
        if (!(await once(`${type}`, `${wf.id}:${r.id}:${day.slice(0, 4)}`))) continue;
        // every year the same contact runs through again
        await fire({ ...wf, settings: { ...wf.settings, allow_reentry: true } }, r.id, { date: String(r.d).slice(0, 10), [type === 'contact.birthday' ? 'age' : 'years']: years, day, ...(late ? { late_days: late } : {}) });
        await pause();
      }
    };

    const unanswered = async (at: Date) => {
      for (const wf of (await flowsOf(app, 'conversation.unanswered'))) {
        const minutes = Math.max(1, Number(wf.trigger.config?.minutes) || 60);
        const ch = String(wf.trigger.config?.channel ?? '');
        const rows = (await db.all<any>(
          `SELECT c.id AS conversation_id, c.contact_id, c.last_message_at, m.id AS message_id, m.channel, m.subject, m.body
           FROM conversations c JOIN messages m ON m.id = (SELECT id FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC, rowid DESC LIMIT 1)
           WHERE c.location_id = ? AND c.last_message_at <= ? AND c.last_message_at > ? AND m.direction = 'in' ${ch ? 'AND m.channel = ?' : ''} ORDER BY c.last_message_at LIMIT 200`,
          wf.location_id,
          new Date(at.getTime() - minutes * 60_000).toISOString(),
          new Date(at.getTime() - 7 * 864e5).toISOString(),
          ...(ch ? [ch] : []),
        ));
        for (const r of rows) {
          if (!(await once('conversation.unanswered', `${wf.id}:${r.message_id}`))) continue;
          await fire(wf, r.contact_id, { conversationId: r.conversation_id, message: { id: r.message_id, channel: r.channel, subject: r.subject, body: r.body }, minutes: Math.round((at.getTime() - Date.parse(r.last_message_at)) / 60_000) });
        }
      }
    };

    const startsSoon = async (at: Date) => {
      for (const wf of (await flowsOf(app, 'appointment.starts_soon'))) {
        const c = wf.trigger.config ?? {};
        const minutes = Math.max(1, Number(c.minutes_before) || 60);
        const rows = (await db.all<any>(`SELECT * FROM appointments WHERE location_id = ? AND status = 'confirmed' AND contact_id IS NOT NULL AND start_at > ? AND start_at <= ? ${c.calendar_id ? 'AND calendar_id = ?' : ''} ORDER BY start_at LIMIT 200`, wf.location_id, at.toISOString(), new Date(at.getTime() + minutes * 60_000).toISOString(), ...(c.calendar_id ? [c.calendar_id] : [])));
        for (const a of rows) {
          if (!(await once('appointment.starts_soon', `${wf.id}:${a.id}:${a.start_at}`))) continue;
          await fire(wf, a.contact_id, { appointment: a, calendarId: a.calendar_id, minutesToStart: Math.round((Date.parse(a.start_at) - at.getTime()) / 60_000) });
        }
      }
    };

    const invoicesOverdue = async (at: Date) => {
      for (const wf of (await flowsOf(app, 'invoice.overdue'))) {
        const days = Math.max(0, Math.floor(Number(wf.trigger.config?.days_overdue ?? 1)) || 0);
        // Days are calendar days of the sub-account: "1 day" is from midnight after the due day, not 24 hours after the due time
        // (an invoice due yesterday 23:00 is 1 day overdue at 08:00). 0 days = as soon as the due time has passed.
        const tz = (await tzOf(wf.location_id));
        const cutoff = days > 0 ? overdueBefore(tz, at, days) : at.toISOString();
        // something must still be open: an invoice settled by payments and a credit note stays "sent" but is not overdue
        const rows = (await db.all<any>(`SELECT * FROM invoices WHERE location_id = ? AND kind = 'invoice' AND status = 'sent' AND total_cents - paid_cents - credited_cents - deducted_cents > 0 AND contact_id IS NOT NULL AND due_at ${days > 0 ? '<' : '<='} ? AND due_at > ? ORDER BY due_at LIMIT 200`, wf.location_id, cutoff, new Date(at.getTime() - 120 * 864e5).toISOString()));
        for (const i of rows) {
          if (!(await once('invoice.overdue', `${wf.id}:${i.id}`))) continue;
          await fire(wf, i.contact_id, { invoice: { ...i, items: undefined }, invoiceId: i.id, daysOverdue: daysOverdue(i.due_at, at, tz) });
        }
      }
    };

    const formsAbandoned = async (at: Date) => {
      await db.run(`DELETE FROM wfx_form_partials WHERE last_at < ?`, new Date(at.getTime() - 3 * 864e5).toISOString());
      for (const wf of (await flowsOf(app, 'form.abandoned'))) {
        const c = wf.trigger.config ?? {};
        const minutes = Math.max(1, Number(c.minutes) || 30);
        const rows = (await db.all<any>(`SELECT * FROM wfx_form_partials WHERE location_id = ? AND status = 'open' AND last_at <= ? ${c.form_id ? 'AND form_id = ?' : ''} ORDER BY last_at LIMIT 100`, wf.location_id, new Date(at.getTime() - minutes * 60_000).toISOString(), ...(c.form_id ? [c.form_id] : [])));
        for (const p of rows) {
          if (!(await once('form.abandoned', `${wf.id}:${p.id}:${p.last_at}`))) continue;
          const data = JSON.parse(p.data);
          const form = (await db.get<any>('SELECT id, name FROM forms WHERE id = ?', p.form_id));
          // an existing contact is found, never changed; a new one is created quietly (no "Kontakt angelegt" workflows) and tagged
          // (public input: a phone number only counts when the visitor gave no e-mail address – services/contacts.ts)
          let contactId = (data.email ? (await db.get<any>('SELECT id FROM contacts WHERE location_id = ? AND email = ?', p.location_id, data.email))?.id : undefined) ?? (data.phone && !data.email ? (await db.get<any>('SELECT id FROM contacts WHERE location_id = ? AND phone = ?', p.location_id, data.phone))?.id : undefined);
          if (!contactId) {
            contactId = (await upsertContact(app, p.location_id, data, { source: `Form cancelled: ${form?.name ?? ''}`, quiet: true, publicInput: true })).contact.id;
            await addTags(app, p.location_id, contactId, ['formular-abgebrochen']);
          }
          await fire(wf, contactId, { formId: p.form_id, form: { id: p.form_id, name: form?.name ?? '' }, partial: data, page: p.page });
          await db.run(`UPDATE wfx_form_partials SET status = 'fired' WHERE id = ?`, p.id);
        }
      }
    };

    // --- cron ---------------------------------------------------------------------------------------
    const cronBatch = async (wf: any, state: { key: string; last: string; count: number; fired_at: string }) => {
      const c = wf.trigger.config ?? {};
      const max = Math.min(5000, Math.max(1, Number(c.max) || 1000));
      const where = ['location_id = ?', 'id > ?'];
      const params: any[] = [wf.location_id, state.last];
      for (const t of Array.isArray(c.tags) ? c.tags : []) (where.push(`EXISTS (SELECT 1 FROM json_each(contacts.tags) WHERE value = ?)`), params.push(String(t)));
      if (Array.isArray(c.any_tags) && c.any_tags.length) (where.push(`EXISTS (SELECT 1 FROM json_each(contacts.tags) WHERE value IN (${c.any_tags.map(() => '?').join(',')}))`), params.push(...c.any_tags.map(String)));
      for (const t of Array.isArray(c.exclude_tags) ? c.exclude_tags : []) (where.push(`NOT EXISTS (SELECT 1 FROM json_each(contacts.tags) WHERE value = ?)`), params.push(String(t)));
      const rows = (await db.all<{ id: string }>(`SELECT id FROM contacts WHERE ${where.join(' AND ')} ORDER BY id LIMIT ?`, ...params, Math.min(25, max - state.count)));
      const pause = sliceTimer(40);
      for (const r of rows) {
        await fire(wf, r.id, { cron: String(c.cron), schedule_key: state.key, scheduled_for: state.fired_at });
        state.last = r.id;
        state.count++;
        await pause();
      }
      return rows.length === 0 || state.count >= max;
    };

    const runCron = async (at: Date) => {
      for (const wf of (await flowsOf(app, 'schedule.cron'))) {
        const c = wf.trigger.config ?? {};
        let cron;
        try {
          cron = parseCron(String(c.cron ?? ''));
        } catch {
          continue;
        }
        const tz = (await tzOf(wf.location_id, c.tz));
        const W = wallMinute(wallClock(at, tz));
        const row = (await db.get<{ last_wall: number; pending: string | null }>('SELECT last_wall, pending FROM wfx_cron WHERE workflow_id = ?', wf.id));
        let pending = row?.pending ? JSON.parse(row.pending) : null;
        if (!row) await db.run('INSERT INTO wfx_cron (workflow_id, last_wall, pending, updated_at) VALUES (?, ?, NULL, ?)', wf.id, W, now());
        else if (W > row.last_wall) {
          const fires = cronFires(cron, Math.max(row.last_wall, W - 10), W);
          if (fires.length && !pending) {
            const m = fromWallMinute(fires[fires.length - 1]);
            const key = `${m.y}-${String(m.mo).padStart(2, '0')}-${String(m.d).padStart(2, '0')}T${String(m.h).padStart(2, '0')}:${String(m.mi).padStart(2, '0')}`;
            pending = { key, last: '', count: 0, fired_at: zonedToUtc(key.slice(0, 10), key.slice(11), tz).toISOString() };
          }
          await db.run('UPDATE wfx_cron SET last_wall = ?, updated_at = ? WHERE workflow_id = ?', W, now(), wf.id);
        }
        if (pending) {
          const done = await cronBatch(wf, pending);
          await db.run('UPDATE wfx_cron SET pending = ?, updated_at = ? WHERE workflow_id = ?', done ? null : JSON.stringify(pending), now(), wf.id);
        }
      }
    };

    let lastScan = 0;
    /** All scheduled triggers once (also what the tests call with a moved clock). */
    const runScans = async (at: Date = clock()) => {
      await runCron(at);
      await dateScan('contact.birthday', at);
      await dateScan('contact.anniversary', at);
      await unanswered(at);
      await startsSoon(at);
      await invoicesOverdue(at);
      await formsAbandoned(at);
      await db.run(`DELETE FROM wfx_fired WHERE at < ? AND kind IN ('date-run')`, new Date(at.getTime() - 3 * 864e5).toISOString());
      // "Already fired" marks are only needed while the scan can still see the record (unanswered: 7 days back, abandoned forms:
      // 3 days, overdue invoices: 120 days, appointments: until they start) – then they would only pile up.
      for (const [kind, days] of [['conversation.unanswered', 10], ['form.abandoned', 7], ['invoice.overdue', 150], ['appointment.starts_soon', 400]] as const) {
        await db.run('DELETE FROM wfx_fired WHERE kind = ? AND at < ?', kind, new Date(at.getTime() - days * 864e5).toISOString());
      }
    };
    app.services.wfxRunScans = runScans;
    app.onTick(async () => {
      // the cron minute is checked on every tick, the rest about once a minute
      if (Date.now() - lastScan >= SCAN_EVERY_MS) {
        lastScan = Date.now();
        await runScans();
      } else await runCron(clock());
    });
  },
};
