import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof startTestApp>>;
const requests: { url: string; headers: Record<string, string> }[] = [];
let rejectIdentity = false;

beforeAll(async () => {
  t = await startTestApp();
  t.app.services.connectorFetch = async (url, init) => {
    requests.push({ url, headers: init?.headers ?? {} });
    const path = new URL(url).pathname;
    const status = path === '/auth/me' && rejectIdentity ? 401 : 200;
    const body = path === '/meta' ? { name: 'Treg' } : path === '/catalog/platforms' ? { platforms: [{}, {}] } : path === '/catalog/search' ? { results: [{}, {}, {}], count: 3 } : { email: 'test@example.test' };
    return { status, ok: status === 200, headers: {}, text: async () => JSON.stringify(body) };
  };
  await t.setup();
});
afterAll(async () => t.close());

describe('Treg connector', () => {
  it('sends API tokens in Treg’s authentication header and verifies identity', async () => {
    await t.api.put('/api/connectors/treg', { values: { base_url: 'https://treg.example.test', token: 'test-token' } });
    requests.length = 0;
    const result = await t.api.post('/api/connectors/treg/test');
    expect(result.data.ok).toBe(true);
    expect(result.data.detail).toContain('identity verified');
    expect(requests.map(r => new URL(r.url).pathname)).toEqual(['/meta', '/catalog/platforms', '/auth/me']);
    expect(requests.every(r => r.headers['x-treg-token'] === 'test-token')).toBe(true);
    expect(requests.every(r => !r.headers.authorization)).toBe(true);
    rejectIdentity = true;
    expect((await t.api.post('/api/connectors/treg/test')).status).toBe(400);
    rejectIdentity = false;
  });

  it('supports session cookies and reports catalogue-only access without a credential', async () => {
    await t.api.put('/api/connectors/treg', { values: { base_url: 'https://treg.example.test', token: 'treg_session=abc' } });
    requests.length = 0;
    expect((await t.api.post('/api/connectors/treg/test')).data.ok).toBe(true);
    expect(requests[0].headers.cookie).toBe('treg_session=abc');
    await t.api.del('/api/connectors/treg');
    await t.api.put('/api/connectors/treg', { values: { base_url: 'https://treg.example.test' } });
    requests.length = 0;
    expect((await t.api.post('/api/connectors/treg/test')).data.detail).toContain('credentials not verified');
    expect(requests.some(r => r.url.endsWith('/auth/me'))).toBe(false);
  });

  it('counts catalogue results rather than response properties in workflow actions', async () => {
    const action = t.app.services.workflowActions?.treg_catalog_search;
    expect(action).toBeDefined();
    const config = t.app.services.connectorConfig;
    t.app.services.connectorConfig = () => ({ base_url: 'https://treg.example.test' });
    try {
      expect(await action!({ location_id: 'test' }, { query: 'company' }, {})).toBe('Treg catalogue search “company”: 3 result(s)');
    } finally {
      t.app.services.connectorConfig = config;
    }
  });
});
