import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import type { App } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { suggestAccount, supplierKey } from '../server/services/acc-receipts.js';
import type { AccountRow } from '../server/services/acc-ledger.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('automatically transformed accounting application function', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('matches SQLite for parameterised grouping, empty results and location isolation', async () => {
    const local = new Db(':memory:');
    local.raw.exec("CREATE TABLE acc_receipts (id TEXT PRIMARY KEY, location_id TEXT, supplier_key TEXT, status TEXT, account TEXT, updated_at TEXT)");
    const a = `pilot-a-${randomUUID()}`, b = `pilot-b-${randomUUID()}`;
    const supplier = "ACME'); DROP TABLE users; --";
    const key = supplierKey(supplier), stamp = '2026-01-01T00:00:00.000Z';
    const rows = [
      { id: `receipt-${randomUUID()}`, location_id: a, supplier_key: key, status: 'booked', account: '4000', created_at: stamp, updated_at: stamp },
      { id: `receipt-${randomUUID()}`, location_id: a, supplier_key: key, status: 'booked', account: '4000', created_at: stamp, updated_at: stamp },
      { id: `receipt-${randomUUID()}`, location_id: b, supplier_key: key, status: 'booked', account: '5000', created_at: stamp, updated_at: stamp },
    ];
    for (const row of rows) local.run('INSERT INTO acc_receipts (id, location_id, supplier_key, status, account, updated_at) VALUES (?, ?, ?, ?, ?, ?)', row.id, row.location_id, row.supplier_key, row.status, row.account, row.updated_at);
    const chart = new Map([['4000', { active: 1 }], ['5000', { active: 1 }]]) as unknown as Map<string, AccountRow>;
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
        await tx.execute(sql`SET LOCAL search_path TO migration_full_01, pg_catalog`);
        for (const loc of [a, b]) await tx.insert(['migration_full_01', 'locations'], { id: loc, name: loc, created_at: stamp });
        for (const row of rows) await tx.insert(['migration_full_01', 'acc_receipts'], row);
        const sqliteApp = { db: local } as App;
        const pgApp = { db: tx } as unknown as App;
        const expected = await suggestAccount(sqliteApp, a, supplier, '', 'skr03', chart);
        expect(expected?.account).toBe('4000');
        expect(await suggestAccount(pgApp, a, supplier, '', 'skr03', chart)).toEqual(expected);
        expect((await suggestAccount(pgApp, b, supplier, '', 'skr03', chart))?.account).toBe('5000');
        expect(await suggestAccount(pgApp, `missing-${randomUUID()}`, supplier, '', 'skr03', chart)).toBeNull();
        throw new Error('rollback-pilot');
      })).rejects.toThrow('rollback-pilot');
    } finally { local.close(); }
  });
});
