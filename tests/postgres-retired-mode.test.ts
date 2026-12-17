import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('rejects the retired hybrid mode before creating an application database', () => {
  const result = spawnSync(process.execPath, ['--no-warnings', '--import', 'tsx', 'server/index.ts'], {
    env: { ...process.env, PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_URL: 'retired' }, encoding: 'utf8', timeout: 20000,
  });
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('hybrid PostgreSQL Contacts modes have been retired');
});
