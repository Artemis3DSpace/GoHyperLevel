#!/usr/bin/env node
// Add newly introduced application database operations to the existing ledger.
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const [ledgerPath, file, containerName, ...names] = process.argv.slice(2);
if (!ledgerPath || !file?.startsWith('server/') || !containerName || !names.length) throw new Error('Usage: register-operations.mjs LEDGER SERVER_FILE CONTAINER FUNCTION...');
const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
const containers = [];
const findContainer = node => { if (ts.isFunctionDeclaration(node) && node.name?.text === containerName) containers.push(node); ts.forEachChild(node, findContainer); };
findContainer(source);
if (containers.length !== 1) throw new Error('CONTAINER_NOT_UNIQUE');
const hash = value => createHash('sha256').update(value).digest('hex');
let added = 0;
for (const name of names) {
  const matches = [];
  const visit = node => { if ((ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) && node.name?.getText(source) === name && node.body) matches.push(node); ts.forEachChild(node, visit); };
  visit(containers[0]);
  if (matches.length !== 1) throw new Error(`FUNCTION_NOT_UNIQUE:${name}`);
  let ordinal = 0;
  const walk = node => {
    if (node !== matches[0] && ts.isFunctionLike(node)) return;
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.expression.getText(source) === 'db' && ['get','all','run'].includes(node.expression.name.text)) {
      const arg = node.arguments[0];
      if (!arg || !(ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) throw new Error(`DYNAMIC_SQL:${name}`);
      const method = node.expression.name.text, sqlHash = hash(arg.text), key = `${file}\0${name}\0${method}\0${sqlHash}\0${ordinal++}`;
      if (!ledger.operations.some(op => op.id === hash(key))) {
        const translated = spawnSync(process.env.PGHL_SQLGLOT_PYTHON ?? 'python3', ['scripts/postgres-migration/translate-query.py'], {input:JSON.stringify({sql:arg.text}), encoding:'utf8'});
        ledger.operations.push({ id:hash(key), category:translated.status === 0 ? 'B' : 'C', baselineClassification:null, discoveredAfterBaseline:true, file, function:name, method, baselineLine:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1, sourceSqlHash:sqlHash, inventoried:true, sqlTranslated:translated.status===0, eligible:false, generated:false, applied:false, compiled:false, postgresVerified:false, manualException:translated.status!==0, blocked:false, rolledBack:false, reason:translated.status===0 ? 'CALL_GRAPH_AND_SEMANTICS_UNVERIFIED' : 'SQL_TRANSLATION_FAILED' });
        added++;
      }
    }
    ts.forEachChild(node, walk);
  };
  walk(matches[0]);
}
writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
console.log(JSON.stringify({added, total:ledger.operations.length}));
