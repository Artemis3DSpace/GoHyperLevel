#!/usr/bin/env node
// Compare normalized row digests in memory; never write row values or digests to the report.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';
const [snapshot, schema, importReport, output] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
if (!snapshot || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !importReport || !output || !/^pghl_migration_[a-z0-9_]+$/.test(database)) throw new Error('Supply snapshot, isolated schema, import report and output');
const db = new DatabaseSync(resolve(snapshot), {readOnly:true});
const pg = postgres({database, host:process.env.PGHOST ?? '/tmp', max:1});
const qi = s => `"${s.replaceAll('"','""')}"`;
const normal = v => v === null ? ['null'] : v instanceof Uint8Array ? ['bytes',Buffer.from(v).toString('base64')] : ['scalar',String(v)];
const digest = (row, cols) => createHash('sha256').update(JSON.stringify(cols.map(c => normal(row[c])))).digest('hex');
const imported = JSON.parse(readFileSync(importReport, 'utf8'));
const results = [];
try {
  for (const table of imported.tables.filter(t=>t.status==='rows_reconciled')) {
    const cols = db.prepare(`PRAGMA table_xinfo(${qi(table.name)})`).all().filter(c=>c.hidden===0).map(c=>c.name);
    const select = `SELECT ${cols.map(qi).join(',')} FROM `;
    const left = [...db.prepare(select + qi(table.name)).iterate()].map(row=>digest(row,cols)).sort();
    const right = (await pg.unsafe(select + `${qi(schema)}.${qi(table.name)}`)).map(row=>digest(row,cols)).sort();
    results.push({name:table.name, rows:left.length, matches:left.length===right.length && left.every((value,i)=>value===right[i])});
  }
  const counts = {tables:results.length, matches:results.filter(r=>r.matches).length, mismatches:results.filter(r=>!r.matches).length};
  writeFileSync(output, JSON.stringify({counts, limitation:'Scalar values are compared as strings; this does not prove SQLite type, collation or query semantics.', tables:results},null,2)+'\n');
  console.log(JSON.stringify(counts));
} finally {db.close(); await pg.end();}
