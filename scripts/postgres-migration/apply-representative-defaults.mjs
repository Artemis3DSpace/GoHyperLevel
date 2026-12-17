#!/usr/bin/env node
// Add only known-safe missing literal defaults; never overwrite a PostgreSQL default.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import postgres from 'postgres';

const [snapshot, schema, output] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
const role = process.env.PGHL_MIGRATION_ROLE ?? '';
if (!snapshot || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !output || !/^pghl_migration_[a-z0-9_]+$/.test(database) || !/^pghl_migration_[a-z0-9_]+$/.test(role)) throw new Error('Use an isolated migration database, role and schema');
const source = new DatabaseSync(snapshot, { readOnly: true });
const pg = postgres({ database, host:process.env.PGHOST ?? '/tmp', max:1 });
const quote = name => `"${name.replaceAll('"','""')}"`;
const allowed = new Set(["''", "'[]'", "'{}'", '0']);
try {
  const report = await pg.begin(async tx => {
    await tx.unsafe(`SET LOCAL ROLE ${quote(role)}`);
    const operations = [];
    for (const table of ['contacts','companies']) {
      const columns = source.prepare(`PRAGMA table_info(${quote(table)})`).all();
      for (const column of columns.filter(c => c.dflt_value !== null)) {
        const value = column.dflt_value;
        const result = { table, column:column.name, status:'quarantined' };
        if (!allowed.has(value)) { result.reason='unsupported_default'; operations.push(result); continue; }
        const found = await tx`SELECT data_type,column_default FROM information_schema.columns WHERE table_schema=${schema} AND table_name=${table} AND column_name=${column.name}`;
        if (found.length !== 1) throw new Error(`Missing target column: ${table}.${column.name}`);
        if (found[0].column_default !== null) { result.reason='existing_default_not_overwritten'; operations.push(result); continue; }
        const expectedType = value === '0' ? 'bigint' : 'text';
        if (found[0].data_type !== expectedType) { result.reason='target_type_mismatch'; operations.push(result); continue; }
        await tx.unsafe(`ALTER TABLE ${quote(schema)}.${quote(table)} ALTER COLUMN ${quote(column.name)} SET DEFAULT ${value}`);
        result.status='applied';
        operations.push(result);
      }
    }
    return operations;
  });
  const counts = { applied:report.filter(r=>r.status==='applied').length, quarantined:report.filter(r=>r.status!=='applied').length };
  writeFileSync(output,JSON.stringify({database,schema,counts,operations:report},null,2)+'\n');
  console.log(JSON.stringify(counts));
} finally { source.close(); await pg.end(); }
