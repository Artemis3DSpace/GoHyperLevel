import type { Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { SOURCE_KEYS, SOURCE_LABELS, PART_KEYS } from '../services/umzug-core.js';
import type { Tool } from './mcp.js';

/**
 * MCP tools of the Umzug assistant and the deliverability wizard (HyperLevel Agent, Claude, ChatGPT, Codex). Thin relays
 * onto the REST routes (modules/umzug.ts, umzug-mailcheck.ts), so the key's sub-account, member rights and the audit
 * log apply. Credentials are never accepted here – they are entered in the app (Einstellungen → Umzug).
 */

const LOC = { location_id: { type: 'string', description: 'Target sub-account/project ID (from ghl_list_projects) – this is where the data will be imported' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const RO = { readOnlyHint: true, openWorldHint: true };
const W = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
/** Straight from the registry (services/umzug-core.ts): a new source shows up here without an edit. */
const SOURCES: string[] = [...SOURCE_KEYS];
const SOURCE_NAMES = SOURCE_KEYS.map((k) => SOURCE_LABELS[k]).join(', ');
const link = (path: string) => `/app/${path}`;

type Caller = Parameters<Tool['run']>[0];
/** Agency callers name the sub-account; a key bound to one sub-account may only name its own. */
function loc(call: Caller, a: Record<string, any>): string | undefined {
  if (call.agency) {
    if (!a.location_id) throw new HttpError(400, 'location_id is missing (from ghl_list_projects)');
    return String(a.location_id);
  }
  if (a.location_id && a.location_id !== call.locationId) throw new HttpError(403, 'This key is valid for one sub-account only');
  return undefined;
}

const SHAPE =
  `source = ${SOURCE_KEYS.slice(0, -1).join(', ')} or ${SOURCE_KEYS[SOURCE_KEYS.length - 1]}. The source is either the API connection (which must first be set up in the interface under Settings → Migration – this tool does not accept login details) or uploaded export files (file_ids). parts = whatever is included (default: everything suggested by the source).`;

const jobBrief = (j: any) => ({
  id: j.id,
  source: j.source_label ?? j.source,
  kind: j.kind === 'dry_run' ? 'Dry run' : 'Import',
  status: j.status,
  percent: j.percent,
  current_step: j.step_label,
  processed: j.processed,
  total: j.total,
  steps: (j.steps ?? []).map((s: any) => `${s.done ? '✓' : '·'} ${s.label}`),
  report: (j.report ?? []).map((l: any) => `${l.label}: ${l.created} new, ${l.updated} updated${l.skipped ? `, ${l.skipped} skipped` : ''}${l.failed ? `, ${l.failed} Error` : ''}`),
  warnings: (j.warnings ?? []).slice(0, 15),
  warnings_total: (j.warnings ?? []).length,
  notes: (j.notes ?? []).slice(0, 8),
  error: j.error ?? undefined,
  undone: !!j.undone_at,
  created_at: j.created_at,
  finished_at: j.finished_at,
  link: link('settings/umzug'),
});

export const UMZUG_TOOLS: Tool[] = [
  {
    name: 'ghl_umzug_sources',
    title: 'Relocation: Sources and current status',
    description: `Migrating to HyperLevel: the sources (${SOURCE_NAMES}) with the parts that can be transferred, what CANNOT be transferred, whether the API connection is set up in the destination sub-account, uploaded export files and previous migrations. Start here if someone wants to switch from another tool. The person enters their login details in the interface (Settings → Migration, link in the reply) – never ask for API keys in chat.`,
    inputSchema: obj({ ...LOC }, []),
    annotations: RO,
    run: async (call, a) => {
      const r = await call.api('GET', '/api/umzug', { location: loc(call, a) });
      return {
        sources: (r.sources as any[]).map((s) => ({ key: s.key, label: s.label, connected: !!r.connections?.[s.key]?.connected, account: r.connections?.[s.key]?.label, parts: s.parts.map((p: any) => ({ key: p.key, label: p.label, default: p.on !== false, note: p.note })), does_not_move: s.limits, export_files: s.exports.map((e: any) => ({ kind: e.key, label: e.label, how: e.describe })), how_to_connect: s.howto })),
        uploaded_files: (r.files as any[]).map((f) => ({ id: f.id, name: f.name, kind: f.kind, rows: f.rows, source: f.source })),
        recent: (r.jobs as any[]).map(jobBrief),
        link: link('settings/umzug'),
      };
    },
  },
  {
    name: 'ghl_umzug_preview',
    title: 'Relocation: Preview with figures and field mapping',
    description: `Preview of a migration without entering any data: how many contacts, lists/tags, deals, courses … are in the source, how many of these have already been imported, which fields are being mapped to which destinations (automatically; unknown fields would be created as new custom fields), and notes. ${SHAPE}`,
    inputSchema: obj(
      {
        ...LOC,
        source: { type: 'string', enum: SOURCES },
        parts: { type: 'array', items: { type: 'string' }, description: PART_KEYS.join(', ') },
        file_ids: { type: 'array', items: { type: 'string' }, description: 'IDs of uploaded export files (ghl_umzug_sources) instead of the API connection' },
        mapping: { type: 'object', description: 'Custom mapping: Source field → Contact field (first_name, last_name, email, phone, company, address, city, postal_code, country, website, date_of_birth, source), custom:<key>, new:<type>:<label>, tag, note or blank = skip' },
      },
      ['source'],
    ),
    annotations: RO,
    run: async (call, a) => {
      const r = await call.api('POST', '/api/umzug/preview', { location: loc(call, a), body: { source: a.source, parts: a.parts, file_ids: a.file_ids, mapping: a.mapping } });
      const mapped = Object.entries(r.mapping as Record<string, string>);
      return {
        source: r.label,
        from: r.origin === 'file' ? 'Export file' : 'API connection',
        parts: r.parts,
        counts: (r.counts as any[]).map((c) => `${c.label}: ${c.total ?? 'unknown'}${c.error ? ` (${c.error})` : ''}`),
        already_imported: r.existing,
        field_mapping: mapped.slice(0, 60).map(([ref, target]) => `${(r.fields as any[]).find((f) => f.ref === ref)?.label ?? ref} → ${target || 'skip'}`),
        new_custom_fields: mapped.filter(([, t]) => t.startsWith('new:')).length,
        warnings: r.warnings,
        next: 'Run a test with `ghl_umzug_start` (dry_run: true), then start the actual process. The mapping can be fine-tuned in the interface.',
        link: link('settings/umzug'),
      };
    },
  },
  {
    name: 'ghl_umzug_start',
    title: 'Start the migration (test run or import)',
    description: `Starts a migration as a background job: with \`dry_run: true\` it performs a dry run (reads everything, writes nothing, recounts/updates and collects warnings), otherwise it performs the import. Can be run multiple times – a second run updates rather than duplicating data; Existing contacts (same email/phone number) are merged (merge: fill = fill empty fields only, overwrite = overwrite); Unsubscribers/bounces are set to ‘Do Not Disturb’; automations and sequences are created as drafts marked ‘please check’. The task can be paused, resumed and undone within the interface. Progress is tracked via ghl_umzug_status. First a test run, then the import – and only start the import after checking with the person concerned. ${SHAPE}`,
    inputSchema: obj(
      {
        ...LOC,
        source: { type: 'string', enum: SOURCES },
        parts: { type: 'array', items: { type: 'string' } },
        file_ids: { type: 'array', items: { type: 'string' } },
        dry_run: { type: 'boolean', description: 'true = Test run without writing' },
        mapping: { type: 'object', description: 'as with ghl_umzug_preview; if not specified, the automatic assignment applies' },
        options: { type: 'object', properties: { merge: { type: 'string', enum: ['fill', 'overwrite'] }, tag: { type: 'string', description: 'an extra day for all imported contacts' }, keep_files: { type: 'boolean' } } },
      },
      ['source'],
    ),
    annotations: W,
    klassFor: (a) => (a.dry_run ? 'read' : 'write'),
    run: async (call, a) => {
      const j = await call.api('POST', a.dry_run ? '/api/umzug/dry-run' : '/api/umzug/jobs', { location: loc(call, a), body: { source: a.source, parts: a.parts, file_ids: a.file_ids, mapping: a.mapping, options: a.options } });
      return { started: jobBrief(j), next: 'Progress: ghl_umzug_status with job_id.' };
    },
    // As an MCP task: start and wait until the job is no longer running (up to 2 hours), then the report (modules/mcp.ts).
    task: async (call, a) => {
      const l = loc(call, a);
      let j = await call.api('POST', a.dry_run ? '/api/umzug/dry-run' : '/api/umzug/jobs', { location: l, body: { source: a.source, parts: a.parts, file_ids: a.file_ids, mapping: a.mapping, options: a.options } });
      const until = Date.now() + 2 * 3600_000;
      while (['running', 'undoing', 'queued'].includes(j.status) && Date.now() < until) {
        await new Promise((r) => setTimeout(r, 5000));
        j = await call.api('GET', `/api/umzug/jobs/${encodeURIComponent(String(j.id))}`, { location: l });
      }
      return jobBrief(j);
    },
  },
  {
    name: 'ghl_umzug_status',
    title: 'Relocation: Progress and Report',
    description: 'Migration status: Status (in progress, paused, completed, failed, rolled back), progress per step, report (new/updated/skipped/errors per area) and warnings (“please check”). Without a job_id: the sub-account’s most recent migration.',
    inputSchema: obj({ ...LOC, job_id: { type: 'string' } }, []),
    annotations: RO,
    run: async (call, a) => {
      const l = loc(call, a);
      let id = a.job_id as string | undefined;
      if (!id) {
        const list = await call.api('GET', '/api/umzug/jobs', { location: l });
        if (!list.length) return { jobs: 0, hint: 'No move yet – ghl_umzug_sources shows you how to get started.' };
        id = list[0].id;
      }
      const j = await call.api('GET', `/api/umzug/jobs/${encodeURIComponent(String(id))}`, { location: l });
      return { ...jobBrief(j), undo: j.undo ?? undefined };
    },
  },
  {
    name: 'ghl_mail_domain_check',
    title: 'Check email delivery (SPF, DKIM, DMARC, MX)',
    description: 'Checks the sender domain of a sub-account (or a specified domain) via DNS: SPF (one entry, final check, maximum of 10 queries, including providers), DKIM (selector per provider: Amazon SES, Postmark, Resend, Brevo, Mailgun, SMTP), DMARC and MX. Response: overall status, status for each check, findings, steps to resolve the issue in German, and the DNS records to copy. Use this if emails end up in spam, before sending your first campaign, or after a site move. The check simply adds the result to the list of domains.',
    inputSchema: obj({ ...LOC, domain: { type: 'string', description: 'A domain such as mycompany.de – without specifying the domain of the sender’s address' } }, []),
    annotations: RO,
    klassFor: () => 'read',
    run: async (call, a) => {
      const r = await call.api('POST', '/api/mail-domains/check', { location: loc(call, a), body: { domain: a.domain } });
      const res = r.result;
      return {
        domain: r.domain,
        provider: r.provider_label,
        status: res.status,
        summary: res.summary,
        checked_at: res.checked_at,
        checks: (res.checks as any[]).map((c) => ({ check: c.label, status: c.status, finding: c.summary, problems: c.problems, steps: c.status === 'ok' ? undefined : c.steps, records_to_add: c.status === 'ok' ? undefined : c.records.map((x: any) => `${x.type} ${x.host} ${x.priority !== undefined ? `${x.priority} ` : ''}${x.value}${x.note ? ` (${x.note})` : ''}`), optional: c.optional || undefined })),
        notes: res.notes,
        link: link('settings/deliverability'),
      };
    },
  },
];

export const umzugToolsModule: Module = {
  name: 'umzug-tools',
  register(app) {
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...UMZUG_TOOLS];
  },
};
