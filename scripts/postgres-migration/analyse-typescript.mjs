#!/usr/bin/env node
// Symbol-aware, read-only analysis. Preview suggestions are not applied to application files.
import ts from 'typescript';
import { resolve, relative } from 'node:path';
import { writeFileSync } from 'node:fs';

const started = performance.now();
const [output, ...selected] = process.argv.slice(2);
if (!output) throw new Error('Usage: node analyse-typescript.mjs REPORT.json [server/file.ts ...]');
const config = ts.readConfigFile('tsconfig.server.json', ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.');
const program = ts.createProgram(parsed.fileNames, parsed.options);
const checker = program.getTypeChecker();
const allowed = new Set(selected.map(file => resolve(file)));
const sources = program.getSourceFiles().filter(file => !file.isDeclarationFile && resolve(file.fileName).includes('/server/') && (!allowed.size || allowed.has(resolve(file.fileName))));
const methods = new Set(['get','all','run','insert','update','tx','memo','migrate','prepare']);
const functions = new Map();
const calls = [];
const unresolved = [];
const keyOf = node => `${relative('.', node.getSourceFile().fileName)}:${node.getStart(node.getSourceFile())}`;
const description = node => {
  const file = node.getSourceFile();
  const parent = node.parent;
  const callback = ts.isCallExpression(parent) && parent.arguments.some(arg => arg === node) && ts.isPropertyAccessExpression(parent.expression) ? parent.expression.name.text : '';
  return { id:keyOf(node), file:relative('.',file.fileName), line:file.getLineAndCharacterOfPosition(node.getStart(file)).line+1,
    name:node.name?.getText(file) ?? '<anonymous>', kind:ts.SyntaxKind[node.kind], async:!!node.modifiers?.some(m => m.kind===ts.SyntaxKind.AsyncKeyword),
    callbackKind:callback === 'tx' ? 'transaction' : ['get','post','patch','put','delete'].includes(callback) ? 'possible_route_or_method' : callback ? 'other' : null };
};
const owner = node => { let n=node.parent; while(n && !ts.isFunctionLike(n)) n=n.parent; return n; };
for (const source of sources) {
  const visit = node => {
    if (ts.isFunctionLike(node) && node.body) functions.set(keyOf(node), description(node));
    if (ts.isCallExpression(node)) {
      const container = owner(node);
      const signature = checker.getResolvedSignature(node);
      const declaration = signature?.getDeclaration();
      const target = declaration && !declaration.getSourceFile().isDeclarationFile ? keyOf(declaration) : null;
      const call = {file:relative('.',source.fileName), line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1,
        caller:container ? keyOf(container) : null, callee:target, text:node.expression.getText(source),
        awaited:ts.isAwaitExpression(node.parent), expressionStatement:ts.isExpressionStatement(node.parent), database:false};
      if (ts.isPropertyAccessExpression(node.expression) && methods.has(node.expression.name.text)) {
        const symbol = checker.getSymbolAtLocation(node.expression.name);
        const declarations = symbol?.declarations ?? [];
        call.database = declarations.some(d => d.getSourceFile().fileName.endsWith('/server/core/db.ts') && d.parent?.name?.getText(d.getSourceFile()) === 'Db');
        if (!call.database && /(?:^|\.)db(?:\.raw)?$/.test(node.expression.expression.getText(source))) {
          unresolved.push({file:call.file,line:call.line,method:node.expression.name.text,reason:'receiver symbol is not resolved to Db; inspect aliases, raw access or other type'});
        }
      }
      calls.push(call);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
const dependent = new Set(calls.filter(c => c.database && c.caller).map(c => c.caller));
let changed = true;
while (changed) { changed=false; for (const c of calls) if (c.caller && c.callee && dependent.has(c.callee) && !dependent.has(c.caller)) { dependent.add(c.caller); changed=true; } }
const databaseCalls = calls.filter(c=>c.database);
const previews = databaseCalls.filter(c => c.caller && functions.get(c.caller)?.async && !c.awaited && c.expressionStatement)
  .map(c => ({file:c.file,line:c.line,description:`Potential await before ${c.text}`,status:'manual_review',reason:'Even an async caller may depend on synchronous ordering; transaction ownership and callers must be verified.'}));
const dependentDetails = [...functions.values()].filter(f=>dependent.has(f.id));
const report = {scope:selected.length ? selected : ['all server TypeScript files'], limitations:['Call graph follows resolved signatures within scanned files; dynamic dispatch, aliases typed any and external callers need review.', 'Possible route handlers are identified syntactically and require confirmation.', 'Preview suggestions are not semantics-preserving transformations until transaction, route and callback boundaries are verified.'],
  counts:{files:sources.length, functions:functions.size, resolvedDbCalls:databaseCalls.length, dependentFunctions:dependent.size, synchronousDependentFunctions:dependentDetails.filter(f=>!f.async).length, possibleRouteCallbacks:dependentDetails.filter(f=>f.callbackKind==='possible_route_or_method').length, transactionCallbacks:dependentDetails.filter(f=>f.callbackKind==='transaction').length, resolvedCallEdges:calls.filter(c=>c.caller && c.callee).length, unresolvedDbLikeCalls:unresolved.length, previewSuggestions:previews.length, automaticallyTransformed:0, elapsedMs:Math.round(performance.now()-started)},
  functions:dependentDetails, databaseCalls, edges:calls.filter(c=>c.caller && c.callee), unresolved, previews};
writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.counts));
