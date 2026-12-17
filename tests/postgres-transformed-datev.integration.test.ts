import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import type { App } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { datevDocumentsArchive } from '../server/services/acc-datev-docs.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('transformed DATEV archive lookup', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('matches the empty SQLite branch without accessing another location', async () => {
    const sqlite = new Db(':memory:');
    const definition = 'seq integer, number text, date text, doc_date text, doc_ref text, text text, party_name text, postings text, source text, source_id text, document_id text, location_id text';
    sqlite.raw.exec(`CREATE TABLE acc_entries (${definition}); INSERT INTO acc_entries (seq, date, document_id, location_id) VALUES (1, '2026-01-01', 'other', 'other-location');`);
    try {
      const sqliteApp = { db: sqlite } as App;
      await expect(datevDocumentsArchive(sqliteApp, 'my-location', '2026-01-01', '2026-12-31')).rejects.toThrow('Im Zeitraum gibt es keine Belege zu Buchungen');
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE acc_entries (seq integer, number text, date text, doc_date text, doc_ref text, text text, party_name text, postings text, source text, source_id text, document_id text, location_id text)`);
        await tx.execute(sql`INSERT INTO acc_entries (seq, date, document_id, location_id) VALUES (1, '2026-01-01', 'other', 'other-location')`);
        const pgApp = { db: tx } as unknown as App;
        await expect(datevDocumentsArchive(pgApp, 'my-location', '2026-01-01', '2026-12-31')).rejects.toThrow('Im Zeitraum gibt es keine Belege zu Buchungen');
        throw new Error('rollback-datev');
      })).rejects.toThrow('rollback-datev');
    } finally { sqlite.close(); }
  });
});
