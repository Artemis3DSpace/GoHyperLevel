import type { Account, Batch, CountRow, PartKey, RActivity, RCompany, RContact, SourceDef, SourceField, StepCtx, StepDef } from './umzug-core.js';
import { documentActivity } from './umzug-crm.js';
import type { Json } from './umzug-flow.js';
import { UmzugError, VendorHttp } from './umzug-http.js';
import { counter } from './umzug-lib.js';
import { toIso } from './umzug-text.js';

/**
 * Lexware Office (formerly lexoffice; public API, https://api.lexware.io/v1, an API key): customers → contacts (a company becomes a company
 * with its contact person as contact), documents (invoices, credit notes, quotations, order confirmations, delivery notes, reminders) →
 * read-only entries in the contact's history: number, date, amount, status. They are NOT invoices of HyperLevel: they take no number of the
 * invoice ranges, are not frozen or sent, and change no bookkeeping – the originals (with their PDFs) stay at Lexware. The API allows
 * two requests a second and 25 entries per page; a 429 waits and retries.
 */

const API = 'https://api.lexware.io/v1';
const PAGE = 25;

const http = (creds: Record<string, string>, _meta: Record<string, string>, deps: { fetch?: any; sleep?: any; pauseMs?: number }) =>
  new VendorHttp({
    vendor: 'Lexware Office',
    base: API,
    headers: () => ({ authorization: `Bearer ${String(creds.token ?? '').trim()}` }),
    fetch: deps.fetch,
    sleep: deps.sleep,
    // two requests a second
    pauseMs: deps.pauseMs ?? 520,
    errorText: (b) => (typeof b?.message === 'string' ? b.message : Array.isArray(b?.IssueList) && b.IssueList[0]?.i18nKey ? String(b.IssueList[0].i18nKey) : undefined),
  });

async function* pages(h: VendorHttp, path: string, query: Record<string, unknown>, ctx: StepCtx, from = 0): AsyncGenerator<{ items: Json[]; next: number | undefined; total: number | undefined }> {
  for (let page = from; page < 100_000; page++) {
    if (ctx.cancelled()) return;
    const j = await h.get(path, { ...query, page, size: PAGE });
    const items: Json[] = Array.isArray(j?.content) ? j.content : [];
    const more = items.length > 0 && j?.last !== true && (j?.totalPages === undefined || page + 1 < Number(j.totalPages));
    yield { items, next: more ? page + 1 : undefined, total: Number.isFinite(Number(j?.totalElements)) ? Number(j.totalElements) : undefined };
    if (!more) return;
  }
}

const first = (o: Json | undefined, ...keys: string[]): string | undefined => {
  for (const k of keys) {
    const v = Array.isArray(o?.[k]) ? o![k].find((x: unknown) => typeof x === 'string' && x.trim()) : undefined;
    if (v) return String(v).trim();
  }
  return undefined;
};

// --- contacts ---------------------------------------------------------------------------------------------------

/** A lexoffice contact as company (when it is one) and the HyperLevel contacts that stand for it. */
export function lexofficeContacts(c: Json): { company?: RCompany; contacts: RContact[] } {
  const addr = c.addresses?.billing?.[0] ?? c.addresses?.shipping?.[0] ?? {};
  const common: Record<string, unknown> = {
    address: addr.street,
    city: addr.city,
    postal_code: addr.zip,
    country: addr.countryCode,
    customer_number: c.roles?.customer?.number !== undefined ? String(c.roles.customer.number) : undefined,
    note: c.note,
  };
  const orgName = c.company?.name ? String(c.company.name) : undefined;
  const companyMail = first(c.emailAddresses, 'business', 'office', 'private', 'other');
  const companyPhone = first(c.phoneNumbers, 'business', 'office', 'mobile', 'private', 'other');
  const mk = (ext: string, v: Record<string, unknown>): RContact => {
    return { kind: 'contact', ext, values: { ...common, company: orgName, tax_number: c.company?.taxNumber, vat_id: c.company?.vatRegistrationId, ...v }, consent: 'unknown', org: orgName ? `co:${c.id}` : undefined, org_name: orgName, proof: [{ basis: 'none', method: 'Customer in Lexware Office (Lexware does not recognise consent to receive advertising)', channel: 'email' }] };
  };
  if (orgName) {
    const persons: Json[] = Array.isArray(c.company?.contactPersons) ? c.company.contactPersons : [];
    // the primary person (else the first) is the contact the documents are filed under
    const main = persons.find((p) => p.primary) ?? persons[0];
    const rest = persons.filter((p) => p !== main);
    const contacts: RContact[] = [];
    contacts.push(main ? mk(`c:${c.id}`, { first_name: main.firstName, last_name: main.lastName || orgName, email: main.emailAddress ?? companyMail, phone: main.phoneNumber ?? companyPhone }) : mk(`c:${c.id}`, { last_name: orgName, email: companyMail, phone: companyPhone }));
    rest.forEach((p, i) => {
      if (p.emailAddress || p.firstName || p.lastName) contacts.push(mk(`c:${c.id}:${i + 1}`, { first_name: p.firstName, last_name: p.lastName, email: p.emailAddress, phone: p.phoneNumber, note: undefined, customer_number: common.customer_number }));
    });
    return {
      company: { kind: 'company', ext: `co:${c.id}`, name: orgName, address: addr.street, city: addr.city, postal_code: addr.zip, country: addr.countryCode, phone: companyPhone },
      contacts,
    };
  }
  const p = c.person ?? {};
  return { contacts: [mk(`c:${c.id}`, { first_name: p.firstName, last_name: p.lastName, email: first(c.emailAddresses, 'private', 'business', 'office', 'other'), phone: first(c.phoneNumbers, 'mobile', 'private', 'business', 'office', 'other') })] };
}

// --- documents --------------------------------------------------------------------------------------------------

const TYPE: Record<string, string> = { invoice: 'Invoice', creditnote: 'Credit note', quotation: 'Quote', orderconfirmation: 'Order Confirmation', deliverynote: 'Delivery note', downpaymentinvoice: 'Interim invoice', dunning: 'Payment reminder' };
const STATUS: Record<string, string> = { open: 'open', paid: 'paid', paidoff: 'settled', voided: 'cancelled', overdue: 'overdue', accepted: 'accepted', rejected: 'rejected', sepadebit: 'via direct debit', transferred: 'bank transfer' };
const VOUCHER_TYPES = Object.keys(TYPE).join(',');
// Drafts are no documents yet: they are not read.
const VOUCHER_STATUS = Object.keys(STATUS).join(',');

export function lexofficeDocument(v: Json): RActivity | undefined {
  if (!v?.id || !v?.contactId) return undefined;
  const type = String(v.voucherType ?? '').toLowerCase();
  return documentActivity({
    vendor: 'Lexware Office',
    ext: `v:${v.id}`,
    contact: `c:${v.contactId}`,
    label: TYPE[type] ?? String(v.voucherType ?? 'Beleg'),
    number: v.voucherNumber ? String(v.voucherNumber) : undefined,
    date: toIso(v.voucherDate)?.slice(0, 10),
    due: toIso(v.dueDate)?.slice(0, 10),
    status: STATUS[String(v.voucherStatus ?? '').toLowerCase()] ?? (v.voucherStatus ? String(v.voucherStatus) : undefined),
    total: v.totalAmount === undefined ? undefined : Number(v.totalAmount),
    open: v.openAmount === undefined ? undefined : Number(v.openAmount),
    currency: v.currency,
    contactName: v.contactName,
  });
}

// --- steps ------------------------------------------------------------------------------------------------------

const steps = (): StepDef[] => [
  {
    id: 'contacts',
    label: 'Customers → Contacts and Companies',
    part: 'contacts',
    async *run(ctx): AsyncGenerator<Batch> {
      for await (const pg of pages(ctx.http, '/contacts', { customer: true, sort: 'createdDate,ASC' }, ctx, Number(ctx.cursor) || 0)) {
        const records: (RCompany | RContact)[] = [];
        for (const c of pg.items.filter((x) => !x.archived)) {
          const x = lexofficeContacts(c);
          if (x.company) records.push(x.company);
          records.push(...x.contacts);
        }
        yield { records, cursor: pg.next, total: pg.total };
      }
    },
  },
  {
    id: 'documents',
    label: 'Documents → Contact history',
    part: 'documents',
    async *run(ctx): AsyncGenerator<Batch> {
      for await (const pg of pages(ctx.http, '/voucherlist', { voucherType: VOUCHER_TYPES, voucherStatus: VOUCHER_STATUS, archived: false, sort: 'voucherDate,ASC' }, ctx, Number(ctx.cursor) || 0)) {
        const records = pg.items.map(lexofficeDocument).filter((x): x is RActivity => !!x);
        yield { records, cursor: pg.next, total: pg.total };
      }
    },
  },
];

// --- describe ---------------------------------------------------------------------------------------------------

const FIELDS: SourceField[] = [
  { ref: 'email', label: 'Email', type: 'email', std: 'email', group: 'standard' },
  { ref: 'first_name', label: 'First name', type: 'text', std: 'first_name', group: 'standard' },
  { ref: 'last_name', label: 'Surname', type: 'text', std: 'last_name', group: 'standard' },
  { ref: 'phone', label: 'Phone', type: 'phone', std: 'phone', group: 'standard' },
  { ref: 'company', label: 'Company', type: 'text', std: 'company', group: 'standard' },
  { ref: 'address', label: 'Street', type: 'text', std: 'address', group: 'standard' },
  { ref: 'city', label: 'Town / city', type: 'text', std: 'city', group: 'standard' },
  { ref: 'postal_code', label: 'Postcode', type: 'text', std: 'postal_code', group: 'standard' },
  { ref: 'country', label: 'Country', type: 'text', std: 'country', group: 'standard' },
  { ref: 'customer_number', label: 'Customer number', type: 'text', group: 'custom' },
  { ref: 'tax_number', label: 'Tax number', type: 'text', group: 'custom' },
  { ref: 'vat_id', label: 'VAT ID', type: 'text', group: 'custom' },
  { ref: 'note', label: 'Note', type: 'textarea', preset: 'note', group: 'custom' },
];

async function describe(h: VendorHttp, parts: PartKey[]) {
  const counts: CountRow[] = [];
  const warnings: string[] = [];
  const count = counter(counts);
  const totalOf = async (path: string, query: Record<string, unknown>) => Number((await h.get(path, { ...query, page: 0, size: 1 }))?.totalElements ?? 0);
  if (parts.includes('contacts')) await count('contacts', 'contacts', 'Customers (suppliers are not included)', () => totalOf('/contacts', { customer: true }));
  if (parts.includes('documents')) {
    await count('documents', 'documents', 'Documents (invoices, credit notes, quotations, etc., excluding drafts)', () => totalOf('/voucherlist', { voucherType: VOUCHER_TYPES, voucherStatus: VOUCHER_STATUS, archived: false }));
    warnings.push('The documents appear only as entries in the contact history (number, date, amount, status) – not as invoices in HyperLevel: they are not assigned an invoice number, are not recorded permanently and do not affect the accounts. The original PDF files remain with Lexware – make sure to export everything before cancelling your subscription (retention period: 8 or 10 years).');
  }
  if (parts.includes('contacts') || parts.includes('documents')) warnings.push('Lexware Office allows two queries per second and 25 entries per page – if there are a lot of documents, the transfer will take a correspondingly long time; it can be paused and resumed.');
  return { counts, fields: parts.includes('contacts') ? FIELDS : [], warnings };
}

export const LEXOFFICE: SourceDef = {
  key: 'lexoffice',
  label: 'Lexware Office (lexoffice)',
  tagline: 'Customers as contacts and companies, documents as contact history',
  credentials: [{ key: 'token', label: 'API key', secret: true, placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', hint: 'Lexware Office → Settings → Public API (app.lexware.de/addons/public-api) → ‘Create key’' }],
  howto: [
    'In Lexware Office (lexoffice), go to app.lexware.de/addons/public-api to create a new API key and copy it.',
    'Paste the key here. HyperLevel is read-only and does not make any changes to Lexware.',
    'After moving house, delete the key in Lexware. Important: By law, invoices and receipts must be kept for 8 or 10 years – export them (e.g. via the DATEV export function or as PDFs) and ensure you retain access to your accounts before cancelling your subscription.',
  ],
  limits: [
    'Invoices, credit notes and all other documents are NOT recorded as invoices in HyperLevel, but only as a history entry for the contact (number, date, amount, status) – without a PDF, without line items, and without an invoice number from the HyperLevel numbering range',
    'The bookkeeping itself: supplier invoices, journal entries, payments, accounts, advance VAT returns and the cash book',
    'Items and services, document templates, recurring invoices and payment terms',
    'Suppliers (only customers are imported) and archived contacts; draft documents',
    'Lexware does not recognise consent to receive marketing: customers are marked as ‘without consent to receive marketing’ in the consent record – invoices and services are sent as normal, whilst newsletters are only sent once new consent has been given',
  ],
  parts: [
    { key: 'contacts', label: 'Customers → Contacts and Companies', on: true, note: 'A company is created with its main contact person listed as the contact (with additional people listed as further contacts); customer number, tax number and VAT number are included as fields.' },
    { key: 'documents', label: 'Documents → Contact history (view only)', on: true, note: 'Invoices, credit notes, quotations, order confirmations, delivery notes and reminders are recorded in the history. This includes the ‘Customers’ section (current or from a previous move).' },
  ],
  exports: [],
  http,
  async connect(creds, deps): Promise<Account> {
    const h = http(creds, {}, deps);
    const p = await h.get('/profile');
    if (!p?.organizationId) throw new UmzugError(401, 'Lexware Office: Login details are invalid or have expired');
    return { account: `lx-${p.organizationId}`, label: String(p.companyName ?? 'Lexware Office'), meta: {} };
  },
  describe: (h, parts) => describe(h, parts),
  steps: (parts) => steps().filter((s) => parts.includes(s.part)),
};
