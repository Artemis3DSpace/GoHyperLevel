import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof startTestApp>>;
let previousPaid: string | undefined;
type Req = { path: string; method: string; headers: Record<string, string>; body: any };
const requests: Req[] = [];

function reply(status: number, body: unknown, headers: Record<string, string> = {}) {
  return { status, ok: status >= 200 && status < 300, headers, text: async () => JSON.stringify(body) };
}

beforeAll(async () => {
  previousPaid = process.env.ALLOW_PAID_PROVIDER_CALLS;
  process.env.ALLOW_PAID_PROVIDER_CALLS = 'true';
  t = await startTestApp();
  await t.setup();
  t.app.services.connectorFetch = async (url, init) => {
    const u = new URL(url);
    const path = u.pathname;
    const headers = Object.fromEntries(Object.entries(init?.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    requests.push({ path, method: init?.method ?? 'GET', headers, body });
    if (path === '/meta') return reply(200, { name: 'Treg' });
    if (path === '/auth/me') return reply(200, { email: 'test@example.test' });
    if (path === '/catalog/search') {
      return reply(200, {
        results: [
          { id: 'treg.companies.search', provider: 'treg', capability: 'companies.search', kind: 'routed', name: 'companies.search — routed', summary: 'Routed company search', verified: null, cost: { usd: 0.001 } },
          { id: 'apollo.companies.search', provider: 'apollo', capability: 'companies.search', kind: 'endpoint', name: 'Apollo company search', summary: 'Search Apollo companies', verified: true, cost: { usd: 0.003 } },
          { id: 'apollo.people.search', provider: 'apollo', capability: 'people.search', kind: 'endpoint', name: 'Apollo people search', summary: 'Search Apollo people', verified: true },
          { id: 'apollo.companies.enrich', provider: 'apollo', capability: 'companies.enrich', kind: 'endpoint', name: 'Apollo company enrich', summary: 'Enrich Apollo company', verified: true },
        ],
      });
    }
    if (path === '/call/treg.companies.search') {
      return reply(200, {
        output: {
          companies: [
            { id: 'c1', name: 'Acme Ltd', domain: 'acme.test', industry: 'Software', employees: 120, city: 'London', country: 'GB', description: 'Fictional test company' },
          ],
          count: 1,
        },
        raw: { organizations: [{ id: 'c1', name: 'Acme Ltd' }] },
        _treg: { served_by: 'apollo.companies.search', provider: 'apollo', outcome: 'hit', charged_micro: 2500, tried: [{ endpoint_id: 'apollo.companies.search', provider: 'apollo', outcome: 'hit', charged_micro: 2500 }] },
      }, { 'x-treg-call-id': 'call-company-search', 'x-treg-cost-micro': '2500', 'x-treg-served-via': 'platform' });
    }
    if (path === '/call/treg.people.search') {
      return reply(200, {
        output: {
          people: [
            { name: 'Ada Lovelace', title: 'Head of Growth', company: 'Acme Ltd', company_domain: 'acme.test', location: 'London, United Kingdom', profile_url: 'https://www.linkedin.com/in/ada', email: 'ada@acme.test', email_status: 'valid', summary: 'Fictional test person' },
          ],
          count: 1,
        },
        _treg: { served_by: 'apollo.people.search', provider: 'apollo', outcome: 'hit', charged_micro: 1500 },
      }, { 'x-treg-call-id': 'call-person-search', 'x-treg-cost-micro': '1500' });
    }
    if (path === '/call/treg.companies.enrich') {
      return reply(200, {
        output: { name: 'Acme Ltd', domain: 'acme.test', website: 'https://acme.test', industry: 'Software', employees: '51-200', city: 'London', country: 'GB', description: 'Enriched company description', phone: '+442071234567' },
        raw: { organization: { id: 'c1', name: 'Acme Ltd', primary_domain: 'acme.test' } },
        _treg: { served_by: 'apollo.companies.enrich', provider: 'apollo', outcome: 'hit', charged_micro: 3000 },
      }, { 'x-treg-call-id': 'call-company-enrich', 'x-treg-cost-micro': '3000' });
    }
    if (path === '/call/treg.people.enrich') {
      return reply(200, {
        output: { full_name: 'Ada Lovelace', first_name: 'Ada', last_name: 'Lovelace', title: 'Head of Growth', company: 'Acme Ltd', company_domain: 'acme.test', linkedin_url: 'https://www.linkedin.com/in/ada', location: 'London, United Kingdom' },
        raw: { person: { id: 'p1', work_email: 'ada@acme.test', mobile_phone: '+447700900123' } },
        _treg: { served_by: 'apollo.people.enrich', provider: 'apollo', outcome: 'hit', charged_micro: 2000 },
      }, { 'x-treg-call-id': 'call-person-enrich', 'x-treg-cost-micro': '2000' });
    }
    return reply(404, { detail: `unknown test route ${path}` });
  };
  const saved = await t.api.put('/api/connectors/treg', { values: { base_url: 'https://treg.example.test', token: 'test-token', max_cost_usd: '0.25', monthly_budget_usd: '25.00' } });
  expect(saved.status, JSON.stringify(saved.data)).toBe(200);
});

afterAll(async () => {
  await t?.close();
  if (previousPaid === undefined) delete process.env.ALLOW_PAID_PROVIDER_CALLS;
  else process.env.ALLOW_PAID_PROVIDER_CALLS = previousPaid;
});

describe('GTM provider catalogue and search', () => {
  it('reports connector status and filters the live Treg catalogue by capability', async () => {
    const st = await t.api.get('/api/gtm/status');
    expect(st.status).toBe(200);
    expect(st.data).toMatchObject({ configured: true, status: 'connected', base_url: 'https://treg.example.test', execution: { enabled: true, max_cost_usd: 0.25 } });
    const providers = await t.api.get('/api/gtm/providers?capability=companies.search');
    expect(providers.status).toBe(200);
    expect(providers.data.routed_endpoint).toBe('treg.companies.search');
    expect(providers.data.providers.map((p: any) => p.id)).toEqual(['treg.companies.search', 'apollo.companies.search']);
    expect(providers.data.providers.map((p: any) => p.provider)).toContain('apollo');
    expect(requests.some((r) => r.path.startsWith('/call/'))).toBe(false);
  });

  it('keeps paid provider execution disabled by default', async () => {
    const old = process.env.ALLOW_PAID_PROVIDER_CALLS;
    delete process.env.ALLOW_PAID_PROVIDER_CALLS;
    try {
      const before = requests.length;
      const res = await t.api.post('/api/gtm/search', { kind: 'companies', query: 'software' });
      expect(res.status).toBe(503);
      expect(res.data.code).toBe('provider_execution_disabled');
      expect(res.data.error).toContain('ALLOW_PAID_PROVIDER_CALLS');
      expect(requests.length).toBe(before);
      expect((await t.api.get('/api/gtm/providers?capability=companies.search')).status).toBe(200);
    } finally {
      process.env.ALLOW_PAID_PROVIDER_CALLS = old;
    }
  });

  it('searches companies through the routed Treg endpoint with attribution and spend ceiling', async () => {
    const res = await t.api.post('/api/gtm/search', { kind: 'companies', query: 'software', country: 'GB', limit: 5, provider: 'apollo' });
    expect(res.status, JSON.stringify(res.data)).toBe(200);
    expect(res.data.count).toBe(1);
    expect(res.data.results[0]).toMatchObject({ name: 'Acme Ltd', domain: 'acme.test', industry: 'Software', size: '120', city: 'London', country: 'GB' });
    expect(res.data.results[0].key).toMatch(/^[a-f0-9]{16}$/);
    expect(res.data.attribution).toMatchObject({ endpoint_id: 'treg.companies.search', served_by: 'apollo.companies.search', provider: 'apollo', call_id: 'call-company-search', cost_micro: 2500, cost_usd: 0.0025, outcome: 'hit' });
    // request-specific effective ceiling: > 0 and never above the connection ceiling
    expect(res.data.attribution.max_cost_usd).toBeGreaterThan(0);
    expect(res.data.attribution.max_cost_usd).toBeLessThanOrEqual(0.25);
    const call = requests.filter((r) => r.path === '/call/treg.companies.search').at(-1)!;
    expect(call.method).toBe('POST');
    expect(call.body).toEqual({ q: 'software', limit: 5, country: 'GB' });
    expect(call.headers['x-treg-token']).toBe('test-token');
    expect(Number(call.headers['x-treg-route-max-cost'])).toBeGreaterThan(0);
    expect(Number(call.headers['x-treg-route-max-cost'])).toBeLessThanOrEqual(0.25);
    expect(call.headers['x-treg-route-prefer']).toBe('apollo');
    expect(call.headers['x-treg-meta']).toContain('feature=gtm-companies-search');
  });

  it('searches people through the routed Treg endpoint', async () => {
    const res = await t.api.post('/api/gtm/search', { kind: 'people', query: 'heads of growth', company_domain: 'acme.test', limit: 3 });
    expect(res.status, JSON.stringify(res.data)).toBe(200);
    expect(res.data.results[0]).toMatchObject({ name: 'Ada Lovelace', title: 'Head of Growth', company: 'Acme Ltd', company_domain: 'acme.test', email: 'ada@acme.test', linkedin_url: 'https://www.linkedin.com/in/ada' });
    expect(res.data.attribution).toMatchObject({ served_by: 'apollo.people.search', provider: 'apollo', call_id: 'call-person-search', cost_micro: 1500 });
    const call = requests.filter((r) => r.path === '/call/treg.people.search').at(-1)!;
    expect(call.body).toMatchObject({ q: 'heads of growth', company_domain: 'acme.test', limit: 3 });
  });

  it('enriches company and person records using the Treg routed enrichment endpoints', async () => {
    const company = await t.api.post('/api/gtm/enrich', { kind: 'companies', record: { domain: 'acme.test', name: 'Acme Ltd' } });
    expect(company.status, JSON.stringify(company.data)).toBe(200);
    expect(company.data.record).toMatchObject({ name: 'Acme Ltd', domain: 'acme.test', industry: 'Software', size: '51-200', description: 'Enriched company description' });
    expect(company.data.attribution).toMatchObject({ endpoint_id: 'treg.companies.enrich', served_by: 'apollo.companies.enrich', call_id: 'call-company-enrich', cost_micro: 3000 });
    expect(requests.filter((r) => r.path === '/call/treg.companies.enrich').at(-1)!.body).toEqual({ domain: 'acme.test' });

    const person = await t.api.post('/api/gtm/enrich', { kind: 'people', record: { email: 'ada@acme.test' } });
    expect(person.status, JSON.stringify(person.data)).toBe(200);
    expect(person.data.record).toMatchObject({ name: 'Ada Lovelace', title: 'Head of Growth', company: 'Acme Ltd', company_domain: 'acme.test', email: 'ada@acme.test', phone: '+447700900123' });
    expect(person.data.attribution).toMatchObject({ served_by: 'apollo.people.enrich', provider: 'apollo', call_id: 'call-person-enrich' });

    const missing = await t.api.post('/api/gtm/enrich', { kind: 'people', record: { name: 'Nobody' } });
    expect(missing.status).toBe(400);
    expect(missing.data.error).toContain('Enter an email');
  });
});

describe('GTM saving into existing CRM and lists', () => {
  const attr = { endpoint_id: 'treg.people.search', served_by: 'apollo.people.search', provider: 'apollo', call_id: 'call-person-search', cost_micro: 1500, cost_usd: 0.0015, max_cost_usd: 0.25, outcome: 'hit', executed_at: '2026-12-17T10:00:00.000Z' };

  it('saves an enriched company to CRM, deduplicates by domain and records attribution', async () => {
    const record = { name: 'Acme Ltd', domain: 'acme.test', industry: 'Software', size: '51-200', city: 'London', country: 'GB', description: 'Enriched description' };
    const first = await t.api.post('/api/gtm/save', { kind: 'companies', record, attribution: { ...attr, endpoint_id: 'treg.companies.enrich', served_by: 'apollo.companies.enrich', provider: 'apollo', call_id: 'call-company-enrich' } });
    expect(first.status, JSON.stringify(first.data)).toBe(200);
    expect(first.data.created).toBe(true);
    expect(first.data.record).toMatchObject({ name: 'Acme Ltd', domain: 'acme.test', industry: 'Software' });
    expect(first.data.record.size).toBe('51-200');
    expect(first.data.crm_url).toContain('/app/companies/');
    const id = first.data.record.id;
    const detail = await t.api.get(`/api/companies/${id}`);
    expect(detail.status).toBe(200);
    expect(detail.data.notes.some((n: any) => String(n.body).includes('Enriched via Treg') && String(n.body).includes('call-company-enrich'))).toBe(true);

    const second = await t.api.post('/api/gtm/save', { kind: 'companies', record: { ...record, industry: 'Information technology' }, attribution: attr });
    expect(second.status).toBe(200);
    expect(second.data.created).toBe(false);
    expect(second.data.record.id).toBe(id);
    expect(second.data.record.industry).toBe('Information technology');

    const withList = await t.api.post('/api/gtm/save', { kind: 'companies', record, list_id: 'anything' });
    expect(withList.status).toBe(400);
    expect(withList.data.error).toContain('lists hold contacts');
  });

  it('saves an enriched person to CRM and adds the contact to an existing tag-based list', async () => {
    const list = await t.api.post('/api/smart-lists', { name: 'VIP leads', filter: { tags: ['vip'] }, columns: ['name', 'email', 'company', 'source'] });
    expect(list.status).toBe(200);
    const record = { name: 'Ada Lovelace', title: 'Head of Growth', company: 'Acme Ltd', company_domain: 'acme.test', email: 'ada@acme.test', linkedin_url: 'https://www.linkedin.com/in/ada', location: 'London' };
    const saved = await t.api.post('/api/gtm/save', { kind: 'people', record, attribution: attr, list_id: list.data.id });
    expect(saved.status, JSON.stringify(saved.data)).toBe(200);
    expect(saved.data.created).toBe(true);
    expect(saved.data.record).toMatchObject({ first_name: 'Ada', last_name: 'Lovelace', email: 'ada@acme.test', source: 'Treg · apollo (treg.people.search)' });
    expect(saved.data.record.tags).toContain('vip');
    expect(saved.data.list).toMatchObject({ id: list.data.id, mode: 'tag_filter', added: true });
    expect(saved.data.crm_url).toContain('/app/contacts/');
    const contactId = saved.data.record.id;
    const detail = await t.api.get(`/api/contacts/${contactId}`);
    expect(detail.data.notes.some((n: any) => String(n.body).includes('Provider: apollo') && String(n.body).includes('call-person-search'))).toBe(true);
    const listContacts = await t.api.get(`/api/smart-lists/${list.data.id}/contacts`);
    expect(listContacts.data.total).toBe(1);
    expect(listContacts.data.contacts[0].id).toBe(contactId);

    // Saving the same enriched person again updates the existing CRM record rather than duplicating it.
    const again = await t.api.post('/api/gtm/save', { kind: 'people', record: { ...record, title: 'VP Growth' }, attribution: attr, list_id: list.data.id });
    expect(again.status).toBe(200);
    expect(again.data.created).toBe(false);
    expect(again.data.record.id).toBe(contactId);
    expect(again.data.record.title).toBeUndefined();
    const updated = await t.api.get(`/api/contacts/${contactId}`);
    expect(updated.data.tags.filter((x: string) => x === 'vip')).toHaveLength(1);
  });

  it('adds a person to an existing non-tag list by converting it to a membership tag', async () => {
    const list = await t.api.post('/api/smart-lists', { name: 'Founder watchlist', filter: { q: 'no-existing-contact' } });
    expect(list.status).toBe(200);
    const res = await t.api.post('/api/gtm/save', {
      kind: 'people',
      record: { name: 'Grace Hopper', email: 'grace@example.test', company: 'Navy', title: 'Rear Admiral' },
      attribution: attr,
      list_id: list.data.id,
    });
    expect(res.status, JSON.stringify(res.data)).toBe(200);
    expect(res.data.list).toMatchObject({ mode: 'membership_tag', converted: true });
    const contacts = await t.api.get(`/api/smart-lists/${list.data.id}/contacts`);
    expect(contacts.data.total).toBe(1);
    expect(contacts.data.contacts[0].email).toBe('grace@example.test');
  });

  it('keeps Treg configuration and saved records scoped to the sub-account', async () => {
    const other = await t.api.post('/api/locations', { name: 'Second company' });
    expect(other.status).toBe(200);
    const st = await t.api.get('/api/gtm/status', { 'x-location-id': other.data.id });
    expect(st.status).toBe(200);
    expect(st.data.configured).toBe(false);
    expect(st.data.status).toBe('config_required');
    const search = await t.api.post('/api/gtm/search', { kind: 'companies', query: 'software' }, { 'x-location-id': other.data.id });
    expect(search.status).toBe(400);
    expect(search.data.error).toContain('Treg is not configured');
  });
});
