import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { Db } from '../server/core/db.js';

const assets = readdirSync(resolve('drizzle')).filter(name => name.endsWith('.sql'));
const first = '0000_magical_kid_colt.sql';
const last = '0019_treg_ledger_fixes.sql';
const connectionString = 'postgres://127.0.0.1:1/unused';

describe('PostgreSQL startup migration assets', () => {
  it.each([
    ['absent directory', first],
    ['empty directory', first],
    ['missing middle', '0015_better_auth.sql'],
    ['missing last', last],
    ['empty file', last],
  ])('fails before connecting for %s', async (mode, name) => {
    const root = mkdtempSync(join(tmpdir(), 'pg-assets-'));
    const dir = join(root, 'drizzle');
    if (mode !== 'absent directory') mkdirSync(dir);
    if (!mode.endsWith('directory')) {
      for (const asset of assets) {
        if (asset !== name) writeFileSync(join(dir, asset), 'SELECT 1;');
      }
      if (mode === 'empty file') writeFileSync(join(dir, name), '  \n');
    }
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root);
    try {
      await expect(Db.connect({ connectionString })).rejects.toThrow('Missing or empty required PostgreSQL migrations in ' + dir + ': ' + name);
    } finally {
      cwd.mockRestore();
    }
  });
});
