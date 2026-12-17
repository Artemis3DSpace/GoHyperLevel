#!/usr/bin/env node
// Apply a version-controlled migration to the existing isolated PostgreSQL schema atomically.
import { readFileSync } from 'node:fs';
import postgres from 'postgres';
const [file, schema] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
const role = process.env.PGHL_MIGRATION_ROLE ?? '';
if (!/^drizzle\/\d{4}_[a-z0-9_]+\.sql$/.test(file ?? '') || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !/^pghl_migration_[a-z0-9_]+$/.test(database) || !/^pghl_migration_[a-z0-9_]+$/.test(role)) throw new Error('Use an isolated migration database, role and schema');
const text = readFileSync(file, 'utf8');
const statements = text.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean);
if (!statements.length || !statements.every(s => s.includes(`"${schema}"`))) throw new Error('Each statement must target the isolated schema');
const pg = postgres({ database, host: process.env.PGHOST ?? '/tmp', max: 1, prepare: false });
try {
  await pg.begin(async tx => {
    await tx.unsafe(`SET LOCAL ROLE "${role}"`);
    for (const statement of statements) await tx.unsafe(statement);
  });
  console.log(JSON.stringify({ file, statements: statements.length }));
} finally { await pg.end(); }
