import type { Account, Batch, CountRow, PartKey, RContact, RForm, RSubmission, SourceDef, SourceField, StepCtx, StepDef } from './umzug-core.js';
import type { Json } from './umzug-flow.js';
import { UmzugError, VendorHttp } from './umzug-http.js';
import { counter, nameParts, seg, stubCtx } from './umzug-lib.js';
import { clip, toIso } from './umzug-text.js';

/**
 * Typeform (REST API, https://api.typeform.com or api.eu.typeform.com, a personal access token): forms → forms in HyperLevel (saved as drafts
 * "bitte prüfen"), every completed response → an answer sheet with the form's submissions, the people who answered → contacts when they
 * left an e-mail address (optional; Typeform knows no advertising consent, so the consent ledger says "no advertising consent").
 * Typeform allows two requests a second per account. Logic jumps, themes and welcome / thank-you screens do not move.
 */

const PAGE = 1000;

export function typeformBase(dc: unknown): string {
  const v = String(dc ?? '').trim().toLowerCase();
  if (!v || v === 'us' || v === 'com') return 'https://api.typeform.com';
  if (v === 'eu') return 'https://api.eu.typeform.com';
  throw new UmzugError(400, 'Typeform: The data centre is ‘us’ (default) or ‘eu’');
}

const http = (creds: Record<string, string>, _meta: Record<string, string>, deps: { fetch?: any; sleep?: any; pauseMs?: number }) =>
  new VendorHttp({
    vendor: 'Typeform',
    base: typeformBase(creds.data_center),
    headers: () => ({ authorization: `Bearer ${String(creds.token ?? '').trim()}` }),
    fetch: deps.fetch,
    sleep: deps.sleep,
    // two requests a second
    pauseMs: deps.pauseMs ?? 520,
    errorText: (b) => (typeof b?.description === 'string' ? b.description : typeof b?.message === 'string' ? b.message : undefined),
  });

// --- forms ------------------------------------------------------------------------------------------------------

const recall = (s: unknown) => String(s ?? '').replace(/\{\{[^}]*\}\}/g, '…').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();

/** Questions in reading order; groups, contact-info and address blocks are opened up. */
export function flatFields(fields: unknown, depth = 0): Json[] {
  const out: Json[] = [];
  for (const f of Array.isArray(fields) ? fields : []) {
    if (['group', 'contact_info', 'address'].includes(String(f?.type)) && depth < 4) out.push(...flatFields(f.properties?.fields, depth + 1));
    else if (f) out.push(f);
  }
  return out;
}

export function typeformField(f: Json): NonNullable<RForm['fields']>[number] | undefined {
  const label = recall(f.title) || 'Question';
  const required = !!f.validations?.required;
  const choices = (): string[] => (Array.isArray(f.properties?.choices) ? f.properties.choices.map((c: Json) => String(c.label ?? '')).filter(Boolean) : []);
  switch (f.type) {
    case 'short_text':
    case 'website':
      return { label, type: 'text', required };
    case 'long_text':
      return { label, type: 'textarea', required };
    case 'email':
      return { label, type: 'email', required };
    case 'phone_number':
      return { label, type: 'phone', required };
    case 'number':
    case 'rating':
    case 'opinion_scale':
    case 'nps':
      return { label, type: 'number', required };
    case 'yes_no':
      return { label, type: 'radio', required, options: ['Yes', 'No'] };
    case 'legal':
      return { label, type: 'checkbox', required };
    case 'multiple_choice':
    case 'picture_choice':
      return { label, type: f.properties?.allow_multiple_selection ? 'checkbox' : 'radio', required, options: choices() };
    case 'dropdown':
      return { label, type: 'select', required, options: choices() };
    case 'date':
      return { label, type: 'date', required };
    case 'file_upload':
    case 'matrix':
    case 'ranking':
      return { label: `${label} (${f.type === 'file_upload' ? 'File uploads on Typeform' : f.type === 'matrix' ? 'Matrix question' : 'Ranking'}: please replace)`, type: 'text', required: false };
    default:
      // statement, payment, … carry no answer
      return undefined;
  }
}

export function typeformForm(def: Json): RForm {
  const fields = flatFields(def.fields).map(typeformField).filter((x): x is NonNullable<ReturnType<typeof typeformField>> => !!x);
  const skipped = flatFields(def.fields).filter((f) => !typeformField(f)).length;
  const logic = Array.isArray(def.logic) && def.logic.length;
  return {
    kind: 'form',
    ext: `f:${def.id}`,
    name: String(def.title ?? `Form ${def.id}`),
    fields,
    note: ['From Typeform – please check', logic ? 'Typeform logic (jumps) has not been carried over' : '', skipped ? `${skipped} Blocks without a response (explanations, payment) are missing` : ''].filter(Boolean).join(' · '),
  };
}

async function* pagedForms(h: VendorHttp, ctx: StepCtx): AsyncGenerator<Json[]> {
  for (let page = 1; page <= 200; page++) {
    if (ctx.cancelled()) return;
    const j = await h.get('/forms', { page, page_size: 200 });
    const items: Json[] = Array.isArray(j?.items) ? j.items : [];
    if (!items.length) return;
    yield items;
    if (page >= Number(j?.page_count ?? 1)) return;
  }
}

// --- responses --------------------------------------------------------------------------------------------------

/** One answer as text (a list for several choices). */
export function answerText(a: Json): string | string[] | undefined {
  switch (a?.type) {
    case 'text':
      return a.text;
    case 'email':
      return a.email;
    case 'phone_number':
      return a.phone_number;
    case 'url':
      return a.url;
    case 'number':
      return a.number === undefined ? undefined : String(a.number);
    case 'boolean':
      return a.boolean === undefined ? undefined : a.boolean ? 'Yes' : 'No';
    case 'date':
      return a.date ? String(a.date).slice(0, 10) : undefined;
    case 'choice':
      return a.choice?.label ?? a.choice?.other;
    case 'choices': {
      const list = [...(Array.isArray(a.choices?.labels) ? a.choices.labels : []), ...(a.choices?.other ? [a.choices.other] : [])].map(String);
      return list.length ? list : undefined;
    }
    case 'file_url':
      return a.file_url ? `File on Typeform: ${a.file_url}` : undefined;
    case 'payment':
      return a.payment ? `${a.payment.amount ?? ''} ${a.payment.currency ?? ''}`.trim() : undefined;
    default:
      return undefined;
  }
}

export function typeformResponse(r: Json, def: Json, wantContact: boolean): { submission: RSubmission; contact?: RContact } {
  const titles = new Map<string, string>(flatFields(def.fields).map((f) => [String(f.id), recall(f.title) || 'Question']));
  const answers: Record<string, string | string[]> = {};
  let email: string | undefined;
  let phone: string | undefined;
  let name: string | undefined;
  for (const a of Array.isArray(r.answers) ? r.answers : []) {
    const q = titles.get(String(a.field?.id)) ?? recall(a.field?.ref) ?? 'Question';
    const v = answerText(a);
    if (v === undefined || v === '') continue;
    let key = q;
    for (let i = 2; key in answers; i++) key = `${q} (${i})`;
    answers[key] = v;
    if (a.type === 'email' && !email) email = String(a.email).trim();
    else if (a.type === 'phone_number' && !phone) phone = String(a.phone_number);
    else if (a.type === 'text' && !name && /name|heiß|heiss/i.test(q) && !/firma|company|unternehm|nutzer|user|benutzer/i.test(q)) name = String(a.text);
  }
  for (const [k, v] of Object.entries((r.hidden ?? {}) as Record<string, unknown>)) if (v !== undefined && v !== null && v !== '') answers[`Hidden field: ${k}`] = String(v);
  const meta: Record<string, string> = {};
  for (const k of ['referer', 'platform', 'browser']) if (r.metadata?.[k]) meta[k] = clip(r.metadata[k], 300);
  const form = `f:${def.id}`;
  const contactExt = email ? `e:${email.toLowerCase()}` : undefined;
  const submission: RSubmission = { kind: 'submission', ext: `r:${r.token ?? r.response_id}`, form, answers, contact: contactExt, contact_hint: email ? { email, name } : undefined, at: toIso(r.submitted_at ?? r.landed_at), meta };
  if (!wantContact || !email) return { submission };
  const n = nameParts(name);
  return {
    submission,
    contact: {
      kind: 'contact',
      ext: contactExt!,
      values: { email, first_name: n.first, last_name: n.last, phone },
      consent: 'unknown',
      created_at: toIso(r.submitted_at ?? r.landed_at),
      proof: [{ basis: 'none', method: `Response in the Typeform form “${clip(def.title, 80)}” (Typeform does not recognise consent to receive advertising)`, channel: 'email' }],
    },
  };
}

// --- steps ------------------------------------------------------------------------------------------------------

const steps = (parts: PartKey[]): StepDef[] => {
  const out: StepDef[] = [];
  if (parts.includes('forms'))
    out.push({
      id: 'forms',
      label: 'Formulare',
      part: 'forms',
      async *run(ctx): AsyncGenerator<Batch> {
        for await (const items of pagedForms(ctx.http, ctx)) {
          const records: RForm[] = [];
          for (const f of items) {
            const def = await ctx.http.get(`/forms/${seg(f.id)}`);
            records.push(typeformForm(def));
          }
          yield { records };
        }
      },
    });
  if (parts.includes('submissions') || parts.includes('contacts'))
    out.push({
      id: 'responses',
      label: 'Responses',
      part: parts.includes('submissions') ? 'submissions' : 'contacts',
      async *run(ctx): AsyncGenerator<Batch> {
        const wantSubmissions = ctx.parts.includes('submissions');
        const wantContacts = ctx.parts.includes('contacts');
        const resume = ctx.cursor as { form?: string; after?: string; done?: boolean } | undefined;
        let skipping = !!resume?.form;
        const seen = new Set<string>();
        for await (const items of pagedForms(ctx.http, ctx)) {
          for (const f of items) {
            let after: string | undefined;
            if (skipping) {
              if (String(f.id) !== resume!.form) continue;
              skipping = false;
              if (resume!.done) continue;
              after = resume!.after;
            }
            const def = await ctx.http.get(`/forms/${seg(f.id)}`);
            for (;;) {
              if (ctx.cancelled()) return;
              const j = await ctx.http.get(`/forms/${seg(f.id)}/responses`, { page_size: PAGE, response_type: 'completed', sort: 'submitted_at,asc', ...(after ? { after } : {}) });
              const list: Json[] = Array.isArray(j?.items) ? j.items : [];
              const records: (RSubmission | RContact)[] = [];
              for (const r of list) {
                const x = typeformResponse(r, def, wantContacts);
                if (x.contact && !seen.has(x.contact.ext)) (seen.add(x.contact.ext), records.push(x.contact));
                if (wantSubmissions) records.push(x.submission);
              }
              after = list.length ? String(list[list.length - 1].token) : undefined;
              yield { records, cursor: after && list.length >= 1 ? { form: String(f.id), after } : { form: String(f.id), done: true }, total: undefined };
              if (!list.length) break;
            }
          }
        }
      },
    });
  return out;
};

// --- describe ---------------------------------------------------------------------------------------------------

const CONTACT_FIELDS: SourceField[] = [
  { ref: 'email', label: 'Email', type: 'email', std: 'email', group: 'standard' },
  { ref: 'first_name', label: 'First name', type: 'text', std: 'first_name', group: 'standard' },
  { ref: 'last_name', label: 'Surname', type: 'text', std: 'last_name', group: 'standard' },
  { ref: 'phone', label: 'Phone', type: 'phone', std: 'phone', group: 'standard' },
];

async function describe(h: VendorHttp, parts: PartKey[]) {
  const counts: CountRow[] = [];
  const warnings: string[] = [];
  const count = counter(counts);
  const s = stubCtx(h, parts);
  const forms: Json[] = [];
  const ensure = async () => {
    if (forms.length) return;
    for await (const items of pagedForms(h, s)) forms.push(...items);
  };
  if (parts.includes('forms')) await count('forms', 'forms', 'Formulare', async () => (await ensure(), forms.length));
  if (parts.includes('submissions') || parts.includes('contacts')) {
    await count(parts.includes('submissions') ? 'submissions' : 'contacts', 'responses', 'Replies sent', async () => {
      await ensure();
      let n = 0;
      for (const f of forms.slice(0, 60)) n += Number((await h.get(`/forms/${seg(f.id)}/responses`, { page_size: 1, response_type: 'completed' }))?.total_items ?? 0);
      return { n, capped: forms.length > 60 };
    });
    warnings.push('Typeform only delivers very recent responses (e.g. from the last 30 minutes) at a later stage – if necessary, run the migration again later; responses that have already been imported will not be duplicated.');
  }
  return { counts, fields: parts.includes('contacts') ? CONTACT_FIELDS : [], warnings };
}

export const TYPEFORM: SourceDef = {
  key: 'typeform',
  label: 'Typeform',
  tagline: 'Forms and all submitted answers, senders as contacts',
  credentials: [
    { key: 'token', label: 'Personal access token', secret: true, placeholder: 'tfp_…', hint: 'Typeform → Account → ‘Personal tokens’ → ‘Generate new token’ with the permissions ‘Forms: Read’ and ‘Responses: Read’' },
    { key: 'data_center', label: 'Data centre (optional)', optional: true, placeholder: 'us or eu', hint: '"eu" if your account is hosted in the EU data centre (address: admin.eu.typeform.com), otherwise leave it blank' },
  ],
  howto: [
    'In Typeform, click on your profile picture in the top right-hand corner → ‘Account’ → ‘Personal tokens’ → ‘Generate token’. Permissions: ‘Forms: Read’ and ‘Responses: Read’ are sufficient.',
    'Paste the token here (if your account is hosted in the EU data centre, also enter ‘eu’). HyperLevel only reads the data and does not make any changes in Typeform.',
    'After the move, delete the token from Typeform.',
  ],
  limits: [
    'Logic (jumps), designs, welcome and thank-you pages, calculations and ratings – the questions and their order are included',
    'File uploads (the files are stored on Typeform; a link to them is included in the response), payments, and matrix or ranking questions (these become text fields)',
    'Incomplete responses (abandoned forms), webhooks, integrations and reports',
    'Typeform does not recognise consent to receive marketing communications: anyone who has replied is marked as ‘without consent to receive marketing communications’ in the consent record',
  ],
  parts: [
    { key: 'forms', label: 'Forms → Forms (please check)', on: true, note: 'Questions with a type, a mandatory field and multiple-choice options; a consent tick box is added at the end. Each form is named “… (from Typeform, please check)”.' },
    { key: 'submissions', label: 'Replies → Replies to the forms', on: true, note: 'With the date and the questions as columns; no notifications, no workflow. This requires the ‘Forms’ section (either now or from a previous migration).' },
    { key: 'contacts', label: 'Sender’s email address → Contacts', on: false, note: 'Typeform does not recognise consent for marketing purposes: contacts are marked as ‘without marketing consent’ in the consent record – newsletters are only sent once new consent has been given. Without this step, replies are only assigned to existing contacts (same email address).' },
  ],
  exports: [],
  http,
  async connect(creds, deps): Promise<Account> {
    const h = http(creds, {}, deps);
    const me = await h.get('/me');
    if (!me?.user_id && !me?.email) throw new UmzugError(401, 'Typeform: Login details are invalid or have expired');
    return { account: `tf-${me.user_id ?? String(me.email).toLowerCase()}`, label: `${me.alias ?? me.email ?? 'Typeform'}${typeformBase(creds.data_center).includes('.eu.') ? ' (EU)' : ''}`, meta: {} };
  },
  describe: (h, parts) => describe(h, parts),
  steps: (parts) => steps(parts),
};
