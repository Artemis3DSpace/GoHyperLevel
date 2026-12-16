import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import type { App } from '../server/core/app.js';
import { Router, type Ctx } from '../server/core/http.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { callRoute } from '../server/services/route-call.js';
import { callRoute as mobileRoute } from '../server/services/mobile.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('automatically transformed in-process route', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('checks PostgreSQL location existence without widening the caller membership', async () => {
    const a = `route-a-${randomUUID()}`, b = `route-b-${randomUUID()}`, c = `route-c-${randomUUID()}`;
    await expect(pg.tx(async tx => {
      await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
      await tx.execute(sql`SET LOCAL search_path TO migration_full_01, pg_catalog`);
      for (const id of [a, b]) await tx.insert(['migration_full_01', 'locations'], { id, name: id, created_at: '2026-01-01' });
      const router = new Router();
      router.get('/api/pilot', 'location', ctx => ({ location: ctx.locationId }));
      const app = { db: tx, router, guards: [], afterWrite: [] } as unknown as App;
      const user = { id: 'member', email: 'member@example.test', name: 'Member', role: 'member', permissions: null, locations: [a, b, c] };
      const ctx = { user, locationId: a, via: 'session' } as Ctx;
      expect(await callRoute(app, ctx, 'GET', '/api/pilot', {}, { locationId: b })).toEqual({ location: b });
      await expect(callRoute(app, ctx, 'GET', '/api/pilot', {}, { locationId: c })).rejects.toMatchObject({ status: 404 });
      await expect(callRoute(app, { ...ctx, user: { ...user, locations: [a] } }, 'GET', '/api/pilot', {}, { locationId: b })).rejects.toMatchObject({ status: 403 });
      await expect(callRoute(app, { ...ctx, via: 'api_key' }, 'GET', '/api/pilot', {}, { locationId: b })).rejects.toMatchObject({ status: 403 });
      expect(await mobileRoute(app, ctx, 'GET', '/api/pilot', { locationId: b })).toEqual({ location: b });
      await expect(mobileRoute(app, ctx, 'GET', '/api/pilot', { locationId: c })).rejects.toMatchObject({ status: 404 });
      await expect(mobileRoute(app, { ...ctx, user: { ...user, locations: [a] } }, 'GET', '/api/pilot', { locationId: b })).rejects.toMatchObject({ status: 403 });
      throw new Error('rollback-route');
    })).rejects.toThrow('rollback-route');
  });
});
