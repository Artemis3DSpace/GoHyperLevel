#!/usr/bin/env node
import ts from 'typescript';
import { resolve, relative } from 'node:path';
const PROJECT = resolve('tsconfig.server.json');
const config = ts.readConfigFile(PROJECT, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve('.'));
const program = ts.createProgram(parsed.fileNames, { ...parsed.options, noUnusedLocals: false });
const checker = program.getTypeChecker();
function isPromise(type) {
  if (!type) return false;
  const sym = type.getSymbol?.();
  if (sym?.name === 'Promise' || type.aliasSymbol?.name === 'Promise') return true;
  if (type.isUnion()) return type.types.some((t) => t.getSymbol?.()?.name === 'Promise' || t.aliasSymbol?.name === 'Promise');
  return false;
}
function awaitedOrUsed(node) {
  let cur = node;
  while (cur.parent && ts.isParenthesizedExpression(cur.parent)) cur = cur.parent;
  const p = cur.parent;
  if (ts.isAwaitExpression(p)) return true;
  if (ts.isPropertyAccessExpression(p) && p.expression === cur && ['then', 'catch', 'finally'].includes(p.name.text)) return true;
  if (ts.isVoidExpression(p)) return true;
  if (ts.isReturnStatement(p) || ts.isArrowFunction(p)) return true;
  if (ts.isCallExpression(p) && p.arguments.includes(cur)) {
    const callee = p.expression.getText();
    if (/Promise\.(seen|all|allSettled|race|any)|Promise\.resolve|track\(|detach\(|fireAndForget/.test(callee)) return true;
  }
  if (ts.isSpreadAssignment(p) || ts.isSpreadElement(p)) return false;
  if (ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p) || ts.isBinaryExpression(p) || ts.isArrayLiteralExpression(p) || ts.isConditionalExpression(p) || ts.isCallExpression(p) || ts.isTemplateSpan(p) || ts.isTemplateExpression(p)) return false;
  return false;
}
for (const sf of program.getSourceFiles()) {
  if (sf.isDeclarationFile || !resolve(sf.fileName).startsWith(resolve('server'))) continue;
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const type = checker.getTypeAtLocation(node);
      if (isPromise(type) && !awaitedOrUsed(node)) {
        const p = node.parent;
        // skip top-level obvious event/route callback constructs if any
        const text = node.getText(sf).replace(/\s+/g, ' ').slice(0, 140);
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        console.log(`${relative('.', sf.fileName)}:${line}: ${text}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}
