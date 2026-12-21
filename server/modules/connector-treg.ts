import type { App, Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { appMeta } from '../services/app-kit.js';
import { connectorFetch, readJson, registerConnector, type ConnectorConfig } from '../services/connectors.js';
import { registerActionMeta } from '../services/wfx-kit.js';
import type { Tool } from './mcp.js';
import { listTregCapabilities, tregCapability, tregExecutionEnabled, TREG_CAPABILITY_AREAS } from '../services/treg-capabilities.js';

/**
 * Artemis Fusion: native Treg connector (Apps → Direkt-Verbindungen).
 * Talks to a self-hosted or hosted Treg base URL. Secrets stay sealed in connector_settings.
 * Paid provider execution remains gated by env ALLOW_PAID_PROVIDER_CALLS (Fusion policy).
 */

export function tregBase(cfg: ConnectorConfig): string {
  return (cfg.base_url || '').replace(/\/$/, '');
}

export function tregHeaders(cfg: ConnectorConfig): Record<string, string> {
  const h: Record<string, string> = { accept: 'application/json' };
  if (cfg.token) {
    if (cfg.token.trimStart().startsWith('treg_session=')) h.cookie = cfg.token;
    else h['x-treg-token'] = cfg.token;
  }
  return h;
}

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

/** Per-call cost ceiling sent to Treg (connector max_cost_usd, default 0.50, capped at 100). */
export function tregMaxCost(cfg: ConnectorConfig): number {
  const n = Number(cfg.max_cost_usd || process.env.TREG_ROUTE_MAX_COST_USD || '0.50');
  if (!Number.isFinite(n) || n <= 0) return 0.5;
  return Math.min(n, 100);
}

export interface TregCallResult {
  data: any;
  headers: Record<string, any>;
  status: number;
}

const tregMonthKey = (d = new Date()): string => d.toISOString().slice(0, 7);
const tregDayKey = (d = new Date()): string => d.toISOString().slice(0, 10);

/** This sub-account's metered Treg spend in the current month (µUSD). */
export async function tregMonthlySpendMicros(app: App, locationId: string): Promise<number> {
  const row = await app.db.get<{ cost: number }>(
    `SELECT COALESCE(SUM(cost_micros), 0) AS cost FROM treg_usage WHERE location_id = ? AND day LIKE ?`,
    locationId,
    `${tregMonthKey()}-%`,
  );
  return Number(row?.cost ?? 0);
}

/** Record one paid Treg call against the sub-account (µUSD). Used by every paid path. */
export async function recordTregUsage(app: App, locationId: string, costMicros: number): Promise<void> {
  await app.db.run(
    `INSERT INTO treg_usage (location_id, day, calls, cost_micros) VALUES (?, ?, 1, ?)
     ON CONFLICT(location_id, day) DO UPDATE SET calls = treg_usage.calls + 1, cost_micros = treg_usage.cost_micros + excluded.cost_micros`,
    locationId,
    tregDayKey(),
    Math.max(0, Math.round(Number(costMicros) || 0)),
  );
}

/** Optional per-sub-account monthly budget (USD) from the connection; 0 = no limit. */
export const tregBudgetUsd = (cfg: ConnectorConfig): number => {
  const n = Number(cfg.monthly_budget_usd ?? '');
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1_000_000) : 0;
};

/**
 * Call one routed Treg **data** capability (`/call/<endpoint>`), gated by ALLOW_PAID_PROVIDER_CALLS.
 * Sends `X-Treg-Meta` (customer + feature) and `X-Treg-Route-Max-Cost`; Treg picks the provider and
 * falls back automatically. Data only — no AI media generation.
 */
export async function tregCall(
  app: App,
  cfg: ConnectorConfig,
  locationId: string,
  endpoint: string,
  params: Record<string, unknown> = {},
  feature = 'treg-capability',
): Promise<TregCallResult> {
  const cap = tregCapability(endpoint);
  if (!cap) throw new HttpError(400, `Unknown Treg capability: ${endpoint}`);
  if (!tregExecutionEnabled())
    throw new HttpError(503, 'Provider execution is disabled. Set ALLOW_PAID_PROVIDER_CALLS=true after approving provider spend.', { code: 'provider_execution_disabled' });
  const maxCost = tregMaxCost(cfg);
  // Enterprise spend governance: the per-call ceiling is only a safety cap; the real control is the
  // per-sub-account monthly budget. Many customers can call freely until their budget is reached.
  const budgetUsd = tregBudgetUsd(cfg);
  if (budgetUsd > 0) {
    const spent = await tregMonthlySpendMicros(app, locationId);
    if (spent >= budgetUsd * 1_000_000)
      throw new HttpError(402, `Treg monthly budget for this sub-account is reached ($${budgetUsd.toFixed(2)}).`, { code: 'treg_budget_reached' });
  }
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    qs.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  const query = qs.toString();
  const url = `${tregBase(cfg)}/call/${encodeURIComponent(endpoint)}${query ? `?${query}` : ''}`;
  const customer = String(locationId ?? '').replace(/[^A-Za-z0-9._:-]/g, '');
  let res;
  try {
    res = await connectorFetch(app)(url, {
      method: 'GET',
      headers: { ...tregHeaders(cfg), 'x-treg-route-max-cost': String(maxCost), 'x-treg-meta': `customer=${customer}, feature=${feature}` },
      timeoutMs: 45_000,
      maxBytes: 5 * 1024 * 1024,
    });
  } catch (e) {
    throw new HttpError(502, `Treg request failed: ${e instanceof Error ? e.message : String(e)}`);
  }
  const raw = await res.text();
  let data: any = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = raw;
  }
  if (!res.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : (typeof data?.error === 'string' ? data.error : (data?.error?.message ?? ''));
    if (res.status === 402) throw new HttpError(402, `Treg: spend ceiling refused the provider call${detail ? ` – ${detail}` : ''}`);
    if (res.status === 429) throw new HttpError(429, `Treg: too many requests – try again later${detail ? ` – ${detail}` : ''}`);
    throw new HttpError(502, `Treg answered ${res.status}${detail ? ` – ${detail}` : ''}`);
  }
  const headers = (res.headers ?? {}) as Record<string, any>;
  // Meter every paid call against the sub-account so budgets and reporting are real.
  const attribution = tregAttribution(endpoint, { data, headers, status: res.status }, maxCost);
  await recordTregUsage(app, locationId, attribution.cost_micro ?? 0);
  return { data, headers, status: res.status };
}

/** Attribution parsed from a Treg answer (headers + `_treg`): provider, cost, call id, tier. */
export function tregAttribution(endpoint: string, out: TregCallResult, maxCost: number) {
  const h = (name: string): string => {
    const v = out.headers[name.toLowerCase()] ?? out.headers[name];
    return Array.isArray(v) ? String(v[0]) : v === undefined ? '' : String(v);
  };
  const meta = out.data && typeof out.data === 'object' && out.data._treg && typeof out.data._treg === 'object' ? out.data._treg : {};
  const costRaw = meta.charged_micro ?? h('x-treg-cost-micro');
  const costNum = costRaw === '' || costRaw === null || costRaw === undefined ? NaN : Number(costRaw);
  const costMicro = Number.isFinite(costNum) ? Math.max(0, Math.round(costNum)) : null;
  return {
    endpoint,
    area: tregCapability(endpoint)?.area ?? '',
    provider: String(meta.provider ?? h('x-treg-served-by') ?? ''),
    served_by: h('x-treg-served-by'),
    cost_micro: costMicro,
    cost_usd: costMicro === null ? null : Number((costMicro / 1e6).toFixed(6)),
    call_id: h('x-treg-call-id') || (typeof meta.call_id === 'string' ? meta.call_id : null),
    tier: typeof meta.tier === 'string' ? meta.tier : null,
    max_cost_usd: maxCost,
  };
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
  migrations: [
    [
      '001-treg-usage',
      `
      CREATE TABLE IF NOT EXISTS treg_usage (
        location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        day TEXT NOT NULL,
        calls INTEGER NOT NULL DEFAULT 0,
        cost_micros INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (location_id, day)
      );
      CREATE INDEX IF NOT EXISTS treg_usage_loc ON treg_usage(location_id, day);
      `,
    ],
  ],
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
          placeholder: '1.00',
          help: 'Sent to Treg as X-Treg-Route-Max-Cost. A safety cap, not a throttle — set high enough not to block legitimate calls. Defaults to 0.50 USD.',
          max: 20,
        },
        {
          key: 'monthly_budget_usd',
          label: 'Monthly budget per sub-account (USD, optional)',
          required: false,
          placeholder: 'e.g. 25',
          help: 'The real spend control: blocks new paid calls once this sub-account reaches the budget in the current month. Empty = no limit.',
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
        treg_capability_call: async (a, cfg, run, step) => {
          const endpoint = String(step.endpoint ?? step.capability ?? '').slice(0, 80);
          const cap = tregCapability(endpoint);
          if (!cap) throw new Error('Unknown Treg capability');
          const params: Record<string, unknown> =
            step.params && typeof step.params === 'object'
              ? step.params
              : Object.fromEntries(Object.entries(step).filter(([k]) => !['endpoint', 'capability', 'params'].includes(k)));
          const out = await tregCall(a, cfg, run.location_id, endpoint, params, 'workflow');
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
        doc: 'Calls `GET /call/<endpoint>` on the configured Treg connection with per-call cost cap. Data only. Needs Apps → Direct connections → Treg and ALLOW_PAID_PROVIDER_CALLS.',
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
          'List the Treg data capabilities available: B2B prospecting, email discovery/verification, company intelligence and buying signals, SEO/AEO, website research, social intelligence and advertising intelligence. Data only — no AI image/video/voice generation.',
        inputSchema: { type: 'object', properties: { area: { type: 'string', description: 'Optional filter: prospecting|email|company|seo|web|social|ads' } }, additionalProperties: false },
        annotations: { readOnlyHint: true, openWorldHint: true },
        run: (call, a) => call.api('GET', `/api/treg/capabilities${a.area ? `?area=${encodeURIComponent(String(a.area))}` : ''}`),
      },
      {
        name: 'treg_call',
        title: 'Call a Treg data capability',
        description:
          'Run one Treg routed data capability by endpoint id, e.g. treg.people.email.find, treg.people.email.verify, treg.companies.news, treg.google.serp.organic, treg.web.backlinks.summary, treg.linkedin.user.profile, treg.meta-ads.library.search. Use treg_capabilities first to see the ids. Paid provider execution must be enabled; each call is capped by the connection max_cost_usd.',
        inputSchema: {
          type: 'object',
          properties: {
            location_id: { type: 'string', description: 'Sub-account/project ID (from ghl_list_projects)' },
            endpoint: { type: 'string', description: 'Capability endpoint id, e.g. treg.people.email.find' },
            params: { type: 'object', description: 'Capability inputs, e.g. { "domain": "acme.com" }' },
          },
          required: ['endpoint'],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, openWorldHint: true },
        run: (call, a) => call.api('POST', '/api/treg/call', { location: a.location_id, body: { endpoint: a.endpoint, params: a.params } }),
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

    // Per-sub-account metered Treg usage for the current month (spend, calls, budget).
    app.router.get('/api/treg/usage', 'location', async (ctx) => {
      const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(ctx.locationId, 'treg')) ?? null;
      const spent = await tregMonthlySpendMicros(app, ctx.locationId);
      const month = tregMonthKey();
      const days = await app.db.all<{ day: string; calls: number; cost_micros: number }>(
        `SELECT day, calls, cost_micros FROM treg_usage WHERE location_id = ? AND day LIKE ? ORDER BY day DESC LIMIT 31`,
        ctx.locationId,
        `${month}-%`,
      );
      return {
        month,
        spent_usd: Number((spent / 1e6).toFixed(6)),
        budget_usd: cfg ? tregBudgetUsd(cfg) : 0,
        calls: days.reduce((n, d) => n + Number(d.calls), 0),
        days,
      };
    });

    app.router.post('/api/treg/call', 'location', async (ctx) => {
      const cfg = await cfgOrThrow(app, ctx.locationId);
      const endpoint = String(ctx.body?.endpoint ?? ctx.body?.capability ?? '').slice(0, 80);
      const params = ctx.body?.params && typeof ctx.body.params === 'object' ? ctx.body.params : {};
      const out = await tregCall(app, cfg, ctx.locationId, endpoint, params, 'gtm-capability');
      const maxCost = tregMaxCost(cfg);
      return {
        endpoint,
        area: tregCapability(endpoint)?.area ?? '',
        data: out.data,
        attribution: tregAttribution(endpoint, out, maxCost),
        execution: { enabled: true, max_cost_usd: maxCost },
      };
    });
  },
};
