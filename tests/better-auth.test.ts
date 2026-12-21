import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

type ResponseLike = { status: number; data: any; headers: Headers };

/** A browser-like cookie jar that keeps every Set-Cookie (legacy + Better Auth). */
function browser(base: string) {
  const jar = new Map<string, string>();
  async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<ResponseLike> {
    const r = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual',
    });
    for (const c of r.headers.getSetCookie()) {
      const [pair, ...attrs] = c.split(';');
      const i = pair.indexOf('=');
      const k = pair.slice(0, i);
      const v = pair.slice(i + 1).trim();
      if (!v || attrs.some((a) => /^\s*max-age=0\s*$/i.test(a))) jar.delete(k);
      else jar.set(k, v);
    }
    const text = await r.text();
    let data: any = text;
    if ((r.headers.get('content-type') ?? '').includes('json')) {
      try {
        data = JSON.parse(text || 'null');
      } catch {
        data = text;
      }
    }
    return { status: r.status, data, headers: r.headers };
  }
  return {
    jar,
    get: (p: string, h?: Record<string, string>) => call('GET', p, undefined, h),
    post: (p: string, b: unknown = {}, h?: Record<string, string>) => call('POST', p, b, { 'x-pghl': '1', ...h }),
    cookieHeader(only?: string) {
      if (only) return [...jar].filter(([k]) => k === only).map(([k, v]) => `${k}=${v}`).join('; ');
      return [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    },
  };
}
type Browser = ReturnType<typeof browser>;

describe('Better Auth 1.6.27 runtime', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let locId = '';
  const mails: { to: string; subject: string; text: string; html?: string }[] = [];

  beforeAll(async () => {
    t = await startTestApp();
    t.app.services.authMailer = async (_loc: unknown, mail: any) => {
      mails.push(mail);
      return { status: 'sent' };
    };
    const me = await t.setup();
    locId = me.locations[0].id;
  });
  afterAll(async () => {
    await t.close();
  });

  it('creates the Better Auth tables and mirrors the existing setup user, credential account, organization and membership', async () => {
    const admin = await t.app.db.get<any>('SELECT * FROM users WHERE email = ?', 'chef@example.com');
    expect(admin).toBeTruthy();
    const baUser = await t.app.db.get<any>('SELECT * FROM "user" WHERE id = ?', admin.id);
    expect(baUser).toMatchObject({ email: 'chef@example.com', name: 'Chef', email_verified: true });
    const account = await t.app.db.get<any>('SELECT * FROM account WHERE user_id = ? AND provider_id = ?', admin.id, 'credential');
    expect(account?.password).toBe(admin.password_hash);
    const org = await t.app.db.get<any>('SELECT * FROM organization WHERE id = ?', locId);
    expect(org?.name).toBe('Testfirma');
    const member = await t.app.db.get<any>('SELECT * FROM member WHERE user_id = ? AND organization_id = ?', admin.id, locId);
    expect(member?.role).toBe('admin');

    const tables = await t.app.db.all<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name IN ('user','session','account','verification','organization','member','invitation') ORDER BY table_name",
    );
    expect(tables.map((r) => r.table_name)).toEqual(['account', 'invitation', 'member', 'organization', 'session', 'user', 'verification']);
  });

  it('authenticates an existing legacy user through Better Auth, sets a signed BA cookie and persists the BA session', async () => {
    const b = browser(t.base);
    const login = await b.post('/api/auth/login', { email: 'chef@example.com', password: 'geheim123' }, { origin: 'http://localhost' });
    expect(login.status).toBe(200);
    expect(login.data.user.email).toBe('chef@example.com');

    const baCookieValue = b.jar.get('pghl_ba.session_token');
    expect(baCookieValue).toBeTruthy();
    expect(baCookieValue).toContain('.');
    expect(b.jar.get('pghl_session')).toBeTruthy();

    const admin = await t.app.db.get<any>('SELECT id FROM users WHERE email = ?', 'chef@example.com');
    const session = await t.app.db.get<any>('SELECT * FROM "session" WHERE user_id = ?', admin.id);
    expect(session).toBeTruthy();
    expect(Math.round((new Date(session.expires_at).getTime() - Date.now()) / 864e5)).toBeGreaterThan(28);

    // Better Auth's own get-session endpoint reads the signed cookie and returns user + session.
    const me = await b.get('/api/auth/get-session');
    expect(me.status).toBe(200);
    expect(me.data.user.email).toBe('chef@example.com');
    expect(me.data.session.userId).toBe(admin.id);

    // Only the Better Auth cookie is enough for the existing GoHyperLevel API.
    const baOnly = b.cookieHeader('pghl_ba.session_token');
    expect(baOnly).toContain('pghl_ba.session_token=');
    const api = await fetch(`${t.base}/api/me`, { headers: { cookie: baOnly } });
    expect(api.status).toBe(200);
    const body = await api.json();
    expect(body.user.email).toBe('chef@example.com');
    expect(body.locations.length).toBeGreaterThan(0);
  });

  it('registers through /api/auth/sign-up/email, mirrors the legacy user and verifies e-mail', async () => {
    // Native sign-up enforces the sub-account signup policy (login-policy), so allow this address first.
    await t.api.put('/api/agency/login', { signup: { mode: 'domains', domains: ['example.com'] } });
    const b = browser(t.base);
    const signup = await b.post(
      '/api/auth/sign-up/email',
      { email: 'newbie@example.com', password: 'geheim123', name: 'Newbie' },
      { origin: 'http://localhost' },
    );
    expect(signup.status).toBe(200);
    expect(signup.data.user.email).toBe('newbie@example.com');
    // Native sign-up is a synthetic no-session response (autoSignIn: false): no app access before e-mail verification.
    expect(b.jar.get('pghl_ba.session_token')).toBeFalsy();

    const baUser = await t.app.db.get<any>('SELECT * FROM "user" WHERE email = ?', 'newbie@example.com');
    expect(baUser).toMatchObject({ name: 'Newbie', email_verified: false });
    const account = await t.app.db.get<any>('SELECT * FROM account WHERE user_id = ? AND provider_id = ?', baUser.id, 'credential');
    expect(account?.password).toMatch(/^scrypt\$/);
    const legacy = await t.app.db.get<any>('SELECT * FROM users WHERE email = ?', 'newbie@example.com');
    expect(legacy).toMatchObject({ id: baUser.id, name: 'Newbie', role: 'member', locations: '[]' });
    expect(legacy.password_hash).toBe(account.password);

    const verifyMail = mails.find((m) => m.to === 'newbie@example.com' && /verify your email/i.test(m.subject));
    expect(verifyMail).toBeTruthy();
    const verifyUrl = new URL(verifyMail!.text.match(/https?:\/\/\S+/)![0]);
    expect(verifyUrl.pathname).toBe('/api/auth/verify-email');
    const verify = await fetch(`${t.base}${verifyUrl.pathname}${verifyUrl.search}`, { redirect: 'manual' });
    expect([200, 302]).toContain(verify.status);
    const verified = await t.app.db.get<any>('SELECT email_verified FROM "user" WHERE id = ?', baUser.id);
    expect(verified.email_verified).toBe(true);

    // Native Better Auth sign-in works with the same password, and the mirrored legacy user can use the API.
    const b2 = browser(t.base);
    const signin = await b2.post('/api/auth/sign-in/email', { email: 'newbie@example.com', password: 'geheim123' }, { origin: 'http://localhost' });
    expect(signin.status).toBe(200);
    const baOnly = b2.cookieHeader('pghl_ba.session_token');
    const api = await fetch(`${t.base}/api/me`, { headers: { cookie: baOnly } });
    expect(api.status).toBe(200);
    expect((await api.json()).user.email).toBe('newbie@example.com');
  });

  it('requests and completes a password reset through Better Auth and updates the legacy hash', async () => {
    const b = browser(t.base);
    mails.length = 0;
    const req = await b.post('/api/auth/request-password-reset', { email: 'newbie@example.com', redirectTo: 'http://localhost/reset' }, { origin: 'http://localhost' });
    expect(req.status).toBe(200);
    const resetMail = mails.find((m) => m.to === 'newbie@example.com' && /reset your password/i.test(m.subject));
    expect(resetMail).toBeTruthy();
    const resetUrl = new URL(resetMail!.text.match(/https?:\/\/\S+/)![0]);
    const token = resetUrl.pathname.split('/').filter(Boolean).pop();
    expect(token).toBeTruthy();
    expect(resetUrl.pathname.startsWith('/api/auth/reset-password/')).toBe(true);

    const reset = await b.post('/api/auth/reset-password', { newPassword: 'neues-passwort', token }, { origin: 'http://localhost' });
    expect(reset.status).toBe(200);
    expect(reset.data.status).toBe(true);

    const legacy = await t.app.db.get<any>('SELECT id, password_hash FROM users WHERE email = ?', 'newbie@example.com');
    const baAccount = await t.app.db.get<any>('SELECT password FROM account WHERE user_id = ? AND provider_id = ?', legacy.id, 'credential');
    expect(legacy.password_hash).toBe(baAccount.password);

    const oldLogin = await browser(t.base).post('/api/auth/login', { email: 'newbie@example.com', password: 'geheim123' });
    expect(oldLogin.status).toBe(401);
    const newLogin = await browser(t.base).post('/api/auth/login', { email: 'newbie@example.com', password: 'neues-passwort' });
    expect(newLogin.status).toBe(200);
  });

  it('lists organization memberships from the locations/sub-account mapping', async () => {
    await t.api.post('/api/users', { email: 'member@example.com', name: 'Member', password: 'geheim123', role: 'member', locations: [locId] });
    const b = browser(t.base);
    expect((await b.post('/api/auth/login', { email: 'member@example.com', password: 'geheim123' })).status).toBe(200);
    const orgs = await b.get('/api/auth/organization/list');
    expect(orgs.status).toBe(200);
    expect(orgs.data).toHaveLength(1);
    expect(orgs.data[0]).toMatchObject({ id: locId, name: 'Testfirma' });

    const admin = browser(t.base);
    expect((await admin.post('/api/auth/login', { email: 'chef@example.com', password: 'geheim123' })).status).toBe(200);
    const adminOrgs = await admin.get('/api/auth/organization/list');
    expect(adminOrgs.status).toBe(200);
    expect(adminOrgs.data.length).toBeGreaterThanOrEqual(1);
  });

  it('logs out through the GoHyperLevel endpoint and revokes both the Better Auth and legacy sessions', async () => {
    const admin = await t.app.db.get<any>('SELECT id FROM users WHERE email = ?', 'chef@example.com');
    const baBefore = (await t.app.db.all('SELECT id FROM "session" WHERE user_id = ?', admin.id)).length;
    const legacyBefore = (await t.app.db.all('SELECT token_hash FROM sessions WHERE user_id = ?', admin.id)).length;
    const b = browser(t.base);
    expect((await b.post('/api/auth/login', { email: 'chef@example.com', password: 'geheim123' })).status).toBe(200);
    expect((await t.app.db.all('SELECT id FROM "session" WHERE user_id = ?', admin.id)).length).toBe(baBefore + 1);
    expect((await t.app.db.all('SELECT token_hash FROM sessions WHERE user_id = ?', admin.id)).length).toBe(legacyBefore + 1);

    const baOnly = b.cookieHeader('pghl_ba.session_token');
    expect((await fetch(`${t.base}/api/me`, { headers: { cookie: baOnly } })).status).toBe(200);

    const out = await b.post('/api/auth/logout');
    expect(out.status).toBe(200);
    expect(b.jar.has('pghl_ba.session_token')).toBe(false);
    expect(b.jar.has('pghl_session')).toBe(false);
    expect((await t.app.db.all('SELECT id FROM "session" WHERE user_id = ?', admin.id)).length).toBe(baBefore);
    expect((await t.app.db.all('SELECT token_hash FROM sessions WHERE user_id = ?', admin.id)).length).toBe(legacyBefore);
    expect((await fetch(`${t.base}/api/me`, { headers: { cookie: baOnly } })).status).toBe(401);
  });

  it('keeps legacy API keys, CRM data and location permissions working alongside Better Auth sessions', async () => {
    const b = browser(t.base);
    expect((await b.post('/api/auth/login', { email: 'chef@example.com', password: 'geheim123' })).status).toBe(200);
    const baCookie = b.cookieHeader('pghl_ba.session_token');
    const headers = { cookie: baCookie, 'x-pghl': '1', 'x-location-id': locId };
    const created = await fetch(`${t.base}/api/contacts`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Ada Lovelace', email: 'ada@example.com' }) });
    expect(created.status).toBe(200);
    const list = await fetch(`${t.base}/api/contacts`, { headers });
    expect(list.status).toBe(200);
    const data = await list.json();
    const rows = Array.isArray(data) ? data : (data.contacts ?? data.items ?? []);
    expect(rows.some((c: any) => c.email === 'ada@example.com')).toBe(true);

    // Legacy API key creation still works and is not replaced by Better Auth.
    const key = await fetch(`${t.base}/api/api-keys`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Test key', location_id: locId }) });
    expect(key.status).toBe(200);
    const keyBody = await key.json();
    expect(keyBody.key).toMatch(/^pghl_/);
    const listKeys = await fetch(`${t.base}/api/api-keys`, { headers });
    expect(listKeys.status).toBe(200);
  });
});
