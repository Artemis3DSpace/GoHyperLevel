import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { stageLedger } from './stage-ledger.mjs';

test('publishes the ledger only after all records succeed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pghl-ledger-stage-'));
  const ledger = join(dir, 'ledger.json');
  writeFileSync(ledger, 'original');
  assert.throws(() => stageLedger(ledger, staged => {
    writeFileSync(staged, 'partial');
    throw new Error('record failed');
  }), /record failed/);
  assert.equal(readFileSync(ledger, 'utf8'), 'original');
  assert.ok(readdirSync(dir).some(name => name.endsWith('.staged')));
  stageLedger(ledger, staged => writeFileSync(staged, 'complete'));
  assert.equal(readFileSync(ledger, 'utf8'), 'complete');
});
