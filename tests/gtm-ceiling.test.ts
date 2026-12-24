import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof startTestApp>>;
const ceilings: number[] = [];

beforeAll(async () => {
  t = await startTestApp();
  await t.setup();
  t.app.services.connectorFetch = async (url, init) => {
    const path = new URL(url).pathname;
    const headers: Record<string, string> = {};
    let body: unknown = {};
    if (path === '/catalog/search') body = { results: [] };
    else if (path === '/call/treg.people.search') {
      ceilings.push(Number(new Headers(init?.headers).get('x-treg-route-max-cost')));
      headers['x-treg-call-id'] = 'offline-' + ceilings.length;
      headers['x-treg-cost-micro'] = '1500';
      body = { output: { people: [] } };
    } else if (path !== '/meta') throw new Error('Unexpected test route: ' + path);
    return { status: 200, ok: true, headers, text: async () => JSON.stringify(body) };
  };
});

afterAll(async () => { await t?.close(); });

describe('GTM per-call ceiling without a catalogue estimate', () => {
  it.each([
    [undefined, undefined, 0.5],
    ['invalid', undefined, 0.5],
    ['0', undefined, 0.5],
    ['-2', undefined, 0.5],
    [undefined, '0.35', 0.35],
    ['0.75', '0.35', 0.75],
    ['120', undefined, 100],
  ] as const)('advertises and sends the same ceiling for connector %s and environment %s', async (value, env, expected) => {
    vi.stubEnv('ALLOW_PAID_PROVIDER_CALLS', 'true');
    vi.stubEnv('TREG_ROUTE_MAX_COST_USD', env);
    const config = vi.spyOn(t.app.services, 'connectorConfig').mockResolvedValue({
      base_url: 'https://treg.example.test', monthly_budget_usd: '500', max_cost_usd: value,
    });
    try {
      const status = await t.api.get('/api/gtm/status');
      expect(status.data.execution.max_cost_usd).toBe(expected);
      const start = ceilings.length;
      const result = await t.api.post('/api/gtm/search', { kind: 'people', query: 'offline' });
      expect(result.status, JSON.stringify(result.data)).toBe(200);
      expect(ceilings.slice(start)).toEqual([expected]);
    } finally {
      config.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
