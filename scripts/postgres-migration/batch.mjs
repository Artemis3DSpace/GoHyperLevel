#!/usr/bin/env node
// Orchestrates the existing symbol-aware transformer in bounded, reversible batches.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { stageLedger } from './stage-ledger.mjs';
const args = process.argv.slice(2), value = name => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const mode = value('--mode'), ledgerPath = value('--ledger'), reportRoot = value('--report-dir');
const file = value('--file'), directory = value('--directory'), moduleName = value('--module'), selectedFunction = value('--function'), manifest = value('--manifest');
const size = Number(value('--batch-size') ?? 20), exclusionFile = value('--exclude');
if (!['dry-run', 'apply'].includes(mode) || !ledgerPath || !reportRoot || (!file && !directory && !moduleName && !manifest) || !Number.isInteger(size) || size < 1 || size > 1000) throw new Error('Use --mode dry-run|apply --ledger FILE --report-dir DIR --file|--directory|--module SCOPE [--batch-size N] [--exclude FILE]');
if (mode === 'apply' && !manifest && !(file && selectedFunction)) throw new Error('REVIEWED_SCOPE_REQUIRED: apply requires a reviewed manifest or exact file and function');
const started = performance.now(), ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
const excluded = exclusionFile ? JSON.parse(readFileSync(exclusionFile, 'utf8')) : [];
if (!Array.isArray(excluded) || !excluded.every(x => typeof x === 'string')) throw new Error('Exclusions must be an array of file paths or file:function entries');
const matches = op => (!file || op.file === file) && (!directory || op.file.startsWith(directory.replace(/\/$/, '') + '/')) && (!moduleName || basename(op.file, '.ts') === moduleName) && (!selectedFunction || op.function === selectedFunction || op.function === '<anonymous>') && !excluded.includes(op.file) && !excluded.includes(`${op.file}:${op.function}`);
const candidates = new Map();
for (const op of ledger.operations) {
  if (!matches(op) || op.applied || !op.sqlTranslated || !['get', 'all', 'run'].includes(op.method) || !/^[A-Za-z_$][\w$]*$/.test(op.function)) continue;
  candidates.set(`${op.file}:${op.function}`, {file: op.file, function: op.function});
}
if (file && selectedFunction && !candidates.has(`${file}:${selectedFunction}`) && ledger.operations.some(op => matches(op) && !op.applied && op.sqlTranslated)) candidates.set(`${file}:${selectedFunction}`, {file, function:selectedFunction});
const wanted = manifest ? JSON.parse(readFileSync(manifest, 'utf8')) : null;
if (wanted && (!Array.isArray(wanted) || wanted.some(x => !x || typeof x.file !== 'string' || typeof x.function !== 'string'))) throw new Error('Manifest entries need file and function');
const chosen = (wanted ? wanted.filter(x => candidates.has(`${x.file}:${x.function}`)) : [...candidates.values()]).slice(0, size);
const dir = join(reportRoot, `batch-${randomUUID()}`); mkdirSync(dir, {recursive:true, mode:0o700});
const reports = [], skipped = [];
function rollbackReports() {
  for (const path of [...reports].reverse()) {
    const undo = spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', '--mode', 'rollback', '--report', path], {encoding:'utf8'});
    if (undo.status !== 0) throw new Error(`ROLLBACK_BLOCKED:${path}:${undo.stderr.slice(-500)}`);
  }
}
try {
for (const [i, candidate] of chosen.entries()) {
  const report = join(dir, `${i}.json`);
  const dry = spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', '--mode', 'dry-run', '--file', candidate.file, '--function', candidate.function, ...(candidate.container ? ['--container', candidate.container] : []), '--report', report], {encoding:'utf8', env:process.env});
  if (dry.status !== 0) {
    const reason = /Error: ([^\n]+)/.exec(dry.stderr)?.[1] ?? 'TRANSFORM_FAILED';
    skipped.push({...candidate, reason});
    console.log(JSON.stringify({candidate, status:'skipped', reason}));
    continue;
  }
  const record = JSON.parse(readFileSync(report, 'utf8'));
  record.batchId = basename(dir);
  writeFileSync(report, JSON.stringify(record, null, 2) + '\n');
  if (record.status === 'no_changes') { skipped.push({...candidate, reason:'ALREADY_TRANSFORMED'}); continue; }
  if (mode === 'apply') {
    const applied = spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', '--mode', 'apply', '--report', report], {encoding:'utf8'});
    if (applied.status !== 0) throw new Error(`APPLY_FAILED:${candidate.file}:${applied.stderr.slice(-500)}`);
  }
  reports.push(report);
  console.log(JSON.stringify({candidate, status:mode === 'apply' ? 'applied' : 'generated', operations:record.operations.length}));
}
} catch (error) {
  if (mode === 'apply') rollbackReports();
  throw error;
}
let compilation = null;
if (mode === 'apply' && reports.length) {
  const t0 = performance.now();
  const check = spawnSync('npx', ['tsc', '-p', 'tsconfig.server.json', '--noEmit'], {encoding:'utf8'});
  compilation = {passed:check.status === 0, elapsedMs:Math.round(performance.now()-t0), diagnostics:(check.stdout+check.stderr).slice(0,30000)};
  if (!compilation.passed) {
    rollbackReports();
  } else {
    // Record the entire batch on a separate ledger first: a failed match must not
    // leave half the operations recorded while their source remains applied.
    try {
      stageLedger(ledgerPath, stagedLedger => {
        for (const path of reports) {
          const r=JSON.parse(readFileSync(path,'utf8')); r.status='compiled';r.compilation=compilation;writeFileSync(path,JSON.stringify(r,null,2)+'\n');
          const record=spawnSync(process.execPath, ['scripts/postgres-migration/ledger.mjs', 'record', stagedLedger, path], {encoding:'utf8'});
          if (record.status !== 0) throw new Error(`LEDGER_RECORD_FAILED:${path}:${record.stderr.slice(-500)}`);
        }
      });
    } catch (error) {
      rollbackReports();
      throw error;
    }
  }
}
const summary = {mode, candidates:chosen.length, transformed:reports.length, skipped, compilation, reports, elapsedMs:Math.round(performance.now()-started)};
writeFileSync(join(dir,'batch.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({batch:dir,candidates:summary.candidates,transformed:summary.transformed,skipped:skipped.length,compiled:compilation?.passed ?? null,elapsedMs:summary.elapsedMs}));
if (compilation && !compilation.passed) process.exit(1);
