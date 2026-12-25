#!/usr/bin/env node
// Experimental snapshot importer. Never alters an existing schema or the source.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';

const [source, schema, reportFile, ...selected] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE;
if (!source || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !reportFile || !/^pghl_migration_[a-z0-9_]+$/.test(database ?? '')) {
  throw new Error('Usage: PGHL_MIGRATION_DATABASE=pghl_migration_NAME node import.mjs SNAPSHOT migration_SCHEMA REPORT.json [TABLE ...]');
}
const role = process.env.PGHL_MIGRATION_ROLE;
if (!/^pghl_migration_[a-z0-9_]+$/.test(role ?? '')) throw new Error('Set PGHL_MIGRATION_ROLE to the restricted migration owner role');
const sqlite = new DatabaseSync(resolve(source), {readOnly: true});
const sql = postgres({database, host: process.env.PGHOST ?? '/tmp', max: 1, prepare: false});
const qi = name => '"' + name.replaceAll('"','""') + '"';
const toType = type => /INT/i.test(type) ? 'bigint' : /CHAR|CLOB|TEXT/i.test(type) ? 'text' : /BLOB/i.test(type) || !type ? 'bytea' : /REAL|FLOA|DOUB/i.test(type) ? 'double precision' : 'numeric';
const tables = sqlite.prepare("SELECT name, sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
const virtual = tables.filter(t => /^CREATE VIRTUAL TABLE/i.test(t.sql ?? '')).map(t => t.name);
const application = tables.filter(t => !virtual.some(v => t.name === v || t.name.startsWith(v + '_')) && (!selected.length || selected.includes(t.name)));
const report = {source: 'read-only SQLite snapshot', targetDatabase: database, targetSchema: schema, status: 'experimental', tables: [], excludedVirtualTables: virtual, limitations: ['Defaults, foreign keys, unique constraints, indexes, triggers and CHECK constraints are not recreated; this import is not application compatible.', 'Tables that fail conversion are rolled back and recorded without row contents.']};
try {
  await sql.unsafe(`SET ROLE ${qi(role)}`);
  const exists = await sql`SELECT 1 FROM information_schema.schemata WHERE schema_name = ${schema}`;
  if (exists.length) throw new Error('Target schema already exists; choose a new schema');
  await sql.unsafe(`CREATE SCHEMA ${qi(schema)}`);
  for (const table of application) {
    const cols = sqlite.prepare(`PRAGMA table_xinfo(${qi(table.name)})`).all();
    const entry = {name: table.name, sourceRows: sqlite.prepare(`SELECT count(*) AS n FROM ${qi(table.name)}`).get().n, destinationRows: null, status: 'pending'};
    try {
      if (cols.some(c => c.hidden !== 0)) throw new Error('generated_or_hidden_columns');
      const keys = cols.filter(c => c.pk).sort((a,b) => a.pk-b.pk);
      const columns = cols.map(c => `${qi(c.name)} ${toType(c.type)}${c.notnull ? ' NOT NULL' : ''}`);
      if (keys.length) columns.push(`PRIMARY KEY (${keys.map(c => qi(c.name)).join(',')})`);
      await sql.begin(async tx => {
        await tx.unsafe(`CREATE TABLE ${qi(schema)}.${qi(table.name)} (${columns.join(',')})`);
        const names = cols.map(c => qi(c.name)).join(',');
        const placeholders = cols.map((_, i) => `$${i + 1}`).join(',');
        const insert = `INSERT INTO ${qi(schema)}.${qi(table.name)} (${names}) VALUES (${placeholders})`;
        for (const row of sqlite.prepare(`SELECT ${names} FROM ${qi(table.name)}`).iterate()) {
          const values = cols.map(c => row[c.name] instanceof Uint8Array ? Buffer.from(row[c.name]) : row[c.name]);
          await tx.unsafe(insert, values);
        }
        const rows = await tx.unsafe(`SELECT count(*)::int AS n FROM ${qi(schema)}.${qi(table.name)}`);
        entry.destinationRows = rows[0].n;
        if (entry.destinationRows !== entry.sourceRows) throw new Error('row_count_mismatch');
      });
      entry.status = 'rows_reconciled';
    } catch (error) {
      entry.status = 'quarantined';
      entry.reason = typeof error?.code === 'string' ? error.code : ['generated_or_hidden_columns','row_count_mismatch'].includes(error?.message) ? error.message : 'conversion_error';
      entry.destinationRows = null;
    }
    report.tables.push(entry);
  }
  report.counts = {attempted: report.tables.length, reconciled: report.tables.filter(t => t.status === 'rows_reconciled').length, quarantined: report.tables.filter(t => t.status !== 'rows_reconciled').length};
  writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report.counts));
} finally { sqlite.close(); await sql.end(); }
