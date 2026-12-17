import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('applies once and refuses rollback over a subsequent edit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pghl-transform-check-'));
  const file = join(dir, 'source.ts'), report = join(dir, 'report.json');
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  const original = 'original\n', transformed = 'transformed\n';
  writeFileSync(file, original);
  writeFileSync(report, JSON.stringify({ status:'generated', files:[{ path:file, original, transformed, originalHash:hash(original), transformedHash:hash(transformed) }] }));
  const run = (mode: string) => spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', '--mode', mode, '--report', report, '--source-root', dir], { encoding:'utf8' });
  expect(run('apply').status).toBe(0);
  expect(readFileSync(file, 'utf8')).toBe(transformed);
  expect(run('apply').status).not.toBe(0);
  writeFileSync(file, 'a subsequent edit\n');
  expect(run('rollback').status).not.toBe(0);
  expect(readFileSync(file, 'utf8')).toBe('a subsequent edit\n');
  writeFileSync(file, transformed);
  expect(run('rollback').status).toBe(0);
  expect(readFileSync(file, 'utf8')).toBe(original);
});
