import { spawnSync } from 'node:child_process';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import { createPostgresDatabase } from '../server/core/postgres.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const python = process.env.PGHL_SQLGLOT_PYTHON;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated || !python)('translated comparisons', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('preserves comparison and null behaviour against SQLite', async () => {
    const query = 'SELECT id FROM pghl_compare WHERE amount >= ? AND NOT (status = ?) ORDER BY id';
    const result = spawnSync(python || 'python3', ['scripts/postgres-migration/translate-query.py'], {
      input: JSON.stringify({ sql: query }), encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    const translated = JSON.parse(result.stdout).sql;
    const sqlite = new Db(':memory:');
    sqlite.raw.exec("CREATE TABLE pghl_compare (id text, amount integer, status text); INSERT INTO pghl_compare VALUES ('a', 10, 'open'), ('b', 9, 'open'), ('c', 10, 'closed'), ('d', 11, NULL), ('e', NULL, 'open');");
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE pghl_compare (id text, amount integer, status text)`);
        await tx.execute(sql`INSERT INTO pghl_compare VALUES ('a', 10, 'open'), ('b', 9, 'open'), ('c', 10, 'closed'), ('d', 11, NULL), ('e', NULL, 'open')`);
        expect(await tx.all(translated, 10, 'closed')).toEqual(sqlite.all(query, 10, 'closed'));
        throw new Error('rollback-comparisons');
      })).rejects.toThrow('rollback-comparisons');
    } finally { sqlite.close(); }
  });
});
