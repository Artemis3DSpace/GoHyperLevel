import type { App, Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { appMeta } from '../services/app-kit.js';
import { connectorFetch, readJson, registerConnector, type ConnectorConfig } from '../services/connectors.js';
import { registerActionMeta } from '../services/wfx-kit.js';
import type { Tool } from './mcp.js';
import { listTregCapabilities, tregCapability, tregExecutionEnabled, TREG_CAPABILITY_AREAS } from '../services/treg-capabilities.js';
import { executeTregCall, tregBase, tregHeaders, tregMonthSpend } from '../services/treg-execution.js';

/**
 * Artemis Fusion: native Treg connector (Apps → Direkt-Verbindungen).
 * Talks to a self-hosted or hosted Treg base URL. Secrets stay sealed in connector_settings.
 *
 * Every **paid** call goes through the single execution service `services/treg-execution.ts`
 * (attribution, idempotency, reservations, settlement, ledger). This module only owns the
 * connection, the free catalogue reads and the API/assistant/workflow surface.
 */

export { tregBase, tregHeaders, tregMaxCost, tregAttribution } from '../services/treg-execution.js';

/** Free catalogue read (no metering). */
export async function tregGet(app: App, cfg: ConnectorConfig, path: string) {
  const url = `${tregBase(cfg)}${path.startsWith('/') ? path : `/${path}`}`;
  const res = await connectorFetch(app)(url, {
    method: 'GET',
    headers: tregHeaders(cfg),
    timeoutMs: 10_000,
    maxBytes: 2 * 1024 * 1024,
  });
  return readJson(res, 'Treg');
}

async function test(app: App, cfg: ConnectorConfig): Promise<string> {
  if (!tregBase(cfg)) throw new Error('Treg base URL missing');
  const meta = await tregGet(app, cfg, '/meta');
  const platforms = await tregGet(app, cfg, '/catalog/platforms');
  if (cfg.token) await tregGet(app, cfg, '/auth/me');
  const n = Array.isArray(platforms)
    ? platforms.length
    : platforms && typeof platforms === 'object' && 'platforms' in (platforms as object)
      ? (platforms as { platforms: unknown[] }).platforms?.length
      : undefined;
  const label = meta && typeof meta === 'object' && 'name' in (meta as object)
    ? String((meta as { name: unknown }).name)
    : 'treg';
  return `Connected with ${label}${n !== undefined ? ` · ${n} platform entries (catalogue)` : ''} · ${cfg.token ? 'identity verified' : 'public catalogue only; credentials not verified'}`;
}

async function cfgOrThrow(app: App, locationId: string): Promise<ConnectorConfig> {
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
  if (!cfg?.base_url) {
    throw new HttpError(400, 'Treg is not configured (Apps → Direct connections → Treg).');
  }
  return cfg;
}

export const connectorTregModule: Module = {
  name: 'connector-treg',
  register(app) {
    registerConnector(app, {
      key: 'treg',
      name: 'Treg (Intelligence)',
      category: 'Intelligence',
      icon: 'sparkles',
      description:
        'Artemis Fusion intelligence: provider catalogue, enrichment and search via a self-hosted or hosted Treg instance. Does not fabricate balances or paid results.',
      credentials:
        'Treg base URL (e.g. http://127.0.0.1:18790) and optional API token or session cookie under Apps → Direct connections.',
      docs: 'docs/connectors.md',
      fields: [
        {
          key: 'base_url',
          label: 'Treg base URL',
          required: true,
          placeholder: 'http://127.0.0.1:18790',
          help: 'Self-hosted evaluation or hosted Treg API origin (no trailing path).',
          max: 500,
        },
        {
          key: 'token',
          label: 'API token or session cookie (optional)',
          secret: true,
          required: false,
          placeholder: 'Treg API token or treg_session=…',
          help: 'Server-side only. Leave empty for public catalogue endpoints when the instance allows it.',
        },
        {
          key: 'max_cost_usd',
          label: 'Safety ceiling per provider call (USD)',
          required: false,
          placeholder: '0.50',
          help: 'Sent to Treg as X-Treg-Route-Max-Cost. A safety cap, not a throttle — set high enough not to block legitimate calls. Defaults to 0.50 USD.',
          max: 20,
        },
        {
          key: 'monthly_budget_usd',
          label: 'Monthly budget per sub-account (USD, optional)',
          required: false,
          placeholder: 'e.g. 25',
          help: 'Development/test allowance used when the sub-account has no plan allowance. Not a commercial default.',
          max: 20,
        },
      ],
      test,
      guide: [
        'Start local Treg (scripts/local/start-treg.sh) or set the hosted API URL.',
        'Open Apps → Direct connections → Treg, enter the base URL, save, then Test connection.',
        'Paid provider calls stay off until ALLOW_PAID_PROVIDER_CALLS is explicitly enabled.',
      ],
      steps: ['Search Treg catalogue'],
      actions: {
        treg_catalog_search: async (a, cfg, _run, step) => {
          const q = String(step.query ?? step.q ?? 'enrich').slice(0, 200);
          const body = await tregGet(a, cfg, `/catalog/search?q=${encodeURIComponent(q)}`);
          const count = Array.isArray(body)
            ? body.length
            : body && typeof body === 'object' && Array.isArray(body.results)
              ? body.results.length
              : 0;
          return `Treg catalogue search “${q}”: ${count} result(s)`;
        },
        /** Generic data-capability step: run any routed `treg.*` capability from a workflow. */
        treg_capability_call: async (a, _cfg, run, step) => {
          const endpoint = String(step.endpoint ?? step.capability ?? '').slice(0, 80);
          const cap = tregCapability(endpoint);
          if (!cap) throw new Error('Unknown Treg capability');
          const params: Record<string, unknown> =
            step.params && typeof step.params === 'object'
              ? step.params
              : Object.fromEntries(Object.entries(step).filter(([k]) => !['endpoint', 'capability', 'params'].includes(k)));
          const out = await executeTregCall(a, { locationId: run.location_id }, { capability: endpoint, params, feature: 'workflow', idempotencyKey: step.idempotency_key ? String(step.idempotency_key) : undefined });
          const rows = Array.isArray(out.data) ? out.data.length : Array.isArray(out.data?.results) ? out.data.results.length : out.data ? 1 : 0;
          return `${cap.label}: ${rows} row(s)`;
        },
      },
    });
    registerActionMeta(app, [
      appMeta('Treg', {
        type: 'treg_catalog_search',
        label: 'Treg: search catalogue',
        summary: 'Searches the Treg intelligence provider and capability catalogue.',
        doc: 'Queries `/catalog/search` on your configured Treg instance. Uses the Treg connection saved under Apps → Direct connections.',
        icon: 'sparkles',
        needs: 'Apps → Direct connections → Treg',
        keywords: 'treg intelligence catalogue provider search enrich',
        fields: [{ key: 'query', label: 'Search query', type: 'text', default: 'enrich', required: true }],
        sample: { query: 'enrich' },
      }),
      appMeta('Treg', {
        type: 'treg_capability_call',
        label: 'Treg: call data capability',
        summary: 'Runs one routed Treg data capability (prospecting, email, company, SEO, web, social, ads).',
        doc: 'Calls `GET /call/<endpoint>` through the central execution service (attribution, idempotency, reservation, settlement). Data only.',
        icon: 'sparkles',
        needs: 'Apps → Direct connections → Treg',
        keywords: 'treg prospecting email verify company news seo serp social ads capability',
        fields: [
          { key: 'endpoint', label: 'Capability (treg.* endpoint id)', type: 'text', required: true, placeholder: 'treg.people.email.find' },
          { key: 'params', label: 'Inputs (JSON)', type: 'code', placeholder: '{ "domain": "acme.com" }' },
        ],
        sample: { endpoint: 'treg.companies.news', params: '{"domain":"example.com"}' },
      }),
    ]);

    // Treg data capabilities as assistant/MCP tools (data only — no AI media generation).
    const TREG_TOOLS: Tool[] = [
      {
        name: 'treg_capabilities',
        title: 'Treg data capabilities',
        description:
          'List the Treg data capabilities available: B2B prospecting, email discovery/verification, company intelligence and buying signals, SEO/AEO, website research, social intelligence and advertising intelligence. Data only — no AI-generated images, videos or voice recordings.',
        inputSchema: { type: 'object', properties: { area: { type: 'string', description: 'Optional filters: prospecting|email|company|SEO|web|social|ads' } }, additionalProperties: false },
        annotations: { readOnlyHint: true, openWorldHint: true },
        run: (call, a) => call.api('GET', `/api/treg/capabilities${a.area ? `?area=${encodeURIComponent(String(a.area))}` : ''}`),
      },
      {
        name: 'treg_call',
        title: 'Call a Treg data capability',
        description:
          'Run one Treg routed data capability by endpoint id, e.g. treg.people.email.find, treg.people.email.verify, treg.companies.news, treg.google.serp.organic, treg.web.backlinks.summary, treg.linkedin.user.profile, treg.meta-ads.library.search. Use treg_capabilities first to see the ids. Paid provider execution must be enabled; each call is capped by the connection max_cost_usd and metered against the sub-account.',
        inputSchema: {
          type: 'object',
          properties: {
            location_id: { type: 'string', description: 'Sub-account/project ID (from ghl_list_projects)' },
            endpoint: { type: 'string', description: 'Capability endpoint id, e.g. treg.people.email.find' },
            params: { type: 'object', description: 'Capability inputs, e.g. { "domain": "acme.com" }' },
            idempotency_key: { type: 'string', description: 'Optional stable key so a retry cannot double-charge.' },
          },
          required: ['endpoint'],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, openWorldHint: true },
        run: (call, a) => call.api('POST', '/api/treg/call', { location: a.location_id, body: { endpoint: a.endpoint, params: a.params, idempotency_key: a.idempotency_key } }),
      },
    ];
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TREG_TOOLS];

    // Location-scoped read APIs for the Intelligence UI (credentials never returned).
    app.router.get('/api/treg/health', 'location', async (ctx) => {
      const cfg = await cfgOrThrow(app, ctx.locationId);
      try {
        const detail = await test(app, cfg);
        return { status: 'connected', detail, base_url: tregBase(cfg) };
      } catch (e) {
        return {
          status: 'degraded',
          detail: e instanceof Error ? e.message : String(e),
          base_url: tregBase(cfg),
        };
      }
    });

    app.router.get('/api/treg/catalog/platforms', 'location', async (ctx) => {
      const cfg = await cfgOrThrow(app, ctx.locationId);
      return tregGet(app, cfg, '/catalog/platforms');
    });

    app.router.get('/api/treg/catalog/search', 'location', async (ctx) => {
      const cfg = await cfgOrThrow(app, ctx.locationId);
      const q = String(ctx.query.get('q') || 'enrich').slice(0, 200);
      return tregGet(app, cfg, `/catalog/search?q=${encodeURIComponent(q)}`);
    });

    // Reusable Treg data capabilities (prospecting, email, company, SEO, web, social, ads).
    app.router.get('/api/treg/capabilities', 'location', (ctx) => {
      const area = String(ctx.query.get('area') || '').slice(0, 40);
      return {
        areas: TREG_CAPABILITY_AREAS,
        capabilities: listTregCapabilities(area),
        execution: { enabled: tregExecutionEnabled() },
      };
    });

    // Per-sub-account Treg usage for the current month: reserved, settled, actual, retail + history.
    app.router.get('/api/treg/usage', 'location', async (ctx) => {
      const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(ctx.locationId, 'treg')) ?? null;
      const month = new Date().toISOString().slice(0, 7);
      const spend = await tregMonthSpend(app, ctx.locationId, month);
      const agg = await app.db.get<{ calls: number; actual: number; retail: number }>(
        `SELECT COUNT(*) AS calls, COALESCE(SUM(actual_micro), 0) AS actual, COALESCE(SUM(retail_micro), 0) AS retail
         FROM treg_calls WHERE location_id = ? AND status = 'settled' AND created_at LIKE ?`,
        ctx.locationId, `${month}-%`,
      );
      const historical = await app.db.all<{ day: string; calls: number; cost_micros: number }>(
        `SELECT day, calls, cost_micros FROM treg_usage WHERE location_id = ? AND day LIKE ? ORDER BY day DESC LIMIT 31`,
        ctx.locationId, `${month}-%`,
      );
      return {
        month,
        reserved_usd: Number((spend.reserved / 1e6).toFixed(6)),
        settled_usd: Number((spend.settled / 1e6).toFixed(6)),
        actual_usd: Number((Number(agg?.actual ?? 0) / 1e6).toFixed(6)),
        retail_usd: Number((Number(agg?.retail ?? 0) / 1e6).toFixed(6)),
        calls: Number(agg?.calls ?? 0),
        monthly_budget_usd: cfg ? Number(cfg.monthly_budget_usd ?? '') || 0 : 0,
        historical_days: historical,
      };
    });

    app.router.post('/api/treg/call', 'location', async (ctx) => {
      const endpoint = String(ctx.body?.endpoint ?? ctx.body?.capability ?? '').slice(0, 80);
      const params = ctx.body?.params && typeof ctx.body.params === 'object' ? ctx.body.params : {};
      const idempotencyKey = ctx.body?.idempotency_key ? String(ctx.body.idempotency_key).slice(0, 200) : undefined;
      const out = await executeTregCall(app, { locationId: ctx.locationId, userId: ctx.user?.id ?? null, role: ctx.user?.role, permissions: ctx.user?.permissions }, { capability: endpoint, params, feature: 'gtm-capability', idempotencyKey });
      return {
        endpoint,
        area: tregCapability(endpoint)?.area ?? '',
        data: out.data,
        attribution: out.attribution,
        idempotent: out.idempotent,
        execution: { enabled: true, max_cost_usd: out.attribution.max_cost_usd },
      };
    });
  },
};
