#!/usr/bin/env node
// A conservative, symbol-resolved transformation batch. Unsafe graph boundaries fail closed.
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, realpathSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
const started = performance.now();
const args = process.argv.slice(2);
const value = name => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const mode = value('--mode'), reportPath = value('--report');
if (!mode || !reportPath) throw new Error('Use --mode dry-run|apply|validate|rollback --report FILE');
const hash = text => createHash('sha256').update(text).digest('hex');
const saveReport = report => { mkdirSync(dirname(resolve(reportPath)), { recursive: true }); writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', {mode:0o600}); chmodSync(reportPath, 0o600); };
if (mode === 'apply' || mode === 'rollback') {
  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  if (mode === 'apply' && report.status !== 'generated') throw new Error('Batch is not awaiting application');
  if (mode === 'rollback' && !['applied', 'compiled'].includes(report.status)) throw new Error('Batch is not applied');
  const sourceRoot = realpathSync(value('--source-root') ?? 'server');
  for (const change of report.files) {
    const target = realpathSync(change.path);
    if (!target.startsWith(sourceRoot + sep) || !/\.tsx?$/.test(target)) throw new Error(`SOURCE_OUTSIDE_ROOT: ${change.path}`);
    const current = readFileSync(change.path, 'utf8');
    const expected = mode === 'apply' ? change.originalHash : change.transformedHash;
    if (hash(current) !== expected) throw new Error(`SOURCE_CHANGED: ${change.path}`);
  }
  const written = [];
  try {
    for (const change of report.files) { writeFileSync(change.path, mode === 'apply' ? change.transformed : change.original); written.push(change); }
  } catch (error) {
    for (const change of written) writeFileSync(change.path, mode === 'apply' ? change.original : change.transformed);
    throw error;
  }
  report.status = mode === 'apply' ? 'applied' : 'rolled_back';
  report.applyMs = Math.round(performance.now() - started);
  saveReport(report);
  console.log(JSON.stringify({ status: report.status, files: report.files.length, applyMs: report.applyMs }));
  process.exit(0);
}
if (mode === 'validate') {
  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  if (report.status !== 'applied') throw new Error('Batch is not applied');
  for (const change of report.files) if (hash(readFileSync(change.path, 'utf8')) !== change.transformedHash) throw new Error(`SOURCE_CHANGED: ${change.path}`);
  const test = spawnSync('npx', ['tsc', '-p', report.project ?? 'tsconfig.server.json', '--noEmit'], { encoding: 'utf8' });
  report.compilation = { passed: test.status === 0, diagnostics: (test.stdout + test.stderr).slice(0, 30000), elapsedMs: Math.round(performance.now() - started) };
  if (test.status === 0) report.status = 'compiled';
  saveReport(report);
  console.log(JSON.stringify({ status: report.status, ...report.compilation }));
  process.exit(test.status === 0 ? 0 : 1);
}
if (mode !== 'dry-run') throw new Error('Unknown mode');
if (existsSync(reportPath)) throw new Error('REPORT_ALREADY_EXISTS');
const selectedFile = value('--file'), selectedFunction = value('--function'), containerName = value('--container');
if (!selectedFile || !selectedFunction) throw new Error('Dry run requires --file and --function');
const python = process.env.PGHL_SQLGLOT_PYTHON ?? 'python3';
const programStarted = performance.now();
const project = value('--project') ?? 'tsconfig.server.json';
const config = ts.readConfigFile(project, ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(resolve(project)));
const program = ts.createProgram(parsed.fileNames, parsed.options);
const checker = program.getTypeChecker();
const isDatabaseDeclaration = d => {
  const file = d.getSourceFile();
  const owner = d.parent?.name?.getText(file);
  return (file.fileName.endsWith('/server/core/db.ts') && owner === 'Db') || (file.fileName.endsWith('/server/core/authentication.ts') && owner === 'AuthenticationQueries');
};
const programMs = Math.round(performance.now() - programStarted);
let sqlTranslationMs = 0;
const sources = program.getSourceFiles().filter(f => !f.isDeclarationFile && resolve(f.fileName).includes('/server/'));
const source = sources.find(f => resolve(f.fileName) === resolve(selectedFile));
if (!source) throw new Error('FILE_NOT_IN_SERVER_PROJECT');
const declarations = [];
function inContainer(node) {
  if (!containerName) return true;
  for (let p = node.parent; p; p = p.parent) if (ts.isFunctionDeclaration(p) && p.name?.text === containerName) return true;
  return false;
}
const collect = node => {
  if ((ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) && node.name?.getText(source) === selectedFunction && node.body && inContainer(node)) declarations.push(node);
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === selectedFunction && node.initializer && ts.isArrowFunction(node.initializer) && inContainer(node.initializer)) declarations.push(node.initializer);
  ts.forEachChild(node, collect);
};
collect(source);
if (declarations.length !== 1) throw new Error('FUNCTION_NOT_UNIQUE');
const entry = declarations[0], edits = new Map(), functions = new Set(), queue = [], operations = [];
let previouslyConverted = 0;
const add = (node, start, end, text) => { const file = node.getSourceFile(); const arr = edits.get(file.fileName) ?? []; arr.push({ start, end, text }); edits.set(file.fileName, arr); };
const isAsync = fn => fn.modifiers?.some(m => m.kind === ts.SyntaxKind.AsyncKeyword) ?? false;
const unsafe = message => { throw new Error(message); };
function addFunction(fn) {
  if (functions.has(fn)) return;
  const namedFunction = ts.isFunctionDeclaration(fn) && fn.name;
  const namedArrow = ts.isArrowFunction(fn) && ts.isVariableDeclaration(fn.parent) && ts.isIdentifier(fn.parent.name);
  const asyncMethod = ts.isMethodDeclaration(fn) && fn.name && isAsync(fn);
  const parentCall = fn.parent && ts.isCallExpression(fn.parent) ? fn.parent : undefined;
  const routeDeclaration = parentCall && ts.isPropertyAccessExpression(parentCall.expression) && ['add', 'get', 'post', 'put', 'patch', 'delete'].includes(parentCall.expression.name.text)
    ? checker.getSymbolAtLocation(parentCall.expression.name)?.declarations?.find(d => d.getSourceFile().fileName.endsWith('/server/core/http.ts') && d.parent?.name?.getText() === 'Router')
    : undefined;
  // Router handlers explicitly permit Promise results; arbitrary callbacks do not.
  const routeHandler = ts.isArrowFunction(fn) && parentCall && parentCall.arguments.at(-1) === fn && routeDeclaration;
  if ((!namedFunction && !namedArrow && !asyncMethod && !routeHandler) || fn.asteriskToken || !fn.body) unsafe('UNSUPPORTED_FUNCTION_BOUNDARY');
  if (parentCall && !routeHandler) unsafe('CALLBACK_BOUNDARY');
  let containsTransaction = false;
  const scan = n => {
    if (n !== fn && ts.isFunctionLike(n)) return;
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ['tx', 'transaction', 'memo'].includes(n.expression.name.text)) containsTransaction = true;
    ts.forEachChild(n, scan);
  };
  scan(fn.body);
  if (containsTransaction) unsafe('TRANSACTION_OR_CACHE_BOUNDARY');
  functions.add(fn);
  if (!isAsync(fn)) {
    const keyword = ts.isArrowFunction(fn) ? fn : fn.getChildren(fn.getSourceFile()).find(n => n.kind === ts.SyntaxKind.FunctionKeyword);
    if (!keyword) unsafe('UNSUPPORTED_FUNCTION_BOUNDARY');
    add(fn, keyword.getStart(fn.getSourceFile()), keyword.getStart(fn.getSourceFile()), 'async ');
    if (fn.type) add(fn, fn.type.getStart(fn.getSourceFile()), fn.type.getEnd(), `Promise<${fn.type.getText(fn.getSourceFile())}>`);
    if (!routeHandler) queue.push(fn);
  }
}
addFunction(entry);
const dbCalls = [];
const walkEntry = node => {
  if (node !== entry && ts.isFunctionLike(node)) {
    let nestedDatabase = false;
    const checkNested = child => {
      if (ts.isCallExpression(child) && ts.isPropertyAccessExpression(child.expression)) {
        const symbol = checker.getSymbolAtLocation(child.expression.name);
        if ((symbol?.declarations ?? []).some(isDatabaseDeclaration)) nestedDatabase = true;
      }
      ts.forEachChild(child, checkNested);
    };
    checkNested(node);
    if (nestedDatabase) unsafe('NESTED_CALLBACK_DATABASE');
    return;
  }
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const symbol = checker.getSymbolAtLocation(node.expression.name);
    const isDb = (symbol?.declarations ?? []).some(isDatabaseDeclaration);
    if (isDb) {
      const method = node.expression.name.text, arg = node.arguments[0];
      if (!['get', 'all', 'run'].includes(method) || !arg || !(ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) unsafe('UNSUPPORTED_DATABASE_OPERATION');
      if (arg.text.includes('/*pghl-bind*/?')) {
        if (!ts.isAwaitExpression(node.parent) && !(ts.isParenthesizedExpression(node.parent) && ts.isAwaitExpression(node.parent.expression))) unsafe('INCOMPLETE_PREVIOUS_TRANSFORMATION');
        previouslyConverted++;
        return;
      }
      const sqlStarted = performance.now();
      const translated = spawnSync(python, ['scripts/postgres-migration/translate-query.py'], { input: JSON.stringify({ sql: arg.text }), encoding: 'utf8' });
      sqlTranslationMs += performance.now() - sqlStarted;
      if (translated.status !== 0) unsafe(`SQL_TRANSLATION_FAILED:${/ValueError: ([^\n]+)/.exec(translated.stderr)?.[1] ?? 'TRANSLATOR_ERROR'}`);
      const result = JSON.parse(translated.stdout);
      if (result.parameters !== node.arguments.length - 1 || node.arguments.some(a => ts.isSpreadElement(a))) unsafe('PARAMETER_ARITY_UNPROVEN');
      add(arg, arg.getStart(source), arg.getEnd(), JSON.stringify(result.sql));
      if (!ts.isAwaitExpression(node.parent)) { add(node, node.getStart(source), node.getStart(source), '(await '); add(node, node.getEnd(), node.getEnd(), ')'); }
      const position = source.getLineAndCharacterOfPosition(node.getStart(source));
      operations.push({ file: relative('.', source.fileName), function: selectedFunction, method, line: position.line + 1, originalSqlHash: hash(arg.text), classification: result.classification, reason: result.reason });
      dbCalls.push(node);
    }
  }
  ts.forEachChild(node, walkEntry);
};
walkEntry(entry);
if (!dbCalls.length && previouslyConverted) {
  saveReport({ version: 1, status: 'no_changes', entry: `${selectedFile}:${selectedFunction}`, operations: [], files: [], previouslyConverted });
  console.log(JSON.stringify({ status: 'no_changes', previouslyConverted }));
  process.exit(0);
}
if (!dbCalls.length) unsafe('NO_RESOLVED_DATABASE_CALLS');
const parents = node => { let n = node.parent; while (n && !ts.isFunctionLike(n)) n = n.parent; return n; };
let propagated = 0, crossFile = 0;
const propagationStarted = performance.now();
while (queue.length) {
  const callee = queue.shift();
  const symbolName = ts.isArrowFunction(callee) && ts.isVariableDeclaration(callee.parent) ? callee.parent.name : callee.name;
  const ownSymbol = checker.getSymbolAtLocation(symbolName);
  if (!ownSymbol) unsafe('UNRESOLVED_FUNCTION_SYMBOL');
  const canonical = symbol => symbol && (symbol.flags & ts.SymbolFlags.Alias) ? checker.getAliasedSymbol(symbol) : symbol;
  const symbols = new Set([ownSymbol]);
  let discovered = true;
  while (discovered) {
    discovered = false;
    for (const file of sources) {
      const references = node => {
        if (ts.isIdentifier(node) && symbols.has(canonical(checker.getSymbolAtLocation(node)))) {
          const p = node.parent;
          const declaration = (ts.isFunctionDeclaration(p) || ts.isMethodDeclaration(p) || ts.isVariableDeclaration(p)) && p.name === node;
          const importing = ts.isImportSpecifier(p) || ts.isExportSpecifier(p);
          const directCall = ts.isCallExpression(p) && p.expression === node;
          const propertyCall = ts.isPropertyAccessExpression(p) && p.name === node && ts.isCallExpression(p.parent) && p.parent.expression === p;
          const alias = ts.isVariableDeclaration(p) && p.initializer === node && ts.isIdentifier(p.name) && ts.isVariableDeclarationList(p.parent) && !!(p.parent.flags & ts.NodeFlags.Const) && ts.isVariableStatement(p.parent.parent) && !p.parent.parent.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
          if (alias) {
            const aliasSymbol = checker.getSymbolAtLocation(p.name);
            if (!aliasSymbol) unsafe('UNRESOLVED_ALIAS');
            if (!symbols.has(aliasSymbol)) { symbols.add(aliasSymbol); discovered = true; }
          } else if (!declaration && !importing && !directCall && !propertyCall) unsafe(`UNRESOLVED_FUNCTION_REFERENCE:${relative('.', file.fileName)}:${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1}`);
        }
        ts.forEachChild(node, references);
      };
      references(file);
    }
  }
  for (const file of sources) {
    const visit = node => {
      if (ts.isCallExpression(node)) {
        const target = checker.getResolvedSignature(node)?.getDeclaration();
        const callSymbol = ts.isPropertyAccessExpression(node.expression) ? checker.getSymbolAtLocation(node.expression.name) : checker.getSymbolAtLocation(node.expression);
        if (target === callee || symbols.has(canonical(callSymbol))) {
          const owner = parents(node);
          if (!owner) unsafe('TOP_LEVEL_CALLER');
          if (!ts.isAwaitExpression(node.parent)) { add(node, node.getStart(file), node.getStart(file), '(await '); add(node, node.getEnd(), node.getEnd(), ')'); propagated++; if (file !== callee.getSourceFile()) crossFile++; }
          if (!isAsync(owner)) addFunction(owner);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
}
const propagationMs = Math.round(performance.now() - propagationStarted);
const files = [];
for (const [path, list] of edits) {
  const original = readFileSync(path, 'utf8');
  let transformed = original;
  for (const e of list.sort((a, b) => b.start - a.start || b.end - a.end)) transformed = transformed.slice(0, e.start) + e.text + transformed.slice(e.end);
  files.push({ path: relative('.', path), originalHash: hash(original), transformedHash: hash(transformed), original, transformed });
}
const report = { version: 1, status: 'generated', project, entry: `${selectedFile}:${selectedFunction}`, checkpoint: spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim(), operations, functionsMadeAsync: [...functions].filter(f => !isAsync(f)).length, dependentCallersUpdated: propagated, crossFileCallsUpdated: crossFile, metrics: {programMs, sqlTranslationMs: Math.round(sqlTranslationMs), propagationMs}, files, dryRunMs: Math.round(performance.now() - started) };
saveReport(report);
console.log(JSON.stringify({ status: report.status, operations: operations.length, files: files.length, functionsMadeAsync: report.functionsMadeAsync, dependentCallersUpdated: propagated, crossFileCallsUpdated: crossFile, dryRunMs: report.dryRunMs }));
