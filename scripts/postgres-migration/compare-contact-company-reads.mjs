#!/usr/bin/env node
// Read-only SQL comparison. No row contents or identifiers are printed.
import { DatabaseSync } from 'node:sqlite';
import { sql } from 'drizzle-orm';
import { createPostgresDatabase } from '../../server/core/postgres.ts';

const started = performance.now();
const url = process.env.PGHL_POSTGRES_TEST_URL;
const snapshot = process.env.PGHL_SQLITE_SNAPSHOT;
if (!url || !snapshot || !/^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1))) throw new Error('An isolated migration database and SQLite snapshot are required');
const sqlite = new DatabaseSync(snapshot, { readOnly: true });
const pg = createPostgresDatabase(url, { maxConnections: 1 });
const results = [];
try {
  for (const table of ['contacts', 'companies']) {
    const location = sqlite.prepare(`SELECT location_id FROM "${table}" WHERE location_id IS NOT NULL LIMIT 1`).get()?.location_id;
    if (typeof location !== 'string') throw new Error(`No location available in ${table}`);
    const field = table === 'contacts' ? 'first_name' : 'name';
    const sqliteQuery = `SELECT id FROM "${table}" WHERE location_id = ? AND lower("${field}") LIKE lower(?) ORDER BY created_at DESC, id ASC LIMIT ? OFFSET ?`;
    for (const offset of [0, 5]) {
      const source = sqlite.prepare(sqliteQuery).all(location, '%a%', 5, offset).map(row => row.id);
      const target = await pg.all(sql`SELECT id FROM ${sql.identifier('migration_full_01')}.${sql.identifier(table)} WHERE location_id = ${location} AND lower(${sql.identifier(field)}) LIKE lower(${'%a%'}) ORDER BY created_at DESC, id ASC LIMIT ${5} OFFSET ${offset}`);
      const ids = target.map(row => row.id);
      results.push({table, offset, matched:source.length === ids.length && source.every((id,index) => id === ids[index])});
    }
    const denied = await pg.all(sql`SELECT id FROM ${sql.identifier('migration_full_01')}.${sql.identifier(table)} WHERE location_id = ${'__nonexistent_test_scope__'} LIMIT 1`);
    results.push({table, check:'empty_other_scope', matched:denied.length === 0});
  }
  const failed = results.filter(result => !result.matched).length;
  console.log(JSON.stringify({postgresQueries:results.length, matching:results.length-failed, failed, elapsedMs:Math.round(performance.now()-started), limitations:'Read-only SQL comparison; does not test application authentication, authorization or API responses.'}));
  if (failed) process.exitCode = 1;
} finally { sqlite.close(); await pg.close(); }
