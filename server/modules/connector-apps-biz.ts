import { createHash } from 'node:crypto';
import type { App, Module } from '../core/app.js';
import { normalizePhone, sha256 } from '../core/util.js';
import { appCall, appMeta, basic, MAP_FIELD, NANGO_FIELD, saveResult, setVars, usesNango, whenOf, WHEN_FIELDS, type AppSpec } from '../services/app-kit.js';
import { connectorFetch, readJson, registerConnector, type ConnectorConfig } from '../services/connectors.js';
import { parseNumber } from '../services/formatters.js';
import { stripeRequest, StripeError } from '../services/stripe.js';
import { registerActionMeta, requireText, rowsOf, text, tzOf, type ActionMeta, type FieldDef } from '../services/wfx-kit.js';

/**
 * Native app steps without Composio, part 2 – business tools: HubSpot (create/update contact), Mailchimp and Brevo (add to list),
 * Shopify (create discount code, get order), WooCommerce (get order), Stripe (create customer / payment link, with the
 * sub-account's own Stripe key), Calendly (cancel meeting), Typeform (fetch a response) and Zoom (create meeting).
 * Credentials: Apps → Direct connections (API key/token) or a Nango integration for OAuth. Docs: docs/workflow-actions.md#apps.
 */

const needToken = (cfg: ConnectorConfig, what: string) => {
  if (!usesNango(cfg) && !cfg.token) throw new Error(`${what}: Token missing (Apps → Direct connections)`);
};
const bearer = (c: ConnectorConfig): Record<string, string> => (c.token ? { authorization: `Bearer ${c.token}` } : {});
const stableId = (run: any, step: any, extra = '') => sha256(`${run.id}:${step.id ?? ''}:${extra}`).slice(0, 32);
const short = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

// --- pure helpers (tested) ---------------------------------------------------------------------------

/** Mailchimp's member id: MD5 of the lower-case address. */
export const mailchimpHash = (email: string) => createHash('md5').update(email.trim().toLowerCase()).digest('hex');

/** The data center of a Mailchimp key ("…-us21" → "us21"), checked so it can never name another host. */
export function mailchimpDc(key: string): string {
  const dc = String(key ?? '').split('-')[1] ?? '';
  if (!/^[a-z]{2,4}\d{1,2}$/.test(dc)) throw new Error('Mailchimp: API key does not end with a data centre such as -us21');
  return dc;
}

/** The Calendly event id from a URI (…/scheduled_events/UUID[/invitees/…]) or a bare id. */
export function calendlyEventId(input: string): string | null {
  const s = String(input ?? '').trim();
  const m = s.match(/scheduled_events\/([0-9a-f-]{36})/i) ?? s.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
  return m ? m[1].toLowerCase() : null;
}

/** One Typeform answer as readable text. */
export function typeformAnswer(a: any): string {
  switch (a?.type) {
    case 'text': return String(a.text ?? '');
    case 'email': return String(a.email ?? '');
    case 'phone_number': return String(a.phone_number ?? '');
    case 'url': return String(a.url ?? '');
    case 'file_url': return String(a.file_url ?? '');
    case 'date': return String(a.date ?? '');
    case 'number': return String(a.number ?? '');
    case 'boolean': return a.boolean ? 'Yes' : 'No';
    case 'choice': return String(a.choice?.label ?? a.choice?.other ?? '');
    case 'choices': return [...(a.choices?.labels ?? []), ...(a.choices?.other ? [a.choices.other] : [])].join(', ');
    case 'payment': return [a.payment?.amount, a.payment?.success === false ? '(failed)' : ''].filter(Boolean).join(' ');
    default: return '';
  }
}

/** Typeform answers by the field's reference and as "Question: Answer" lines (titles from the form definition when known). */
export function typeformAnswers(response: any, titles: Record<string, string> = {}): { byRef: Record<string, string>; lines: string } {
  const byRef: Record<string, string> = {};
  const lines: string[] = [];
  for (const a of Array.isArray(response?.answers) ? response.answers.slice(0, 200) : []) {
    const key = String(a?.field?.ref ?? a?.field?.id ?? '');
    if (!key) continue;
    const v = typeformAnswer(a).slice(0, 5000);
    byRef[key] = v;
    lines.push(`${titles[String(a.field?.id)] ?? key}: ${v}`);
  }
  return { byRef, lines: lines.join('\n') };
}

/** A discount code that is the same for a repeated run of the same step (so a retry does not create a second one). */
export const autoDiscountCode = (seed: string) => `GH${sha256(seed).slice(0, 8).toUpperCase()}`;

/** The decimal text Shopify expects for money ("12.50"). */
export const decimal = (n: number) => n.toFixed(2);

/** Shopify order lookup: a GraphQL id for ids and long numbers, else a search on the order name (#1001). */
export function shopifyOrderRef(input: string): { id?: string; query?: string } {
  const s = String(input ?? '').trim();
  if (!s) throw new Error('Order missing (number such as #1001 or ID)');
  const gid = s.match(/^gid:\/\/shopify\/Order\/(\d{3,20})$/);
  if (gid) return { id: s };
  if (/^\d{10,20}$/.test(s)) return { id: `gid://shopify/Order/${s}` };
  const name = s.match(/^#?([\w-]{1,40})$/);
  if (!name) throw new Error('Invalid order number (e.g. #1001)');
  return { query: `name:#${name[1]}` };
}

// --- specs ---------------------------------------------------------------------------------------------

const hubspotSpec: AppSpec = { name: 'HubSpot', base: () => 'https://api.hubapi.com', headers: bearer };
const mailchimpSpec: AppSpec = { name: 'Mailchimp', base: (c) => `https://${mailchimpDc(c.api_key)}.api.mailchimp.com/3.0`, headers: (c): Record<string, string> => (c.api_key ? { authorization: basic('gohigh', c.api_key) } : {}), nangoPrefix: '/3.0' };
const brevoSpec: AppSpec = { name: 'Brevo', base: () => 'https://api.brevo.com/v3', headers: (c): Record<string, string> => (c.api_key ? { 'api-key': c.api_key } : {}) };
const SHOPIFY_VERSION = '2026-04';
const shopifySpec = (c: ConnectorConfig): AppSpec => ({ name: 'Shopify', base: (x) => `https://${x.shop}/admin/api/${x.api_version || SHOPIFY_VERSION}`, headers: (x): Record<string, string> => (x.token ? { 'x-shopify-access-token': x.token } : {}), nangoPrefix: `/admin/api/${c.api_version || SHOPIFY_VERSION}` });
const wooSpec: AppSpec = { name: 'WooCommerce', base: (c) => `${c.store_url.replace(/\/+$/, '')}/wp-json/wc/v3`, headers: (c): Record<string, string> => (c.consumer_key && c.consumer_secret ? { authorization: basic(c.consumer_key, c.consumer_secret) } : {}) };
const calendlySpec: AppSpec = { name: 'Calendly', base: () => 'https://api.calendly.com', headers: bearer };
const typeformSpec: AppSpec = { name: 'Typeform', base: (c) => c.base_url || 'https://api.typeform.com', headers: bearer };
const zoomSpec: AppSpec = { name: 'Zoom', base: () => 'https://api.zoom.us/v2', nangoPrefix: '/v2' };

// --- Zoom server-to-server token (cached for its lifetime) ----------------------------------------------

const zoomTokens = new Map<string, { token: string; exp: number }>();
async function zoomToken(app: App, locationId: string, cfg: ConnectorConfig): Promise<string> {
  const key = `${locationId}:${cfg.account_id}:${cfg.client_id}`;
  const hit = zoomTokens.get(key);
  if (hit && hit.exp - Date.now() > 60_000) return hit.token;
  const r = await connectorFetch(app)(`https://zoom.us/oauth/token?${new URLSearchParams({ grant_type: 'account_credentials', account_id: cfg.account_id })}`, {
    method: 'POST',
    headers: { authorization: basic(cfg.client_id, cfg.client_secret), 'content-type': 'application/x-www-form-urlencoded' },
    body: '',
    timeoutMs: 15_000,
    maxBytes: 64 * 1024,
  });
  const data = await readJson(r, 'Zoom');
  if (!data?.access_token) throw new Error('Zoom: no access credentials received – check Account ID, Client ID and Secret');
  zoomTokens.set(key, { token: String(data.access_token), exp: Date.now() + (Number(data.expires_in) || 3600) * 1000 });
  return String(data.access_token);
}

// --- field sets ------------------------------------------------------------------------------------------

const propertyRows = (label: string, ph: string): FieldDef => ({ key: 'rows', label, type: 'rows', addLabel: '+ Property', rows: [{ key: 'property', label: 'Internal name', type: 'text', placeholder: ph }, { key: 'value', label: 'Value', type: 'text' }] });
const PERSON_FIELDS = (prefix = ''): FieldDef[] => [
  { key: 'first_name', label: 'First name', type: 'text', default: '{{contact.first_name}}' },
  { key: 'last_name', label: 'Surname', type: 'text', default: '{{contact.last_name}}' },
  { key: 'phone', label: 'Phone', type: 'text', default: '{{contact.phone}}', help: prefix },
];

export const connectorAppsBizModule: Module = {
  name: 'connector-apps-biz',
  register(app) {
    const metas: ActionMeta[] = [];
    const meta = (m: ReturnType<typeof appMeta>) => void metas.push(m);
    const loc = (run: any) => run.location_id as string;

    // ---- HubSpot -----------------------------------------------------------------------------------
    const hubspotProps = (step: any, vars: Record<string, any>, withEmail: boolean): Record<string, string> => {
      const p: Record<string, string> = {};
      const set = (k: string, v: string) => {
        const t = v.trim();
        if (t !== '') p[k] = t.slice(0, 5000);
      };
      if (withEmail) set('email', text(step.email, vars));
      set('firstname', text(step.first_name, vars));
      set('lastname', text(step.last_name, vars));
      set('phone', text(step.phone, vars));
      set('company', text(step.company, vars));
      for (const r of rowsOf<{ property: string; value: string }>(step.rows, ['property'], 50)) {
        const k = String(r.property).trim();
        if (!/^[a-z][a-z0-9_]{0,99}$/.test(k)) throw new Error(`The HubSpot property “${k.slice(0, 40)}” is invalid (lower-case internal name, e.g. lifecyclestage)`);
        set(k, text(r.value, vars));
      }
      return p;
    };
    const hubspotOut = (r: { data: any }, created: boolean, text0: string) => setVars({ result: text0, output: { id: r.data?.id, created } }, { hubspot_contact_id: r.data?.id, hubspot_created: created });
    registerConnector(app, {
      key: 'hubspot',
      name: 'HubSpot',
      category: 'CRM & sales',
      icon: 'contacts',
      description: 'Create or update contacts in HubSpot – without a middleman.',
      credentials: 'Token of a private HubSpot app (Settings → Integrations → Private Apps, scope crm.objects.contacts.write) under Apps → Direct connections – or a Nango integration.',
      guide: ['HubSpot → Settings → Integrations → Private Apps → create app → scopes “crm.objects.contacts.read” and “.write”.', 'Enter the access token (pat-…) here and “Test connection”.', 'In the workflow “HubSpot: create contact” or “… update”.'],
      fields: [{ key: 'token', label: 'Access token', secret: true, max: 300, pattern: /^pat-[a-z0-9]+-[\w-]{20,200}$/i, patternHint: 'Private app tokens start with pat-', placeholder: 'pat-eu1-…' }, NANGO_FIELD],
      steps: ['HubSpot: create contact', 'HubSpot: update contact'],
      test: async (a, cfg) => {
        needToken(cfg, 'HubSpot');
        await appCall(a, '', cfg, hubspotSpec, { path: '/crm/v3/objects/contacts', query: { limit: 1 } });
        return 'Connected – contacts readable';
      },
      actions: {
        hubspot_create_contact: async (a, cfg, run, step, vars) => {
          needToken(cfg, 'HubSpot');
          const props = hubspotProps(step, vars, true);
          if (!props.email) throw new Error('Email missing');
          const r = await appCall(a, loc(run), cfg, hubspotSpec, { method: 'POST', path: '/crm/v3/objects/contacts', body: { properties: props }, accept: [409] });
          if (r.status !== 409) return saveResult(hubspotOut(r, true, `HubSpot: contact ${r.data?.id ?? ''} created`), step, r.data?.id);
          const id = String(r.data?.message ?? '').match(/Existing ID:\s*(\d+)/i)?.[1];
          if (!id) throw new Error('HubSpot: contact already exists, ID was not returned');
          if (step.update_existing === false) return saveResult(setVars({ result: `HubSpot: contact ${id} already exists (not updated)` }, { hubspot_contact_id: id, hubspot_created: false }), step, id);
          const u = await appCall(a, loc(run), cfg, hubspotSpec, { method: 'PATCH', path: `/crm/v3/objects/contacts/${id}`, body: { properties: props } });
          return saveResult(hubspotOut({ data: { id, ...u.data } }, false, `HubSpot: updated existing contact ${id}`), step, id);
        },
        hubspot_update_contact: async (a, cfg, run, step, vars) => {
          needToken(cfg, 'HubSpot');
          const id = text(step.contact_id, vars).trim();
          const email = text(step.email, vars).trim();
          if (!id && !email) throw new Error('HubSpot ID or email missing for lookup');
          if (id && !/^\d{1,20}$/.test(id)) throw new Error('HubSpot ID is invalid (digits only)');
          const props = hubspotProps(step, vars, false);
          if (!Object.keys(props).length) throw new Error('No properties specified to update');
          const r = await appCall(a, loc(run), cfg, hubspotSpec, { method: 'PATCH', path: `/crm/v3/objects/contacts/${id || encodeURIComponent(email)}`, query: id ? {} : { idProperty: 'email' }, body: { properties: props }, accept: [404] });
          if (r.status === 404) {
            if (!step.create_if_missing || !email) return { result: `HubSpot: no contact found (${id || email})`, vars: { hubspot_found: false } };
            const c = await appCall(a, loc(run), cfg, hubspotSpec, { method: 'POST', path: '/crm/v3/objects/contacts', body: { properties: { ...props, email } } });
            return saveResult(setVars(hubspotOut(c, true, `HubSpot: created new contact ${c.data?.id ?? ''}`), { hubspot_found: false }), step, c.data?.id);
          }
          return saveResult(setVars(hubspotOut(r, false, `HubSpot: updated contact ${r.data?.id ?? id}`), { hubspot_found: true }), step, r.data?.id);
        },
      },
    });
    const HUBSPOT_PERSON: FieldDef[] = [...PERSON_FIELDS(), { key: 'company', label: 'Company', type: 'text', default: '{{contact.company}}' }, propertyRows('Additional properties', 'lifecyclestage')];
    meta(appMeta('HubSpot', { type: 'hubspot_create_contact', label: 'HubSpot: create contact', summary: 'Creates a contact in HubSpot – an existing contact (same email) is updated.', doc: 'An email address is required. Empty fields are not sent. Additional properties by internal name (HubSpot → Settings → Properties), e.g. lifecyclestage = lead. If the contact already exists, it is updated – or left unchanged if you untick the box. Then {{var.hubspot_contact_id}}.', icon: 'contacts', needs: 'Apps → Direct connections → HubSpot', keywords: 'hubspot crm kontakt contact create', fields: [{ key: 'email', label: 'Email', type: 'text', default: '{{contact.email}}', required: true }, ...HUBSPOT_PERSON, { key: 'update_existing', label: 'Update existing contact', type: 'bool', default: true }, MAP_FIELD], provides: ['var.hubspot_contact_id', 'var.hubspot_created'], sample: { email: '{{contact.email}}', first_name: '{{contact.first_name}}', rows: [{ property: 'lifecyclestage', value: 'lead' }] } }));
    meta(appMeta('HubSpot', { type: 'hubspot_update_contact', label: 'HubSpot: update contact', summary: 'Updates properties of a HubSpot contact – looked up by ID or email.', doc: 'Provide either the HubSpot ID or the email for lookup. Only filled properties are updated. “Create if not found” performs an upsert (requires email). {{var.hubspot_found}} indicates whether it already existed.', icon: 'contacts', needs: 'Apps → Direct connections → HubSpot', keywords: 'hubspot crm kontakt contact update upsert', fields: [{ key: 'contact_id', label: 'HubSpot ID', type: 'text', placeholder: '{{var.hubspot_contact_id}}' }, { key: 'email', label: 'or email to search', type: 'text', default: '{{contact.email}}' }, ...HUBSPOT_PERSON, { key: 'create_if_missing', label: 'Create if not found', type: 'bool' }, MAP_FIELD], provides: ['var.hubspot_contact_id', 'var.hubspot_found'], sample: { email: '{{contact.email}}', rows: [{ property: 'lifecyclestage', value: 'customer' }], create_if_missing: true } }));

    // ---- Mailchimp -----------------------------------------------------------------------------------
    registerConnector(app, {
      key: 'mailchimp',
      name: 'Mailchimp',
      category: 'Marketing',
      icon: 'email',
      description: 'Add or update contacts in a Mailchimp audience, with tags.',
      credentials: 'API key (Mailchimp → Account → Extras → API keys, ends with -us21 etc.) under Apps → Direct connections; optional default audience – or a Nango integration.',
      guide: ['Mailchimp → profile → Extras → API keys → “Create a key”.', 'The audience ID can be found under Audience → Settings → “Audience name and defaults”.', 'In the workflow “Mailchimp: add to audience” – only for contacts with consent.'],
      fields: [{ key: 'api_key', label: 'API key', secret: true, max: 100, pattern: /^[a-f0-9]{32}-[a-z]{2,4}\d{1,2}$/, patternHint: 'Key format is 32 characters-us21', placeholder: '…-us21' }, { key: 'default_list_id', label: 'Default audience (ID)', max: 20, pattern: /^[a-f0-9]{6,20}$/i, patternHint: 'Audience IDs use letters a–f and digits' }, NANGO_FIELD],
      steps: ['Mailchimp: add to audience'],
      test: async (a, cfg) => {
        if (!usesNango(cfg) && !cfg.api_key) throw new Error('Mailchimp: API key missing');
        const r = await appCall(a, '', cfg, mailchimpSpec, { path: '/ping' });
        return String(r.data?.health_status ?? 'Connected').slice(0, 80);
      },
      actions: {
        mailchimp_add_member: async (a, cfg, run, step, vars) => {
          if (!usesNango(cfg) && !cfg.api_key) throw new Error('Mailchimp: API key missing (Apps → Direct connections)');
          const list = text(step.list_id, vars).trim() || cfg.default_list_id;
          if (!list || !/^[a-zA-Z0-9]{4,30}$/.test(list)) throw new Error('Audience missing or invalid (in step or default audience)');
          const email = requireText(text(step.email, vars), 'Email').toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('The email address is invalid');
          const status = ['subscribed', 'pending', 'unsubscribed'].includes(step.status) ? step.status : 'subscribed';
          const merge: Record<string, string> = {};
          const m = (k: string, v: string) => {
            if (v.trim()) merge[k] = v.trim().slice(0, 255);
          };
          m('FNAME', text(step.first_name, vars));
          m('LNAME', text(step.last_name, vars));
          const phone = normalizePhone(text(step.phone, vars));
          if (phone) m('PHONE', phone);
          for (const r of rowsOf<{ tag: string; value: string }>(step.rows, ['tag'], 30)) {
            const k = String(r.tag).trim().toUpperCase();
            if (!/^[A-Z][A-Z0-9_]{0,9}$/.test(k)) throw new Error(`Merge tag “${k.slice(0, 20)}” is invalid (up to 10 characters, e.g. COMPANY)`);
            m(k, text(r.value, vars));
          }
          const hash = mailchimpHash(email);
          // PUT is create-or-update; status_if_new keeps an existing member's status (someone who unsubscribed stays unsubscribed)
          const r = await appCall(a, loc(run), cfg, mailchimpSpec, { method: 'PUT', path: `/lists/${list}/members/${hash}`, body: { email_address: email, status_if_new: status, ...(Object.keys(merge).length ? { merge_fields: merge } : {}) } });
          const tags = text(step.tags, vars).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 20);
          if (tags.length) await appCall(a, loc(run), cfg, mailchimpSpec, { method: 'POST', path: `/lists/${list}/members/${hash}/tags`, body: { tags: tags.map((name) => ({ name: name.slice(0, 100), status: 'active' })) } });
          return saveResult(setVars({ result: `Mailchimp: ${email} (${r.data?.status ?? status})${tags.length ? `, ${tags.length} Tag(s)` : ''}`, output: { id: r.data?.id, status: r.data?.status } }, { mailchimp_status: r.data?.status, mailchimp_member_id: r.data?.id }), step, r.data?.status);
        },
      },
    });
    meta(appMeta('Mailchimp', { type: 'mailchimp_add_member', label: 'Mailchimp: add to audience', summary: 'Adds (or updates) an email address to a Mailchimp audience, with optional tags.', doc: 'For contacts who have given their consent only! “Confirmation by email (double opt-in)” means that Mailchimp first sends a confirmation email. Members who have already unsubscribed remain unsubscribed. Merge tags (FNAME, LNAME, PHONE, …) are populated from the fields; others via the rows. Tags are comma-separated. Followed by {{var.mailchimp_status}}.', icon: 'email', needs: 'Apps → Direct connections → Mailchimp', keywords: 'mailchimp newsletter audience list tag subscriber', fields: [{ key: 'list_id', label: 'Audience (ID)', type: 'text' }, { key: 'email', label: 'Email', type: 'text', default: '{{contact.email}}', required: true }, ...PERSON_FIELDS(), { key: 'status', label: 'Status for new members', type: 'select', options: [['subscribed', 'Subscribed'], ['pending', 'Confirmation by email (double opt-in)'], ['unsubscribed', 'Unsubscribed']], default: 'subscribed' }, { key: 'tags', label: 'Tags (comma-separated)', type: 'text', placeholder: 'customer, newsletter' }, { key: 'rows', label: 'Additional merge tags', type: 'rows', addLabel: '+ Merge tag', rows: [{ key: 'tag', label: 'Tag', type: 'text', placeholder: 'COMPANY' }, { key: 'value', label: 'Value', type: 'text' }] }, MAP_FIELD], provides: ['var.mailchimp_status', 'var.mailchimp_member_id'], sample: { email: '{{contact.email}}', status: 'pending', tags: 'customer' } }));

    // ---- Brevo ---------------------------------------------------------------------------------------
    registerConnector(app, {
      key: 'brevo',
      name: 'Brevo',
      category: 'Marketing',
      icon: 'email',
      description: 'Create or update contacts in Brevo (formerly Sendinblue) and assign lists.',
      credentials: 'API key (Brevo → SMTP & API → API keys) under Apps → Direct connections; optional default lists.',
      guide: ['Brevo → profile name → SMTP & API → API keys → create a new key.', 'List IDs are under Contacts → Lists.', 'In the workflow “Brevo: add contact” – only for contacts with consent.'],
      fields: [{ key: 'api_key', label: 'API key', secret: true, max: 200, pattern: /^[\w-]{30,200}$/, patternHint: 'API key uses only letters, digits and hyphens' }, { key: 'default_list_ids', label: 'Default lists (IDs, comma-separated)', max: 60, pattern: /^\d+(\s*,\s*\d+)*$/, patternHint: 'List IDs are numbers, comma-separated' }],
      steps: ['Brevo: add contact'],
      test: async (a, cfg) => {
        if (!cfg.api_key) throw new Error('Brevo: API key missing');
        const r = await appCall(a, '', cfg, brevoSpec, { path: '/account' });
        return `Connected to ${String(r.data?.companyName || r.data?.email || 'Brevo')}`;
      },
      actions: {
        brevo_add_contact: async (a, cfg, run, step, vars) => {
          if (!cfg.api_key) throw new Error('Brevo: API key missing (Apps → Direct connections)');
          const email = requireText(text(step.email, vars), 'Email').toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('The email address is invalid');
          const attrs: Record<string, string> = {};
          const set = (k: string, v: string) => {
            if (v.trim()) attrs[k] = v.trim().slice(0, 255);
          };
          set('FIRSTNAME', text(step.first_name, vars));
          set('LASTNAME', text(step.last_name, vars));
          const phone = normalizePhone(text(step.phone, vars));
          if (phone) set('SMS', phone);
          for (const r of rowsOf<{ attribute: string; value: string }>(step.rows, ['attribute'], 30)) {
            const k = String(r.attribute).trim().toUpperCase();
            if (!/^[A-Z][A-Z0-9_]{0,59}$/.test(k)) throw new Error(`Brevo attribute “${k.slice(0, 30)}” is invalid (uppercase letters, digits, _)`);
            set(k, text(r.value, vars));
          }
          const ids = (text(step.list_ids, vars).trim() || cfg.default_list_ids || '').split(',').map((x) => x.trim()).filter((x) => /^\d+$/.test(x)).map(Number).slice(0, 20);
          const r = await appCall(a, loc(run), cfg, brevoSpec, { method: 'POST', path: '/contacts', body: { email, ...(Object.keys(attrs).length ? { attributes: attrs } : {}), ...(ids.length ? { listIds: ids } : {}), updateEnabled: step.update_existing !== false } });
          const id = r.data?.id;
          return saveResult(setVars({ result: `Brevo: ${email} ${r.status === 204 ? 'updated' : 'created'}${ids.length ? ` (list ${ids.join(', ')})` : ''}`, output: { id } }, { brevo_contact_id: id ?? '' }), step, id);
        },
      },
    });
    meta(appMeta('Brevo', { type: 'brevo_add_contact', label: 'Brevo: add contact', summary: 'Create or update a contact in Brevo and add it to lists.', doc: 'For contacts who have given their consent only! List IDs separated by commas (blank = the connection’s default lists). The telephone number is converted to international format (SMS attribute). Further attributes are specified using their names in capital letters (e.g. COMPANY). Followed by {{var.brevo_contact_id}}.', icon: 'email', needs: 'Apps → Direct connections → Brevo', keywords: 'brevo sendinblue newsletter list contact', fields: [{ key: 'email', label: 'Email', type: 'text', default: '{{contact.email}}', required: true }, ...PERSON_FIELDS(), { key: 'list_ids', label: 'Lists (IDs, comma-separated)', type: 'text', placeholder: '3, 7' }, { key: 'update_existing', label: 'Update existing contact', type: 'bool', default: true }, { key: 'rows', label: 'Additional attributes', type: 'rows', addLabel: '+ Attribute', rows: [{ key: 'attribute', label: 'Attribute', type: 'text', placeholder: 'COMPANY' }, { key: 'value', label: 'Value', type: 'text' }] }, MAP_FIELD], provides: ['var.brevo_contact_id'], sample: { email: '{{contact.email}}', list_ids: '3' } }));

    // ---- Shopify (Admin GraphQL) ---------------------------------------------------------------------
    const gql = async (a: App, locationId: string, cfg: ConnectorConfig, query: string, variables: Record<string, unknown>) => {
      if (!usesNango(cfg) && !cfg.token) throw new Error('Shopify: Token missing (Apps → Direct connections)');
      const r = await appCall(a, locationId, cfg, shopifySpec(cfg), { method: 'POST', path: '/graphql.json', body: { query, variables } });
      if (Array.isArray(r.data?.errors) && r.data.errors.length) throw new Error(`Shopify: ${String(r.data.errors[0]?.message ?? 'Error').slice(0, 200)}`);
      return r.data?.data ?? {};
    };
    registerConnector(app, {
      key: 'shopify',
      name: 'Shopify',
      category: 'E-Commerce',
      icon: 'cart',
      description: 'Create discount codes and fetch orders – via the Shopify Admin API.',
      credentials: 'Shop URL (name.myshopify.com) and the Admin API access token for a custom app (shpat_…, scopes: write_discounts, read_orders) under Apps → Direct connections – or a Nango integration.',
      guide: ['Shopify admin → Settings → Apps and sales channels → Develop apps → create app → Admin API scopes “write_discounts” and “read_orders” → install.', 'Enter the “Admin API access token” (shpat_…) and the address name.myshopify.com here.', 'Orders older than 60 days also need the read_all_orders scope.'],
      fields: [
        { key: 'shop', label: 'Shop address', required: true, max: 100, pattern: /^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/, patternHint: 'Expects name.myshopify.com (without https://)', placeholder: 'my-shop.myshopify.com' },
        { key: 'token', label: 'Admin API token', secret: true, max: 200, pattern: /^shp(at|ca|ua)_[a-f0-9]{20,100}$/i, patternHint: 'Token starts with shpat_', placeholder: 'shpat_…' },
        { key: 'api_version', label: 'API version', max: 10, pattern: /^\d{4}-(01|04|07|10)$/, patternHint: 'Format YYYY-MM with 01, 04, 07 or 10', placeholder: SHOPIFY_VERSION, help: `Blank = ${SHOPIFY_VERSION}.` },
        NANGO_FIELD,
      ],
      steps: ['Shopify: create discount code', 'Shopify: fetch order'],
      test: async (a, cfg) => {
        const d = await gql(a, '', cfg, '{ shop { name } }', {});
        return `Connected to ${String(d.shop?.name ?? 'Shopify')}`;
      },
      actions: {
        shopify_create_discount: async (a, cfg, run, step, vars) => {
          const manual = text(step.code, vars).trim().toUpperCase();
          if (manual && !/^[A-Z0-9][A-Z0-9_-]{2,40}$/.test(manual)) throw new Error('Discount code invalid (3–41 characters: A–Z, 0–9, _ and -)');
          const code = manual || autoDiscountCode(`${run.id}:${step.id ?? ''}`);
          const kind = step.kind === 'fixed' ? 'fixed' : 'percent';
          const value = parseNumber(text(step.value, vars));
          if (!(value > 0)) throw new Error('The discount amount must be greater than 0');
          if (kind === 'percent' && value > 100) throw new Error('Percentage discount: maximum 100');
          const days = Number(text(step.valid_days, vars));
          const minimum = parseNumber(text(step.minimum, vars));
          const limit = Number(text(step.usage_limit, vars));
          const input: Record<string, unknown> = {
            title: short(text(step.title, vars) || `HyperLevel ${code}`, 255),
            code,
            startsAt: new Date().toISOString(),
            ...(days > 0 ? { endsAt: new Date(Date.now() + Math.min(days, 3650) * 86_400_000).toISOString() } : {}),
            ...(limit > 0 ? { usageLimit: Math.floor(limit) } : {}),
            appliesOncePerCustomer: step.once_per_customer !== false,
            customerSelection: { all: true },
            customerGets: { value: kind === 'percent' ? { percentage: value / 100 } : { discountAmount: { amount: decimal(value), appliesOnEachItem: false } }, items: { all: true } },
            ...(minimum > 0 ? { minimumRequirement: { subtotal: { greaterThanOrEqualToSubtotal: decimal(minimum) } } } : {}),
          };
          const d = await gql(a, loc(run), cfg, 'mutation($d: DiscountCodeBasicInput!) { discountCodeBasicCreate(basicCodeDiscount: $d) { codeDiscountNode { id } userErrors { field message code } } }', { d: input });
          const res = d.discountCodeBasicCreate;
          const err = res?.userErrors?.[0];
          if (err) {
            // a retry of the same step: the generated code exists already
            if (!manual && String(err.code) === 'TAKEN') return saveResult(setVars({ result: `Shopify: discount code ${code} already existed (retry)`, output: { code } }, { discount_code: code }), step, code);
            throw new Error(`Shopify: ${short(err.message, 200)}`);
          }
          return saveResult(setVars({ result: `Shopify: discount code ${code} created (${kind === 'percent' ? `${value}%` : `${decimal(value)} €`})`, output: { code, id: res?.codeDiscountNode?.id } }, { discount_code: code, discount_id: res?.codeDiscountNode?.id ?? '' }), step, code);
        },
        shopify_get_order: async (a, cfg, run, step, vars) => {
          const ref = shopifyOrderRef(text(step.order, vars));
          const fields = 'id name email createdAt cancelledAt displayFinancialStatus displayFulfillmentStatus totalPriceSet { shopMoney { amount currencyCode } } lineItems(first: 20) { nodes { title quantity } }';
          const d = ref.id ? await gql(a, loc(run), cfg, `query($id: ID!) { order(id: $id) { ${fields} } }`, { id: ref.id }) : await gql(a, loc(run), cfg, `query($q: String!) { orders(first: 1, query: $q) { nodes { ${fields} } } }`, { q: ref.query });
          const o = ref.id ? d.order : d.orders?.nodes?.[0];
          if (!o) return { result: `Shopify: no order found (${short(text(step.order, vars), 40)})`, vars: { shopify_found: false } };
          const items = (o.lineItems?.nodes ?? []).map((l: any) => `${l.quantity}× ${l.title}`).join(', ');
          const money = o.totalPriceSet?.shopMoney ?? {};
          return saveResult(setVars({ result: `Shopify: order ${o.name} – ${o.displayFinancialStatus ?? ''}, ${o.displayFulfillmentStatus ?? ''}, ${money.amount ?? ''} ${money.currencyCode ?? ''}`.trim(), output: { id: o.id, name: o.name, status: o.displayFinancialStatus, total: money.amount } }, { shopify_found: true, shopify_order_id: o.id, shopify_order_name: o.name, shopify_order_status: String(o.displayFinancialStatus ?? '').toLowerCase(), shopify_fulfillment: String(o.displayFulfillmentStatus ?? '').toLowerCase(), shopify_order_total: money.amount ?? '', shopify_order_currency: money.currencyCode ?? '', shopify_order_email: o.email ?? '', shopify_order_items: items, shopify_order_cancelled: !!o.cancelledAt }), step, o.displayFinancialStatus);
        },
      },
    });
    meta(appMeta('Shopify', { type: 'shopify_create_discount', label: 'Shopify: create discount code', summary: 'Generates a discount code in the Shopify shop – either as a percentage or a fixed amount.', doc: 'Empty code = HyperLevel generates one (even if repeated; no second one is created). Percentage or fixed amount in the shop’s currency, optional minimum order value, validity in days and usage limit. Default: once per customer. Then {{var.discount_code}}, e.g. in an email.', icon: 'cart', needs: 'Apps → Direct connections → Shopify', keywords: 'shopify rabatt voucher code discount coupon', fields: [{ key: 'code', label: 'Code (empty = automatic)', type: 'text', placeholder: 'WELCOME10' }, { key: 'title', label: 'Title in the Shopify admin', type: 'text', placeholder: 'Welcome discount {{contact.name}}' }, { key: 'kind', label: 'Type', type: 'select', options: [['percent', 'Percentage'], ['fixed', 'Fixed amount']], default: 'percent' }, { key: 'value', label: 'Value', type: 'text', default: '10', required: true }, { key: 'minimum', label: 'Minimum order value', type: 'text' }, { key: 'valid_days', label: 'Valid (days)', type: 'number', default: 14 }, { key: 'usage_limit', label: 'Total usage limit', type: 'number' }, { key: 'once_per_customer', label: 'Once per customer', type: 'bool', default: true }, MAP_FIELD], provides: ['var.discount_code', 'var.discount_id'], sample: { kind: 'percent', value: '10', valid_days: 14 } }));
    meta(appMeta('Shopify', { type: 'shopify_get_order', label: 'Shopify: fetch order', summary: 'Retrieves details of a Shopify order (number or ID): status, dispatch, total, items.', doc: 'Order number such as #1001 or the long order ID. If no match is found, the workflow continues and {{var.shopify_found}} is false – check this using a condition. Next: shopify_order_status (paid, pending, refunded …), shopify_fulfilment (fulfilled, unfulfilled …), shopify_order_total, shopify_order_items, shopify_order_email.', icon: 'cart', needs: 'Apps → Direct connections → Shopify', keywords: 'Shopify order: view order status and dispatch details', fields: [{ key: 'order', label: 'Order (number or ID)', type: 'text', placeholder: '#1001  ·  {{event.order_number}}', required: true }, MAP_FIELD], provides: ['var.shopify_found', 'var.shopify_order_status', 'var.shopify_fulfillment', 'var.shopify_order_total', 'var.shopify_order_items', 'var.shopify_order_email'], sample: { order: '#1001' } }));

    // ---- WooCommerce ---------------------------------------------------------------------------------
    registerConnector(app, {
      key: 'woocommerce',
      name: 'WooCommerce',
      category: 'E-Commerce',
      icon: 'cart',
      description: 'Fetch orders from a WooCommerce shop.',
      credentials: 'Shop URL (https://…) plus consumer key and secret (WooCommerce → Settings → Advanced → REST API, read permission) under Apps → Direct connections.',
      guide: ['WooCommerce → Settings → Advanced → REST API → “Add key” (permission: Read).', 'Enter consumer key (ck_…) and secret (cs_…) here with the shop URL. The shop must be reachable over https.'],
      fields: [
        { key: 'store_url', label: 'Shop address', required: true, max: 200, pattern: /^https:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{2,5})?(\/[\w.~-]+)*\/?$/i, patternHint: 'Expects https://my-shop.example (no path after /wp-json)', placeholder: 'https://my-shop.example' },
        { key: 'consumer_key', label: 'Consumer Key', required: true, max: 80, pattern: /^ck_[a-f0-9]{20,60}$/i, patternHint: 'Key starts with ck_' },
        { key: 'consumer_secret', label: 'Consumer Secret', required: true, secret: true, max: 80, pattern: /^cs_[a-f0-9]{20,60}$/i, patternHint: 'Secret starts with cs_' },
      ],
      steps: ['WooCommerce: fetch order'],
      test: async (a, cfg) => {
        const r = await appCall(a, '', cfg, wooSpec, { path: '/orders', query: { per_page: 1 } });
        return `Connected – ${Array.isArray(r.data) ? 'orders readable' : 'response received'}`;
      },
      actions: {
        woocommerce_get_order: async (a, cfg, run, step, vars) => {
          const id = text(step.order_id, vars).trim().replace(/^#/, '');
          if (!/^\d{1,12}$/.test(id)) throw new Error('Invalid order number (numbers only, e.g. 1234)');
          const r = await appCall(a, loc(run), cfg, wooSpec, { path: `/orders/${id}`, accept: [404] });
          if (r.status === 404) return { result: `WooCommerce: order ${id} not found`, vars: { woo_found: false } };
          const o = r.data ?? {};
          const items = (Array.isArray(o.line_items) ? o.line_items : []).slice(0, 20).map((l: any) => `${l.quantity}× ${l.name}`).join(', ');
          return saveResult(setVars({ result: `WooCommerce: order ${id} – ${o.status ?? ''}, ${o.total ?? ''} ${o.currency ?? ''}`.trim(), output: { id: o.id, status: o.status, total: o.total } }, { woo_found: true, woo_order_status: String(o.status ?? ''), woo_order_total: String(o.total ?? ''), woo_order_currency: String(o.currency ?? ''), woo_order_email: String(o.billing?.email ?? ''), woo_order_items: items, woo_payment_method: String(o.payment_method_title ?? o.payment_method ?? ''), woo_order_date: String(o.date_created_gmt ?? o.date_created ?? '') }), step, o.status);
        },
      },
    });
    meta(appMeta('WooCommerce', { type: 'woocommerce_get_order', label: 'WooCommerce: fetch order', summary: 'Retrieves a WooCommerce order: status, total, items, payment method.', doc: 'In WooCommerce, the order number is the order ID. If no match is found, the workflow continues and {{var.woo_found}} returns a false value. Next: woo_order_status (pending, processing, completed, refunded …), woo_order_total, woo_order_items, woo_order_email, woo_payment_method.', icon: 'cart', needs: 'Apps → Direct connections → WooCommerce', keywords: 'WooCommerce, Woo, order, WordPress shop', fields: [{ key: 'order_id', label: 'Order number', type: 'text', placeholder: '1234  ·  {{event.order_id}}', required: true }, MAP_FIELD], provides: ['var.woo_found', 'var.woo_order_status', 'var.woo_order_total', 'var.woo_order_items', 'var.woo_order_email'], sample: { order_id: '1234' } }));

    // ---- Stripe (the sub-account's own key from Settings → Stripe) ------------------------------------
    const stripeFor = (run: any): string => {
      const key = (app.services.stripeKey as ((loc: string) => string) | undefined)?.(run.location_id);
      if (!key) throw new Error('Stripe is not connected in this sub-account (Settings → Stripe).');
      return key;
    };
    const stripeCall = async <T>(fn: () => Promise<T>): Promise<T> => {
      try {
        return await fn();
      } catch (e) {
        if (e instanceof StripeError) throw new Error(e.message.startsWith('Stripe') ? e.message : `Stripe: ${e.message}`);
        throw e;
      }
    };
    const stripeActions = {
      stripe_create_customer: async (run: any, step: any, vars: Record<string, any>) => {
        const key = stripeFor(run);
        const email = text(step.email, vars).trim();
        const name = text(step.name, vars).trim();
        if (!email && !name) throw new Error('Email or name missing');
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('The email address is invalid');
        if (step.reuse_existing !== false && email) {
          const found = await stripeCall(() => stripeRequest<any>(key, 'GET', '/v1/customers', { email, limit: 1 }));
          const c = found?.data?.[0];
          if (c) return saveResult(setVars({ result: `Stripe: customer ${c.id} already existed`, output: { id: c.id, created: false } }, { stripe_customer_id: c.id, stripe_customer_created: false }), step, c.id);
        }
        const phone = normalizePhone(text(step.phone, vars));
        const c = await stripeCall(() => stripeRequest<any>(key, 'POST', '/v1/customers', { email: email || undefined, name: name || undefined, phone: phone || undefined, description: short(text(step.description, vars), 300) || undefined, metadata: { ghl_contact_id: run.contact_id ?? '', ghl_location: run.location_id } }, { idempotencyKey: `ghl-cus-${stableId(run, step)}` }));
        return saveResult(setVars({ result: `Stripe: customer ${c.id} created`, output: { id: c.id, created: true } }, { stripe_customer_id: c.id, stripe_customer_created: true }), step, c.id);
      },
      stripe_create_payment_link: async (run: any, step: any, vars: Record<string, any>) => {
        const key = stripeFor(run);
        const name = short(requireText(text(step.name, vars), 'Product name'), 250);
        const amount = parseNumber(text(step.amount, vars));
        const cents = Math.round(amount * 100);
        if (!(cents >= 50)) throw new Error('Invalid amount (minimum 0.50)');
        if (cents > 99_999_999) throw new Error('Amount too high');
        const currency = String(step.currency || 'eur').trim().toLowerCase();
        if (!/^[a-z]{3}$/.test(currency)) throw new Error('Invalid currency (e.g. eur)');
        const interval = ['month', 'year', 'week'].includes(step.interval) ? step.interval : '';
        const redirect = text(step.redirect_url, vars).trim();
        if (redirect && !/^https:\/\/[^\s]{4,500}$/.test(redirect)) throw new Error('Redirect URL must begin with https://');
        const id = stableId(run, step);
        const meta = { ghl_contact_id: run.contact_id ?? '', ghl_location: run.location_id };
        // Payment Links need a price: product → price → link, each with an idempotency key so a retried step creates no duplicates
        const product = await stripeCall(() => stripeRequest<any>(key, 'POST', '/v1/products', { name, metadata: meta }, { idempotencyKey: `ghl-prod-${id}` }));
        const price = await stripeCall(() => stripeRequest<any>(key, 'POST', '/v1/prices', { product: product.id, unit_amount: cents, currency, ...(interval ? { recurring: { interval } } : {}) }, { idempotencyKey: `ghl-price-${id}` }));
        const qty = Math.min(100, Math.max(0, Math.floor(Number(step.max_quantity) || 0)));
        const link = await stripeCall(() =>
          stripeRequest<any>(key, 'POST', '/v1/payment_links', { line_items: [{ price: price.id, quantity: 1, ...(qty > 1 ? { adjustable_quantity: { enabled: true, minimum: 1, maximum: qty } } : {}) }], ...(redirect ? { after_completion: { type: 'redirect', redirect: { url: redirect } } } : {}), metadata: meta }, { idempotencyKey: `ghl-link-${id}` }),
        );
        return saveResult(setVars({ result: `Stripe: payment link ${String(link.url ?? '').slice(0, 80)} (${(cents / 100).toFixed(2)} ${currency.toUpperCase()})`, output: { url: link.url, id: link.id, price: price.id } }, { stripe_payment_link: link.url, stripe_payment_link_id: link.id }), step, link.url);
      },
    };
    const stripeNeeds = 'Settings → Stripe (sub-account secret key)';
    meta(appMeta('Stripe', { type: 'stripe_create_customer', label: 'Stripe: create customer', summary: 'Creates a customer in Stripe – or reuses an existing one with the same email.', doc: 'Uses the sub-account’s Stripe key. With “Reuse existing customer” (default), no duplicate is created. Then {{var.stripe_customer_id}}, e.g. saved in a contact field. A live key creates real customers.', icon: 'card', needs: stripeNeeds, keywords: 'stripe customer create', fields: [{ key: 'email', label: 'Email', type: 'text', default: '{{contact.email}}' }, { key: 'name', label: 'Name', type: 'text', default: '{{contact.name}}' }, { key: 'phone', label: 'Phone', type: 'text', default: '{{contact.phone}}' }, { key: 'description', label: 'Description', type: 'text' }, { key: 'reuse_existing', label: 'Reuse existing customer', type: 'bool', default: true }, MAP_FIELD], provides: ['var.stripe_customer_id', 'var.stripe_customer_created'], sample: { email: '{{contact.email}}', name: '{{contact.name}}' } }));
    meta(appMeta('Stripe', { type: 'stripe_create_payment_link', label: 'Stripe: create payment link', summary: 'Creates a Stripe payment link for an amount, one-off or as a subscription.', doc: 'Creates product, price and payment link (without duplicates if the step is retried). Amount with decimal point or comma (e.g. 49.90). Optionally recurring (week/month/year), with selectable quantity and post-payment redirect. Then {{var.stripe_payment_link}}, e.g. in a message. Payment appears in Stripe; HyperLevel does not record it as an invoice – use “Create invoice / payment link” under Payments for that. A live key creates real links.', icon: 'card', needs: stripeNeeds, keywords: 'stripe payment link pay checkout subscription', fields: [{ key: 'name', label: 'Product name', type: 'text', default: 'Consultation', required: true }, { key: 'amount', label: 'Amount', type: 'text', default: '49.90', required: true }, { key: 'currency', label: 'Currency', type: 'text', default: 'eur' }, { key: 'interval', label: 'Recurring', type: 'select', options: [['', 'One-off'], ['week', 'Weekly'], ['month', 'Monthly'], ['year', 'Yearly']], default: '' }, { key: 'max_quantity', label: 'Selectable quantity up to (0 = fixed 1)', type: 'number', default: 0 }, { key: 'redirect_url', label: 'Redirect after payment (https)', type: 'text' }, MAP_FIELD], provides: ['var.stripe_payment_link', 'var.stripe_payment_link_id'], sample: { name: 'Consultation', amount: '49.90', currency: 'eur' } }));

    // ---- Calendly ---------------------------------------------------------------------------------------
    registerConnector(app, {
      key: 'calendly',
      name: 'Calendly',
      category: 'Scheduling',
      icon: 'calendars',
      description: 'Cancel Calendly events from a workflow – e.g. after a cancellation in the CRM.',
      credentials: 'Personal access token (Calendly → Integrations → API & Webhooks) under Apps → Direct connections – or a Nango integration.',
      guide: ['Calendly → Integrations → API & Webhooks → create a “Personal Access Token”.', 'The event ID comes e.g. from a Calendly webhook (inbound webhook trigger: field event.uri) – Calendly’s paid “Webhook subscriptions” feature is required.', 'In the workflow “Calendly: cancel event”.'],
      fields: [{ key: 'token', label: 'Personal Access Token', secret: true, max: 1000, pattern: /^[\w.-]{30,1000}$/, patternHint: 'Token uses letters, digits, dots and hyphens' }, NANGO_FIELD],
      steps: ['Calendly: cancel event'],
      test: async (a, cfg) => {
        needToken(cfg, 'Calendly');
        const r = await appCall(a, '', cfg, calendlySpec, { path: '/users/me' });
        return `Connected as ${String(r.data?.resource?.name ?? 'Calendly')}`;
      },
      actions: {
        calendly_cancel_event: async (a, cfg, run, step, vars) => {
          needToken(cfg, 'Calendly');
          const id = calendlyEventId(text(step.event, vars));
          if (!id) throw new Error('Event ID missing or invalid (Calendly URI: …/scheduled_events/<id>)');
          const reason = short(text(step.reason, vars), 1000);
          await appCall(a, loc(run), cfg, calendlySpec, { method: 'POST', path: `/scheduled_events/${id}/cancellation`, body: reason ? { reason } : {} });
          return setVars({ result: `Calendly: event ${id.slice(0, 8)}… cancelled` }, { calendly_cancelled: true });
        },
      },
    });
    meta(appMeta('Calendly', { type: 'calendly_cancel_event', label: 'Calendly: cancel event', summary: 'Cancels a Calendly event and optionally informs the invitee of the reason.', doc: 'The event ID or URI (…/scheduled_events/<id>), usually from a Calendly webhook via the “Inbound webhook” trigger (e.g. {{event.payload.event}}). The reason is sent to the invitee. Cancellation cannot be undone.', icon: 'calendars', needs: 'Apps → Direct connections → Calendly', keywords: 'calendly event appointment cancel', fields: [{ key: 'event', label: 'Event (URI or ID)', type: 'text', placeholder: '{{event.payload.event}}', required: true }, { key: 'reason', label: 'Reason (sent to invitee)', type: 'textarea' }], provides: ['var.calendly_cancelled'], sample: { event: 'https://api.calendly.com/scheduled_events/00000000-0000-0000-0000-000000000000', reason: 'Unfortunately the appointment has to be cancelled.' } }));

    // ---- Typeform ---------------------------------------------------------------------------------------
    registerConnector(app, {
      key: 'typeform',
      name: 'Typeform',
      category: 'Forms',
      icon: 'survey',
      description: 'Fetch Typeform responses and use them in the workflow.',
      credentials: 'Personal access token (Typeform → Account → Personal tokens, scopes responses:read, forms:read) under Apps → Direct connections – or a Nango integration.',
      guide: ['Typeform → Account → “Personal tokens” → token with “Responses: Read” (and “Forms: Read” for question titles).', 'EU accounts enter https://api.eu.typeform.com as the address.', 'In the workflow “Typeform: fetch response” – with the response ID from a webhook, or the latest / via a search.'],
      fields: [{ key: 'token', label: 'Personal Access Token', secret: true, max: 200, pattern: /^[\w.-]{20,200}$/ }, { key: 'base_url', label: 'API address (EU only)', max: 60, pattern: /^https:\/\/api(\.eu)?\.typeform\.com$/, patternHint: 'Only https://api.typeform.com or https://api.eu.typeform.com', placeholder: 'https://api.eu.typeform.com' }, NANGO_FIELD],
      steps: ['Typeform: fetch response'],
      test: async (a, cfg) => {
        needToken(cfg, 'Typeform');
        const r = await appCall(a, '', cfg, typeformSpec, { path: '/me' });
        return `Connected as ${String(r.data?.alias || r.data?.email || 'Typeform')}`;
      },
      actions: {
        typeform_get_response: async (a, cfg, run, step, vars) => {
          needToken(cfg, 'Typeform');
          const form = text(step.form_id, vars).trim();
          if (!/^[A-Za-z0-9]{4,30}$/.test(form)) throw new Error('Form ID missing or invalid (found in Typeform URL …/to/<id>)');
          const rid = text(step.response_id, vars).trim();
          const q = text(step.query, vars).trim();
          if (rid && !/^[\w-]{3,100}$/.test(rid)) throw new Error('Invalid response ID');
          const r = await appCall(a, loc(run), cfg, typeformSpec, { path: `/forms/${form}/responses`, query: { page_size: 1, ...(rid ? { included_response_ids: rid } : {}), ...(q && !rid ? { query: q.slice(0, 200) } : {}) } });
          const item = r.data?.items?.[0];
          if (!item) return { result: `Typeform: no response found${rid ? ` (${rid.slice(0, 20)})` : q ? ` for “${q.slice(0, 30)}”` : ''}`, vars: { typeform_found: false } };
          // titles of the questions from the form definition (best effort – needs forms:read)
          const titles: Record<string, string> = {};
          try {
            const def = await appCall(a, loc(run), cfg, typeformSpec, { path: `/forms/${form}` });
            for (const f of Array.isArray(def.data?.fields) ? def.data.fields : []) if (f?.id) titles[String(f.id)] = short(f.title, 120);
          } catch {
            /* refs only */
          }
          const { byRef, lines } = typeformAnswers(item, titles);
          return saveResult(setVars({ result: `Typeform: response ${String(item.response_id).slice(0, 12)} (${Object.keys(byRef).length} answers)`, output: { response_id: item.response_id, submitted_at: item.submitted_at, answers: byRef } }, { typeform_found: true, typeform: byRef, typeform_text: lines, typeform_response_id: item.response_id, typeform_submitted_at: item.submitted_at, typeform_hidden: item.hidden ?? {}, typeform_score: item.calculated?.score ?? '' }), step, lines);
        },
      },
    });
    meta(appMeta('Typeform', { type: 'typeform_get_response', label: 'Typeform: fetch response', summary: 'Fetches a Typeform response (by ID, via a search, or the latest) and provides it as variables.', doc: 'Form ID from the Typeform URL. With a response ID (e.g. from the Typeform webhook), it fetches that exact response; otherwise with “Search” (e.g. contact email) the first match, or without either the latest response. Answers are available as {{var.typeform.<ref>}} (reference per question in Typeform → Question → Settings) and combined as {{var.typeform_text}} (“Question: Answer”).', icon: 'survey', needs: 'Apps → Direct connections → Typeform', keywords: 'typeform response form survey', fields: [{ key: 'form_id', label: 'Form ID', type: 'text', required: true, placeholder: 'AbC123xY' }, { key: 'response_id', label: 'Response ID', type: 'text', placeholder: '{{event.form_response.token}}' }, { key: 'query', label: 'or search in responses', type: 'text', placeholder: '{{contact.email}}' }, MAP_FIELD], provides: ['var.typeform_found', 'var.typeform', 'var.typeform_text', 'var.typeform_response_id', 'var.typeform_hidden'], sample: { form_id: 'AbC123xY', query: '{{contact.email}}' } }));

    // ---- Zoom (Server-to-Server OAuth) --------------------------------------------------------------------
    registerConnector(app, {
      key: 'zoom',
      name: 'Zoom',
      category: 'Scheduling',
      icon: 'video',
      description: 'Create Zoom meetings from a workflow and pass on the join link.',
      credentials: 'Account ID, client ID and client secret of a Server-to-Server OAuth app (Zoom App Marketplace, scope meeting:write:meeting:admin) and the host email under Apps → Direct connections – or a Nango integration.',
      guide: ['marketplace.zoom.us → Develop → Build App → “Server-to-Server OAuth” → scope “meeting:write:meeting:admin” → activate.', 'Enter account ID, client ID and client secret here plus the email of a Zoom user as host.', 'In the workflow “Zoom: create meeting”; send {{var.zoom_join_url}} to the contact.'],
      fields: [
        { key: 'account_id', label: 'Account ID', max: 60, pattern: /^[\w-]{10,60}$/, patternHint: 'Letters, digits, - and _' },
        { key: 'client_id', label: 'Client ID', max: 60, pattern: /^[\w-]{10,60}$/, patternHint: 'Letters, digits, - and _' },
        { key: 'client_secret', label: 'Client secret', secret: true, max: 100, pattern: /^[\w-]{10,100}$/, patternHint: 'Letters, digits, - and _' },
        { key: 'default_host', label: 'Host (email)', max: 200, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternHint: 'Email address of a Zoom user', help: 'Server-to-Server apps have no user of their own – the host must be set.' },
        NANGO_FIELD,
      ],
      steps: ['Zoom: create meeting'],
      test: async (a, cfg) => {
        if (usesNango(cfg)) {
          const r = await appCall(a, '', cfg, zoomSpec, { path: '/users/me' });
          return `Connected as ${String(r.data?.email ?? 'Zoom')}`;
        }
        if (!cfg.account_id || !cfg.client_id || !cfg.client_secret) throw new Error('Zoom: enter Account ID, Client ID and Client Secret');
        await zoomToken(a, '', cfg);
        return 'Connected – credentials valid';
      },
      actions: {
        zoom_create_meeting: async (a, cfg, run, step, vars) => {
          const direct = !usesNango(cfg);
          if (direct && !(cfg.account_id && cfg.client_id && cfg.client_secret)) throw new Error('Zoom: credentials missing (Apps → Direct connections)');
          const topic = short(requireText(text(step.topic, vars), 'Topic'), 200);
          const { start, minutes } = (await whenOf(app, loc(run), step, vars));
          const host = text(step.host, vars).trim() || cfg.default_host || 'me';
          if (host !== 'me' && !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(host) && !/^[\w-]{10,40}$/.test(host)) throw new Error('Invalid host (email or user ID)');
          const body = { topic, type: 2, start_time: start.toISOString().replace(/\.\d{3}Z$/, 'Z'), duration: minutes, timezone: (await tzOf(app, loc(run))), agenda: short(text(step.agenda, vars), 2000), settings: { waiting_room: step.waiting_room !== false, join_before_host: false, host_video: true, participant_video: true } };
          const headers = direct ? { authorization: `Bearer ${await zoomToken(a, loc(run), cfg)}` } : undefined;
          const r = await appCall(a, loc(run), cfg, zoomSpec, { method: 'POST', path: `/users/${encodeURIComponent(host)}/meetings`, body, headers });
          const url = r.data?.join_url;
          if (!url) throw new Error('Zoom: response missing join link');
          return saveResult(setVars({ result: `Zoom: meeting ${r.data?.id} created for ${start.toISOString()}`, output: { id: r.data?.id, join_url: url } }, { zoom_join_url: url, zoom_meeting_id: String(r.data?.id ?? ''), zoom_password: String(r.data?.password ?? '') }), step, url);
        },
      },
    });
    meta(appMeta('Zoom', { type: 'zoom_create_meeting', label: 'Zoom: create meeting', summary: 'Creates a scheduled Zoom meeting and provides the join link.', doc: 'Topic, time (in X hours/days or on a specific date, plus time) and duration. Blank host = the connection’s default host. With waiting room enabled (default), the host admits participants individually. Then {{var.zoom_join_url}}, {{var.zoom_meeting_id}} and {{var.zoom_password}}. Retrying this step after an error may create a second meeting – Zoom provides no idempotency protection.', icon: 'video', needs: 'Apps → Direct connections → Zoom', keywords: 'Zoom meeting video call appointment link', fields: [{ key: 'topic', label: 'Topic', type: 'text', default: 'Call {{contact.name}}', required: true }, { key: 'agenda', label: 'Description', type: 'textarea' }, ...WHEN_FIELDS, { key: 'host', label: 'Host (email, blank = default)', type: 'text' }, { key: 'waiting_room', label: 'Waiting room', type: 'bool', default: true }, MAP_FIELD], provides: ['var.zoom_join_url', 'var.zoom_meeting_id', 'var.zoom_password'], sample: { topic: 'Call {{contact.name}}', when: 'in', amount: 2, unit: 'days', time: '10:00', duration: 30 } }));

    app.services.workflowActions = { ...(app.services.workflowActions ?? {}), ...stripeActions };
    registerActionMeta(app, metas);
  },
};
