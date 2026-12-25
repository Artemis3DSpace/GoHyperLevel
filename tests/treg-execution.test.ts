import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

/**
 * Treg execution service — mocked adapter, disposable schema, no paid calls.
 * Distinct capabilities per test so the catalogue-estimate cache cannot leak between cases.
 */

type Mode = 'ok' | 'error' | 'network' | 'async';
let mode: Mode = 'ok';
let costMicro = 7000;
let errStatus = 200;
let errBody = '';
let asyncRow = false;
const upstream: { path: string; headers: Record<string, string> }[] = [];

const lower = (h?: Record<string, unknown>) => Object.fromEntries(Object.entries(h ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => ({ status, ok: status >= 200 && status < 300, headers, text: async () => JSON.stringify(body) });

function mockFetch(url: string, init?: { headers?: Record<string, string> }) {
  const u = new URL(url);
  const path = u.pathname;
  const headers = lower(init?.headers);
  upstream.push({ path, headers });
  if (path === '/catalog/search') {
    const q = u.searchParams.get('q') ?? '';
    return Promise.resolve(reply(200, { results: [{ id: q, async: asyncRow, cost: { usd: 0.001, unit: 'call', per: 1 } }] }));
  }
  if (path.startsWith('/call/')) {
    if (mode === 'network') return Promise.reject(new Error('socket hang up'));
    if (mode === 'error') return Promise.resolve(reply(errStatus, { error: errBody }));
    const ceiling = Number(headers['x-treg-route-max-cost'] ?? '0') * 1e6;
    const id = `call_${upstream.length}`;
    if (costMicro > ceiling) return Promise.resolve(reply(402, { error: 'route_max_cost' }));
    return Promise.resolve(reply(200, { results: [{ name: 'Acme' }] }, { 'x-treg-cost-micro': String(costMicro), 'x-treg-call-id': id, 'x-treg-served-by': 'acme.provider' }));
  }
  if (path.startsWith('/calls/')) return Promise.resolve(reply(200, { charged_micro: costMicro }));
  return Promise.resolve(reply(200, {}));
}

describe('Treg execution service', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let locA = '';
  let locB = '';
  const setBudget = (usd: string) => t.api.put('/api/connectors/treg', { base_url: 'https://treg.test', token: 'tok', max_cost_usd: '1.00', monthly_budget_usd: usd });
  /** A fresh customer (location) with its own connector + budget, so spend never leaks between tests. */
  async function newCustomer(budget: string): Promise<string> {
    const r = await t.api.post('/api/locations', { name: `Co ${Math.random().toString(36).slice(2, 6)}` });
    const id = r.data.id as string;
    t.api.setLocation(id);
    await setBudget(budget);
    return id;
  }

  beforeAll(async () => {
    process.env.ALLOW_PAID_PROVIDER_CALLS = '1';
    t = await startTestApp();
    const me = await t.setup();
    locA = me.locations[0].id;
    t.app.services.connectorFetch = mockFetch as never;
    await setBudget('25.00');
    // second independent customer
    const second = await t.api.post('/api/locations', { name: 'Second Co' });
    locB = second.data.id;
    t.api.setLocation(locB);
    await setBudget('25.00');
    t.api.setLocation(locA);
  });
  afterAll(async () => {
    delete process.env.ALLOW_PAID_PROVIDER_CALLS;
    await t.close();
  });

  it('routes /api/treg/call through the central service and ledgers the call (reference only)', async () => {
    mode = 'ok'; costMicro = 7000;
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.people.email.find', params: { email: 'a@acme.test' } });
    expect(r.status).toBe(200);
    const row = await t.app.db.get<any>('SELECT * FROM treg_calls WHERE location_id = ? AND capability = ?', locA, 'treg.people.email.find');
    expect(row).toMatchObject({ status: 'settled', actual_micro: 7000, customer: locA });
    expect(row.call_id).toBeTruthy();
    expect(row.result_json).toBeNull(); // references, not duplicated datasets
    expect(upstream.at(-1)?.headers['x-treg-meta']).toContain(`customer=${locA}`);
  });

  it('routes GTM search through the same service (no budget bypass)', async () => {
    mode = 'ok'; costMicro = 5000;
    const before = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE capability = 'treg.companies.search'`);
    const r = await t.api.post('/api/gtm/search', { kind: 'companies', query: 'fintech london', limit: 3 });
    expect(r.status).toBe(200);
    const after = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE capability = 'treg.companies.search'`);
    expect(Number(after?.n ?? 0)).toBe(Number(before?.n ?? 0) + 1);
  });

  it('keeps two customers financially isolated', async () => {
    mode = 'ok'; costMicro = 3000;
    const rA = await t.api.post('/api/treg/call', { endpoint: 'treg.people.email.verify', params: { email: 'a@acme.test' } });
    expect(rA.status).toBe(200);
    t.api.setLocation(locB);
    const usageB = await t.api.get('/api/treg/usage');
    expect(usageB.data.actual_usd).toBe(0);
    expect(usageB.data.calls).toBe(0);
    const rB = await t.api.post('/api/treg/call', { endpoint: 'treg.people.email.verify', params: { email: 'b@second.test' } });
    expect(rB.status).toBe(200);
    t.api.setLocation(locA);
    const rowB = await t.app.db.get<any>(`SELECT customer FROM treg_calls WHERE location_id = ? AND capability = 'treg.people.email.verify'`, locB);
    expect(rowB?.customer).toBe(locB);
  });

  it('cannot double-charge on a retry with the same idempotency key', async () => {
    mode = 'ok'; costMicro = 4000;
    const key = 'idem-1';
    const first = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.enrich', params: { domain: 'acme.test' }, idempotency_key: key });
    expect(first.status).toBe(200);
    const before = upstream.length;
    const second = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.enrich', params: { domain: 'acme.test' }, idempotency_key: key });
    expect(second.status).toBe(200);
    expect(second.data.idempotent).toBe(true);
    expect(upstream.length).toBe(before);
    const rows = await t.app.db.all(`SELECT id FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, locA, key);
    expect(rows.length).toBe(1);
  });

  it('rejects the same idempotency key reused for a different request', async () => {
    mode = 'ok'; costMicro = 1000;
    const key = 'idem-2';
    expect((await t.api.post('/api/treg/call', { endpoint: 'treg.web.extract', params: { url: 'https://a.test' }, idempotency_key: key })).status).toBe(200);
    const clash = await t.api.post('/api/treg/call', { endpoint: 'treg.web.extract', params: { url: 'https://b.test' }, idempotency_key: key });
    expect(clash.status).toBe(409);
    expect(clash.data.code).toBe('treg_idempotency_conflict');
  });

  it('leaves no pending ledger row when a preflight request is refused', async () => {
    mode = 'ok'; costMicro = 7000;
    const loc = await newCustomer('0.007');
    // first call consumes the whole allowance
    expect((await t.api.post('/api/treg/call', { endpoint: 'treg.companies.jobs', params: { domain: 'a.test' } })).status).toBe(200);
    const key = 'preflight-1';
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.jobs', params: { domain: 'b.test' }, idempotency_key: key });
    expect(r.status).toBe(402);
    expect(r.data.code).toBe('treg_allowance_reached');
    const row = await t.app.db.get(`SELECT id FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, loc, key);
    expect(row).toBeUndefined();
    // an authorised retry afterwards succeeds with the same key
    await setBudget('25.00');
    const retry = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.jobs', params: { domain: 'b.test' }, idempotency_key: key });
    expect(retry.status).toBe(200);
  });

  it('reserves a request-specific ceiling bounded by the remaining allowance', async () => {
    mode = 'ok'; costMicro = 7000;
    await newCustomer('0.007'); // exactly one $0.007 call
    const r1 = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.news', params: { domain: 'a.test' } });
    expect(r1.status).toBe(200);
    const r2 = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.news', params: { domain: 'b.test' } });
    expect(r2.status).toBe(402);
    expect(r2.data.code).toBe('treg_allowance_reached');
  });

  it('distinguishes customer-budget errors from platform-balance errors', async () => {
    t.api.setLocation(locA);
    mode = 'error';
    errStatus = 429; errBody = 'tag_spend_cap_reached';
    const cap = await t.api.post('/api/treg/call', { endpoint: 'treg.web.search', params: { query: 'x' } });
    expect(cap.status).toBe(429);
    expect(cap.data.code).toBe('treg_customer_cap_reached');
    errStatus = 402; errBody = 'insufficient_balance';
    const bal = await t.api.post('/api/treg/call', { endpoint: 'treg.web.search', params: { query: 'x' } });
    expect(bal.status).toBe(503);
    expect(bal.data.code).toBe('treg_platform_balance');
    expect(String(bal.data.error)).not.toMatch(/top.?up|balance|funds|\$\d/i);
    mode = 'ok';
  });

  it('quarantines an interrupted call without a call id (never assumed free)', async () => {
    t.api.setLocation(locA);
    mode = 'network';
    const key = 'net-1';
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.people.phone.find', params: { full_name: 'A B', domain: 'acme.test' }, idempotency_key: key });
    expect(r.status).toBe(502);
    mode = 'ok';
    const row = await t.app.db.get<any>(`SELECT status FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, locA, key);
    expect(row?.status).toBe('pending');
    // three reconciliation passes with no call id → quarantined for an administrator
    const { reconcileTregCalls } = await import('../server/services/treg-execution.js');
    for (let i = 0; i < 3; i++) await reconcileTregCalls(t.app, locA);
    const q = await t.app.db.get<any>(`SELECT status FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, locA, key);
    expect(q?.status).toBe('quarantined');
  });

  it('settles an asynchronous reservation later, once (repeated reconciliation is idempotent)', async () => {
    t.api.setLocation(locA);
    asyncRow = true; mode = 'ok'; costMicro = 9000;
    const key = 'async-1';
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.similar', params: { domain: 'acme.test' }, idempotency_key: key });
    expect(r.status).toBe(200);
    const before = await t.app.db.get<any>(`SELECT status, call_id FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, locA, key);
    expect(before?.status).toBe('pending');
    asyncRow = false;
    const { reconcileTregCalls } = await import('../server/services/treg-execution.js');
    await reconcileTregCalls(t.app, locA);
    await reconcileTregCalls(t.app, locA);
    const after = await t.app.db.get<any>(`SELECT status, actual_micro FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, locA, key);
    expect(after?.status).toBe('settled');
    expect(Number(after?.actual_micro)).toBe(9000);
    const spend = await t.app.db.get<{ settled_micro: number }>(`SELECT settled_micro FROM treg_spend WHERE location_id = ? AND month = ?`, locA, new Date().toISOString().slice(0, 7));
    expect(Number(spend?.settled_micro)).toBeGreaterThanOrEqual(9000);
  });

  it('reports historical 0017 usage separately from the ledger', async () => {
    t.api.setLocation(locA);
    const usage = await t.api.get('/api/treg/usage');
    expect(Array.isArray(usage.data.historical_days)).toBe(true);
    expect(usage.data.actual_usd).toBeGreaterThan(0); // ledger totals
    expect(usage.data).not.toHaveProperty('historical_total_usd');
  });

  it('preserves financial history after the location is deleted (no cascade)', async () => {
    const n = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE location_id = ?`, locA);
    expect(Number(n?.n ?? 0)).toBeGreaterThan(0);
    await t.app.db.run('DELETE FROM locations WHERE id = ?', locA);
    const after = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE location_id = ?`, locA);
    expect(Number(after?.n ?? 0)).toBe(Number(n?.n ?? 0));
  });
});
