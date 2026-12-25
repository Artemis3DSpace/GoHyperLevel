import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import type { App } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { resolvePending, moveVideo, removeVideo } from '../server/services/teamcal-video.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('automatically transformed calendar video lookups', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('matches SQLite and does not use an inactive or absent connection', async () => {
    const local = new Db(':memory:');
    local.raw.exec("CREATE TABLE oauth_connections (id text, status text, settings text); INSERT INTO oauth_connections VALUES ('connection', 'disabled', '{}');");
    const appt = { video_ref: { provider:'meet', connection_id:'connection', event_id:'event' } };
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE oauth_connections (id text, status text, settings text)`);
        await tx.execute(sql`INSERT INTO oauth_connections VALUES ('connection', 'disabled', '{}')`);
        const sqliteApp = { db:local } as App, pgApp = { db:tx } as unknown as App;
        expect(await resolvePending(pgApp, appt)).toBe(await resolvePending(sqliteApp, appt));
        expect(await moveVideo(pgApp, appt)).toBe(await moveVideo(sqliteApp, appt));
        expect(await removeVideo(pgApp, appt)).toBe(await removeVideo(sqliteApp, appt));
        throw new Error('rollback-video');
      })).rejects.toThrow('rollback-video');
    } finally { local.close(); }
  });
});
