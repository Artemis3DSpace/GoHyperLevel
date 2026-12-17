#!/usr/bin/env node
/**
 * Diagnostics-guided TypeScript Promise/async fixer for server/.
 * Uses TypeScript's own semantic diagnostics and TypeChecker in a fixed-point loop
 * to await un-awaited Promises, wrap async Array callbacks, and fix TS1064/TS1308.
 */
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const PROJECT = resolve('tsconfig.server.json');
const SERVER_ROOT = resolve('server');
const ASYNC_HELPER_PATH = resolve('server/core/async.ts');

const EXCLUDED_FILES = new Set([
  resolve('server/core/db.ts'),
  resolve('server/core/pg-sql.ts'),
  resolve('server/core/async.ts'),
  resolve('server/core/postgres.ts'),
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

function isPromiseType(checker, type) {
  if (!type) return false;
  if (type.symbol?.name === 'Promise') return true;
  if (type.isUnion()) return type.types.some((t) => t.symbol?.name === 'Promise');
  return false;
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

function findNodeAtSpan(sf, start, length) {
  let best = sf;
  const end = start + Math.max(length, 1);
  const visit = (node) => {
    const ns = node.getStart(sf);
    const ne = node.getEnd();
    if (ns <= start && ne >= end) {
      best = node;
      ts.forEachChild(node, visit);
    }
  };
  visit(sf);
  return best;
}

function runPass(passIndex) {
  const config = ts.readConfigFile(PROJECT, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(PROJECT));
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const checker = program.getTypeChecker();

  const diagnostics = program.getSemanticDiagnostics();
  const serverDiagnostics = diagnostics.filter((d) => d.file && resolve(d.file.fileName).startsWith(SERVER_ROOT + '/'));
  if (!serverDiagnostics.length) {
    console.log(JSON.stringify({ pass: passIndex, errors: 0, totalEdits: 0 }));
    return 0;
  }

  const editsByFile = new Map();
  const asyncImportsByFile = new Map();
  const fnsToMakeAsync = new Set();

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

  const scheduleAwaitCall = (sf, callNode) => {
    if (isAlreadyAwaited(callNode)) return false;
    // Never await inside Promise.all([...]) or Promise.allSettled([...]) or Promise.race([...])
    let p = callNode.parent;
    while (p && (ts.isArrayLiteralExpression(p) || ts.isParenthesizedExpression(p))) p = p.parent;
    if (p && ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression) && p.expression.expression.getText(sf) === 'Promise') {
      return false;
    }
    // Never await if chained directly with .then/.catch/.finally
    let chain = callNode.parent;
    while (chain && ts.isParenthesizedExpression(chain)) chain = chain.parent;
    if (chain && ts.isPropertyAccessExpression(chain) && ['catch', 'then', 'finally'].includes(chain.name.text)) {
      return false;
    }
    const start = callNode.getStart(sf);
    const end = callNode.getEnd();
    const isStmt = ts.isExpressionStatement(callNode.parent);
    const text = isStmt ? `await ${callNode.getText(sf)}` : `(await ${callNode.getText(sf)})`;
    if (nonOverlappingAdd(sf, start, end, text)) {
      const owner = enclosingFunction(callNode);
      if (owner) fnsToMakeAsync.add(owner);
      return true;
    }
    return false;
  };

  const collectPromiseCallsInExpr = (expr, out) => {
    if (!expr) return;
    if (ts.isParenthesizedExpression(expr) || ts.isNonNullExpression(expr) || ts.isAsExpression(expr) || ts.isTypeAssertionExpression(expr)) {
      return collectPromiseCallsInExpr(expr.expression, out);
    }
    if (ts.isSpreadAssignment(expr) || ts.isSpreadElement(expr)) {
      return collectPromiseCallsInExpr(expr.expression, out);
    }
    if (ts.isObjectLiteralExpression(expr)) {
      for (const prop of expr.properties) {
        if (ts.isSpreadAssignment(prop)) collectPromiseCallsInExpr(prop.expression, out);
        else if (ts.isPropertyAssignment(prop)) collectPromiseCallsInExpr(prop.initializer, out);
      }
      return;
    }
    if (ts.isCallExpression(expr)) {
      if (isPromiseType(checker, checker.getTypeAtLocation(expr)) && !isAlreadyAwaited(expr)) {
        out.push({ sf: expr.getSourceFile(), call: expr });
        return;
      }
    }
    if (ts.isBinaryExpression(expr) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(expr.operatorToken.kind)) {
      collectPromiseCallsInExpr(expr.left, out);
      collectPromiseCallsInExpr(expr.right, out);
      return;
    }
    if (ts.isConditionalExpression(expr)) {
      collectPromiseCallsInExpr(expr.whenTrue, out);
      collectPromiseCallsInExpr(expr.whenFalse, out);
      return;
    }
  };

  const tryResolvePromiseSources = (sf, node) => {
    const out = [];
    let cur = node;
    for (let depth = 0; depth < 6 && cur; depth++) {
      if (ts.isCallExpression(cur) && isPromiseType(checker, checker.getTypeAtLocation(cur))) {
        out.push({ sf: cur.getSourceFile(), call: cur });
        return out;
      }
      if (ts.isPropertyAccessExpression(cur) && isPromiseType(checker, checker.getTypeAtLocation(cur.expression))) {
        cur = cur.expression;
        continue;
      }
      if (ts.isElementAccessExpression(cur) && isPromiseType(checker, checker.getTypeAtLocation(cur.expression))) {
        cur = cur.expression;
        continue;
      }
      if (ts.isParenthesizedExpression(cur) || ts.isNonNullExpression(cur) || ts.isAsExpression(cur) || ts.isTypeAssertionExpression(cur)) {
        cur = cur.expression;
        continue;
      }
      if (ts.isBindingElement(cur)) {
        let bp = cur.parent;
        while (bp && (ts.isObjectBindingPattern(bp) || ts.isArrayBindingPattern(bp) || ts.isBindingElement(bp))) bp = bp.parent;
        if (bp && ts.isVariableDeclaration(bp) && bp.initializer) {
          collectPromiseCallsInExpr(bp.initializer, out);
          if (out.length) return out;
        }
      }
      if (ts.isIdentifier(cur)) {
        const sym = checker.getSymbolAtLocation(cur);
        const decl = sym?.valueDeclaration;
        if (decl && ts.isVariableDeclaration(decl) && decl.initializer) {
          collectPromiseCallsInExpr(decl.initializer, out);
          if (ts.isIdentifier(decl.initializer)) {
            out.push(...tryResolvePromiseSources(decl.getSourceFile(), decl.initializer));
          }
          if (ts.isCallExpression(decl.initializer) && ts.isPropertyAccessExpression(decl.initializer.expression)) {
            const m = decl.initializer.expression.name.text;
            if (ARRAY_METHODS.has(m)) out.push({ sf: decl.getSourceFile(), arrayCall: decl.initializer, method: m });
          }
          if (out.length) return out;
        }
        break;
      }
      cur = cur.parent;
    }
    return out;
  };

  for (const diag of serverDiagnostics) {
    const sf = diag.file;
    if (!sf || diag.start === undefined) continue;
    const node = findNodeAtSpan(sf, diag.start, diag.length ?? 1);

    // TS1064: The return type of an async function or method must be the global Promise<T> type.
    if (diag.code === 1064) {
      let fn = node;
      while (fn && !isFunctionLike(fn)) fn = fn.parent;
      if (fn && fn.type && !isPromiseType(checker, checker.getTypeFromTypeNode(fn.type))) {
        nonOverlappingAdd(sf, fn.type.getStart(sf), fn.type.getEnd(), `Promise<${fn.type.getText(sf)}>`);
      }
      continue;
    }

    // TS1308: 'await' expressions are only allowed within async functions
    if (diag.code === 1308) {
      const owner = enclosingFunction(node);
      if (owner) fnsToMakeAsync.add(owner);
      continue;
    }

    // TS2524: 'await' expressions cannot be used in a parameter initializer
    if (diag.code === 2524) {
      let param = node;
      while (param && !ts.isParameter(param)) param = param.parent;
      if (param && ts.isParameter(param) && param.initializer && ts.isIdentifier(param.name)) {
        const fn = enclosingFunction(param);
        if (fn && fn.body && ts.isBlock(fn.body)) {
          const pname = param.name.text;
          const initText = param.initializer.getText(sf);
          const typeText = param.type ? `: ${param.type.getText(sf)}` : '';
          const eqStart = param.name.getEnd();
          const eqEnd = param.initializer.getEnd();
          nonOverlappingAdd(sf, eqStart, eqEnd, `?${typeText}`);
          const bodyStart = fn.body.getStart(sf) + 1;
          nonOverlappingAdd(sf, bodyStart, bodyStart, `\n  if (${pname} === undefined) ${pname} = ${initText};`);
          fnsToMakeAsync.add(fn);
        }
      }
      continue;
    }

    // Check if an enclosing or nearby Array.method(cb) has an async callback
    let arrWalk = node;
    let handledArray = false;
    for (let i = 0; i < 6 && arrWalk; i++) {
      if (
        ts.isCallExpression(arrWalk) &&
        ts.isPropertyAccessExpression(arrWalk.expression) &&
        ARRAY_METHODS.has(arrWalk.expression.name.text) &&
        arrWalk.arguments.length >= 1 &&
        isArrayReceiver(checker, arrWalk.expression.expression)
      ) {
        const method = arrWalk.expression.name.text;
        const cb = arrWalk.arguments[0];
        const cbType = checker.getTypeAtLocation(cb);
        const sigs = cbType.getCallSignatures();
        if (sigs.some((s) => isPromiseType(checker, checker.getReturnTypeOfSignature(s)))) {
          const helper = ARRAY_METHODS.get(method);
          const argsText = arrWalk.arguments.map((a) => a.getText(sf)).join(', ');
          if (nonOverlappingAdd(sf, arrWalk.getStart(sf), arrWalk.getEnd(), `(await ${helper}(${arrWalk.expression.expression.getText(sf)}, ${argsText}))`)) {
            const set = asyncImportsByFile.get(resolve(sf.fileName)) ?? new Set();
            set.add(helper);
            asyncImportsByFile.set(resolve(sf.fileName), set);
            const owner = enclosingFunction(arrWalk);
            if (owner) fnsToMakeAsync.add(owner);
            handledArray = true;
            break;
          }
        }
      }
      arrWalk = arrWalk.parent;
    }
    if (handledArray) continue;

    // Unwrap accidental (await X).catch(...) / .then(...) / .finally(...)
    const msg = ts.flattenDiagnosticMessageText(diag.messageText, ' ');
    if (diag.code === 2339 && /Property '(catch|then|finally)' does not exist on type/.test(msg)) {
      let pa = node;
      while (pa && !ts.isPropertyAccessExpression(pa)) pa = pa.parent;
      if (pa && ts.isPropertyAccessExpression(pa) && ['catch', 'then', 'finally'].includes(pa.name.text)) {
        let inner = pa.expression;
        while (inner && ts.isParenthesizedExpression(inner)) inner = inner.expression;
        if (inner && ts.isAwaitExpression(inner)) {
          nonOverlappingAdd(sf, pa.expression.getStart(sf), pa.expression.getEnd(), inner.expression.getText(sf));
          continue;
        }
      }
    }

    // General Promise mismatch resolution
    if (msg.includes('Promise<') || diag.code === 2339 || diag.code === 2345 || diag.code === 2322 || diag.code === 2740 || diag.code === 2488 || diag.code === 2365 || diag.code === 2367 || diag.code === 7053 || diag.code === 18048 || diag.code === 2801 || diag.code === 2769 || diag.code === 2362 || diag.code === 2363 || diag.code === 2739 || diag.code === 2559) {
      let foundList = tryResolvePromiseSources(sf, node);
      if (!foundList.length) {
        const searchChildren = (n) => {
          if (ts.isCallExpression(n) && isPromiseType(checker, checker.getTypeAtLocation(n)) && !isAlreadyAwaited(n)) {
            foundList.push({ sf: n.getSourceFile(), call: n });
            return;
          }
          if (ts.isIdentifier(n) && isPromiseType(checker, checker.getTypeAtLocation(n))) {
            foundList.push(...tryResolvePromiseSources(sf, n));
          }
          ts.forEachChild(n, searchChildren);
        };
        searchChildren(node);
      }
      if (!foundList.length && node.parent) {
        let p = node.parent;
        for (let d = 0; d < 5 && p && !foundList.length; d++) {
          if (ts.isPropertyAssignment(p)) {
            collectPromiseCallsInExpr(p.initializer, foundList);
            if (foundList.length) break;
          }
          if (ts.isShorthandPropertyAssignment(p)) {
            foundList.push(...tryResolvePromiseSources(sf, p.name));
            if (foundList.length) break;
          }
          if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
            collectPromiseCallsInExpr(p.right, foundList);
            if (foundList.length) break;
          }
          if (ts.isCallExpression(p) && isPromiseType(checker, checker.getTypeAtLocation(p)) && !isAlreadyAwaited(p)) {
            foundList.push({ sf: p.getSourceFile(), call: p });
            break;
          }
          if (ts.isVariableDeclaration(p) && p.initializer) {
            collectPromiseCallsInExpr(p.initializer, foundList);
            if (foundList.length) break;
          }
          p = p.parent;
        }
      }

      for (const found of foundList) {
        if (found.call) {
          scheduleAwaitCall(found.sf, found.call);
        } else if (found.arrayCall) {
          const helper = ARRAY_METHODS.get(found.method);
          const ac = found.arrayCall;
          const acSf = found.sf;
          const argsText = ac.arguments.map((a) => a.getText(acSf)).join(', ');
          if (nonOverlappingAdd(acSf, ac.getStart(acSf), ac.getEnd(), `(await ${helper}(${ac.expression.expression.getText(acSf)}, ${argsText}))`)) {
            const set = asyncImportsByFile.get(resolve(acSf.fileName)) ?? new Set();
            set.add(helper);
            asyncImportsByFile.set(resolve(acSf.fileName), set);
            const owner = enclosingFunction(ac);
            if (owner) fnsToMakeAsync.add(owner);
          }
        }
      }
    }
  }

  // Also scan for ALL remaining array.method(cb) where cb returns Promise<...> and result is NOT inside Promise.all / Promise.allSettled,
  // NonNullExpression `call()!`, `ReturnType<typeof fn>` where fn returns Promise<...>, and truthiness checks `!p` / `if (p)` on Promise vars.
  const serverSources = program.getSourceFiles().filter((s) => !s.isDeclarationFile && resolve(s.fileName).startsWith(SERVER_ROOT + '/'));
  for (const sf of serverSources) {
    if (EXCLUDED_FILES.has(resolve(sf.fileName))) continue;
    const visitArr = (node) => {
      if (ts.isNonNullExpression(node) && ts.isCallExpression(node.expression) && isPromiseType(checker, checker.getTypeAtLocation(node.expression)) && !isAlreadyAwaited(node.expression)) {
        scheduleAwaitCall(sf, node.expression);
      }
      if (ts.isTemplateSpan(node) && isPromiseType(checker, checker.getTypeAtLocation(node.expression))) {
        if (ts.isCallExpression(node.expression)) scheduleAwaitCall(sf, node.expression);
        else {
          for (const f of tryResolvePromiseSources(sf, node.expression)) {
            if (f.call) scheduleAwaitCall(f.sf, f.call);
          }
        }
      }
      if (
        ts.isTypeReferenceNode(node) &&
        ts.isIdentifier(node.typeName) &&
        node.typeName.text === 'ReturnType' &&
        !(ts.isTypeReferenceNode(node.parent) && ts.isIdentifier(node.parent.typeName) && node.parent.typeName.text === 'Awaited')
      ) {
        const t = checker.getTypeAtLocation(node);
        if (isPromiseType(checker, t)) {
          nonOverlappingAdd(sf, node.getStart(sf), node.getEnd(), `Awaited<${node.getText(sf)}>`);
        }
      }
      if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken && ts.isIdentifier(node.operand) && isPromiseType(checker, checker.getTypeAtLocation(node.operand))) {
        for (const f of tryResolvePromiseSources(sf, node.operand)) {
          if (f.call) scheduleAwaitCall(f.sf, f.call);
        }
      }
      if (ts.isIfStatement(node) && ts.isIdentifier(node.expression) && isPromiseType(checker, checker.getTypeAtLocation(node.expression))) {
        for (const f of tryResolvePromiseSources(sf, node.expression)) {
          if (f.call) scheduleAwaitCall(f.sf, f.call);
        }
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        ARRAY_METHODS.has(node.expression.name.text) &&
        node.arguments.length >= 1 &&
        isArrayReceiver(checker, node.expression.expression)
      ) {
        let p = node.parent;
        while (p && (ts.isArrayLiteralExpression(p) || ts.isParenthesizedExpression(p))) p = p.parent;
        const insidePromiseAll = p && ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression) && p.expression.expression.getText(sf) === 'Promise';
        if (!insidePromiseAll) {
          const cb = node.arguments[0];
          const sigs = checker.getTypeAtLocation(cb).getCallSignatures();
          if (sigs.length && sigs.some((s) => isPromiseType(checker, checker.getReturnTypeOfSignature(s)))) {
            const method = node.expression.name.text;
            const helper = ARRAY_METHODS.get(method);
            const argsText = node.arguments.map((a) => a.getText(sf)).join(', ');
            if (nonOverlappingAdd(sf, node.getStart(sf), node.getEnd(), `(await ${helper}(${node.expression.expression.getText(sf)}, ${argsText}))`)) {
              const set = asyncImportsByFile.get(resolve(sf.fileName)) ?? new Set();
              set.add(helper);
              asyncImportsByFile.set(resolve(sf.fileName), set);
              const owner = enclosingFunction(node);
              if (owner) fnsToMakeAsync.add(owner);
            }
          }
        }
      }
      ts.forEachChild(node, visitArr);
    };
    visitArr(sf);
  }

  for (const fn of fnsToMakeAsync) {
    const sf = fn.getSourceFile();
    if (ts.isConstructorDeclaration(fn) || ts.isGetAccessorDeclaration(fn) || ts.isSetAccessorDeclaration(fn)) {
      console.warn(`SYNC_BOUNDARY:${relative('.', sf.fileName)}:${sf.getLineAndCharacterOfPosition(fn.getStart(sf)).line + 1}`);
      continue;
    }
    if (!isAsyncFn(fn)) {
      let insertAt;
      if (ts.isArrowFunction(fn)) insertAt = fn.getStart(sf);
      else if (ts.isMethodDeclaration(fn)) insertAt = fn.name.getStart(sf);
      else {
        const fnKw = fn.getChildren(sf).find((c) => c.kind === ts.SyntaxKind.FunctionKeyword);
        insertAt = fnKw ? fnKw.getStart(sf) : fn.getStart(sf);
      }
      nonOverlappingAdd(sf, insertAt, insertAt, 'async ');
    }
    if (fn.type && !isPromiseType(checker, checker.getTypeFromTypeNode(fn.type))) {
      nonOverlappingAdd(sf, fn.type.getStart(sf), fn.type.getEnd(), `Promise<${fn.type.getText(sf)}>`);
    }
  }

  for (const [fpath, helpers] of asyncImportsByFile) {
    const sf = serverSources.find((s) => resolve(s.fileName) === fpath);
    if (!sf) continue;
    let rel = relative(dirname(fpath), ASYNC_HELPER_PATH).replace(/\\/g, '/').replace(/\.ts$/, '.js');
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
      nonOverlappingAdd(sf, 0, 0, `import { ${[...helpers].sort().join(', ')} } from '${rel}';\n`);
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

  console.log(JSON.stringify({ pass: passIndex, errors: serverDiagnostics.length, filesEdited: editsByFile.size, totalEdits }));
  return totalEdits;
}

for (let pass = 1; pass <= 25; pass++) {
  const n = runPass(pass);
  if (n === 0) break;
}
