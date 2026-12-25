import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import type { App } from '../server/core/app.js';
import type { User } from '../server/core/http.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { removeCreated } from '../server/services/werkstatt/bridge.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('automatically transformed plugin cleanup', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('matches SQLite for reads and deletion without touching another location', async () => {
    const local = new Db(':memory:');
    local.raw.exec("CREATE TABLE plugins (id text, name text); CREATE TABLE plugin_created (id text, plugin_id text, location_id text, ref text); INSERT INTO plugins VALUES ('plugin', 'Test'); INSERT INTO plugin_created VALUES ('a', 'plugin', 'loc-a', 'unknown|1'), ('b', 'plugin', 'loc-b', 'unknown|2');");
    const user: User = { id:'user', email:'user@example.test', name:'User', role:'member', locations:['loc-a'], permissions:null };
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE plugins (id text, name text)`);
        await tx.execute(sql`CREATE TEMP TABLE plugin_created (id text, plugin_id text, location_id text, ref text)`);
        await tx.execute(sql`INSERT INTO plugins VALUES ('plugin', 'Test')`);
        await tx.execute(sql`INSERT INTO plugin_created VALUES ('a', 'plugin', 'loc-a', 'unknown|1'), ('b', 'plugin', 'loc-b', 'unknown|2')`);
        const sqliteApp = { db:local } as App, pgApp = { db:tx } as unknown as App;
        expect(await removeCreated(pgApp, 'plugin', 'loc-a', user)).toEqual(await removeCreated(sqliteApp, 'plugin', 'loc-a', user));
        expect(await tx.all(sql`SELECT id FROM plugin_created ORDER BY id`)).toEqual([{id:'b'}]);
        expect(local.all('SELECT id FROM plugin_created ORDER BY id')).toEqual([{id:'b'}]);
        throw new Error('rollback-plugin');
      })).rejects.toThrow('rollback-plugin');
    } finally { local.close(); }
  });
});
