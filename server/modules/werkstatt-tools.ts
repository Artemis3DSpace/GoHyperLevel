import type { Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { NAMES, ROUTES } from '../services/werkstatt/names.js';
import { loadPolicy, mayBuild } from '../services/werkstatt/policy.js';
import type { Tool } from './mcp.js';

/**
 * MCP tools for the Werkstatt and the Marktplatz (also the HyperLevel Agent's tools, which uses every MCP tool):
 * list and install plugins, build from a wish, ask for the status, change a plugin, discard it, and – for admins –
 * the lifecycle (approve, review, publish, roll back, switch off). They are thin relays onto the REST routes, so
 * the same policy, model gate, approval, budget and consent rules apply as in the app.
 *
 * In the agent chat the results become cards (web/src/werkstatt/ChatCards.tsx): the plan with a confirm button, live
 * progress, an inline sandboxed preview with Öffnen / Ändern lassen / Verwerfen, and the diff of a new version. The
 * cards read the order themselves (`build_id`), so a tool result only has to say which order it is about. The agent
 * never confirms a plan by itself: the card's button is the person's click.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-account/project ID (from ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const enc = (s: unknown) => encodeURIComponent(String(s));
const buildLink = (id: string) => `${ROUTES.werkstatt}/${id}`;
const pluginLink = (id: string) => `${ROUTES.werkstatt}/plugins/${id}`;

/** Polls an order until it leaves the given states (at most `seconds`), the way a person would refresh the page. */
async function waitFor(call: Parameters<Tool['run']>[0], id: string, location: string | undefined, states: string[], seconds: number): Promise<any> {
  let b: any;
  for (let i = 0; i < Math.max(1, Math.round(seconds / 2)); i++) {
    b = await call.api('GET', `/api/werkstatt/builds/${enc(id)}`, { location });
    if (!states.includes(b.status)) return b;
    await sleep(2000);
  }
  return b;
}

/** What the model and the chat card need to know about an order (never more than the order page shows). */
const planOf = (id: string, b: any) => ({
  build_id: id,
  link: buildLink(id),
  status: b.status,
  stage: b.stage_label,
  title: b.plan?.title ?? b.title,
  summary: b.plan?.summary,
  steps: (b.plan?.steps ?? []).map((s: any) => s.title),
  notes: b.plan?.notes,
  permissions: [...(b.plan?.scopes ?? []).map((s: any) => `${s.key} (${s.label})`), ...(b.plan?.areas ?? []).map((x: string) => `Area ${x}`)],
  estimated_cost_usd: b.plan?.estimate?.typical_usd ?? 0,
  model: b.plan?.ai?.model ?? b.plan?.estimate?.model,
  denkstufe: b.plan?.ai?.effort?.label,
  model_gate: b.plan?.model_gate?.ok === false ? b.plan.model_gate.message : undefined,
  budget: b.budget,
  missing_areas: b.plan?.missing_areas,
  needs_approval: b.status === 'planned' ? undefined : b.needs_approval,
});

const TOOLS: Tool[] = [
  {
    name: 'ghl_list_plugins',
    title: 'Plugins auflisten',
    description: `Lists ${NAMES.plugins}: those installed in the sub-account (scope "installed", default) or those available in ${NAMES.marktplatz} (scope "marketplace", using query/category). Displays the name, version, permissions requested, rating, number of installations and status. Use this before commissioning a plugin: there may already be one available.`,
    inputSchema: obj({ ...LOC, scope: { type: 'string', enum: ['installed', 'marktplatz'] }, query: { type: 'string' }, category: { type: 'string' } }),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: async (call, a) => {
      if (a.scope === 'marktplatz') {
        const q = new URLSearchParams({ ...(a.query ? { q: String(a.query) } : {}), ...(a.category ? { category: String(a.category) } : {}) }).toString();
        const r = await call.api('GET', `/api/marktplatz${q ? `?${q}` : ''}`, { location: a.location_id });
        return { plugins: r.plugins.map((p: any) => ({ id: p.id, name: p.name, description: p.description, category: p.category_label, version: p.version, rating: p.rating, reviews: p.reviews, installs: p.installs, risk: p.risk, permissions: p.scopes.map((s: any) => `${s.key} (${s.label})`), installed: p.installed, update_available: p.update_available })) };
      }
      const r = await call.api('GET', '/api/plugins', { location: a.location_id });
      return { plugins: r.plugins.map((p: any) => ({ id: p.id, name: p.name, version: p.version, scope: p.scope, status: p.status, active_here: p.active_here, permissions: p.scopes.map((s: any) => s.key), killed_reason: p.killed_reason || undefined, link: pluginLink(p.id) })) };
    },
  },
  {
    name: 'ghl_install_plugin',
    title: 'Plugin installieren',
    description: `Installs a plugin from ${NAMES.marktplatz} in the sub-account (scope "location", default) or only for the user (scope "private"). Without \`accept_permissions\`, the tool only shows which permissions the plugin is requesting – display these to the user and call the tool again with \`accept_permissions: true\` once they have agreed. The user requires the ‘Settings’ permission for the entire sub-account.`,
    inputSchema: obj({ ...LOC, plugin_id: { type: 'string' }, scope: { type: 'string', enum: ['location', 'private'] }, accept_permissions: { type: 'boolean', description: 'The user has seen and accepted the requested permissions.' } }, ['plugin_id']),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    run: async (call, a) => {
      const id = enc(a.plugin_id);
      const p = await call.api('GET', `/api/marktplatz/${id}`, { location: a.location_id });
      const permissions = p.scopes.map((s: any) => ({ key: s.key, label: s.label, hint: s.hint, risk: s.risk }));
      if (!a.accept_permissions) return { needs_consent: true, plugin: p.name, version: p.version, description: p.description, risk: p.risk, permissions, hint: 'Show the permissions to the user and call the tool again with `accept_permissions: true`.' };
      const r = await call.api('POST', `/api/marktplatz/${id}/install`, { location: a.location_id, body: { consent: permissions.map((s: any) => s.key), scope: a.scope === 'private' ? 'private' : 'location' } });
      return { installed: r.installed, plugin: r.name, scope: r.installed_scope, version: r.version };
    },
  },
  {
    name: 'ghl_build_from_wish',
    title: 'Have it made to order',
    description: `Creates a user’s wish in ${NAMES.werkstatt} (wish_id from ghl_list_wishes or free text). The AI analyses it and provides a plan: Level 1 “${NAMES.stage1}” (no code: automations, fields, objects, reports, agents, templates, forms) or Level 2 “${NAMES.stage2}” (a self-contained plugin). The user sees the plan in the chat as a card – showing what is being built, permissions, costs, model and thinking level – and confirms it there with a single click; afterwards, the same card displays the progress and a preview. You simply plan (without ‘confirm’). Development only begins when ‘confirm: true’ AND ‘accept_permissions: true’ are set, and the user explicitly says ‘yes, build’ in the chat, rather than using the card. The following apply: policy (who is authorised to build), minimum model, approval by an admin and the sub-account’s monthly budget. With \`wait: false\`, the response is immediate (the plan then appears live on the card).`,
    inputSchema: obj({ ...LOC, wish_id: { type: 'string' }, text: { type: 'string', description: 'The wish in one or two sentences (if there is no wish_id)' }, build_id: { type: 'string', description: 'An order that has already been planned and needs to be confirmed' }, confirm: { type: 'boolean' }, accept_permissions: { type: 'boolean' }, wait: { type: 'boolean', description: 'Wait for the plan (default: yes, up to about 100 seconds).' } }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    // Planning only spends a few cents and builds nothing; confirming a build is the sensitive step.
    klassFor: (a) => (a.confirm ? 'sensitive' : 'write'),
    run: async (call, a) => {
      let id = String(a.build_id ?? '');
      if (!id) {
        if (!a.wish_id && !a.text) throw new HttpError(400, 'wish_id or text is missing.');
        const b = await call.api('POST', '/api/werkstatt/builds', { location: a.location_id, body: { wish_id: a.wish_id, text: a.text } });
        id = b.id;
        if (a.wait === false) return { build_id: id, link: buildLink(id), status: 'planning', hint: 'The analysis is in progress – the plan is appearing live on the map. Check back later using ghl_plugin_status (build_id).' };
      }
      // The AI analyses in the background; wait for the plan (at most about 100 seconds).
      const b = await waitFor(call, id, a.location_id, ['planning'], 100);
      if (b.status === 'planning') return { build_id: id, link: buildLink(id), status: 'planning', hint: 'The analysis is still in progress – the plan appears live on the card; check it later using ghl_plugin_status (build_id).' };
      if (b.status === 'failed') return { build_id: id, link: buildLink(id), status: 'failed', error: b.error };
      const plan = planOf(id, b);
      if (b.status !== 'planned' || !a.confirm) return { ...plan, hint: b.status === 'planned' ? 'The user views the plan as a card and confirms it there. Only confirm yourself if they explicitly say “yes, build” in the chat: build_id, confirm: true, accept_permissions: true.' : undefined };
      if (!a.accept_permissions) throw new HttpError(400, 'accept_permissions: true is missing – the user must accept the plan’s permissions.');
      const c = await call.api('POST', `/api/werkstatt/builds/${enc(id)}/confirm`, { location: a.location_id, body: { accept_scopes: b.plan.scopes.map((s: any) => s.key), accept_areas: b.plan.areas } });
      return { ...plan, status: c.status, status_label: c.status_label, hint: c.status === 'awaiting_approval' ? 'An admin still needs to approve the build – the card shows ‘Awaiting approval’.' : 'Construction is underway – the card shows the progress in real time; you can check the status using ghl_plugin_status (build_id).' };
    },
  },
  {
    name: 'ghl_change_plugin',
    title: 'Have the plugin modified',
    description: `If a user requests a change to one of their plugins (“Request a change”): the AI writes a new version, checks it and – in the case of a private plugin with no new permissions – activates it; the old version remains and can be rolled back. The result includes a summary of the changes (diff: new permissions, user interface, server logic). Use this when a user requests a change to one of their plugins via chat (“Make the colours darker”, “Show the company name too”). The same rules apply as for building (guidelines, minimum model, approval, budget). With \`wait: false\`, the response is immediate (the card shows the progress).`,
    inputSchema: obj({ ...LOC, plugin_id: { type: 'string' }, feedback: { type: 'string', description: 'What’s supposed to be different? Be specific – in one to three sentences.' }, wait: { type: 'boolean' } }, ['plugin_id', 'feedback']),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    run: async (call, a) => {
      const pid = String(a.plugin_id);
      const b0 = await call.api('POST', `/api/werkstatt/plugins/${enc(pid)}/change`, { location: a.location_id, body: { feedback: a.feedback } });
      const id = String(b0.id);
      const base = { build_id: id, plugin_id: pid, link: buildLink(id) };
      if (b0.status === 'awaiting_approval') return { ...base, status: 'awaiting_approval', hint: 'An admin still needs to approve the change – the card shows ‘Awaiting approval’.' };
      if (a.wait === false) return { ...base, status: b0.status, hint: 'The modification is under construction – the map shows the progress in real time.' };
      const b = await waitFor(call, id, a.location_id, ['building', 'planning'], 100);
      if (b.status === 'failed') return { ...base, status: 'failed', error: b.error };
      if (b.status !== 'done') return { ...base, status: b.status, hint: 'The change is still being developed – the map shows the progress; check back later using `ghl_plugin_status (build_id)`.' };
      const d = b.plan?.diff;
      return { ...base, status: 'done', version: d?.to, previous_version: d?.from, diff: d?.summary ?? [], new_permissions: b.plan?.new_scopes ?? [], needs_activation: (b.plan?.new_scopes ?? []).length > 0, model: b.ai?.model, denkstufe: b.ai?.label, hint: (b.plan?.new_scopes ?? []).length ? 'The new version requests additional permissions – the user must confirm and enable them within the plugin.' : 'The new version is now live; the old version remains in the version list (it is possible to roll back). Summarise the change for the user in two sentences.' };
    },
  },
  {
    name: 'ghl_discard_plugin',
    title: 'Discard plugin',
    description: `Permanently deletes a user’s plugin (including its versions and saved data; records created by the plugin remain). Only upon explicit request (“delete this”). If you simply want to revert to the previous version, use ghl_plugin_admin (rollback) or the version list – this is a safer option.`,
    inputSchema: obj({ ...LOC, plugin_id: { type: 'string' } }, ['plugin_id']),
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    run: async (call, a) => {
      const r = await call.api('DELETE', `/api/plugins/${enc(a.plugin_id)}`, { location: a.location_id });
      return { discarded: !!r?.ok, plugin_id: a.plugin_id };
    },
  },
  {
    name: 'ghl_plugin_status',
    title: 'Plugin or build status',
    description: `Status of a build job for ${NAMES.werkstatt} (build_id: status, progress, log, costs, errors, resulting plugin, model and design stage; in the event of a change, the summary) or of a plugin (plugin_id: version, permissions, active?, deactivated?, versions with verification seals, health). Without an ID: the most recent orders for this sub-account.`,
    inputSchema: obj({ ...LOC, build_id: { type: 'string' }, plugin_id: { type: 'string' } }),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: async (call, a) => {
      if (a.build_id) {
        const b = await call.api('GET', `/api/werkstatt/builds/${enc(a.build_id)}`, { location: a.location_id });
        return { build_id: b.id, link: buildLink(b.id), id: b.id, status: b.status_label, stage: b.stage_label, title: b.title, progress: b.progress?.label || undefined, error: b.error || undefined, plugin_id: b.plugin_id || undefined, cost_usd: b.cost_usd, model: b.ai?.model || undefined, denkstufe: b.ai?.label || undefined, diff: b.plan?.diff?.summary, created: b.created.map((c: any) => `${c.block}: ${c.name}${c.undone ? ' (undo)' : ''}`), log: b.log.slice(-8).map((l: any) => l.text) };
      }
      if (a.plugin_id) {
        const p = await call.api('GET', `/api/plugins/${enc(a.plugin_id)}`, { location: a.location_id });
        const mark = (ok: boolean | null) => (ok === null ? '–' : ok ? '✓' : '✗');
        return {
          plugin_id: p.id,
          link: pluginLink(p.id),
          id: p.id,
          name: p.name,
          version: p.version,
          scope: p.scope,
          status: p.status,
          active_here: p.active_here,
          killed_reason: p.killed_reason || undefined,
          permissions: p.scopes.map((s: any) => s.key),
          versions: p.versions.map((v: any) => `${v.version}${v.active ? ' (active)' : ''} – ${v.status}${v.badges ? ` · static ${mark(v.badges.static)}, tests ${mark(v.badges.tests)}, review ${v.badges.review ? v.badges.review.verdict : '–'}${v.badges.second_opinion ? `, Second opinion ${v.badges.second_opinion.verdict}` : ''}${v.badges.model ? ` · ${v.badges.model}, reasoning level ${v.badges.effort}` : ''}` : ''}`),
          health: p.health,
        };
      }
      const list = await call.api('GET', '/api/werkstatt/builds', { location: a.location_id });
      return { builds: list.slice(0, 10).map((b: any) => ({ build_id: b.id, id: b.id, link: buildLink(b.id), title: b.title, stage: b.stage_label, status: b.status_label, plugin_id: b.plugin_id || undefined })) };
    },
  },
  {
    name: 'ghl_plugin_overview',
    title: 'Workshop Overview (Admin)',
    description: `For admins: Tasks awaiting approval, and all plugins with their health, audit and marketplace status – the first thing to check before you approve, publish or roll back anything using ghl_plugin_admin.`,
    inputSchema: obj({ ...LOC }),
    annotations: { readOnlyHint: true, openWorldHint: false },
    agencyOnly: true,
    run: async (call, a) => {
      const [agency, plugins] = await Promise.all([call.api('GET', '/api/werkstatt/agency', { location: a.location_id }), call.api('GET', '/api/marktplatz/admin/plugins', { location: a.location_id })]);
      return {
        awaiting_approval: agency.builds.filter((b: any) => b.status === 'awaiting_approval').map((b: any) => ({ build_id: b.id, link: buildLink(b.id), title: b.title, stage: b.stage_label, by: b.user, location: b.location, estimated_cost_usd: b.est_cost_usd })),
        plugins: plugins.plugins.slice(0, 40).map((p: any) => ({ plugin_id: p.id, link: pluginLink(p.id), name: p.name, version: p.version, scope: p.scope, status: p.status, owner: p.owner, installs: p.health?.installs, errors_24h: p.health?.errors_24h, avg_ms_24h: p.health?.avg_ms_24h, review: p.review ? `${p.review.verdict} (${p.review.model})` : undefined, marktplatz_version: p.market_version || undefined, killed_reason: p.killed_reason || undefined })),
      };
    },
  },
  {
    name: 'ghl_plugin_admin',
    title: 'Plugin verwalten (Admin)',
    description: `For admins: the lifecycle of a plugin or job. Actions: approve_build / reject_build (approve or reject a job, build_id, note), review (security check using a top-tier model), second_opinion (second opinion from another top-tier model, Pro), publish (publish in ${NAMES.marktplatz} – requires review_id AND approve: true; accept_warnings if the check raises warnings), unpublish, rollback (revert to the previous version or to version_id; re-enables a disabled plugin), disable (disable, reason), enable, scope (private | location | agency), core_proposal (propose as a core feature: GitHub issue). Always ask the user explicitly before you approve, publish or disable, and inform them of the review result beforehand.`,
    inputSchema: obj(
      {
        ...LOC,
        action: { type: 'string', enum: ['approve_build', 'reject_build', 'review', 'second_opinion', 'publish', 'unpublish', 'rollback', 'disable', 'enable', 'scope', 'core_proposal'] },
        plugin_id: { type: 'string' },
        build_id: { type: 'string' },
        review_id: { type: 'string', description: 'The audit on which the publication is based (outcome of the review).' },
        version_id: { type: 'string' },
        approve: { type: 'boolean', description: 'The user has expressly confirmed the publication.' },
        accept_warnings: { type: 'boolean', description: 'The user has read the examination instructions.' },
        note: { type: 'string' },
        reason: { type: 'string' },
        scope: { type: 'string', enum: ['private', 'location', 'agency'] },
        agent: { type: 'string', enum: ['codex', 'claude'] },
      },
      ['action'],
    ),
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    agencyOnly: true,
    run: async (call, a) => {
      const loc = a.location_id;
      const need = (k: string) => {
        if (!a[k]) throw new HttpError(400, `${k} is missing.`);
        return enc(a[k]);
      };
      const brief = (r: any) => ({ build_id: r.id, link: buildLink(r.id), status: r.status_label ?? r.status, title: r.title });
      const review = (r: any) => ({ review_id: r.id, kind: r.kind, verdict: r.verdict, summary: r.summary, model: r.model, denkstufe: r.effort?.label, failed_checks: (r.checks ?? []).filter((c: any) => !c.ok).map((c: any) => `${c.label}: ${c.note}`) });
      switch (a.action) {
        case 'approve_build':
          return brief(await call.api('POST', `/api/werkstatt/builds/${need('build_id')}/approve`, { location: loc, body: { note: a.note } }));
        case 'reject_build':
          return brief(await call.api('POST', `/api/werkstatt/builds/${need('build_id')}/reject`, { location: loc, body: { note: a.note } }));
        case 'review':
          return { link: pluginLink(String(a.plugin_id)), ...review(await call.api('POST', `/api/marktplatz/${need('plugin_id')}/security-review`, { location: loc, body: { version_id: a.version_id } })) };
        case 'second_opinion': {
          const r = await call.api('POST', `/api/marktplatz/${need('plugin_id')}/second-opinion`, { location: loc, body: { version_id: a.version_id } });
          return { link: pluginLink(String(a.plugin_id)), ...review(r.second_opinion), first_review: r.review ? review(r.review) : undefined, comparison: r.comparison };
        }
        case 'publish': {
          if (!a.review_id) throw new HttpError(400, 'review_id is missing – first check it using the ‘review’ action.');
          const r = await call.api('POST', `/api/marktplatz/${need('plugin_id')}/publish`, { location: loc, body: { review_id: a.review_id, approve: a.approve === true, accept_warnings: a.accept_warnings === true } });
          return { published: true, plugin_id: r.id, name: r.name, version: r.version, link: `${ROUTES.marktplatz}/${r.id}` };
        }
        case 'unpublish':
          await call.api('POST', `/api/marktplatz/${need('plugin_id')}/unpublish`, { location: loc });
          return { unpublished: true, plugin_id: a.plugin_id, link: pluginLink(String(a.plugin_id)) };
        case 'rollback': {
          const r = await call.api('POST', `/api/plugins/${need('plugin_id')}/rollback`, { location: loc, body: { version_id: a.version_id } });
          return { rolled_back: true, from: r.from, to: r.to, revived: r.revived, unpublished: r.unpublished, plugin_id: a.plugin_id, link: pluginLink(String(a.plugin_id)) };
        }
        case 'disable':
          await call.api('POST', `/api/plugins/${need('plugin_id')}/kill`, { location: loc, body: { reason: a.reason } });
          return { disabled: true, plugin_id: a.plugin_id, link: pluginLink(String(a.plugin_id)) };
        case 'enable':
          await call.api('POST', `/api/plugins/${need('plugin_id')}/revive`, { location: loc });
          return { enabled: true, plugin_id: a.plugin_id, link: pluginLink(String(a.plugin_id)) };
        case 'scope': {
          const r = await call.api('POST', `/api/plugins/${need('plugin_id')}/scope`, { location: loc, body: { scope: a.scope } });
          return { plugin_id: r.id, scope: r.scope, link: pluginLink(r.id) };
        }
        case 'core_proposal': {
          const r = await call.api('POST', `/api/werkstatt/plugins/${need('plugin_id')}/core-proposal`, { location: loc, body: { agent: a.agent } });
          return { proposal_id: r.id, status: r.status, title: r.title, issue_url: r.issue_url || undefined, issue_error: r.issue_error || undefined, hint: r.issue_error ? 'The issue has not been created (see note above) – the specification has been saved and can be submitted under Workshop → Core Features.' : 'Nothing is deployed automatically: CI, a human review and a feature flag are all part of the process.' };
        }
        default:
          throw new HttpError(400, 'Unbekannte Aktion.');
      }
    },
  },
];

/** The tools whose results the agent chat shows as cards (web/src/werkstatt/ChatCards.tsx knows the same names). */
export const WERKSTATT_TOOL_NAMES = TOOLS.map((t) => t.name);

export const werkstattToolsModule: Module = {
  name: 'werkstatt-tools',
  register(app) {
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];
    // The HyperLevel Agent offers a build when a request is not covered – only to people who may build.
    app.services.agentPromptExtras = [
      ...(app.services.agentPromptExtras ?? []),
      async (i: { user: any; locationId: string; automatic: boolean }) => {
        if (i.automatic || !mayBuild((await loadPolicy(app)), i.user, i.locationId).ok) return '';
        const admin = i.user?.role === 'admin';
        return [
          `# ${NAMES.plugins} (${NAMES.werkstatt})`,
          `If a user expresses a request for a feature (“I’d like …”, “Can the system …?”) that is not covered by either your tools or existing functions (e.g. “a traffic light system for deals”, “birthday reminders”), first check using \`ghl_list_plugins\` (scope “marketplace”) to see if there is already a suitable plugin in ${NAMES.marktplatz}, and then suggest \`ghl_install_plugin\`.`,
          'If there isn’t one, call ghl_build_from_wish (plan only, without confirmation): The user confirms the call and then sees the plan as a card in the chat – what is being built, permissions, costs, model and design stage. Never confirm the plan yourself: the user confirms it using the button on the card (or explicitly says “yes, build” in the chat). Afterwards, just write a short sentence; the card displays the plan, progress and preview.',
          'If the user wishes to make a change to a finished plugin (“make the colours darker”), they should call `ghl_change_plugin` with their request and then summarise the change (diff) in two sentences; the old version remains, and it is possible to revert the change.',
          'If a tool indicates that a top-level model is required (minimum model), state this clearly and specify where to find the setting (Settings → AI Provider under ‘Workshop’) – do not build anything other than a replacement.',
          ...(admin ? ['As an admin, you also help manage the lifecycle: `ghl_plugin_overview` shows pending approvals and the plugins’ health status; `ghl_plugin_admin` approves, rejects, sends for review, publishes, rolls back or deactivates. Before carrying out any of these actions, you must explicitly confirm the action and state the review result beforehand. Nothing is delivered automatically.'] : []),
        ].join('\n');
      },
    ];
  },
};
