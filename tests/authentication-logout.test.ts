import type { AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { createApp } from '../server/core/app.js';
import { HttpError } from '../server/core/http.js';
import { MODULES } from '../server/modules/index.js';
import { DEFAULT_TEST_DATABASE_URL, resetPostgresSchema, testWorkerSchema } from './helpers.js';

it('revokes the PostgreSQL session on logout and requires CSRF protection', async () => {
  const schema = testWorkerSchema('auth_logout');
  const skipMigrations = await resetPostgresSchema(DEFAULT_TEST_DATABASE_URL, schema);
  const instance = await createApp({ port: 0, host: '127.0.0.1', dataDir: '/private/tmp', databaseUrl: DEFAULT_TEST_DATABASE_URL, postgresSchema: schema, postgresMaxConnections: 4, skipMigrations, baseUrl: 'http://localhost', webDir: '/private/tmp', behindProxy: false, tickMs: 0, secret: 'test-only' }, MODULES);
  const server = await instance.listen();
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const setup = await fetch(`${base}/api/auth/setup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'logout@example.test', password: 'test-password-123', name: 'Test', locationName: 'Test' }) });
    expect(setup.status).toBe(200);
    const cookie = setup.headers.get('set-cookie')?.split(';')[0];
    expect(cookie).toBeTruthy();
    const calls: string[] = [];
    instance.app.guards.push(async ctx => {
      await Promise.resolve();
      calls.push('guard');
      if (ctx.req.headers['x-test-deny']) throw new HttpError(403, 'denied');
    });
    instance.app.resultFilters.push(async (_ctx, _route, result) => { await Promise.resolve(); calls.push('filter'); return result; });
    instance.app.afterRead.push(async () => { await Promise.resolve(); calls.push('after-read'); });
    const allowed = await fetch(`${base}/api/me`, { headers: { cookie: cookie ?? '' } });
    expect(allowed.status).toBe(200);
    expect(calls).toEqual(['guard', 'filter', 'after-read']);
    const guarded = await fetch(`${base}/api/me`, { headers: { cookie: cookie ?? '', 'x-test-deny': '1' } });
    expect(guarded.status).toBe(403);
    const denied = await fetch(`${base}/api/auth/logout`, { method: 'POST', headers: { cookie: cookie ?? '' } });
    expect(denied.status).toBe(403);
    const logout = await fetch(`${base}/api/auth/logout`, { method: 'POST', headers: { cookie: cookie ?? '', 'x-pghl': '1' } });
    expect(logout.status).toBe(200);
    expect(logout.headers.get('set-cookie')).toContain('Max-Age=0');
    const me = await fetch(`${base}/api/me`, { headers: { cookie: cookie ?? '' } });
    expect(me.status).toBe(401);
  } finally { await instance.close(); }
});
