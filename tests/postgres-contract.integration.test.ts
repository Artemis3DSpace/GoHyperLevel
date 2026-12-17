import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { createPostgresDatabase, parsePostgresJson, PostgresOperationError } from '../server/core/postgres.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('PostgreSQL contract tests require an isolated migration database');

describe.skipIf(!isolated)('PostgreSQL asynchronous contract', () => {
  const db = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await db.close(); });

  it('binds values, preserves scopes, counts writes, serializes JSON and rolls back nested and outer transactions', async () => {
    await expect((await db.tx(async outer => {
      const server = await outer.get(sql`SELECT current_database() AS name`);
      const injection = "x'); SELECT 2; --";
      expect(await outer.get("SELECT /*pghl-bind*/?::text AS value, '?'::text AS literal", injection)).toEqual({ value: injection, literal: '?' });
      await expect(outer.get('SELECT ?::text', injection)).rejects.toThrow('Unmarked question mark');
      await expect(outer.get('SELECT /*pghl-bind*/?::text')).rejects.toThrow('Not enough SQL parameters');
      await expect(outer.get('SELECT 1', injection)).rejects.toThrow('Too many SQL parameters');
      expect(server?.name).toMatch(/^pghl_migration_/);
      await outer.execute(sql`CREATE TEMP TABLE pghl_contract_probe (id text PRIMARY KEY, location_id text NOT NULL, body text, enabled integer)`);
      await outer.execute(sql`CREATE TEMP TABLE pghl_conflict_probe (id text, scope text, UNIQUE (scope, id))`);
      const upsert = 'INSERT INTO pg_temp.pghl_conflict_probe (id, scope) VALUES (/*pghl-bind*/?, /*pghl-bind*/?) ON CONFLICT(scope, id) DO NOTHING';
      expect(await outer.run(upsert, 'id', 'a')).toEqual({ changes: 1 });
      expect(await outer.run(upsert, 'id', 'a')).toEqual({ changes: 0 });
      expect(await outer.run(upsert, 'id', 'b')).toEqual({ changes: 1 });
      const table = ['pg_temp', 'pghl_contract_probe'] as const;
      expect(await outer.run('INSERT INTO pg_temp.pghl_contract_probe (id, location_id) VALUES (/*pghl-bind*/?, /*pghl-bind*/?)', 'raw', 'a')).toEqual({ changes: 1 });
      expect(await outer.run('UPDATE pg_temp.pghl_contract_probe SET enabled = /*pghl-bind*/? WHERE id = /*pghl-bind*/? AND location_id = /*pghl-bind*/?', 1, 'raw', 'b')).toEqual({ changes: 0 });
      expect(await outer.run('UPDATE pg_temp.pghl_contract_probe SET enabled = /*pghl-bind*/? WHERE id = /*pghl-bind*/? AND location_id = /*pghl-bind*/?', 1, 'raw', 'a')).toEqual({ changes: 1 });
      expect(await outer.run('DELETE FROM pg_temp.pghl_contract_probe WHERE id = /*pghl-bind*/?', 'raw')).toEqual({ changes: 1 });
      const payload = "Robert'); SELECT 99; --";
      expect(await outer.insert(table, { id: 'one', location_id: 'a', body: { payload }, enabled: true })).toEqual({ changes: 1 });
      expect(await outer.update(table, 'one', { enabled: false }, 'b')).toBe(0);
      expect(await outer.update(table, 'one', { enabled: false }, 'a')).toBe(1);
      expect(await outer.update(table, 'one', {}, 'a')).toBe(1);
      expect(await outer.remove(table, 'one', 'b')).toBe(0);
      expect(await outer.remove(table, 'missing', 'a')).toBe(0);
      const row = await outer.get(sql`SELECT body, enabled FROM pg_temp.pghl_contract_probe WHERE id = ${'one'} AND location_id = ${'a'}`);
      expect(JSON.parse(String(row?.body))).toEqual({ payload });
      expect(row?.enabled).toBe(0);
      expect(parsePostgresJson(row, ['body'])?.body).toEqual({ payload });
      await outer.insert(table, { id: 'remove', location_id: 'a' });
      expect(await outer.remove(table, 'remove', 'a')).toBe(1);
      await outer.tx(async inner => {
        expect(await inner.insert(table, { id: 'kept', location_id: 'a', body: ['committed'] })).toEqual({ changes: 1 });
      });
      await expect(outer.tx(async inner => {
        await inner.insert(table, { id: 'two', location_id: 'a', body: ['nested'] });
        throw new Error('nested-rollback');
      })).rejects.toThrow('nested-rollback');
      expect(await outer.all(sql`SELECT id FROM pg_temp.pghl_contract_probe ORDER BY id`)).toEqual([{ id: 'kept' }, { id: 'one' }]);
      await expect(outer.tx(async inner => {
        await inner.insert(table, { id: 'one', location_id: 'a' });
      })).rejects.toMatchObject({ name: 'PostgresOperationError', code: '23505', message: 'PostgreSQL operation failed' });
      expect(new PostgresOperationError({ cause: { code: '23505', detail: payload } }).message).not.toContain(payload);
      expect((await outer.all(sql`SELECT id FROM pg_temp.pghl_contract_probe`)).length).toBe(2);
      throw new Error('outer-rollback');
    }))).rejects.toThrow('outer-rollback');
    const after = await db.get(sql`SELECT to_regclass('pg_temp.pghl_contract_probe') AS name`);
    expect(after?.name).toBeNull();
  });
  it('runs Drizzle migrations once inside the enclosing transaction', async () => {
    const schema = `pghl_migration_test_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    await expect(db.tx(async outer => {
      const config = { migrationsFolder: 'tests/fixtures/postgres-migrations', migrationsSchema: schema };
      await outer.migrate(config);
      await outer.migrate(config);
      expect(await outer.get(sql`SELECT value FROM pg_temp.pghl_drizzle_migration_probe`)).toEqual({ value: 7 });
      throw new Error('migration-rollback');
    })).rejects.toThrow('migration-rollback');
    expect((await db.get(sql`SELECT to_regnamespace(${schema}) AS schema`))?.schema).toBeNull();
  });

});
