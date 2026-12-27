import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof startTestApp>>;

beforeAll(async () => {
  t = await startTestApp();
  await t.setup();
});

afterAll(async () => {
  await t.close();
});

describe('agency overview on PostgreSQL', () => {
  it('returns HTTP 200 and includes funnels using the kind column', async () => {
    const created = await t.api.post('/api/funnels', { name: 'Overview regression site', kind: 'website', template: 'blank' });
    expect(created.status).toBe(200);
    const overview = await t.api.get('/api/agency/overview');
    expect(overview.status).toBe(200);
    expect(Array.isArray(overview.data)).toBe(true);
    const location = overview.data.find((row: any) => row.id === t.api.location);
    expect(location).toBeTruthy();
    expect(location.funnels.some((funnel: any) => funnel.name === 'Overview regression site')).toBe(true);
    const funnel = location.funnels.find((row: any) => row.name === 'Overview regression site');
    expect(funnel.type).toBe('website');
  });
});
