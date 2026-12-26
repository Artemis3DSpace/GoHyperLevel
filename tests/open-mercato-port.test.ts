import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp } from './helpers.js';
import { GTM_NAV } from '../web/src/gtm/nav';
import { GTM_ROUTE_PAGES } from '../web/src/gtm/routes';
import { evalOmFilterRule, type OmColumnDef } from '../web/src/open-mercato/ui/DataTable';

describe('Ported Open Mercato UI components, routes & POST /api/gtm/bulk-save', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    t = await startTestApp();
    await t.setup();
  });

  afterAll(async () => {
    await t.close();
  });

  it('mounts all ported Open Mercato CRM & prospecting pages in GTM_NAV and GTM_ROUTE_PAGES', () => {
    const keys = GTM_NAV.filter((x) => x[0] !== 'group').map((x) => x[0]);
    for (const k of ['find-companies', 'find-people', 'lists', 'data-enrichment', 'crm-deals', 'crm-pipeline', 'crm-deals-map', 'crm-tasks']) {
      expect(keys).toContain(k);
      expect(GTM_ROUTE_PAGES[k]).toBeDefined();
    }
    expect(GTM_ROUTE_PAGES.prospecting).toBeDefined();
  });

  it('evaluates ported Open Mercato DataTable filter rules accurately', () => {
    interface DealRow { title: string; value: number; stage?: string }
    const cols: OmColumnDef<DealRow>[] = [
      { id: 'title', header: 'Title', accessor: (r) => r.title },
      { id: 'value', header: 'Value', accessor: (r) => r.value },
      { id: 'stage', header: 'Stage', accessor: (r) => r.stage },
    ];
    const row: DealRow = { title: 'Redwood Solar Rollout', value: 185000, stage: 'Negotiations' };
    expect(evalOmFilterRule(row, { id: '1', field: 'title', operator: 'contains', value: 'solar' }, cols)).toBe(true);
    expect(evalOmFilterRule(row, { id: '2', field: 'value', operator: 'gt', value: '100000' }, cols)).toBe(true);
    expect(evalOmFilterRule(row, { id: '3', field: 'value', operator: 'lt', value: '100000' }, cols)).toBe(false);
    expect(evalOmFilterRule({ title: 'NoStage', value: 0 }, { id: '4', field: 'stage', operator: 'is_empty', value: '' }, cols)).toBe(true);
  });

  it('POST /api/gtm/bulk-save persists companies and rejects invalid inputs', async () => {
    const empty = await t.api.post('/api/gtm/bulk-save', { kind: 'companies', records: [] });
    expect(empty.status).toBe(400);

    const badList = await t.api.post('/api/gtm/bulk-save', {
      kind: 'companies',
      records: [{ name: 'Err Co', domain: 'err.example' }],
      list_id: 'list-1',
    });
    expect(badList.status).toBe(400);

    const ok = await t.api.post('/api/gtm/bulk-save', {
      kind: 'companies',
      records: [
        { key: 'om-1', name: 'Redwood Solar', domain: 'redwood.example', industry: 'Energy' },
        { key: 'om-2', name: 'Blue Harbor Grocers', domain: 'blueharbor.example', industry: 'Retail' },
      ],
    });
    expect(ok.status).toBe(200);
    expect(ok.data.saved_count).toBe(2);
    expect(ok.data.failed_count).toBe(0);
    expect(String(ok.data.items[0].crm_url).startsWith('/app/companies/')).toBe(true);
  });

  it('POST /api/gtm/bulk-save persists people and assigns Smart List membership', async () => {
    const list = await t.api.post('/api/smart-lists', {
      name: 'OM Bulk People List',
      filter: { tags: ['List: OM Bulk People List'] },
      visibility: 'shared',
    });
    expect(list.status).toBe(200);

    const ok = await t.api.post('/api/gtm/bulk-save', {
      kind: 'people',
      list_id: list.data.id,
      records: [
        { key: 'p1', first_name: 'Nora', last_name: 'Quinn', email: 'nora.quinn@om.example', company_name: 'Redwood Solar' },
        { key: 'p2', first_name: 'Owen', last_name: 'Reid', email: 'owen.reid@om.example', company_name: 'Blue Harbor' },
      ],
    });
    expect(ok.status).toBe(200);
    expect(ok.data.saved_count).toBe(2);

    const members = await t.api.get(`/api/smart-lists/${encodeURIComponent(list.data.id)}/contacts?limit=10`);
    expect(members.status).toBe(200);
    expect(members.data.total).toBeGreaterThanOrEqual(2);
  });
});
