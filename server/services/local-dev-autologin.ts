/**
 * Local testing auto-login. Off unless LOCAL_DEV_AUTOLOGIN=true.
 * Refused when RAILWAY_ENVIRONMENT or VERCEL is set.
 * Reuses one PostgreSQL session marked user_agent = local-dev-autologin.
 */
import { SESSION_COOKIE, type App } from '../core/app.js';
import type { Ctx } from '../core/http.js';
import { now, sha256, token } from '../core/util.js';

const MARKER = 'local-dev-autologin';
const SESSION_DAYS = 30;

type Cached = { token: string; userId: string; expiresAt: string };
let cached: Cached | null = null;
let chain: Promise<void> = Promise.resolve();

function enabled(): boolean {
  if (process.env.LOCAL_DEV_AUTOLOGIN !== 'true') return false;
  if (process.env.RAILWAY_ENVIRONMENT) return false;
  if (process.env.VERCEL) return false;
  return true;
}

function forwardedHttps(ctx: Ctx): boolean {
  const raw = String(ctx.req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim().toLowerCase();
  return raw === 'https';
}

async function hasValidSession(app: App, sid: string | undefined): Promise<boolean> {
  if (!sid) return false;
  const row = await app.db.get(
    'SELECT s.token_hash FROM sessions s WHERE s.token_hash = ? AND s.expires_at > ?',
    sha256(sid),
    new Date().toISOString(),
  );
  return !!row;
}

async function resolveAdmin(app: App): Promise<{ id: string } | undefined> {
  const email = (process.env.LOCAL_DEV_AUTOLOGIN_EMAIL ?? '').trim().toLowerCase();
  if (email) {
    const byEmail = await app.db.get<{ id: string }>('SELECT id FROM users WHERE lower(email) = ?', email);
    if (byEmail?.id) return byEmail;
  }
  return app.db.get<{ id: string }>("SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1");
}

async function attach(app: App, ctx: Ctx): Promise<void> {
  if (!enabled()) return;
  if (ctx.path === '/api/auth/logout') return;
  if (await hasValidSession(app, ctx.cookies[SESSION_COOKIE])) return;

  const user = await resolveAdmin(app);
  if (!user?.id) return;

  const at = new Date().toISOString();
  if (cached && cached.userId === user.id && cached.expiresAt > at) {
    const live = await app.db.get('SELECT token_hash FROM sessions WHERE token_hash = ? AND expires_at > ?', sha256(cached.token), at);
    if (live) {
      ctx.cookies[SESSION_COOKIE] = cached.token;
      ctx.setCookie(SESSION_COOKIE, cached.token, { maxAge: SESSION_DAYS * 86400, secure: forwardedHttps(ctx) });
      return;
    }
  }

  await app.db.run('DELETE FROM sessions WHERE user_agent = ?', MARKER);
  const t = token(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await app.db.insert('sessions', {
    token_hash: sha256(t),
    user_id: user.id,
    created_at: now(),
    expires_at: expires,
    user_agent: MARKER,
    auth_method: 'password',
  });
  cached = { token: t, userId: user.id, expiresAt: expires };
  ctx.cookies[SESSION_COOKIE] = t;
  ctx.setCookie(SESSION_COOKIE, t, { maxAge: SESSION_DAYS * 86400, secure: forwardedHttps(ctx) });
}

export function ensureLocalDevAutoLogin(app: App, ctx: Ctx): Promise<void> {
  const run = chain.then(() => attach(app, ctx), () => attach(app, ctx));
  chain = run.then(() => undefined, () => undefined);
  return run;
}
