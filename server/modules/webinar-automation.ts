import type { Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { registerActions, registerTriggers, type ActionDef, type FieldDef, type TriggerMeta } from '../services/wfx-kit.js';
import { registerContact } from '../services/webinar-register.js';
import { attributePurchase } from '../services/webinar-track.js';
import { getWebinar, linksOf, whenText, webinarTz } from '../services/webinar-store.js';

/**
 * Webinars in the automations: six triggers, the action "Register contact for webinar", forms that register their senders,
 * the link between a purchase and the webinar that led to it, and the background job (reminders, end-of-session booking).
 * The events themselves are emitted where things happen (services/webinar-register.ts, webinar-track.ts) with the data
 * `contactId`, `webinarId`, `webinar {id, title, slug}`, `registrationId`, `session {start, end, kind}`, `join_url`,
 * `replay_url` – plus `percent` / `watched_s` / `left_at` (watched_percent), `offer` (cta_clicked), `offset_s` (attended).
 */

const WEBINAR: FieldDef = { key: 'webinar_id', label: 'Webinar', type: 'webinar', help: 'Blank = every webinar' };

const sample = {
  webinarId: 'w1',
  webinar: { id: 'w1', title: 'Monre Customers with automatisierten Webinarsn', slug: 'mehr-kunden' },
  registrationId: 'r1',
  session: { start: '2026-11-05T18:00:00.000Z', end: '2026-11-05T19:00:00.000Z', kind: 'fixed' },
  join_url: 'https://example.com/w/mehr-kunden/watch?t=r1.signatur',
  replay_url: 'https://example.com/w/mehr-kunden/replay?t=r1.signatur',
};

export const WEBINAR_TRIGGERS: TriggerMeta[] = [
  { type: 'webinar.registered', label: 'Registered for the webinar', category: 'marketing', summary: 'Someone registers for a webinar (registration page, form, workflow or Team).', doc: 'Runs every time a new registration is made – once per contact and event. {{event.webinar.title}}, {{event.session.start}}, {{event.join_url}} (personal link to the room) and {{event.replay_url}} are available. The webinar itself sends out the confirmation with the calendar event and the reminders (under the ‘Reminders’ tab); here, you can, for example, set a tag, create a task or start a welcome workflow.', fields: [WEBINAR], sample, keywords: 'webinar registration, registered date' },
  { type: 'webinar.attended', label: 'Featured in the webinar', category: 'marketing', summary: 'A registered participant enters the room whilst the webinar is in progress.', doc: 'Only counts once the video is playing – anyone still in the waiting room is not yet considered to have ‘joined’. Once per registration. {{event.offset_s}} indicates the second at which the person joined the video (latecomers start in the middle).', fields: [WEBINAR], sample: { ...sample, offset_s: 0 }, keywords: 'webinar teilgenommen erschienen anwesend' },
  { type: 'webinar.missed', label: 'Webinar verpasst', category: 'marketing', summary: 'One of the people who had registered was not in the room at the time of the appointment.', doc: 'Runs shortly after the end of the session (around 5 minutes later), once per registration. {{event.replay_url}} links directly to the recording – ideal for an email saying ‘You missed it, here’s the recording’.', fields: [WEBINAR], sample, keywords: 'webinar – don’t miss it – not yet published – recording' },
  { type: 'webinar.watched_percent', label: 'Webinar angesehen (Anteil)', category: 'marketing', summary: 'After the appointment: the percentage of people who saw it – using a minimum value as a filter.', doc: 'Runs shortly after the end of the session for everyone who was in the room. {{event.percent}} is the percentage of the video’s duration (0–100), {{event.watched_s}} is the number of seconds watched, and {{event.left_at}} is the time at which the participant left. Filter by ‘At least … %’: one workflow from 50% for those interested, another from 90% for the offer.', fields: [WEBINAR, { key: 'min_percent', label: 'At least … per cent have watched it', type: 'number', default: 50, help: '0 = everyone who was in the room' }], sample: { ...sample, percent: 72, watched_s: 2592, left_at: '2026-11-05T18:43:12.000Z' }, keywords: 'webinar prozent angesehen sehdauer watch' },
  { type: 'webinar.cta_clicked', label: 'Clicked on the offer during the webinar', category: 'marketing', summary: 'Someone clicks the ‘Offer’ button in the webinar room.', doc: 'Once per registration on the first click (each click is counted in the analysis). {{event.offer.title}} and {{event.offer.url}} specify the offer. Any subsequent purchase is attributed to the webinar if the destination is a product.', fields: [WEBINAR], sample: { ...sample, offer: { title: 'Now with a 20% webinar discount', url: 'https://example.com/buy/kurs' } }, keywords: 'webinar offer CTA button click' },
  { type: 'webinar.replay_watched', label: 'Webinar-Aufzeichnung angesehen', category: 'marketing', summary: 'Someone is playing back the recording.', doc: 'Once per registration, as soon as the recording actually begins. {{event.percent}} is the point in the video where the person was when the first signal was triggered.', fields: [WEBINAR], sample: { ...sample, percent: 0 }, keywords: 'webinar replay aufzeichnung angesehen' },
];

type Filter = (c: Record<string, any>, d: Record<string, any>) => boolean;
const same: Filter = (c, d) => !c.webinar_id || c.webinar_id === d.webinarId;

export const webinarAutomationModule: Module = {
  name: 'webinar-automation',
  register(app) {
    const { db } = app;
    registerTriggers(app, WEBINAR_TRIGGERS);
    app.services.workflowTriggerFilters = {
      ...(app.services.workflowTriggerFilters ?? {}),
      'webinar.registered': same,
      'webinar.attended': same,
      'webinar.missed': same,
      'webinar.cta_clicked': same,
      'webinar.replay_watched': same,
      'webinar.watched_percent': ((c, d) => same(c, d) && Number(d.percent ?? 0) >= Number(c.min_percent ?? 0)) as Filter,
    };

    const register: ActionDef = {
      meta: {
        type: 'webinar_register',
        label: 'Register for the webinar',
        category: 'content',
        icon: 'webinar',
        summary: 'Register the contact for the next available webinar slot – with confirmation and reminders.',
        doc: 'The contact needs an email address. They will receive a confirmation email containing a calendar event and a personalised link, as well as reminders – depending on the webinar settings. ‘Start now’ creates a separate booking for the contact with immediate effect (only if the webinar offers this option). If the contact was already registered for this session, the booking will not be duplicated. Afterwards, {{var.webinar_join_url}} and {{var.webinar_session}} will be available.',
        fields: [
          { ...WEBINAR, help: 'Published webinars only', required: true },
          { key: 'session', label: 'Date', type: 'select', options: [['next', 'Next available slot'], ['ondemand', 'Start straight away (set your own start date from now)']], default: 'next' },
          { key: 'silent', label: 'Do not send a confirmation email', type: 'bool' },
        ],
        provides: ['var.webinar_join_url', 'var.webinar_session'],
        keywords: 'sign up for a webinar register book a date invite',
        needs: 'A published webinar (Marketing → Webinars)',
        sample: { webinar_id: '', session: 'next' },
      },
      run: async (run, step) => {
        const id = String(step.webinar_id ?? '').trim();
        if (!id) throw new Error('Please choose a webinar');
        const w = (await getWebinar(app, { id }, run.location_id));
        if (!w) throw new Error('The webinar does not exist in this sub-account');
        try {
          const r = (await registerContact(app, w, { contact_id: run.contact_id, session: step.session === 'ondemand' ? 'ondemand' : '', source: 'workflow', silent: step.silent === true || step.silent === 'true' }));
          await app.services.audit?.({ action: 'webinars.registrations.create', actor: 'Workflow', locationId: run.location_id, entityId: r.registration.id, summary: `${w.title}: ${r.contact.email}` });
          const join = linksOf(app, w, r.registration.id).join_url;
          return { result: `${r.created ? 'Angemeldet' : 'Already logged in'}: „${w.title}“, ${whenText(r.session.start, (await webinarTz(app, w)))}`, vars: { webinar_join_url: join, webinar_session: r.session.start } };
        } catch (e) {
          // A full or missing session is a message for the run log, not a crash.
          if (e instanceof HttpError) throw new Error(e.message);
          throw e;
        }
      },
    };
    registerActions(app, [register]);

    // Forms that register their senders (Anmeldung → „Formulare, die anmelden“): the next free session.
    app.events.on('form.submitted', async (e) => {
      const formId = e.data.formId;
      const contactId = e.data.contactId;
      if (!formId || !contactId) return;
      const list = (await db.all<{ id: string }>(
        `SELECT id FROM webinars WHERE location_id = ? AND status = 'published' AND EXISTS (SELECT 1 FROM json_each(json_extract(settings, '$.registration.form_ids')) WHERE value = ?)`,
        e.locationId,
        formId,
      ));
      for (const row of list) {
        const w = (await getWebinar(app, { id: row.id }, e.locationId));
        if (!w) continue;
        try {
          await registerContact(app, w, { contact_id: contactId, source: 'form', consent: true });
        } catch (err) {
          console.warn(`[webinar] form ${formId} → ${w.slug}:`, (err as Error).message);
        }
      }
    });

    // A purchase of the offer's product by somebody who clicked the offer belongs to the webinar.
    app.events.on('product.purchased', async (e) => {
      await attributePurchase(app, e.locationId, { contactId: e.data.contactId, productId: e.data.productId, amount_cents: e.data.amount_cents });
    });

    // Reminders and the end-of-session bookkeeping; uploads without a row are swept once a day.
    let swept = 0;
    app.onTick(async () => {
      await app.services.webinars.tick();
      if (Date.now() - swept > 86_400_000) {
        swept = Date.now();
        await app.services.webinars.sweep();
      }
    });
  },
};
