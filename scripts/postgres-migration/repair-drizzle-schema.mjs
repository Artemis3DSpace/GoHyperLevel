#!/usr/bin/env node
// Correct known Drizzle Kit introspection defects for this PostgreSQL schema.
import { readFileSync, writeFileSync } from 'node:fs';
const schemaFile = 'drizzle/schema.ts';
const relationsFile = 'drizzle/relations.ts';
let schema = readFileSync(schemaFile, 'utf8');
const emptyDefaults = (schema.match(/\.default\('\)/g) ?? []).length;
schema = schema.replaceAll(".default(')", ".default('')");
const byteaColumns = (schema.match(/unknown\("data"\)/g) ?? []).length;
if (byteaColumns) {
  schema = schema.replace('import { pgTable, pgSchema,', 'import { customType, pgTable, pgSchema,');
  schema = schema.replace('export const migrationFull01', "const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });\n\nexport const migrationFull01");
  schema = schema.replaceAll("\t// TODO: failed to parse database type 'bytea'\n", '');
  schema = schema.replaceAll('unknown("data")', 'bytea("data")');
}
// The imported indexes were checked in pg_opclass: every column uses its type's default operator class.
schema = schema.replace(/\.op\("(?:text|int8|float8)_ops"\)/g, '');
if (/\bunknown\(/.test(schema)) throw new Error('An unsupported database type requires review');
let relations = readFileSync(relationsFile, 'utf8').replace('from "./schema";', 'from "./schema.js";');
writeFileSync(schemaFile, schema);
writeFileSync(relationsFile, relations);
console.log(JSON.stringify({ emptyDefaults, byteaColumns }));
