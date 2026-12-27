import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { createApp } from '../server/core/app.js';
import { MODULES } from '../server/modules/index.js';
import { DEFAULT_TEST_DATABASE_URL, resetPostgresSchema, testWorkerSchema } from './helpers.js';

const saved = {
  LOCAL_DEV_AUTOLOGIN: process.env.LOCAL_DEV_AUTOLOGIN,
  LOCAL_DEV_AUTOLOGIN_EMAIL: process.env.LOCAL_DEV_AUTOLOGIN_EMAIL,
  RAILWAY_ENVIRONMENT: process.env.RAILWAY_ENVIRONMENT,
  VERCEL: process.env.VERCEL,
};

afterEach(() => {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

async function boot(schemaName: string) {
  const schema = testWorkerSchema(schemaName);
  const skipMigrations = await resetPostgresSchema(DEFAULT_TEST_DATABASE_URL, schema);
  const instance = await createApp({ port: 0, host: '127.0.0.1', dataDir: '/private/tmp', databaseUrl: DEFAULT_TEST_DATABASE_URL, postgresSchema: schema, postgresMaxConnections: 4, skipMigrations, baseUrl: 'http://localhost', webDir: '/private/tmp', behindProxy: false, tickMs: 0, secret: 'test-only' }, MODULES);
  const server = await instance.listen();
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const setup = await fetch(`${base}/api/auth/setup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'sotira@spaceartemis.com', password: 'test-password-123', name: 'Sotira', locationName: 'Artemis' }) });
  expect(setup.status).toBe(200);
  return { instance, base };
}

it('keeps unauthenticated /api/me at 401 when LOCAL_DEV_AUTOLOGIN is unset', async () => {
  delete process.env.LOCAL_DEV_AUTOLOGIN;
  const { instance, base } = await boot('autologin_off');
  try {
    const me = await fetch(`${base}/api/me`);
    expect(me.status).toBe(401);
    expect(me.headers.get('set-cookie') ?? '').not.toContain('pghl_session=');
  } finally {
    await instance.close();
  }
});

it('signs a cookie-free /api/me in as the local admin when LOCAL_DEV_AUTOLOGIN=true', async () => {
  process.env.LOCAL_DEV_AUTOLOGIN = 'true';
  process.env.LOCAL_DEV_AUTOLOGIN_EMAIL = 'sotira@spaceartemis.com';
  delete process.env.RAILWAY_ENVIRONMENT;
  delete process.env.VERCEL;
  const { instance, base } = await boot('autologin_on');
  try {
    const me = await fetch(`${base}/api/me`);
    expect(me.status).toBe(200);
    const body = await me.json() as { user?: { email?: string; role?: string } };
    expect(body.user?.email).toBe('sotira@spaceartemis.com');
    expect(body.user?.role).toBe('admin');
    const setCookie = me.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('pghl_session=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('SameSite=Lax');

    const again = await fetch(`${base}/api/me`);
    expect(again.status).toBe(200);
    const rows = await instance.app.db.all<{ n: number }>("SELECT COUNT(*) AS n FROM sessions WHERE user_agent = 'local-dev-autologin'");
    expect(Number(rows[0]?.n)).toBe(1);

    const https = await fetch(`${base}/api/me`, { headers: { 'x-forwarded-proto': 'https' } });
    expect(https.status).toBe(200);
    expect(https.headers.get('set-cookie') ?? '').toContain('Secure');

    process.env.RAILWAY_ENVIRONMENT = 'production';
    const blocked = await fetch(`${base}/api/me`);
    expect(blocked.status).toBe(401);
  } finally {
    await instance.close();
  }
});
