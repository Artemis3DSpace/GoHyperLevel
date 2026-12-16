#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';

const [snapshot, schema, output] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
if (!snapshot || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !output || !/^pghl_migration_[a-z0-9_]+$/.test(database)) throw new Error('Supply a read-only snapshot, isolated schema and report');
const db = new DatabaseSync(resolve(snapshot), {readOnly: true});
const pg = postgres({database, host: process.env.PGHOST ?? '/tmp', max: 1});
const qi = s => `"${s.replaceAll('"','""')}"`;
const relationships = [];
try {
  const names = db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' AND sql NOT LIKE 'CREATE VIRTUAL TABLE%'").all();
  for (const {name} of names) {
    const groups = new Map();
    for (const fk of db.prepare(`PRAGMA foreign_key_list(${qi(name)})`).all()) {
      if (!groups.has(fk.id)) groups.set(fk.id, []);
      groups.get(fk.id).push(fk);
    }
    for (const [id, fks] of groups) {
      fks.sort((a,b) => a.seq-b.seq);
      const parent = fks[0].table;
      const parentKeys = db.prepare(`PRAGMA table_info(${qi(parent)})`).all().filter(c => c.pk).sort((a,b) => a.pk-b.pk);
      const columns = fks.map((fk,i) => ({from: fk.from, to: fk.to ?? parentKeys[i]?.name}));
      const item = {table: name, id, parent, columns, status: 'unverified'};
      if (columns.some(c => !c.to)) { item.reason = 'parent_key_unresolved'; relationships.push(item); continue; }
      const populated = columns.map(c => `c.${qi(c.from)} IS NOT NULL`).join(' AND ');
      const matches = columns.map(c => `p.${qi(c.to)} = c.${qi(c.from)}`).join(' AND ');
      try {
        const rows = await pg.unsafe(`SELECT count(*)::int AS n FROM ${qi(schema)}.${qi(name)} c WHERE ${populated} AND NOT EXISTS (SELECT 1 FROM ${qi(schema)}.${qi(parent)} p WHERE ${matches})`);
        item.orphanRows = rows[0].n;
        item.status = item.orphanRows ? 'orphans_found' : 'no_orphans_found';
      } catch (e) { item.reason = typeof e?.code === 'string' ? e.code : 'query_failed'; }
      relationships.push(item);
    }
  }
  const counts = {relationships: relationships.length, noOrphans: relationships.filter(r => r.status === 'no_orphans_found').length, withOrphans: relationships.filter(r => r.status === 'orphans_found').length, unverified: relationships.filter(r => r.status === 'unverified').length};
  writeFileSync(output, JSON.stringify({database, schema, counts, relationships}, null, 2) + '\n');
  console.log(JSON.stringify(counts));
} finally { db.close(); await pg.end(); }
