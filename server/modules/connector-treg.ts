import type { App, Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { appMeta } from '../services/app-kit.js';
import { connectorFetch, readJson, registerConnector, type ConnectorConfig } from '../services/connectors.js';
import { registerActionMeta } from '../services/wfx-kit.js';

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
          label: 'Maximum spend per provider call (USD)',
          required: false,
          placeholder: '0.50',
          help: 'Sent to Treg as X-Treg-Route-Max-Cost. Defaults to 0.50 USD.',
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
    ]);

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
  },
};
