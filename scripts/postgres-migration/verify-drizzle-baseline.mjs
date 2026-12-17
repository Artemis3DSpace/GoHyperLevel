#!/usr/bin/env node
// Replays schema-only migrations in a rolled-back transaction; never imports or changes application data.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import postgres from 'postgres';
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
if (!/^pghl_migration_[a-z0-9_]+$/.test(database)) throw new Error('Use an isolated migration database');
const schema = `pghl_schema_check_${randomBytes(6).toString('hex')}`;
const pg = postgres({ database, host: process.env.PGHOST ?? '/tmp', max: 1, prepare: false });
const migrations = ['drizzle/0000_magical_kid_colt.sql', 'drizzle/0001_literal_defaults.sql', 'drizzle/0002_converted_indexes.sql', 'drizzle/0003_guard_triggers.sql', 'drizzle/0004_cleanup_triggers.sql'];
try {
  let result;
  try {
    await pg.begin(async tx => {
      for (const file of migrations) {
        const text = readFileSync(file, 'utf8').replaceAll('"migration_full_01"', `"${schema}"`);
        for (const statement of text.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean)) {
          try { await tx.unsafe(statement); } catch (error) { throw new Error(`Migration statement failed (${file}): ${statement.slice(0, 300)}`, { cause: error }); }
        }
      }
      const namespace = `"${schema}"`;
      await tx.unsafe(`INSERT INTO ${namespace}.locations (id, name, timezone, settings, created_at) VALUES ('loc', 'Test', 'Europe/London', '{}', '2026-01-01')`);
      await tx.unsafe(`INSERT INTO ${namespace}.acc_audit (id, location_id, at, actor, action, detail) VALUES ('audit', 'loc', '2026-01-01', 'test', 'test', '')`);
      async function blocked(statement, code) {
        let caught;
        try { await tx.savepoint(sp => sp.unsafe(statement)); } catch (error) { caught = error; }
        if (!caught || caught.code !== code) throw new Error(`Expected guard ${code}`);
      }
      await blocked(`UPDATE ${namespace}.acc_audit SET action='changed' WHERE id='audit'`, 'P1002');
      await blocked(`DELETE FROM ${namespace}.acc_audit WHERE id='audit'`, 'P1001');
      await tx.unsafe(`INSERT INTO ${namespace}.acc_periods (id, location_id, period, locked_at, locked_by_name) VALUES ('period', 'loc', '2026-01', NULL, '')`);
      await tx.unsafe(`UPDATE ${namespace}.acc_periods SET locked_at='2026-01-01' WHERE id='period'`);
      await blocked(`UPDATE ${namespace}.acc_periods SET locked_at=NULL WHERE id='period'`, 'P1011');
      await tx.unsafe(`INSERT INTO ${namespace}.invoices (id, location_id, number, public_token, issued_at, created_at, updated_at, finalised_at, status, title) VALUES ('invoice', 'loc', 'INV-1', 'token', '2026-01-01', '2026-01-01', '2026-01-01', '2026-01-01', 'sent', 'Original')`);
      await tx.unsafe(`UPDATE ${namespace}.invoices SET title=title WHERE id='invoice'`);
      await blocked(`UPDATE ${namespace}.invoices SET title='Changed' WHERE id='invoice'`, 'P1020');
      await blocked(`DELETE FROM ${namespace}.invoices WHERE id='invoice'`, 'P1023');
      await tx.unsafe(`INSERT INTO ${namespace}.contacts (id, location_id, created_at, updated_at) VALUES ('person', 'loc', '2026-01-01', '2026-01-01')`);
      await tx.unsafe(`INSERT INTO ${namespace}.associations (id, location_id, a_type, a_id, b_type, b_id, created_at) VALUES ('linked', 'loc', 'contact', 'person', 'company', 'company', '2026-01-01'), ('unrelated', 'loc', 'contact', 'someone-else', 'company', 'company', '2026-01-01')`);
      await tx.unsafe(`DELETE FROM ${namespace}.contacts WHERE id='person'`);
      const remaining = await tx.unsafe(`SELECT id FROM ${namespace}.associations`);
      if (remaining.length !== 1 || remaining[0].id !== 'unrelated') throw new Error('Contact association cleanup failed');
      const [row] = await tx`SELECT
        (SELECT count(*)::int FROM information_schema.tables WHERE table_schema=${schema} AND table_type='BASE TABLE') AS tables,
        (SELECT count(*)::int FROM information_schema.table_constraints WHERE table_schema=${schema} AND constraint_type='FOREIGN KEY') AS foreign_keys,
        (SELECT count(*)::int FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname=${schema} AND NOT i.indisprimary AND i.indisvalid) AS indexes,
        (SELECT count(*)::int FROM information_schema.columns WHERE table_schema=${schema} AND column_default IS NOT NULL) AS defaults,
        (SELECT count(*)::int FROM pg_trigger g JOIN pg_class t ON t.oid=g.tgrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname=${schema} AND NOT g.tgisinternal) AS triggers`;
      if (row.tables !== 688 || row.foreign_keys !== 997 || row.indexes !== 823 || row.defaults < 2416 || row.triggers !== 34) throw new Error(`Unexpected schema counts: ${JSON.stringify(row)}`);
      result = row;
      throw new Error('rollback-schema-check');
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== 'rollback-schema-check') throw error;
  }
  const [after] = await pg`SELECT to_regnamespace(${schema}) AS schema`;
  if (after.schema !== null) throw new Error('Schema check transaction was not rolled back');
  console.log(JSON.stringify(result));
} finally { await pg.end(); }
