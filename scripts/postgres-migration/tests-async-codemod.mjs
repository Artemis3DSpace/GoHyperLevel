#!/usr/bin/env node
/**
 * Async codemod for tests/**\/*.ts against the PostgreSQL-only async Db API.
 * Fixed-point passes: await promise-returning calls, convert array callbacks to async helpers,
 * propagate async to enclosing functions and await converted helper call sites.
 */
import ts from 'typescript';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const PROJECT = resolve('tsconfig.server.json');
const TESTS_ROOT = resolve('tests');
const ASYNC_HELPER_PATH = resolve('server/core/async.ts');
const DB_PATH = resolve('server/core/db.ts');
const APP_PATH = resolve('server/core/app.ts');
const SERVER_ROOT = resolve('server');

const EXCLUDED_FILES = new Set([
  resolve('server/core/db.ts'),
  resolve('server/core/pg-sql.ts'),
  resolve('server/core/async.ts'),
  resolve('server/core/postgres.ts'),
  resolve('server/core/authentication.ts'),
  resolve('server/core/guards.ts'),
]);

const ARRAY_METHODS = new Map([
  ['map', 'asyncMap'],
  ['forEach', 'asyncForEach'],
  ['filter', 'asyncFilter'],
  ['some', 'asyncSome'],
  ['every', 'asyncEvery'],
  ['find', 'asyncFind'],
  ['flatMap', 'asyncFlatMap'],
  ['reduce', 'asyncReduce'],
]);

const convertedDeclKeys = new Set();
const asyncServiceProps = new Set();

function declKey(node) {
  const sf = node.getSourceFile();
  return `${resolve(sf.fileName)}:${node.getStart(sf)}`;
}

function isAsyncFn(fn) {
  return fn.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword) ?? false;
}

function isFunctionLike(n) {
  return ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);
}

function enclosingFunction(node) {
  let p = node.parent;
  while (p) {
    if (isFunctionLike(p) || ts.isGetAccessorDeclaration(p) || ts.isSetAccessorDeclaration(p) || ts.isConstructorDeclaration(p)) return p;
    p = p.parent;
  }
  return undefined;
}

function isAlreadyAwaited(node) {
  let cur = node;
  while (cur.parent && ts.isParenthesizedExpression(cur.parent)) cur = cur.parent;
  return ts.isAwaitExpression(cur.parent);
}

function isArrayReceiver(checker, expr) {
  const type = checker.getTypeAtLocation(expr);
  if (!type) return false;
  if (checker.isArrayType(type) || checker.isTupleType(type)) return true;
  const symName = type.symbol?.name;
  if (symName === 'Array' || symName === 'ReadonlyArray') return true;
  if (type.isUnion()) return type.types.some((t) => checker.isArrayType(t) || t.symbol?.name === 'Array' || t.symbol?.name === 'ReadonlyArray');
  return false;
}

function isPromiseType(checker, type) {
  if (!type) return false;
  const sym = type.getSymbol?.();
  if (sym?.name === 'Promise') return true;
  if (type.aliasSymbol?.name === 'Promise') return true;
  if (type.isUnion()) return type.types.some((t) => t.getSymbol?.()?.name === 'Promise' || t.aliasSymbol?.name === 'Promise');
  return false;
}

function getTargetDeclarations(checker, callExpr) {
  const sig = checker.getResolvedSignature(callExpr);
  const d = sig?.getDeclaration();
  const out = [];
  if (d) out.push(d);
  let sym = checker.getSymbolAtLocation(callExpr.expression);
  if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym);
  if (sym?.declarations) {
    for (const dec of sym.declarations) {
      if (ts.isVariableDeclaration(dec) && dec.initializer && isFunctionLike(dec.initializer)) out.push(dec.initializer);
      else if (ts.isPropertyAssignment(dec) && isFunctionLike(dec.initializer)) out.push(dec.initializer);
      else if (isFunctionLike(dec)) out.push(dec);
    }
  }
  return out;
}

function listTestFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listTestFiles(full));
    else if (/\.ts$/.test(entry)) out.push(full);
  }
  return out;
}

function isDescribeCallback(node) {
  let cur = node;
  while (cur.parent && (ts.isParenthesizedExpression(cur.parent) || ts.isArrowFunction(cur.parent))) cur = cur.parent;
  const p = cur.parent;
  if (!p || !ts.isCallExpression(p)) return false;
  const callee = p.expression.getText(p.getSourceFile());
  return /^(?:describe|it|test)(?:\.(?:each|only|skip))?$/.test(callee) && p.arguments[0] === cur ? callee.startsWith('describe') : false;
}

function isCallbackToCall(node, names) {
  let cur = node;
  while (cur.parent && (ts.isParenthesizedExpression(cur.parent) || ts.isArrowFunction(cur.parent))) cur = cur.parent;
  const p = cur.parent;
  if (!p || !ts.isCallExpression(p)) return false;
  const callee = p.expression.getText(p.getSourceFile());
  return names.some((n) => new RegExp(`(?:^|\\.)${n}$`).test(callee)) && p.arguments.includes(cur);
}

function runPass(passIndex, testFiles) {
  const config = ts.readConfigFile(PROJECT, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(PROJECT));
  const rootNames = [...new Set([...parsed.fileNames.map((f) => resolve(f)), ...testFiles])];
  const program = ts.createProgram(rootNames, { ...parsed.options, noUnusedLocals: false });
  const checker = program.getTypeChecker();

  const allSourceFiles = program.getSourceFiles().filter((sf) => !sf.isDeclarationFile);
  const testSourceFiles = allSourceFiles.filter((sf) => resolve(sf.fileName).startsWith(TESTS_ROOT + '/'));

  // Track app.services.<name> assignments to async functions (server + tests)
  for (const sf of allSourceFiles) {
    const visitSvc = (node) => {
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(node.left)) {
        const leftText = node.left.expression.getText(sf);
        if (leftText === 'app.services' || leftText.endsWith('.services')) {
          const prop = node.left.name.text;
          const rhs = node.right;
          if (isFunctionLike(rhs) && (isAsyncFn(rhs) || convertedDeclKeys.has(declKey(rhs)))) asyncServiceProps.add(prop);
          else if (ts.isObjectLiteralExpression(rhs)) {
            for (const p of rhs.properties) {
              if ((ts.isMethodDeclaration(p) || (ts.isPropertyAssignment(p) && isFunctionLike(p.initializer))) && p.name && ts.isIdentifier(p.name)) {
                const fn = ts.isMethodDeclaration(p) ? p : p.initializer;
                if (isAsyncFn(fn) || convertedDeclKeys.has(declKey(fn))) asyncServiceProps.add(`${prop}.${p.name.text}`);
              }
            }
          }
        }
      }
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'push') {
        const recv = node.expression.expression;
        if (ts.isPropertyAccessExpression(recv) && (recv.expression.getText(sf) === 'app.services' || recv.expression.getText(sf).endsWith('.services'))) {
          for (const a of node.arguments) if (isFunctionLike(a) && (isAsyncFn(a) || convertedDeclKeys.has(declKey(a)))) asyncServiceProps.add(recv.name.text);
        }
      }
      ts.forEachChild(node, visitSvc);
    };
    visitSvc(sf);
  }

  const editsByFile = new Map();
  const asyncImportsByFile = new Map();
  const fnToMakeAsync = new Set();
  const nonOverlappingAdd = (sf, start, end, text) => {
    const fpath = resolve(sf.fileName);
    if (EXCLUDED_FILES.has(fpath) || !fpath.startsWith(TESTS_ROOT + '/')) return false;
    const arr = editsByFile.get(fpath) ?? [];
    for (const e of arr) if (!(end <= e.start || start >= e.end)) return false;
    arr.push({ start, end, text });
    editsByFile.set(fpath, arr);
    return true;
  };

  const callsToAwait = [];
  const arrayCallsToRewrite = [];

  for (const sf of testSourceFiles) {
    const fpath = resolve(sf.fileName);
    if (EXCLUDED_FILES.has(fpath)) continue;
    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        // Array higher-order method with async callback / converted function reference
        if (ts.isPropertyAccessExpression(node.expression) && ARRAY_METHODS.has(node.expression.name.text) && node.arguments.length >= 1) {
          const method = node.expression.name.text;
          const cb = node.arguments[0];
          let cbIsAsync = false;
          if (isFunctionLike(cb)) cbIsAsync = isAsyncFn(cb) || convertedDeclKeys.has(declKey(cb));
          else if (ts.isIdentifier(cb) || ts.isPropertyAccessExpression(cb)) {
            let sym = checker.getSymbolAtLocation(cb);
            if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym);
            const decs = sym?.declarations ?? [];
            cbIsAsync = decs.some((d) => {
              if (ts.isVariableDeclaration(d) && d.initializer && isFunctionLike(d.initializer)) return convertedDeclKeys.has(declKey(d.initializer));
              return isFunctionLike(d) && convertedDeclKeys.has(declKey(d));
            });
          }
          if (cbIsAsync && isArrayReceiver(checker, node.expression.expression)) arrayCallsToRewrite.push({ sf, node, method });
        }

        if (!isAlreadyAwaited(node)) {
          let needsAwait = false;
          const parent = node.parent;
          // Skip promise chaining (x().then/.catch/.finally), Promise.all args and intentional void fire-and-forget
          if (ts.isPropertyAccessExpression(parent) && parent.expression === node && ['then', 'catch', 'finally'].includes(parent.name.text)) {
            needsAwait = false;
          } else if (ts.isCallExpression(parent) && parent.arguments.includes(node) && /Promise\.(?:all|allSettled|race|any)$/.test(parent.expression.getText(sf))) {
            needsAwait = false;
          } else if (ts.isVoidExpression(parent)) {
            needsAwait = false;
          } else {
            if (ts.isPropertyAccessExpression(node.expression)) {
              const prop = node.expression.name.text;
              const sym = checker.getSymbolAtLocation(node.expression.name);
              const decls = sym?.declarations ?? [];
              if (['get', 'all', 'run', 'insert', 'update', 'tx', 'exec'].includes(prop) && decls.some((d) => resolve(d.getSourceFile().fileName) === DB_PATH && d.parent && ts.isClassDeclaration(d.parent) && d.parent.name?.text === 'Db')) needsAwait = true;
              if (prop === 'location' && decls.some((d) => resolve(d.getSourceFile().fileName) === APP_PATH)) needsAwait = true;
              const exprText = node.expression.expression.getText(sf);
              if (/(?:^|\.)services$/.test(exprText) && asyncServiceProps.has(prop)) needsAwait = true;
              const mSvc = /(?:^|\.)services\.([A-Za-z0-9_]+)$/.exec(exprText);
              if (mSvc && asyncServiceProps.has(`${mSvc[1]}.${prop}`)) needsAwait = true;
            }
            if (!needsAwait) {
              const decs = getTargetDeclarations(checker, node);
              if (decs.some((d) => {
                if (convertedDeclKeys.has(declKey(d))) return true;
                const df = resolve(d.getSourceFile().fileName);
                return (df.startsWith(SERVER_ROOT + '/') || df.startsWith(TESTS_ROOT + '/')) && isAsyncFn(d);
              })) needsAwait = true;
            }
          }
          if (needsAwait) callsToAwait.push({ sf, node });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }

  // Avoid overlapping outer/inner awaits; defer outer to next pass when possible
  // First array rewrites
  for (const { sf, node, method } of arrayCallsToRewrite) {
    const hasInner = callsToAwait.some((c) => c.sf === sf && c.node.getStart(sf) >= node.getStart(sf) && c.node.getEnd() <= node.getEnd());
    if (hasInner) continue;
    const recv = node.expression.expression;
    const helper = ARRAY_METHODS.get(method);
    const argsText = node.arguments.map((a) => a.getText(sf)).join(', ');
    const replacement = `(await ${helper}(${recv.getText(sf)}, ${argsText}))`;
    if (nonOverlappingAdd(sf, node.getStart(sf), node.getEnd(), replacement)) {
      const fpath = resolve(sf.fileName);
      const set = asyncImportsByFile.get(fpath) ?? new Set();
      set.add(helper);
      asyncImportsByFile.set(fpath, set);
      const owner = enclosingFunction(node);
      if (owner) fnToMakeAsync.add(owner);
    }
  }

  callsToAwait.sort((a, b) => b.node.getEnd() - a.node.getEnd());
  for (const { sf, node } of callsToAwait) {
    const start = node.getStart(sf);
    const end = node.getEnd();
    const isStmt = ts.isExpressionStatement(node.parent);
    const text = isStmt ? `await ${node.getText(sf)}` : `(await ${node.getText(sf)})`;
    if (nonOverlappingAdd(sf, start, end, text)) {
      const owner = enclosingFunction(node);
      if (owner) fnToMakeAsync.add(owner);
    }
  }

  for (const fn of fnToMakeAsync) {
    const sf = fn.getSourceFile();
    if (!resolve(sf.fileName).startsWith(TESTS_ROOT + '/')) continue;
    if (ts.isConstructorDeclaration(fn) || ts.isGetAccessorDeclaration(fn) || ts.isSetAccessorDeclaration(fn)) {
      console.warn(`SYNC_BOUNDARY:${relative('.', sf.fileName)}:${sf.getLineAndCharacterOfPosition(fn.getStart(sf)).line + 1}`);
      continue;
    }
    if (isCallbackToCall(fn, ['describe'])) {
      console.warn(`DESCRIBE_CALLBACK:${relative('.', sf.fileName)}:${sf.getLineAndCharacterOfPosition(fn.getStart(sf)).line + 1}`);
      continue;
    }
    convertedDeclKeys.add(declKey(fn));
    if (isAsyncFn(fn)) continue;
    let insertAt;
    if (ts.isArrowFunction(fn)) insertAt = fn.getStart(sf);
    else if (ts.isMethodDeclaration(fn)) insertAt = fn.name.getStart(sf);
    else {
      const fnKw = fn.getChildren(sf).find((c) => c.kind === ts.SyntaxKind.FunctionKeyword);
      insertAt = fnKw ? fnKw.getStart(sf) : fn.getStart(sf);
    }
    if (!nonOverlappingAdd(sf, insertAt, insertAt, 'async ')) continue;
    if (fn.type && !isPromiseType(checker, checker.getTypeFromTypeNode(fn.type))) {
      const typeText = fn.type.getText(sf);
      nonOverlappingAdd(sf, fn.type.getStart(sf), fn.type.getEnd(), `Promise<${typeText}>`);
    }
  }

  for (const [fpath, helpers] of asyncImportsByFile) {
    const sf = testSourceFiles.find((s) => resolve(s.fileName) === fpath);
    if (!sf) continue;
    let rel = relative(dirname(fpath), ASYNC_HELPER_PATH).replace(/\\/g, '/').replace(/\.ts$/, '.js');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    const existingImport = sf.statements.find((st) => ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && st.moduleSpecifier.text.endsWith('/core/async.js'));
    if (existingImport && existingImport.importClause?.namedBindings && ts.isNamedImports(existingImport.importClause.namedBindings)) {
      const existingNames = new Set(existingImport.importClause.namedBindings.elements.map((e) => e.name.text));
      const missing = [...helpers].filter((h) => !existingNames.has(h));
      if (missing.length) {
        const merged = [...existingNames, ...missing].sort().join(', ');
        const nb = existingImport.importClause.namedBindings;
        nonOverlappingAdd(sf, nb.getStart(sf), nb.getEnd(), `{ ${merged} }`);
      }
    } else {
      const importLine = `import { ${[...helpers].sort().join(', ')} } from '${rel}';\n`;
      nonOverlappingAdd(sf, 0, 0, importLine);
    }
  }

  let totalEdits = 0;
  for (const [fpath, list] of editsByFile) {
    if (!list.length) continue;
    let src = readFileSync(fpath, 'utf8');
    for (const e of list.sort((a, b) => b.start - a.start || b.end - a.end)) {
      src = src.slice(0, e.start) + e.text + src.slice(e.end);
      totalEdits++;
    }
    writeFileSync(fpath, src, 'utf8');
  }
  console.log(JSON.stringify({ pass: passIndex, filesEdited: editsByFile.size, totalEdits, trackedAsyncDecls: convertedDeclKeys.size, asyncServiceProps: asyncServiceProps.size }));
  return totalEdits;
}

const testFiles = listTestFiles(TESTS_ROOT);
for (let pass = 1; pass <= 40; pass++) {
  const n = runPass(pass, testFiles);
  if (n === 0) {
    console.log(`CONVERGED_AT_PASS_${pass}`);
    break;
  }
}
