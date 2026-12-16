#!/usr/bin/env node
// One operation ledger: translation is distinct from source modification and runtime verification.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [mode, ledgerFile, inventoryFile, translationsFile] = process.argv.slice(2);
const hash = s => createHash('sha256').update(s).digest('hex');
if (mode === 'init') {
  if (!ledgerFile || !inventoryFile || !translationsFile || existsSync(ledgerFile)) throw new Error('init requires a new ledger, inventory and translation report');
  const inventory = JSON.parse(readFileSync(inventoryFile, 'utf8'));
  const translations = JSON.parse(readFileSync(translationsFile, 'utf8'));
  const parsed = new Map();
  for (const r of translations.results.filter(r => r.result === 'parsed_candidate')) { const key = `${r.file}\0${r.line}\0${r.method}`; parsed.set(key, (parsed.get(key) ?? 0) + 1); }
  const occurrence = new Map();
  const operations = inventory.calls.map(call => {
    const sqlHash = call.sql === null ? null : hash(call.sql);
    const key = `${call.file}\0${call.receiver}\0${call.method}\0${sqlHash ?? 'dynamic'}`;
    const n = occurrence.get(key) ?? 0; occurrence.set(key, n + 1);
    const translationKey = `${call.file}\0${call.line}\0${call.method}`;
    const sqlTranslated = (parsed.get(translationKey) ?? 0) > 0;
    if (sqlTranslated) parsed.set(translationKey, parsed.get(translationKey) - 1);
    const category = ['C', 'D'].includes(call.classification) ? 'C' : 'B';
    const reason = call.classification === 'C' ? 'SQLITE_SPECIFIC_FEATURE' : call.classification === 'D' ? 'DYNAMIC_SQL' : call.classification === 'B' ? 'SQL_COMPATIBILITY_REVIEW' : call.classification === 'A' ? 'CALL_GRAPH_AND_SEMANTICS_UNVERIFIED' : 'ADAPTER_OPERATION_UNVERIFIED';
    return { id: hash(`${key}\0${n}`), category, baselineClassification:call.classification,  file: call.file, function: call.owner, method: call.method, baselineLine: call.line, sourceSqlHash: sqlHash,
      inventoried: true, sqlTranslated, eligible: false, generated: false, applied: false, compiled: false, postgresVerified: false, exceptionCandidate: category === 'C', manualException: false, blocked: false, rolledBack: false, reason };
  });
  writeFileSync(ledgerFile, JSON.stringify({version: 1, baseline: 'c0c6f78', operations, batches: []}, null, 2) + '\n');
  console.log(JSON.stringify({operations:operations.length, translated:operations.filter(o => o.sqlTranslated).length}));
} else if (mode === 'record' || mode === 'verify') {
  const reportFile = inventoryFile;
  if (!ledgerFile || !reportFile || !existsSync(ledgerFile)) throw new Error('record requires ledger and batch report');
  const ledger = JSON.parse(readFileSync(ledgerFile, 'utf8'));
  const report = JSON.parse(readFileSync(reportFile, 'utf8'));
  if (report.status !== 'compiled') throw new Error('Only compiled batches may be recorded');
  for (const op of report.operations) {
    let matches = ledger.operations.filter(x => x.file === op.file && x.function === op.function && x.method === op.method && x.sourceSqlHash === op.originalSqlHash && (mode === 'verify' ? x.applied : !x.applied));
    if (!matches.length) matches = ledger.operations.filter(x => x.file === op.file && x.function === '<anonymous>' && x.method === op.method && x.sourceSqlHash === op.originalSqlHash && (mode === 'verify' ? x.applied : !x.applied));
    if (matches.length > 1) matches = matches.filter(x => x.baselineLine === op.line);
    if (matches.length !== 1) throw new Error(`LEDGER_MATCH_NOT_UNIQUE:${op.file}:${op.line}`);
    if (mode === 'verify' && (report.runtimeVerified !== true || !report.runtimeTest)) throw new Error('Runtime verification requires an identified test');
    Object.assign(matches[0], {eligible:true, generated:true, applied:true, compiled:true, postgresVerified:report.runtimeVerified === true, runtimeTest:report.runtimeTest ?? null, exceptionCandidate:false, manualException:false, reason:report.runtimeVerified ? null : 'RUNTIME_VERIFICATION_PENDING'});
  }
  if (mode === 'record') ledger.batches.push({entry:report.entry, checkpoint:report.checkpoint, batchId:report.batchId ?? null, metrics:report.metrics ?? null, operations:report.operations.length, files:report.files.map(x=>x.path), functionsMadeAsync:report.functionsMadeAsync, dependentCallersUpdated:report.dependentCallersUpdated, crossFileCallsUpdated:report.crossFileCallsUpdated, dryRunMs:report.dryRunMs, applyMs:report.applyMs, compilation:report.compilation, runtimeVerified:report.runtimeVerified === true});
  writeFileSync(ledgerFile, JSON.stringify(ledger, null, 2) + '\n');
  if (mode === 'verify') for (const batch of ledger.batches.filter(b => b.entry === report.entry)) { batch.runtimeVerified = true; batch.runtimeTest = report.runtimeTest; }
  if (mode === 'verify') writeFileSync(ledgerFile, JSON.stringify(ledger, null, 2) + '\n');
  console.log(JSON.stringify({mode, recorded:report.operations.length, runtimeVerified:report.runtimeVerified === true}));
} else throw new Error('Use init, record or verify');
