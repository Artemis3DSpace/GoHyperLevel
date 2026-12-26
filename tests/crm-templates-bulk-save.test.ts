import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp } from './helpers.js';
import { GTM_NAV } from '../web/src/gtm/nav';
import { GTM_ROUTE_PAGES } from '../web/src/gtm/routes';
import { evaluateFilterRule, type CrmColumn } from '../web/src/components/crm-templates/CrmDataTable';

describe('CRM template primitives, navigation & POST /api/gtm/bulk-save', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    t = await startTestApp();
    await t.setup();
  });

  afterAll(async () => {
    await t.close();
  });

  it('registers CRM Deals, Sales Pipeline, Deals Map, Customer Tasks and Prospecting profiles in GTM_NAV & GTM_ROUTE_PAGES', () => {
    const keys = GTM_NAV.filter((x) => x[0] !== 'group').map((x) => x[0]);
    for (const expected of ['find-companies', 'find-people', 'lists', 'data-enrichment', 'crm-deals', 'crm-pipeline', 'crm-deals-map', 'crm-tasks']) {
      expect(keys).toContain(expected);
      expect(GTM_ROUTE_PAGES[expected]).toBeDefined();
    }
    expect(GTM_ROUTE_PAGES.prospecting).toBeDefined();
  });

  it('evaluates CrmDataTable advanced filter operators accurately', () => {
    interface Row { name: string; value: number; country?: string }
    const cols: CrmColumn<Row>[] = [
      { id: 'name', label: 'Name', accessor: (r) => r.name },
      { id: 'value', label: 'Value', accessor: (r) => r.value },
      { id: 'country', label: 'Country', accessor: (r) => r.country },
    ];
    const row: Row = { name: 'Acme Robotics', value: 50000, country: 'United Kingdom' };
    expect(evaluateFilterRule(row, { id: '1', field: 'name', operator: 'contains', value: 'robo' }, cols)).toBe(true);
    expect(evaluateFilterRule(row, { id: '2', field: 'name', operator: 'starts_with', value: 'acme' }, cols)).toBe(true);
    expect(evaluateFilterRule(row, { id: '3', field: 'value', operator: 'gt', value: '25000' }, cols)).toBe(true);
    expect(evaluateFilterRule(row, { id: '4', field: 'value', operator: 'lt', value: '25000' }, cols)).toBe(false);
    expect(evaluateFilterRule({ name: 'EmptyCo', value: 0 }, { id: '5', field: 'country', operator: 'is_empty', value: '' }, cols)).toBe(true);
    expect(evaluateFilterRule(row, { id: '6', field: 'country', operator: 'not_empty', value: '' }, cols)).toBe(true);
  });

  it('POST /api/gtm/bulk-save persists multiple companies into PostgreSQL CRM and rejects invalid inputs', async () => {
    const badEmpty = await t.api.post('/api/gtm/bulk-save', { kind: 'companies', records: [] });
    expect(badEmpty.status).toBe(400);

    const badCompList = await t.api.post('/api/gtm/bulk-save', {
      kind: 'companies',
      records: [{ name: 'ListErr Co', domain: 'listerr.example' }],
      list_id: 'some-list',
    });
    expect(badCompList.status).toBe(400);

    const ok = await t.api.post('/api/gtm/bulk-save', {
      kind: 'companies',
      records: [
        { key: 'bulk-1', name: 'Artemis Bulk Alpha', domain: 'bulk-alpha.example', industry: 'Software' },
        { key: 'bulk-2', name: 'Artemis Bulk Beta', domain: 'bulk-beta.example', industry: 'Fintech' },
      ],
      attribution: { provider: 'treg', call_id: 'bulk-test-1' },
    });
    expect(ok.status).toBe(200);
    expect(ok.data.total).toBe(2);
    expect(ok.data.saved_count).toBe(2);
    expect(ok.data.failed_count).toBe(0);
    expect(String(ok.data.items[0].crm_url).startsWith('/app/companies/')).toBe(true);
  });

  it('POST /api/gtm/bulk-save persists multiple people into CRM and adds them to a Smart List', async () => {
    const listRes = await t.api.post('/api/smart-lists', {
      name: 'Bulk Save Target List',
      filter: { tags: ['List: Bulk Save Target List'] },
      visibility: 'shared',
    });
    expect(listRes.status).toBe(200);
    const listId = listRes.data.id;

    const ok = await t.api.post('/api/gtm/bulk-save', {
      kind: 'people',
      list_id: listId,
      records: [
        { key: 'p-1', first_name: 'Clara', last_name: 'Vance', email: 'clara.vance@bulk.example', company_name: 'Bulk Co' },
        { key: 'p-2', first_name: 'Liam', last_name: 'Hart', email: 'liam.hart@bulk.example', company_name: 'Bulk Co' },
      ],
    });
    expect(ok.status).toBe(200);
    expect(ok.data.saved_count).toBe(2);
    expect(ok.data.failed_count).toBe(0);

    const membersRes = await t.api.get(`/api/smart-lists/${encodeURIComponent(listId)}/contacts?limit=10`);
    expect(membersRes.status).toBe(200);
    expect(membersRes.data.total).toBeGreaterThanOrEqual(2);
  });
});
