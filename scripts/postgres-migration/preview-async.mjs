#!/usr/bin/env node
// Produces a review-only copy of one function. Never mutates source or propagates into callers.
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const started = performance.now();
const [file, functionName, output] = process.argv.slice(2);
if (!file || !functionName || !output || resolve(file) === resolve(output)) throw new Error('Usage: preview-async.mjs SOURCE FUNCTION OUTPUT_COPY');
const config = ts.readConfigFile('tsconfig.server.json', ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.');
const program = ts.createProgram(parsed.fileNames, parsed.options);
const source = program.getSourceFile(file) ?? program.getSourceFiles().find(f => resolve(f.fileName) === resolve(file));
if (!source) throw new Error('Source must be included in the server TypeScript project');
const checker = program.getTypeChecker();
const candidates = source.statements.filter(node => ts.isFunctionDeclaration(node) && node.name?.text === functionName && node.body);
if (candidates.length !== 1) throw new Error('Expected one named function declaration');
const fn = candidates[0];
if (fn.modifiers?.some(m => m.kind === ts.SyntaxKind.AsyncKeyword)) throw new Error('Function is already async');
const keyword = fn.getChildren(source).find(child => child.kind === ts.SyntaxKind.FunctionKeyword);
if (!keyword) throw new Error('Function keyword not found');
const edits = [{start: keyword.getStart(source), end:keyword.getStart(source), text:'async '}];
if (fn.type) edits.push({start:fn.type.getStart(source),end:fn.type.getEnd(),text:`Promise<${fn.type.getText(source)}>`});
let calls = 0;
const walk = node => {
  if (node !== fn && ts.isFunctionLike(node)) throw new Error('Nested functions require manual review');
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const symbol = checker.getSymbolAtLocation(node.expression.name);
    const isDb = (symbol?.declarations ?? []).some(d => d.getSourceFile().fileName.endsWith('/server/core/db.ts') && d.parent?.name?.getText(d.getSourceFile()) === 'Db');
    if (isDb) {
      if (['tx','memo','migrate','prepare'].includes(node.expression.name.text)) throw new Error('Transactions, caching and prepared statements require manual review');
      edits.push({start:node.getStart(source),end:node.getStart(source),text:'(await '});
      edits.push({start:node.getEnd(),end:node.getEnd(),text:')'});
      calls++;
    }
  }
  ts.forEachChild(node,walk);
};
walk(fn);
if (!calls) throw new Error('No symbol-resolved database calls found');
let result = readFileSync(file,'utf8');
for (const edit of edits.sort((a,b) => b.start-a.start || b.end-a.end)) result = result.slice(0,edit.start)+edit.text+result.slice(edit.end);
writeFileSync(output,result);
console.log(JSON.stringify({function:functionName, resolvedCalls:calls, transformedFunctions:1, appliedToApplication:false, output, elapsedMs:Math.round(performance.now()-started),
  unsupported:['caller propagation','synchronous callbacks','PostgreSQL SQL and parameter conversion','transaction and API behaviour','type and security validation']}));
