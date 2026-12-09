import type { SnapshotData } from './snapshots.js';
import { HQ_MAILS, type HqMailKey } from './hq-template-mails.js';

/**
 * „Software- & SaaS-Firma (HQ)“: the building blocks a small SaaS company runs on – plain data in the snapshot format
 * (services/snapshots.ts) plus a few extras snapshots do not carry (help-center skeleton, dashboard, recurring routines,
 * helpdesk settings). modules/hq-template.ts loads it into a sub-account in one click; docs/company-playbook.md explains
 * how to work with it. Ids here are template-local – applySnapshot gives everything new ids and rewires the references.
 *
 * The company it describes sells HyperLevel Cloud (Solo 49,99 €, Team & Company 99,99 €, Agency 199 € per month;
 * self-hosting is free). Everything is a starting point: workflows arrive as drafts, help articles as drafts.
 */

/** What a template brings beyond a snapshot. Applied through the normal API routes (same checks as a click in the app). */
export interface TemplateExtras {
  /** Partial body for PUT /api/helpdesk/settings. */
  helpdesk?: Record<string, any>;
  /** Help-center categories with draft articles (Markdown). */
  kb?: { name: string; description: string; articles: { title: string; excerpt: string; body: string; tags: string[] }[] }[];
  /** Report dashboards; a filter value `pipeline:<name>` is resolved to the copied pipeline's id. */
  dashboards?: { name: string; range: string; widgets: { title: string; w: number; h: number; config: Record<string, any> }[] }[];
  /** A project with recurring tasks (the founder's routines); `due_in_days` anchors the first date. */
  routines?: { project: string; description: string; tasks: { title: string; description: string; due_in_days: number; recurrence: Record<string, any> }[] };
}

export interface BuiltinTemplate {
  id: string;
  name: string;
  description: string;
  snapshot: SnapshotData;
  extras: TemplateExtras;
}

// --- pipelines -----------------------------------------------------------------------------------------------

const LIFECYCLE = 'p-lifecycle';
/** The lifecycle pipeline's name – the cloud → HQ bridge (modules/cloud-hq-bridge.ts) finds it by this name. */
export const LIFECYCLE_PIPELINE = 'Customers (Cloud)';
export const STAGE = { wait: 's-warteliste', trial: 's-testphase', customer: 's-kunde', churn: 's-gekuendigt' } as const;

const pipelines: SnapshotData['pipelines'] = [
  {
    id: LIFECYCLE,
    name: LIFECYCLE_PIPELINE,
    stages: [
      { id: STAGE.wait, name: 'Waitlist' },
      { id: STAGE.trial, name: 'Trial' },
      { id: STAGE.customer, name: 'Customer' },
      { id: STAGE.churn, name: 'Cancelled / win-back' },
    ],
  },
  {
    id: 'p-partner',
    name: 'Agency partners',
    stages: [
      { id: 'ap-1', name: 'Interested' },
      { id: 'ap-2', name: 'Intro call' },
      { id: 'ap-3', name: 'Pilot customer' },
      { id: 'ap-4', name: 'Active partner' },
      { id: 'ap-5', name: 'Paused' },
    ],
  },
  {
    id: 'p-press',
    name: 'Press & influencers',
    stages: [
      { id: 'pr-1', name: 'Researched' },
      { id: 'pr-2', name: 'Contacted' },
      { id: 'pr-3', name: 'In conversation' },
      { id: 'pr-4', name: 'Published' },
      { id: 'pr-5', name: 'Not interested' },
    ],
  },
];

// --- fields and tags -----------------------------------------------------------------------------------------

/** Plan names only – the prices live in the products (and in the cloud's plan catalogue). */
export const PLANS = ['Solo', 'Team & Company', 'Agency', 'Self-hosted'];
const SOURCES = [
  'Landing page',
  'Waitlist',
  'Referral',
  'Agency partner',
  'Press',
  'Social media',
  'Community',
  'GitHub',
  'Migrated from HighLevel',
  'Cloud sign-up',
  'Other',
];

const custom_fields: SnapshotData['custom_fields'] = [
  { key: 'plan', label: 'Plan', type: 'select', options: PLANS, position: 0 },
  { key: 'mrr', label: 'MRR (£ / month)', type: 'number', options: [], position: 1 },
  { key: 'quelle', label: 'Source', type: 'select', options: SOURCES, position: 2 },
  { key: 'betrieb', label: 'Hosting', type: 'select', options: ['Cloud', 'Self-hosted'], position: 3 },
  { key: 'testphase_ende', label: 'Trial ends on', type: 'date', options: [], position: 4 },
  { key: 'kuendigungsgrund', label: 'Cancellation reason', type: 'text', options: [], position: 5 },
  { key: 'intervall', label: 'Billing', type: 'select', options: ['Monthly', 'Yearly'], position: 6 },
  { key: 'cloud_konto', label: 'Cloud account (ID)', type: 'text', options: [], position: 7 },
];

export const TAG = {
  wait: 'status:warteliste',
  trial: 'status:testphase',
  customer: 'status:kunde',
  churn: 'status:gekuendigt',
  roadmap: 'roadmap:wunsch',
  sla: 'support:sla-verletzt',
} as const;

const tags = [
  ...Object.values(TAG),
  'plan:solo',
  'plan:team',
  'plan:agency',
  'betrieb:cloud',
  'betrieb:selfhosted',
  'quelle:landingpage',
  'quelle:empfehlung',
  'quelle:partner',
  'quelle:presse',
  'newsletter',
  'demo-anfrage',
  'partner:agentur',
  'presse',
];

// --- forms ---------------------------------------------------------------------------------------------------

const F = { waitlist: 'f-warteliste', demo: 'f-demo', support: 'f-support', feature: 'f-feature' } as const;
const field = (id: string, type: string, label: string, name: string, extra: Record<string, any> = {}) => ({ id, type, label, name, required: false, options: [], ...extra });
const first = (id = 'f1') => field(id, 'text', 'First name', 'first_name', { required: true });
const mail = (id = 'f2') => field(id, 'email', 'Email', 'email', { required: true });
const privacy = (id: string) =>
  field(
    id,
    'consent',
    'I have read the privacy notice and agree that my details may be stored to process this request.',
    'consent',
    { required: true },
  );

const forms: SnapshotData['forms'] = [
  {
    id: F.waitlist,
    name: 'Waitlist & newsletter',
    kind: 'form',
    fields: [
      first(),
      mail(),
      field('f3', 'select', 'Which plan are you interested in?', 'custom.plan', { options: PLANS }),
      field('f4', 'hidden', 'Source', 'source'),
      field(
        'f5',
        'consent',
        'Yes, add me to the waitlist and newsletter (about one email a week). Unsubscribe any time.',
        'consent',
        { required: true },
      ),
    ],
    settings: {
      title: 'Join the waitlist',
      submit_text: 'Sign up',
      thank_you: 'Almost done – please confirm your sign-up in the email we just sent.',
      tags: [TAG.wait, 'newsletter'],
      // Double opt-in, always: the welcome sequence only starts after the confirmation (consent.confirmed).
      consent: { marketing: true, field: 'consent', purposes: ['newsletter'], channels: [], doi: 'on' },
    },
  },
  {
    id: F.demo,
    name: 'Demo request',
    kind: 'form',
    fields: [
      first(),
      mail(),
      field('f3', 'text', 'Company', 'company'),
      field('f4', 'select', 'How large is your team?', 'team_groesse', {
        options: ['Just me', '2–5', '6–20', 'More than 20', 'Agency with clients'],
      }),
      field('f5', 'textarea', 'What would you like to see in the demo?', 'wunsch'),
      privacy('f6'),
    ],
    settings: {
      title: 'Request a demo',
      submit_text: 'Request demo',
      thank_you: 'Thanks! We will reply within one working day with suggested times.',
      tags: ['demo-anfrage'],
    },
  },
  {
    id: F.support,
    name: 'Support',
    kind: 'form',
    fields: [
      first(),
      mail(),
      field('f3', 'select', 'What is this about?', 'kategorie', {
        options: ['Technical', 'Billing & plan', 'Migration', 'Self-hosting', 'Privacy'],
      }),
      field('f4', 'text', 'Subject', 'betreff', { required: true }),
      field('f5', 'textarea', 'Describe your request', 'anliegen', { required: true }),
      privacy('f6'),
    ],
    // Every submission becomes a ticket (modules/tickets.ts) – with SLA, auto-reply and the SLA workflows below.
    settings: {
      title: 'Support',
      submit_text: 'Submit',
      thank_you: 'Thanks – your ticket is open. You will get a confirmation email shortly.',
      create_ticket: true,
      ticket_priority: 'normal',
      ticket_category: 'Technical',
    },
  },
  {
    id: F.feature,
    name: 'Feature request',
    kind: 'form',
    fields: [
      first(),
      mail(),
      field('f3', 'text', 'What would you like?', 'wunsch', { required: true }),
      field('f4', 'textarea', 'Which problem would that solve for you?', 'problem'),
      field('f5', 'radio', 'How important is it?', 'wichtigkeit', {
        options: ['Nice to have', 'Important', 'I cannot switch without it'],
      }),
      privacy('f6'),
    ],
    settings: {
      title: 'Feature request',
      submit_text: 'Send request',
      thank_you: 'Thanks! Your request will appear on our roadmap list.',
    },
  },
];

// --- workflows -----------------------------------------------------------------------------------------------

let n = 0;
const sid = () => `s${++n}`;
const send = (key: HqMailKey) => ({ id: sid(), type: 'send_email', subject: HQ_MAILS[key].subject, body: HQ_MAILS[key].body, isHtml: false });
const wait = (days: number) => ({ id: sid(), type: 'wait', amount: days, unit: 'days' });
const addTag = (...t: string[]) => ({ id: sid(), type: 'add_tag', tags: t });
const removeTag = (...t: string[]) => ({ id: sid(), type: 'remove_tag', tags: t });
const stage = (stage_id: string) => ({ id: sid(), type: 'move_opportunity', pipeline_id: LIFECYCLE, stage_id, create_if_missing: true });
const task = (title: string, description: string, due_in_days = 0) => ({ id: sid(), type: 'create_task', title, description, due_in_days });
const notify = (subject: string, body: string) => ({ id: sid(), type: 'notify', subject, body });
/** Leaves the sequence once the person is a customer (goal step). */
const untilCustomer = () => ({ id: sid(), type: 'goal', conditions: [{ field: 'tag', op: 'has', value: TAG.customer }], match: 'all' });
const flow = (id: string, name: string, trigger: Record<string, any>, steps: any[]) => ({ id, name, status: 'active', trigger, steps, settings: {} });

const workflows: SnapshotData['workflows'] = [
  flow('w-waitlist', 'Waitlist: double opt-in confirmed → welcome series', { type: 'consent.confirmed', config: { channel: 'email', purpose: 'newsletter', filters: [{ field: 'tag', op: 'has', value: TAG.wait }] } }, [stage(STAGE.wait), send('waitlistWelcome'), wait(3), send('waitlistWhy')]),
  flow('w-trial', 'Trial: onboarding (day 0/1/3/7/12) with check-in', { type: 'contact.tag_added', config: { tag: TAG.trial } }, [
    removeTag(TAG.wait),
    stage(STAGE.trial),
    send('trialDay0'),
    wait(1),
    untilCustomer(),
    send('trialDay1'),
    wait(2),
    untilCustomer(),
    send('trialDay3'),
    wait(4),
    untilCustomer(),
    send('trialDay7'),
    task('Check-in call: {{contact.first_name}} {{contact.last_name}}', 'Halfway through the trial. 15 minutes: what works, what is missing, does the plan fit? Note the outcome on the contact.', 1),
    wait(5),
    untilCustomer(),
    send('trialDay12'),
  ]),
  flow('w-trial-end', 'Trial ending (3 days before) → offer', { type: 'date.reached', config: { field: 'custom.testphase_ende', offset_days: -3, yearly: false, time: '09:00' } }, [
    untilCustomer(),
    send('trialOffer'),
    task('Trial ending: follow up {{contact.first_name}}', 'Did the offer fit? Call with questions, otherwise set status (Customer or Cancelled).', 2),
  ]),
  flow('w-customer', 'Became a customer → tidy pipeline & tags', { type: 'contact.tag_added', config: { tag: TAG.customer } }, [removeTag(TAG.trial, TAG.wait, TAG.churn), stage(STAGE.customer), notify('New customer: {{contact.first_name}} {{contact.last_name}}', 'Plan: {{contact.custom.plan|unknown}} – MRR: {{contact.custom.mrr|?}}')]),
  flow('w-churn', 'Cancellation → thanks, ask reason, win-back after 45 days', { type: 'contact.tag_added', config: { tag: TAG.churn } }, [
    removeTag(TAG.customer),
    stage(STAGE.churn),
    send('churnSorry'),
    task('Record cancellation reason: {{contact.first_name}} {{contact.last_name}}', 'Write the reason into the “Cancellation reason” field – it counts in the monthly review.', 3),
    wait(45),
    { id: sid(), type: 'goal', conditions: [{ field: 'tag', op: 'has', value: TAG.customer }], match: 'all' },
    send('winback'),
  ]),
  flow('w-sla-warning', 'Support: SLA at risk → notify team', { type: 'sla.warning', config: {} }, [
    notify('SLA at risk: {{event.ticket.subject|Ticket}}', 'A ticket is approaching its deadline. Please reply now or reassign.'),
    task('SLA at risk: {{event.ticket.subject|Ticket}}', 'Reply to the customer (even a short update counts) or reassign the ticket.', 0),
  ]),
  flow('w-sla-breached', 'Support: SLA breached → flag & escalate', { type: 'sla.breached', config: {} }, [addTag(TAG.sla), notify('SLA breached: {{event.ticket.subject|Ticket}}', 'The deadline was missed. Apologise briefly to the customer and discuss the reason in the weekly round.')]),
  flow('w-feature', 'Feature request → roadmap tag & thanks', { type: 'form.submitted', config: { form_id: F.feature } }, [addTag(TAG.roadmap), send('featureThanks'), notify('New feature request from {{contact.first_name}}', 'See form submissions “Feature request”. Review in Friday’s roadmap round.')]),
  flow('w-demo', 'Demo request → task for suggested times', { type: 'form.submitted', config: { form_id: F.demo } }, [task('Book demo: {{contact.first_name}} ({{contact.company|no company}})', 'Send two suggested times within one working day.', 1)]),
];

// --- templates, products, community ----------------------------------------------------------------------------

const templates: SnapshotData['templates'] = Object.values(HQ_MAILS).map((m) => ({ name: m.name, channel: 'email', subject: m.subject, body: m.body, is_html: 0 }));

const products: SnapshotData['products'] = [
  { id: 'pr-solo', name: 'HyperLevel Cloud – Solo', description: 'For sole traders: one login, every area.', price_cents: 4999, currency: 'EUR', tax_rate: 19, recurring: 'month' },
  { id: 'pr-team', name: 'HyperLevel Cloud – Team & Company', description: 'For teams and small companies.', price_cents: 9999, currency: 'EUR', tax_rate: 19, recurring: 'month' },
  { id: 'pr-agency', name: 'HyperLevel Cloud – Agency', description: 'For agencies with client sub-accounts.', price_cents: 19900, currency: 'EUR', tax_rate: 19, recurring: 'month' },
];

const community_groups = [
  {
    id: 'cg-hq',
    name: 'HyperLevel Community',
    slug: 'community',
    description: 'Exchange for customers, self-hosters and agency partners: questions, tips, templates and requests.',
    status: 'active',
    position: 0,
    access: { mode: 'join' },
    settings: {},
    channels: [
      { name: 'Announcements', emoji: '📣', admin_only: 1, position: 0 },
      { name: 'Welcome & introductions', emoji: '👋', position: 1 },
      { name: 'Questions & help', emoji: '❓', category: 'Help', position: 2 },
      { name: 'Self-hosting', emoji: '🖥️', category: 'Help', position: 3 },
      { name: 'Migrating from HighLevel', emoji: '🚚', category: 'Help', position: 4 },
      { name: 'Templates & automations', emoji: '🧩', category: 'Exchange', position: 5 },
      { name: 'Feature requests', emoji: '💡', category: 'Exchange', position: 6 },
      { name: 'Agency partners', emoji: '🤝', category: 'Exchange', position: 7 },
    ],
  },
];

// --- extras --------------------------------------------------------------------------------------------------

const article = (title: string, excerpt: string, body: string, tags: string[] = []) => ({ title, excerpt, body, tags });

const kb: TemplateExtras['kb'] = [
  {
    name: 'Cloud or self-host',
    description: 'What the difference is and what fits you.',
    articles: [
      article(
        'Cloud or self-hosting – which fits me?',
        'HyperLevel is available hosted (Cloud) or self-operated. Features match; the effort does not.',
        `## In short\n\n- **Cloud:** We run servers, updates, backups and deliverability. You pay monthly.\n- **Self-hosting:** You run HyperLevel on your own server. The software is open source (AGPL) and free – servers, maintenance and backups are yours.\n\n## When Cloud?\n\nWhen you want to focus on the business, not servers.\n\n## When self-host?\n\nWhen you have server experience or data must stay on your own premises.\n\n## Switching\n\nYou can switch any time – data export takes everything with you.`,
        ['cloud', 'self-hosting'],
      ),
    ],
  },
  {
    name: 'Pricing & plans',
    description: 'Plans, trial, cancellation.',
    articles: [
      article(
        'What does HyperLevel cost?',
        'Solo €49.99, Team & Company €99.99, Agency €199 per month. Self-hosting is free.',
        `| Plan | Price per month | For whom |\n| --- | --- | --- |\n| Solo | €49.99 | Sole traders |\n| Team & Company | €99.99 | Teams and small companies |\n| Agency | €199 | Agencies with client sub-accounts |\n| Self-hosted | €0 | Anyone who self-hosts |\n\nBefore publishing, check: net or gross, annual discount, notice period – as on your pricing page.\n\n## Trial\n\n14 days free, no credit card. Then you decide.`,
        ['pricing'],
      ),
    ],
  },
  {
    name: 'Migration',
    description: 'Switch from HighLevel, HubSpot and other tools.',
    articles: [
      article(
        'Migrating from HighLevel',
        'Bring over contacts, pipelines, appointments and more with preview – and what to check afterwards.',
        `## How it works\n\n1. In HyperLevel open **Migration** and choose HighLevel.\n2. Enter the HighLevel sub-account API key.\n3. Review the preview, check mapping, start the migration. A migration can be undone.\n\n## Check afterwards\n\n- Workflows: they arrive as drafts and only go live after you test them.\n- Reconnect domains and email sending.\n- Consents: what was not provable in HighLevel is not provable here either.\n\nNeed help migrating? Write via the support form.`,
        ['migration', 'highlevel'],
      ),
    ],
  },
  {
    name: 'Privacy',
    description: 'GDPR, DPA and where your data lives.',
    articles: [
      article(
        'GDPR & data processing agreement (DPA)',
        'Where data lives, how you get a DPA, and what HyperLevel logs for you.',
        `## Where is my data?\n\nCloud: on EU servers (enter the concrete provider and region here). Self-hosting: wherever you operate.\n\n## DPA\n\nFor Cloud we enter a data processing agreement with you. You receive it on signup or on request via the support form.\n\n## What the app includes\n\nDouble opt-in with proof, consent log, per-contact export and deletion, retention periods, change audit trail.\n\n*Note: this article is not legal advice.*`,
        ['gdpr', 'dpa'],
      ),
    ],
  },
];

const PIPE = `pipeline:${pipelines[0].name}`;
const kpi = (title: string, query: Record<string, any>, fixed = false) => ({ title, w: 3, h: 2, config: { viz: 'kpi', query: { compare: !fixed, ...query }, ...(fixed ? { fixed_range: true } : {}) } });
const chart = (title: string, viz: string, query: Record<string, any>, fixed = false, w = 6) => ({ title, w, h: 4, config: { viz, query, ...(fixed ? { fixed_range: true } : {}) } });

const dashboards: TemplateExtras['dashboards'] = [
  {
    name: 'CEO cockpit (SaaS)',
    range: 'last_30_days',
    widgets: [
      kpi('MRR', { source: 'subscriptions', measures: ['calc:mrr'], range: 'all' }, true),
      kpi('ARR', { source: 'subscriptions', measures: ['calc:arr'], range: 'all' }, true),
      kpi('Active subscriptions', { source: 'subscriptions', measures: ['calc:active_count'], range: 'all' }, true),
      kpi('Active trials', { source: 'contacts', measures: ['count'], filters: [{ field: 'tags', op: 'has', value: TAG.trial }], range: 'all' }, true),
      kpi('Lead → customer', { source: 'contacts', measures: ['calc:customer_rate'] }),
      kpi('New leads', { source: 'contacts', measures: ['count'] }),
      kpi('Cancellations', { source: 'opportunities', measures: ['count'], filters: [{ field: 'pipeline', op: 'eq', value: PIPE }, { field: 'stage', op: 'eq', value: STAGE.churn }], date_field: 'stage_changed_at' }),
      kpi('Support SLA rate', { source: 'tickets', measures: ['calc:sla_rate'] }),
      chart('Customer lifecycle', 'funnel', { source: 'opportunities', measures: ['count'], group_by: ['stage'], filters: [{ field: 'pipeline', op: 'eq', value: PIPE }], range: 'all' }, true),
      chart('Leads by source', 'hbar', { source: 'contacts', measures: ['count'], group_by: ['source'], limit: 10 }),
      chart('MRR by interval', 'donut', { source: 'subscriptions', measures: ['calc:mrr'], group_by: ['interval'], range: 'all' }, true),
      chart('Support: first reply and resolution', 'table', { source: 'tickets', measures: ['count', 'calc:avg_first_response', 'calc:avg_resolution', 'calc:sla_rate'], group_by: ['category'] }),
    ],
  },
];

const weekly = (weekday: number) => ({ freq: 'weekly', interval: 1, weekdays: [weekday], mode: 'due', end: { type: 'never' } });
const routines: TemplateExtras['routines'] = {
  project: 'CEO-Routinen',
  description: 'Die wiederkehrenden Aufgaben aus docs/company-playbook.md – täglich, wöchentlich, monatlich, quartalsweise, jährlich.',
  tasks: [
    { title: 'Morgenrunde (15 Min.): Posteingang, Tickets mit SLA, Aufgaben, Testphasen', description: 'Reihenfolge: SLA-gefährdete Tickets → neue Nachrichten → heute fällige Aufgaben → Testphasen, die heute Tag 3/7/12 haben.', due_in_days: 1, recurrence: { freq: 'daily', interval: 1, mode: 'due', end: { type: 'never' } } },
    { title: 'Wochen-Review (30 Min.) mit dem CEO-Cockpit', description: 'MRR, Testphasen, Lead → Kunde, Kündigungen, SLA-Quote. Drei Entscheidungen für die Woche notieren.', due_in_days: 1, recurrence: weekly(1) },
    { title: 'Roadmap-Runde: Feature-Wünsche sichten', description: 'Kontakte mit Tag roadmap:wunsch und die Einsendungen „Feature-Wunsch“ durchgehen, Top 3 festhalten, Antworten schicken.', due_in_days: 4, recurrence: weekly(5) },
    { title: 'Monatsabschluss: Rechnungen, Mahnungen, DATEV-Export, Kennzahlen', description: 'Offene Rechnungen und Mahnstufen prüfen, Belege vollständig, Export an die Steuerberatung, Monatszahlen ins Wiki.', due_in_days: 3, recurrence: { freq: 'monthly', interval: 1, day_of_month: 3, mode: 'due', end: { type: 'never' } } },
    { title: 'Quartals-Review: Preise, Kanäle, Ziele, Rechte', description: 'Gewinnrechner mit echten Zahlen aktualisieren, Kanäle nach Kosten je Kunde bewerten, Ziele fürs nächste Quartal, Team-Rechte und API-Schlüssel prüfen.', due_in_days: 30, recurrence: { freq: 'monthly', interval: 3, mode: 'due', end: { type: 'never' } } },
    { title: 'Jahres-Check: Jahresabschluss, AVV, Aufbewahrung, Versicherungen', description: 'Unterlagen an die Steuerberatung, Auftragsverarbeitungsverträge und Löschfristen prüfen, Datenschutz-Dokumentation aktualisieren.', due_in_days: 60, recurrence: { freq: 'yearly', interval: 1, mode: 'due', end: { type: 'never' } } },
  ],
};

const helpdesk: TemplateExtras['helpdesk'] = {
  categories: ['Technical', 'Billing & plan', 'Migration', 'Self-Hosting', 'Privacy', 'Feature request'],
  auto_reply: { enabled: true, subject: `${HQ_MAILS.supportReceived.subject} [Ticket #{{ticket.number}}]`, body: HQ_MAILS.supportReceived.body },
  help_center: { title: 'Help centre', intro: 'How can we help? Answers on Cloud, self-hosting, pricing, migration and privacy.' },
};

export const HQ_TEMPLATE: BuiltinTemplate = {
  id: 'saas-hq',
  name: 'Software- & SaaS-Firma (HQ)',
  description:
    'Für eine kleine Software-Firma, die sich selbst mit der App führt: Kunden-Pipeline (Warteliste → Testphase → Kunde → Gekündigt), Agentur-Partner und Presse, Formulare mit Double-Opt-in, Onboarding- und Rückgewinnungs-Workflows, Support mit SLA und Hilfe-Center, Community, CEO-Cockpit und wiederkehrende Routinen.',
  snapshot: { version: 1, custom_fields, tags, pipelines, calendars: [], forms, funnels: [], workflows, templates, products, community_groups },
  extras: { helpdesk, kb, dashboards, routines },
};
