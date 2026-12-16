import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import type { App } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { syncDue } from '../server/services/mailbox-sync.js';
import { pollDue } from '../server/services/genmedia/engine.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('automatically transformed scheduler lookups', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('matches SQLite on nulls, status filters and retry ordering without executing jobs', async () => {
    const local = new Db(':memory:');
    local.raw.exec("CREATE TABLE mailboxes (id text, status text, last_error text, enabled integer, access text, sync_due integer, next_sync_at text); CREATE TABLE genmedia_jobs (id text, status text, next_run_at text, lease_until text); INSERT INTO mailboxes VALUES ('mail', 'error', 'neu verbinden', 1, 'read', 1, NULL); INSERT INTO genmedia_jobs VALUES ('finished', 'done', NULL, NULL);");
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE mailboxes (id text, status text, last_error text, enabled integer, access text, sync_due integer, next_sync_at text)`);
        await tx.execute(sql`CREATE TEMP TABLE genmedia_jobs (id text, status text, next_run_at text, lease_until text)`);
        await tx.execute(sql`INSERT INTO mailboxes VALUES ('mail', 'error', 'neu verbinden', 1, 'read', 1, NULL)`);
        await tx.execute(sql`INSERT INTO genmedia_jobs VALUES ('finished', 'done', NULL, NULL)`);
        const sqliteApp = { db:local } as App, pgApp = { db:tx } as unknown as App;
        expect(await syncDue(pgApp)).toBe(await syncDue(sqliteApp));
        expect(await pollDue(pgApp)).toBe(await pollDue(sqliteApp));
        throw new Error('rollback-schedulers');
      })).rejects.toThrow('rollback-schedulers');
    } finally { local.close(); }
  });
});
