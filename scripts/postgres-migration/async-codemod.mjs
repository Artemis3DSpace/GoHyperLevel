#!/usr/bin/env node
/**
 * Whole-program TypeScript AST async codemod for PostgreSQL Db migration.
 * Fixed-point loop across tsconfig.server.json:
 * 1. Awaits all Db async methods, app.location, createApp, and converted async functions.
 * 2. Rewrites Array higher-order methods (.map/.filter/.forEach/.some/.every/.find/.flatMap/.reduce)
 *    with async callbacks or converted async function references to await asyncMethod(...).
 * 3. Propagates `async` up enclosing functions and across callers & app.services.* hooks.
 */
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const PROJECT = resolve('tsconfig.server.json');
const SERVER_ROOT = resolve('server');
const ASYNC_HELPER_PATH = resolve('server/core/async.ts');
const DB_PATH = resolve('server/core/db.ts');
const APP_PATH = resolve('server/core/app.ts');

const EXCLUDED_FILES = new Set([
  resolve('server/core/db.ts'),
  resolve('server/core/pg-sql.ts'),
  resolve('server/core/async.ts'),
  resolve('server/core/postgres.ts'),
  resolve('server/core/authentication.ts'),
  resolve('server/core/guards.ts'),
]);

const DB_ASYNC_METHODS = new Set([
  'get', 'all', 'run', 'insert', 'update', 'tx', 'readOnlyTx', 'memo',
  'exec', 'close', 'optimize', 'pragmas', 'changeToken',
  'tableColumns', 'tableExists', 'tableInfo', 'foreignKeyList',
]);

// Seed functions that we manually converted to async before running the codemod
const SEED_ASYNC_NAMES = new Map([
  [resolve('server/core/app.ts'), new Set(['createApp'])],
  [resolve('server/bootstrap.ts'), new Set(['bootstrapAdmin'])],
  [resolve('server/services/local-guest.ts'), new Set(['ensureLocalGuestSession'])],
  [resolve('server/services/inv-stock.ts'), new Set(['txn'])],
  [resolve('server/services/acc-ledger.ts'), new Set(['txn'])],
  [resolve('server/services/umzug-engine.ts'), new Set(['applyBatch'])],
  [resolve('server/modules/demo.ts'), new Set(['wipeData'])],
  [resolve('server/modules/privacy.ts'), new Set(['tables'])],
  [resolve('server/services/cloud-export.ts'), new Set(['tables', 'tenantScopes', 'fileTokens', 'eraseLocations'])],
  [resolve('server/services/undo-core.ts'), new Set(['tableMeta', 'fkChildren'])],
  [resolve('server/services/demo-seed.ts'), new Set(['backdate'])],
  [resolve('server/services/calview.ts'), new Set(['apptColumns', 'hasTable'])],
  [resolve('server/services/contact-merge.ts'), new Set(['moveRows', 'mergeConversations'])],
  [resolve('server/services/report-engine.ts'), new Set(['hasTables', 'usableFields', 'normalizeQuery', 'dimLabels', 'runReport', 'fieldValues'])],
  [resolve('server/modules/backups.ts'), new Set(['snapshotInto', 'makeBackup', 'makeBackupAsync'])],
  [resolve('server/services/backup-offsite.ts'), new Set(['verifyDb'])],
  [resolve('server/services/key-rotation.ts'), new Set(['rotateDataKey'])],
  [resolve('server/core/guards.ts'), new Set(['runGuards'])],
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

// Symbols (by file:pos of declaration) converted during this run
const convertedDeclKeys = new Set();
// app.services.<prop> names that hold async functions
const asyncServiceProps = new Set();

function declKey(node) {
  const sf = node.getSourceFile();
  return `${resolve(sf.fileName)}:${node.getStart(sf)}`;
}

function isAsyncFn(fn) {
  return fn.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword) ?? false;
}

function isFunctionLike(n) {
  return (
    ts.isFunctionDeclaration(n) ||
    ts.isFunctionExpression(n) ||
    ts.isArrowFunction(n) ||
    ts.isMethodDeclaration(n)
  );
}

function symbolIsAsyncSymbol(checker, sym) {
  if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym);
  const decs = sym?.declarations ?? [];
  return decs.some((d) => {
    if (ts.isFunctionDeclaration(d) || ts.isMethodDeclaration(d)) return isAsyncFn(d);
    if (ts.isVariableDeclaration(d) && d.initializer && isFunctionLike(d.initializer)) return isAsyncFn(d.initializer);
    return false;
  });
}
function symbolIsAsyncFn(checker, node) {
  return symbolIsAsyncSymbol(checker, checker.getSymbolAtLocation(node));
}

function typeReturnsPromise(checker, type) {
  if (!type) return false;
  return type.getCallSignatures().some((sig) => {
    const rt = sig.getReturnType();
    if (rt.symbol?.name === 'Promise' || rt.aliasSymbol?.name === 'Promise') return true;
    if (rt.isUnion()) return rt.types.some((t) => t.symbol?.name === 'Promise' || t.aliasSymbol?.name === 'Promise');
    return false;
  });
}
function fnReturnsPromise(checker, fn) {
  return typeReturnsPromise(checker, checker.getTypeAtLocation(fn));
}
function symbolReturnsPromise(checker, sym, atNode) {
  if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym);
  if (!sym) return false;
  return typeReturnsPromise(checker, checker.getTypeOfSymbolAtLocation(sym, atNode));
}

function enclosingFunction(node) {
  let p = node.parent;
  while (p) {
    if (isFunctionLike(p) || ts.isGetAccessorDeclaration(p) || ts.isSetAccessorDeclaration(p) || ts.isConstructorDeclaration(p)) {
      return p;
    }
    p = p.parent;
  }
  return undefined;
}

function isAlreadyAwaited(node) {
  let cur = node;
  while (cur.parent && ts.isParenthesizedExpression(cur.parent)) {
    cur = cur.parent;
  }
  return ts.isAwaitExpression(cur.parent);
}

function isArrayReceiver(checker, expr) {
  const type = checker.getTypeAtLocation(expr);
  if (!type) return false;
  if (checker.isArrayType(type) || checker.isTupleType(type)) return true;
  const symName = type.symbol?.name;
  if (symName === 'Array' || symName === 'ReadonlyArray') return true;
  if (type.isUnion()) {
    return type.types.some((t) => checker.isArrayType(t) || t.symbol?.name === 'Array' || t.symbol?.name === 'ReadonlyArray');
  }
  return false;
}

function isPromiseType(checker, type) {
  if (!type) return false;
  if (type.symbol?.name === 'Promise') return true;
  if (type.isUnion()) return type.types.some((t) => t.symbol?.name === 'Promise');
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

function runPass(passIndex) {
  const config = ts.readConfigFile(PROJECT, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(PROJECT));
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const checker = program.getTypeChecker();

  const sourceFiles = program
    .getSourceFiles()
    .filter((sf) => !sf.isDeclarationFile && resolve(sf.fileName).startsWith(SERVER_ROOT + '/'));

  // On pass 1, seed convertedDeclKeys from SEED_ASYNC_NAMES
  if (passIndex === 1) {
    for (const sf of sourceFiles) {
      const fpath = resolve(sf.fileName);
      const wanted = SEED_ASYNC_NAMES.get(fpath);
      if (!wanted) continue;
      const visitSeed = (node) => {
        if (ts.isFunctionDeclaration(node) && node.name && wanted.has(node.name.text)) {
          convertedDeclKeys.add(declKey(node));
        } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && wanted.has(node.name.text) && node.initializer && isFunctionLike(node.initializer)) {
          convertedDeclKeys.add(declKey(node.initializer));
        }
        ts.forEachChild(node, visitSeed);
      };
      visitSeed(sf);
    }
  }

  // Track app.services.<name> assignments to async functions
  for (const sf of sourceFiles) {
    const visitSvc = (node) => {
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(node.left)) {
        const leftText = node.left.expression.getText(sf);
        let baseProp = null;
        if (leftText === 'app.services' || leftText.endsWith('.services')) baseProp = node.left.name.text;
        else {
          const nm = /(?:^|\.)services\.([A-Za-z0-9_]+)$/.exec(leftText);
          if (nm) baseProp = `${nm[1]}.${node.left.name.text}`;
        }
        if (baseProp) {
          const rhs = node.right;
          if (isFunctionLike(rhs) && (isAsyncFn(rhs) || convertedDeclKeys.has(declKey(rhs)) || fnReturnsPromise(checker, rhs))) {
            asyncServiceProps.add(baseProp);
          } else if (ts.isIdentifier(rhs) && (symbolIsAsyncFn(checker, rhs) || symbolReturnsPromise(checker, checker.getSymbolAtLocation(rhs), rhs))) {
            asyncServiceProps.add(baseProp);
          } else if (ts.isObjectLiteralExpression(rhs)) {
            for (const p of rhs.properties) {
              const pname = p.name && ts.isIdentifier(p.name) ? p.name.text : null;
              if (!pname) continue;
              const key = `${baseProp}.${pname}`;
              if (ts.isMethodDeclaration(p)) {
                if (isAsyncFn(p) || convertedDeclKeys.has(declKey(p)) || fnReturnsPromise(checker, p)) asyncServiceProps.add(key);
              } else if (ts.isPropertyAssignment(p)) {
                if (isFunctionLike(p.initializer) && (isAsyncFn(p.initializer) || convertedDeclKeys.has(declKey(p.initializer)) || fnReturnsPromise(checker, p.initializer))) asyncServiceProps.add(key);
                else if (ts.isIdentifier(p.initializer) && symbolReturnsPromise(checker, checker.getSymbolAtLocation(p.initializer), p.initializer)) asyncServiceProps.add(key);
              } else if (ts.isShorthandPropertyAssignment(p)) {
                const vsym = checker.getShorthandAssignmentValueSymbol(p);
                if (symbolIsAsyncSymbol(checker, vsym) || symbolReturnsPromise(checker, vsym, p.name)) asyncServiceProps.add(key);
              }
            }
          }
        }
      }
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'push') {
        const recv = node.expression.expression;
        if (ts.isPropertyAccessExpression(recv) && (recv.expression.getText(sf) === 'app.services' || recv.expression.getText(sf).endsWith('.services'))) {
          for (const a of node.arguments) {
            if (isFunctionLike(a) && (isAsyncFn(a) || convertedDeclKeys.has(declKey(a)))) {
              asyncServiceProps.add(recv.name.text);
            }
          }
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
    if (EXCLUDED_FILES.has(fpath)) return false;
    const arr = editsByFile.get(fpath) ?? [];
    for (const e of arr) {
      if (!(end <= e.start || start >= e.end)) return false;
    }
    arr.push({ start, end, text });
    editsByFile.set(fpath, arr);
    return true;
  };

  const callsToAwait = [];
  const arrayCallsToRewrite = [];

  for (const sf of sourceFiles) {
    const fpath = resolve(sf.fileName);
    if (EXCLUDED_FILES.has(fpath)) continue;

    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        // Check if this is an array method with an async callback (or converted function reference)
        if (ts.isPropertyAccessExpression(node.expression) && ARRAY_METHODS.has(node.expression.name.text) && node.arguments.length >= 1) {
          const method = node.expression.name.text;
          const cb = node.arguments[0];
          let cbIsAsync = false;
          if (isFunctionLike(cb)) {
            cbIsAsync = isAsyncFn(cb) || convertedDeclKeys.has(declKey(cb));
          } else if (ts.isIdentifier(cb) || ts.isPropertyAccessExpression(cb)) {
            let sym = checker.getSymbolAtLocation(cb);
            if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym);
            const decs = sym?.declarations ?? [];
            cbIsAsync = decs.some((d) => {
              if (ts.isVariableDeclaration(d) && d.initializer && isFunctionLike(d.initializer)) return convertedDeclKeys.has(declKey(d.initializer));
              return isFunctionLike(d) && convertedDeclKeys.has(declKey(d));
            });
          }
          if (cbIsAsync && isArrayReceiver(checker, node.expression.expression)) {
            arrayCallsToRewrite.push({ sf, node, method });
          }
        }

        // Check if this call expression itself must be awaited
        if (!isAlreadyAwaited(node)) {
          const parent = node.parent;
          if (ts.isPropertyAccessExpression(parent) && parent.expression === node && ['then', 'catch', 'finally'].includes(parent.name.text)) {
            ts.forEachChild(node, visit);
            return;
          }
          if (ts.isVoidExpression(parent)) {
            ts.forEachChild(node, visit);
            return;
          }
          let needsAwait = false;
          if (ts.isPropertyAccessExpression(node.expression)) {
            const prop = node.expression.name.text;
            const sym = checker.getSymbolAtLocation(node.expression.name);
            const decls = sym?.declarations ?? [];
            if (DB_ASYNC_METHODS.has(prop) && decls.some((d) => resolve(d.getSourceFile().fileName) === DB_PATH && d.parent && ts.isClassDeclaration(d.parent) && d.parent.name?.text === 'Db')) {
              needsAwait = true;
            }
            if (prop === 'location' && decls.some((d) => resolve(d.getSourceFile().fileName) === APP_PATH)) {
              needsAwait = true;
            }
            // app.services.<prop>(...) or app.services.<prop>.<subProp>(...)
            const exprText = node.expression.expression.getText(sf);
            if (/(?:^|\.)services$/.test(exprText) && asyncServiceProps.has(prop)) {
              needsAwait = true;
            }
            const mSvc = /(?:^|\.)services\.([A-Za-z0-9_]+)$/.exec(exprText);
            if (mSvc && asyncServiceProps.has(`${mSvc[1]}.${prop}`)) {
              needsAwait = true;
            }
          }
          if (!needsAwait) {
            const decs = getTargetDeclarations(checker, node);
            if (decs.some((d) => convertedDeclKeys.has(declKey(d)))) {
              needsAwait = true;
            }
          }
          if (needsAwait) {
            callsToAwait.push({ sf, node });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }

  // Apply Array.method -> await asyncMethod(...) first (only if not overlapping with inner calls)
  for (const { sf, node, method } of arrayCallsToRewrite) {
    const hasInnerCallToAwait = callsToAwait.some(
      (c) => c.sf === sf && c.node.getStart(sf) >= node.getStart(sf) && c.node.getEnd() <= node.getEnd(),
    );
    if (hasInnerCallToAwait) continue; // Wait for inner call to be awaited in next pass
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

  // Apply await wraps (innermost first so outer calls defer cleanly to next pass if needed)
  callsToAwait.sort((a, b) => (a.node.getEnd() - a.node.getStart(a.sf)) - (b.node.getEnd() - b.node.getStart(b.sf)));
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

  // Make enclosing functions async and wrap non-Promise explicit return types
  for (const fn of fnToMakeAsync) {
    const sf = fn.getSourceFile();
    if (ts.isConstructorDeclaration(fn) || ts.isGetAccessorDeclaration(fn) || ts.isSetAccessorDeclaration(fn)) {
      console.warn(`SYNC_BOUNDARY:${relative('.', sf.fileName)}:${sf.getLineAndCharacterOfPosition(fn.getStart(sf)).line + 1}`);
      continue;
    }
    convertedDeclKeys.add(declKey(fn));
    if (ts.isVariableDeclaration(fn.parent)) {
      // also track parent variable declaration
    }
    if (isAsyncFn(fn)) continue;
    let insertAt;
    if (ts.isArrowFunction(fn)) {
      insertAt = fn.getStart(sf);
    } else if (ts.isMethodDeclaration(fn)) {
      insertAt = fn.name.getStart(sf);
    } else {
      const fnKw = fn.getChildren(sf).find((c) => c.kind === ts.SyntaxKind.FunctionKeyword);
      insertAt = fnKw ? fnKw.getStart(sf) : fn.getStart(sf);
    }
    nonOverlappingAdd(sf, insertAt, insertAt, 'async ');
    if (fn.type && !isPromiseType(checker, checker.getTypeFromTypeNode(fn.type))) {
      const typeText = fn.type.getText(sf);
      nonOverlappingAdd(sf, fn.type.getStart(sf), fn.type.getEnd(), `Promise<${typeText}>`);
    }
  }

  // Add async helper imports
  for (const [fpath, helpers] of asyncImportsByFile) {
    const sf = sourceFiles.find((s) => resolve(s.fileName) === fpath);
    if (!sf) continue;
    const relDir = dirname(fpath);
    let rel = relative(relDir, ASYNC_HELPER_PATH).replace(/\\/g, '/').replace(/\.ts$/, '.js');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    const existingImport = sf.statements.find(
      (st) => ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && st.moduleSpecifier.text.endsWith('/core/async.js'),
    );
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

for (let pass = 1; pass <= 25; pass++) {
  const n = runPass(pass);
  if (n === 0) {
    console.log(`CONVERGED_AT_PASS_${pass}`);
    break;
  }
}
