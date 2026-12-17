#!/usr/bin/env node
// Apply reviewed SQLGlot index candidates under isolated-role savepoints; report every failure.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import postgres from 'postgres';
const [input, schema, output, report] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
const role = process.env.PGHL_MIGRATION_ROLE ?? '';
if (!input || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !output || !report || !/^pghl_migration_[a-z0-9_]+$/.test(database) || !/^pghl_migration_[a-z0-9_]+$/.test(role)) throw new Error('Use an isolated migration database, role and schema');
if (existsSync(output) || existsSync(report)) throw new Error('Refusing to overwrite migration or report');
const candidates = JSON.parse(readFileSync(input, 'utf8'));
const pg = postgres({ database, host: process.env.PGHOST ?? '/tmp', max: 1, prepare: false });
const quote = value => `"${value.replaceAll('"', '""')}"`;
try {
  const result = await pg.begin(async tx => {
    await tx.unsafe(`SET LOCAL ROLE ${quote(role)}`);
    const applied = [], failed = [];
    for (const item of candidates.converted) {
      if (!item.sql.startsWith('CREATE ') || !item.sql.includes(`ON ${quote(schema)}.`)) throw new Error('Candidate does not target the isolated schema');
      try { await tx.savepoint(sp => sp.unsafe(item.sql)); applied.push(item); }
      catch (error) { failed.push({ name: item.name, table: item.table, code: typeof error?.code === 'string' ? error.code : 'unknown' }); }
    }
    writeFileSync(output, `-- SQLGlot-translated indexes; unsupported entries remain in the migration status.\n${applied.map(item => item.sql).join('\n--> statement-breakpoint\n')}\n`);
    writeFileSync(report, JSON.stringify({ applied: applied.map(({name, table}) => ({name, table})), failed, rejected: candidates.rejected }, null, 2) + '\n');
    return { applied: applied.length, failed: failed.length, rejected: candidates.rejected.length };
  });
  console.log(JSON.stringify(result));
} finally { await pg.end(); }
