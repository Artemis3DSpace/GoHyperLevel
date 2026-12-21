import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

/**
 * Treg execution service — mocked Treg adapter, disposable test schema, no paid calls.
 * Verifies the single execution path, no budget bypass, idempotency, reservations, settlement,
 * error classification, ledger reconciliation and financial-history preservation.
 */

let callCostMicro = 7000;
let callStatus = 200;
let callBody: unknown = { results: [{ name: 'Acme', domain: 'acme.test' }] };
let callError = '';
const upstream: { url: string; headers: Record<string, string> }[] = [];

function mockFetch(url: string, init?: { headers?: Record<string, string> }) {
  upstream.push({ url, headers: init?.headers ?? {} });
  const path = new URL(url).pathname;
  let status = callStatus;
  let body: unknown = callBody;
  const headers: Record<string, string> = {};
  if (path.startsWith('/call/')) {
    if (callError) {
      status = callStatus;
      body = { error: callError };
    } else {
      headers['x-treg-cost-micro'] = String(callCostMicro);
      headers['x-treg-call-id'] = `call_${upstream.length}`;
      headers['x-treg-served-by'] = 'acme.provider';
    }
  }
  return Promise.resolve({
    status,
    ok: status >= 200 && status < 300,
    headers,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  });
}

describe('Treg execution service', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let locId = '';

  const setConnector = (monthlyBudgetUsd: string) =>
    t.api.put('/api/connectors/treg', { base_url: 'https://treg.test', token: 'tok', max_cost_usd: '1.00', monthly_budget_usd: monthlyBudgetUsd });

  beforeAll(async () => {
    process.env.ALLOW_PAID_PROVIDER_CALLS = '1';
    t = await startTestApp();
    const me = await t.setup();
    locId = me.locations[0].id;
    t.app.services.connectorFetch = mockFetch as never;
    await setConnector('25.00');
  });
  afterAll(async () => {
    delete process.env.ALLOW_PAID_PROVIDER_CALLS;
    await t.close();
  });

  it('routes /api/treg/call through the central service and ledgers the call', async () => {
    callStatus = 200; callError = ''; callCostMicro = 7000;
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.people.email.find', params: { email: 'a@acme.test' } });
    expect(r.status).toBe(200);
    expect(r.data.attribution.cost_micro).toBe(7000);
    const row = await t.app.db.get<any>('SELECT * FROM treg_calls WHERE location_id = ? AND capability = ?', locId, 'treg.people.email.find');
    expect(row).toMatchObject({ status: 'settled', actual_micro: 7000, customer: locId });
    expect(Number(row.call_id ? 1 : 0)).toBe(1);
    // attribution is derived from server context, never from the caller
    const call = upstream.find((u) => u.url.includes('/call/'));
    expect(call?.headers['x-treg-meta']).toContain(`customer=${locId}`);
  });

  it('routes the GTM search path through the same service (no budget bypass)', async () => {
    callStatus = 200; callError = ''; callCostMicro = 5000;
    const before = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE capability = 'treg.companies.search'`);
    const r = await t.api.post('/api/gtm/search', { kind: 'companies', query: 'fintech london', limit: 3 });
    expect(r.status).toBe(200);
    const after = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE capability = 'treg.companies.search'`);
    expect(Number(after?.n ?? 0)).toBe(Number(before?.n ?? 0) + 1);
  });

  it('cannot double-charge on a retry with the same idempotency key', async () => {
    callStatus = 200; callError = ''; callCostMicro = 4000;
    const key = 'idem-test-1';
    const first = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.enrich', params: { domain: 'acme.test' }, idempotency_key: key });
    expect(first.status).toBe(200);
    const callsBefore = upstream.length;
    const second = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.enrich', params: { domain: 'acme.test' }, idempotency_key: key });
    expect(second.status).toBe(200);
    expect(second.data.idempotent).toBe(true);
    expect(upstream.length).toBe(callsBefore); // no second upstream call
    const rows = await t.app.db.all(`SELECT id FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, locId, key);
    expect(rows.length).toBe(1);
  });

  it('blocks when the configured allowance is reached (reservation-aware)', async () => {
    await setConnector('0.01'); // 10,000 µUSD — below the $1 reservation
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.companies.news', params: { domain: 'acme.test' } });
    expect(r.status).toBe(402);
    expect(r.data.code).toBe('treg_allowance_reached');
    await setConnector('25.00');
  });

  it('distinguishes customer-budget errors from platform-balance errors', async () => {
    // Customer tag cap — safe to surface.
    callStatus = 429; callError = 'tag_spend_cap_reached';
    const cap = await t.api.post('/api/treg/call', { endpoint: 'treg.web.search', params: { query: 'x' } });
    expect(cap.status).toBe(429);
    expect(cap.data.code).toBe('treg_customer_cap_reached');
    // Platform balance — must never leak our balance / a top-up link.
    callStatus = 402; callError = 'insufficient_balance';
    const bal = await t.api.post('/api/treg/call', { endpoint: 'treg.web.search', params: { query: 'x' } });
    expect(bal.status).toBe(503);
    expect(bal.data.code).toBe('treg_platform_balance');
    // the surfaced message must never carry our balance or a top-up link
    expect(String(bal.data.error)).not.toMatch(/top.?up|balance|funds|\$\d/i);
    callStatus = 200; callError = '';
  });

  it('keeps an interrupted call pending (uncertain) rather than assuming no charge', async () => {
    const original = t.app.services.connectorFetch;
    t.app.services.connectorFetch = (() => Promise.reject(new Error('socket hang up'))) as never;
    const r = await t.api.post('/api/treg/call', { endpoint: 'treg.people.phone.find', params: { full_name: 'A B', domain: 'acme.test' } });
    expect(r.status).toBe(502);
    t.app.services.connectorFetch = original;
    const row = await t.app.db.get<any>(`SELECT status FROM treg_calls WHERE capability = 'treg.people.phone.find'`);
    expect(row?.status).toBe('pending');
  });

  it('preserves financial history after the location is deleted (no cascade)', async () => {
    const n = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE location_id = ?`, locId);
    expect(Number(n?.n ?? 0)).toBeGreaterThan(0);
    await t.app.db.run('DELETE FROM locations WHERE id = ?', locId);
    const after = await t.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM treg_calls WHERE location_id = ?`, locId);
    expect(Number(after?.n ?? 0)).toBe(Number(n?.n ?? 0));
  });
});
