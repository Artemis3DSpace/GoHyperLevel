import { createHash } from 'node:crypto';
import type { Account, Batch, CountRow, PartKey, RReference, RTagRec, SourceDef, SourceField, StepDef } from './umzug-core.js';
import { UmzugError, VendorHttp } from './umzug-http.js';
import { cell, type Json } from './umzug-flow.js';
import { counter } from './umzug-lib.js';

/**
 * ManyChat (Page API, https://api.manychat.com, header `Authorization: Bearer <page id>:<token>`). The API cannot list subscribers –
 * only look one up by id, name or field – so the contacts come from the export file (the generic reader, with the opt-in columns of
 * the export written into the consent ledger). The API gives what the file does not: the account's tags (created, so they exist
 * before the contacts arrive), and – as a reference list in the wiki – flows, tags, custom fields and bot field names, which
 * is what you need to rebuild the automations. Bot field values are never read into the list (they often hold secrets).
 */

const BASE = 'https://api.manychat.com';

const http = (creds: Record<string, string>, _meta: Record<string, string>, deps: { fetch?: any; sleep?: any; pauseMs?: number }) =>
  new VendorHttp({
    vendor: 'ManyChat',
    base: BASE,
    headers: () => ({ authorization: `Bearer ${creds.api_token ?? ''}` }),
    fetch: deps.fetch,
    sleep: deps.sleep,
    pauseMs: deps.pauseMs ?? 120,
    errorText: (b) => (typeof b?.message === 'string' ? b.message : typeof b?.details?.messages?.[0]?.message === 'string' ? b.details.messages[0].message : undefined),
  });

/** ManyChat wraps every answer in `{ status, data }`; a body with status "error" is an error even with HTTP 200. */
async function call(h: VendorHttp, path: string): Promise<any> {
  const j = await h.get(path);
  if (j?.status && j.status !== 'success') throw new UmzugError(400, `ManyChat: ${String(j.message ?? j.status).slice(0, 200)}`, path);
  return j?.data;
}
const list = (d: any): Json[] => (Array.isArray(d) ? d : []);

async function describe(h: VendorHttp, parts: PartKey[]) {
  const counts: CountRow[] = [];
  const fields: SourceField[] = [];
  const count = counter(counts);
  if (parts.includes('contacts')) {
    await count('contacts', 'tags', 'Tags', async () => list(await call(h, '/fb/page/getTags')).length);
    counts.push({ part: 'contacts', key: 'subscribers', label: 'Contacts', total: null, error: 'The ManyChat interface does not mention a contact list – the contacts are imported via the export file (the ‘Upload export file’ tab)' });
  }
  if (parts.includes('reference')) {
    await count('reference', 'flows', 'Flows', async () => list((await call(h, '/fb/page/getFlows'))?.flows).length);
    await count('reference', 'fields', 'Custom fields', async () => list(await call(h, '/fb/page/getCustomFields')).length);
  }
  return { counts, fields, warnings: ['ManyChat cannot list contacts via the API (only look them up individually). Export them from ManyChat as a file and upload it via ‘Upload export file’ – there, they will be assigned tags, fields and consent status from the opt-in columns.'] };
}

const TYPE: Record<string, string> = { text: 'Text', number: 'Number', date: 'Date', datetime: 'Date and time', boolean: 'Yes/No', array: 'List' };

const steps = (): StepDef[] => [
  {
    id: 'tags',
    label: 'Tags',
    part: 'contacts',
    async *run(ctx): AsyncGenerator<Batch> {
      const tags = list(await call(ctx.http, '/fb/page/getTags'));
      yield { records: tags.filter((t) => t.name).map((t): RTagRec => ({ kind: 'tag', name: String(t.name) })), cursor: undefined };
    },
  },
  {
    id: 'reference',
    label: 'Flows, tags and fields → Reference list',
    part: 'reference',
    async *run(ctx): AsyncGenerator<Batch> {
      const flowsData: Json = (await call(ctx.http, '/fb/page/getFlows')) ?? {};
      const flows = list(flowsData.flows);
      const folders = new Map(list(flowsData.folders).map((f) => [String(f.id), String(f.name ?? f.id)]));
      const tags = list(await call(ctx.http, '/fb/page/getTags'));
      const fields = list(await call(ctx.http, '/fb/page/getCustomFields'));
      const bot = list(await call(ctx.http, '/fb/page/getBotFields').catch(() => []));
      const body = [
        '# ManyChat account: Flows, tags and fields',
        '',
        `As at ${new Date().toISOString().slice(0, 10)}. This list is a **reminder** to help you recreate the flows: ManyChat’s interface provides the names of the flows, not their content (messages, conditions, buttons). Recreate every flow you need in HyperLevel as a workflow or chat sequence, and check that nothing is missing before cancelling.`,
        '',
        `## Flows (${flows.length})`,
        '',
        ...(flows.length ? ['| Flow | Folder | ID |', '| --- | --- | --- |', ...flows.map((f) => `| ${cell(f.name) || '–'} | ${cell(folders.get(String(f.folder_id))) || '–'} | ${cell(f.ns) || '–'} |`)] : ['_No flows._']),
        '',
        `## Tags (${tags.length})`,
        '',
        tags.length ? tags.map((t) => `- ${cell(t.name)}`).join('\n') : '_No tags._',
        '',
        `## Custom fields (${fields.length})`,
        '',
        ...(fields.length ? ['| Field | Type | Description |', '| --- | --- | --- |', ...fields.map((f) => `| ${cell(f.name)} | ${cell(TYPE[String(f.type)] ?? f.type) || '–'} | ${cell(f.description) || '–'} |`)] : ['_No custom fields._']),
        '',
        `## Bot fields (${bot.length})`,
        '',
        bot.length ? `Just the names – the values do not belong on a list (they often contain keys or login details):

${bot.map((f) => `- ${cell(f.name)} (${cell(TYPE[String(f.type)] ?? f.type) || '–'})`).join('\n')}` : '_No bot fields._',
      ].join('\n');
      if (flows.length) ctx.warn(`Flows: ${flows.length} Flow${flows.length === 1 ? '' : 's'} as a reference list in the wiki (under ‘Relocation’) – ManyChat does not provide the content; you’ll have to recreate it yourself.`);
      yield { records: [{ kind: 'reference', ext: 'account', title: 'ManyChat account: Flows, tags and fields', body } satisfies RReference], cursor: undefined };
    },
  },
];

export const MANYCHAT: SourceDef = {
  key: 'manychat',
  label: 'ManyChat',
  tagline: 'Contacts from the export file with channels, tags and fields — plus tags and the flow list via the API',
  credentials: [{ key: 'api_token', label: 'API key', secret: true, placeholder: '123456789:abcdef…', hint: 'ManyChat → Settings → ‘API’ → ‘Generate Your API Key’ (Pro plan)' }],
  howto: [
    'In ManyChat, click on ‘Settings’ → ‘API’ → ‘Generate Your API Key’ in the bottom-left corner (this feature is included in the Pro plan). Paste the key – which begins with the page number, a colon and the token – here.',
    'The interface cannot list contacts. You should therefore export them from ManyChat as a file (Contacts → ‘Export’ or via the Bulk menu) and upload the file via ‘Upload export file’: names, email addresses, telephone numbers, tags, custom fields and the opt-in columns will be included.',
    'HyperLevel uses the key to create the tags and writes a list of your flows to the wiki. This is read-only – nothing changes in ManyChat.',
  ],
  limits: [
    'Contacts via the interface (ManyChat does not provide a list – use the export file)',
    'The content of the flows (messages, conditions, buttons) – only names and folders are included in the wiki as a reference list',
    'Conversation history, live chat messages and broadcast statistics',
    'Channel connections (Instagram, WhatsApp, Messenger, Telegram) and templates – you set these up in HyperLevel; a contact’s channel identifiers (e.g. Instagram ID) are only valid in ManyChat',
    'Bot field values (these are not included in the list for security reasons)',
  ],
  parts: [
    { key: 'contacts', label: 'Create tags for the account', on: true, note: 'The contacts themselves are imported via the export file.' },
    { key: 'reference', label: 'Flows, tags and fields → Reference list in the wiki', on: true, note: 'Names, folders and types as a reminder to help you recreate them.' },
  ],
  exports: [
    { key: 'contacts', label: 'Export contacts (CSV)', accept: ['.csv'], describe: 'ManyChat → Contacts → Export (CSV). Consent is recorded in the ‘Opt-in Email’ / ‘Opt-in Phone’ columns; ‘Subscribed’ = no is marked as ‘Do Not Disturb’.', part: 'contacts' },
  ],
  http,
  async connect(creds, deps): Promise<Account> {
    const h = http(creds, {}, deps);
    const d = (await call(h, '/fb/page/getInfo')) ?? {};
    const id = String(d.id ?? '');
    return { account: /^\d{3,25}$/.test(id) ? `page-${id}` : `key-${createHash('sha256').update(String(creds.api_token ?? '')).digest('hex').slice(0, 10)}`, label: String(d.name ?? 'ManyChat-Seite').slice(0, 120), meta: {} };
  },
  describe: (h, parts) => describe(h, parts),
  steps: (parts) => steps().filter((s) => parts.includes(s.part)),
};
