#!/usr/bin/env node
// Inventory only: opens a supplied SQLite snapshot read-only; never emits row data.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import ts from 'typescript';

const [snapshot, output] = process.argv.slice(2);
if (!snapshot || !output) throw new Error('Usage: node scripts/postgres-migration/inventory.mjs SNAPSHOT OUTPUT.json');
const db = new DatabaseSync(resolve(snapshot), { readOnly: true });
const quote = (s) => `"${s.replaceAll('"', '""')}"`;
const objects = db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_schema WHERE type IN ('table','index','trigger','view') ORDER BY type,name").all();
const virtual = new Set(objects.filter(o => o.type === 'table' && /^CREATE VIRTUAL TABLE/i.test(o.sql ?? '')).map(o => o.name));
const classifyTable = (name) => name.startsWith('sqlite_') ? 'internal' : virtual.has(name) ? 'fts_virtual' : [...virtual].some(v => name.startsWith(`${v}_`)) ? 'fts_shadow' : 'application';
const tables = objects.filter(o => o.type === 'table').map(o => ({
  name: o.name, kind: classifyTable(o.name), sql: o.sql,
  columns: db.prepare(`PRAGMA table_xinfo(${quote(o.name)})`).all(),
  foreignKeys: db.prepare(`PRAGMA foreign_key_list(${quote(o.name)})`).all(),
  indexes: db.prepare(`PRAGMA index_list(${quote(o.name)})`).all(),
}));
db.close();

const methods = new Set(['get','all','run','insert','update','tx','memo','migrate','prepare','exec']);
const code = [];
const migrations = [];
const constructors = [];
const candidateCalls = [];
function files(dir) { return readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? files(join(dir,d.name)) : /\.tsx?$/.test(d.name) ? [join(dir,d.name)] : []); }
function classification(sql, dynamic) {
  if (dynamic) return 'D';
  if (/\b(?:fts5|match|sqlite_master|sqlite_schema|pragma|vacuum|rowid|last_insert_rowid|total_changes)\b/i.test(sql)) return 'C';
  if (/\b(?:json_extract|json_each|json_valid|strftime|datetime|date|insert\s+or\s+(?:replace|ignore))\b/i.test(sql)) return 'B';
  if (/^\s*(?:select|insert|update|delete)\b/i.test(sql)) return 'A';
  return 'D';
}
for (const file of files('server').sort()) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const visit = node => {
    const ownerOf = n => { let p = n.parent; while (p && !ts.isFunctionLike(p)) p = p.parent; return p ? (p.name?.getText(source) ?? '<anonymous>') : '<module>'; };
    const lineOf = n => source.getLineAndCharacterOfPosition(n.getStart(source)).line + 1;
    if (ts.isPropertyAssignment(node) && node.name.getText(source) === 'migrations') {
      migrations.push({file: relative('.',file), line:lineOf(node), form:ts.SyntaxKind[node.initializer.kind], staticEntries:ts.isArrayLiteralExpression(node.initializer) ? node.initializer.elements.length : null});
    }
    if (ts.isNewExpression(node) && node.expression.getText(source) === 'DatabaseSync') constructors.push({file:relative('.',file), line:lineOf(node)});
    if (ts.isCallExpression(node)) candidateCalls.push({file:relative('.',file), line:lineOf(node), caller:ownerOf(node), callee:node.expression.getText(source)});
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const receiver = node.expression.expression.getText(source);
      if (methods.has(method) && (/(?:^|\.)db(?:\.raw)?$/.test(receiver) || (file.endsWith('core/db.ts') && receiver === 'this.raw'))) {
        const arg = node.arguments[0];
        const isSql = ['get','all','run','prepare','migrate','exec'].includes(method);
        const sqlArg = method === 'migrate' ? node.arguments[1] : arg;
        const literal = sqlArg && (ts.isStringLiteral(sqlArg) || ts.isNoSubstitutionTemplateLiteral(sqlArg));
        const dynamic = isSql && !literal;
        const sql = literal ? sqlArg.text : '';
        const owner = ownerOf(node);
        const line = lineOf(node);
        code.push({file: relative('.',file), line, method, receiver, owner, sql: isSql && literal ? sql : null,
          classification: isSql ? classification(sql, dynamic) : null,
          transactionCallback: method === 'tx', raw: receiver.endsWith('.raw'),
          locationScoped: /location_id|locationId/i.test(sql), authRelated: /auth|session|user|permission/i.test(sql),
          searchOrCache: /fts|search|memo|cache/i.test(sql + method)});
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
const counts = { tableKinds: {}, classifications: {}, methods: {} };
for (const t of tables) counts.tableKinds[t.kind] = (counts.tableKinds[t.kind] ?? 0) + 1;
for (const c of code) { if (c.classification) counts.classifications[c.classification] = (counts.classifications[c.classification] ?? 0) + 1; counts.methods[c.method] = (counts.methods[c.method] ?? 0) + 1; }
const databaseFunctions = [...new Set(code.map(c => `${c.file}:${c.owner}`))].sort();
const functionNames = new Set(code.map(c => c.owner).filter(n => n !== '<anonymous>' && n !== '<module>'));
const potentialCallers = candidateCalls.filter(c => functionNames.has(c.callee.split('.').at(-1)));
writeFileSync(output, JSON.stringify({version: 2, source: 'read-only SQLite snapshot', limitations: ['A-D are heuristic candidates, not proven equivalence.', 'Call graph uses syntactic names, not resolved symbols; anonymous functions and aliases are incomplete.'], counts, tables, objects, calls: code, migrations, constructors, databaseFunctions, potentialCallers}, null, 2) + '\n');
console.log(JSON.stringify({counts, schemaObjects: objects.length, calls: code.length, migrations:migrations.length, constructors:constructors.length, databaseFunctions:databaseFunctions.length, potentialCallers:potentialCallers.length, output}));
