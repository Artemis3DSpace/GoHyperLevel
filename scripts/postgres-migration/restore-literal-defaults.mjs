#!/usr/bin/env node
// Apply only literal SQLite defaults that have an unambiguous PostgreSQL type match.
// The inventory is schema metadata only, produced from the read-only migration snapshot.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import postgres from 'postgres';
const [inventoryPath, schema, output, mode] = process.argv.slice(2);
const database = process.env.PGHL_MIGRATION_DATABASE ?? '';
const role = process.env.PGHL_MIGRATION_ROLE ?? '';
if (!inventoryPath || !/^migration_[a-z0-9_]+$/.test(schema ?? '') || !output || mode !== '--apply' || !/^pghl_migration_[a-z0-9_]+$/.test(database) || !/^pghl_migration_[a-z0-9_]+$/.test(role)) throw new Error('Use isolated migration database, role and schema with --apply');
if (existsSync(output)) throw new Error('Refusing to overwrite an existing migration file');
const inventory = JSON.parse(readFileSync(inventoryPath, 'utf8'));
const pg = postgres({ database, host: process.env.PGHOST ?? '/tmp', max: 1, prepare: false });
const quote = value => `"${value.replaceAll('"', '""')}"`;
const stringLiteral = /^'(?:[^']|'')*'$/s;
const numberLiteral = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
try {
  const counts = await pg.begin(async tx => {
    await tx.unsafe(`SET LOCAL ROLE ${quote(role)}`);
    await tx`SET LOCAL standard_conforming_strings = on`;
    const target = await tx`SELECT table_name, column_name, data_type, column_default FROM information_schema.columns WHERE table_schema = ${schema}`;
    const columns = new Map(target.map(c => [`${c.table_name}\0${c.column_name}`, c]));
    const statements = [];
    let existing = 0, unsupported = 0;
    for (const table of inventory.tables.filter(t => t.kind === 'application')) {
      for (const column of table.columns.filter(c => c.dflt_value != null)) {
        const found = columns.get(`${table.name}\0${column.name}`);
        if (!found) throw new Error(`Target column absent: ${table.name}.${column.name}`);
        if (found.column_default !== null) { existing++; continue; }
        const value = String(column.dflt_value);
        const isString = stringLiteral.test(value) && found.data_type === 'text';
        const isNumber = numberLiteral.test(value) && ['bigint', 'integer', 'double precision', 'numeric'].includes(found.data_type);
        if (!isString && !isNumber) { unsupported++; continue; }
        const statement = `ALTER TABLE ${quote(schema)}.${quote(table.name)} ALTER COLUMN ${quote(column.name)} SET DEFAULT ${value};`;
        statements.push(statement);
      }
    }
    statements.sort();
    writeFileSync(output, `-- Literal defaults from the read-only SQLite migration inventory.\n-- Review unsupported defaults separately.\n${statements.join('\n--> statement-breakpoint\n')}\n`);
    for (const statement of statements) await tx.unsafe(statement);
    return { applied: statements.length, existing, unsupported };
  });
  console.log(JSON.stringify(counts));
} finally { await pg.end(); }
