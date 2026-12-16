#!/usr/bin/env node
// Best-effort PostgreSQL constraints on an experimental imported schema only.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import postgres from 'postgres';
const [snapshot, schema, output] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
const role = process.env.PGHL_MIGRATION_ROLE ?? '';
if (!snapshot || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !output || !/^pghl_migration_[a-z0-9_]+$/.test(database) || !/^pghl_migration_[a-z0-9_]+$/.test(role)) throw new Error('Use an isolated migration database, role and schema');
const sqlite = new DatabaseSync(resolve(snapshot), {readOnly:true});
const pg = postgres({database, host: process.env.PGHOST ?? '/tmp', max: 1, prepare: false});
const qi = s => `"${s.replaceAll('"','""')}"`;
const nameFor = (prefix, name) => prefix + createHash('sha256').update(name).digest('hex').slice(0,24);
const result = {indexes: [], foreignKeys: [], caveats: ['Expression, partial and non-binary-collation indexes are quarantined.', 'SQLite foreign-key deferrability and defaults are not reconstructed; successful constraints need semantic review.', 'Triggers and CHECK constraints are not reconstructed.']};
const objects = sqlite.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
const virtual = objects.filter(o => /^CREATE VIRTUAL TABLE/i.test(o.sql ?? '')).map(o => o.name);
const tables = objects.filter(o => !virtual.some(v => o.name === v || o.name.startsWith(v+'_')));
try {
  await pg.unsafe(`SET ROLE ${qi(role)}`);
  for (const table of tables) {
    for (const idx of sqlite.prepare(`PRAGMA index_list(${qi(table.name)})`).all()) {
      if (idx.origin === 'pk') continue;
      const entry = {table:table.name, name:idx.name, status:'quarantined'};
      const columns = sqlite.prepare(`PRAGMA index_xinfo(${qi(idx.name)})`).all().filter(c => c.key);
      if (idx.partial || columns.some(c => c.cid < 0 || !c.name || (c.coll && c.coll !== 'BINARY'))) {
        entry.reason = 'partial_expression_or_collation'; result.indexes.push(entry); continue;
      }
      try {
        await pg.unsafe(`CREATE ${idx.unique ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS ${qi(nameFor('i_', idx.name))} ON ${qi(schema)}.${qi(table.name)} (${columns.map(c => `${qi(c.name)}${c.desc ? ' DESC' : ''}`).join(',')})`);
        entry.status = 'created';
      } catch (error) { entry.reason = typeof error?.code === 'string' ? error.code : 'create_failed'; }
      result.indexes.push(entry);
    }
  }
  const actions = new Set(['NO ACTION','RESTRICT','SET NULL','SET DEFAULT','CASCADE']);
  for (const table of tables) {
    const groups = new Map();
    for (const fk of sqlite.prepare(`PRAGMA foreign_key_list(${qi(table.name)})`).all()) {
      if (!groups.has(fk.id)) groups.set(fk.id, []);
      groups.get(fk.id).push(fk);
    }
    for (const [id, group] of groups) {
      group.sort((a,b) => a.seq-b.seq);
      const fk = group[0], entry = {table:table.name, id, parent:fk.table, status:'quarantined'};
      const parentKeys = sqlite.prepare(`PRAGMA table_info(${qi(fk.table)})`).all().filter(c=>c.pk).sort((a,b)=>a.pk-b.pk);
      const target = group.map((f,i)=>f.to ?? parentKeys[i]?.name);
      if (target.some(c=>!c) || !actions.has(fk.on_update) || !actions.has(fk.on_delete)) { entry.reason='unsupported_reference'; result.foreignKeys.push(entry); continue; }
      try {
        const constraint = nameFor('fk_', `${table.name}:${id}`);
        const existing = await pg`SELECT 1 FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname=${schema} AND t.relname=${table.name} AND c.conname=${constraint}`;
        if (!existing.length) await pg.unsafe(`ALTER TABLE ${qi(schema)}.${qi(table.name)} ADD CONSTRAINT ${qi(constraint)} FOREIGN KEY (${group.map(f=>qi(f.from)).join(',')}) REFERENCES ${qi(schema)}.${qi(fk.table)} (${target.map(qi).join(',')}) ON UPDATE ${fk.on_update} ON DELETE ${fk.on_delete} NOT VALID`);
        await pg.unsafe(`ALTER TABLE ${qi(schema)}.${qi(table.name)} VALIDATE CONSTRAINT ${qi(constraint)}`);
        entry.status='validated';
      } catch (error) { entry.reason=typeof error?.code === 'string' ? error.code : 'create_failed'; }
      result.foreignKeys.push(entry);
    }
  }
  const count = list => ({total:list.length, completed:list.filter(x=>x.status==='created' || x.status==='validated').length, quarantined:list.filter(x=>x.status==='quarantined').length});
  result.counts = {indexes:count(result.indexes), foreignKeys:count(result.foreignKeys)};
  writeFileSync(output, JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result.counts));
} finally {sqlite.close(); await pg.end();}
