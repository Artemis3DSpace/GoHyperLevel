/**
 * Artemis Fusion local-evaluation helper (not for Railway/production).
 * When PGHL_LOCAL_GUEST_ACCESS=1 and the process is loopback-only, plant a
 * session for the seeded demo admin without changing production auth.
 */
import { SESSION_COOKIE, type App } from '../core/app.js';
import type { Ctx } from '../core/http.js';
import { now, sha256, token } from '../core/util.js';

export const LOCAL_GUEST_EMAIL = 'demo@example.com';
const SESSION_DAYS = 30;

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);
const LOOPBACK_IPS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function baseHost(app: App): string {
  try {
    return new URL(app.config.baseUrl).hostname.toLowerCase();
  } catch {
    return '';
  }
}

/** True only for explicit local guest mode on a loopback-bound, non-cloud instance. */
export function localGuestOk(app: App, ctx: Ctx): boolean {
  if (!app.config.localGuestAccess) return false;
  if (app.config.cloudMode) return false;
  if (app.config.behindProxy) return false;
  const listen = (app.config.host || '').toLowerCase();
  // Refuse wildcard binds: guest mode is loopback-only.
  if (!['127.0.0.1', 'localhost', '::1'].includes(listen)) return false;
  const pub = baseHost(app);
  if (!['localhost', '127.0.0.1', '::1'].includes(pub)) return false;
  const reqHost = String(ctx.req.headers.host ?? '')
    .split(':')[0]
    .toLowerCase();
  if (reqHost && !LOOPBACK_HOSTS.has(reqHost)) return false;
  const ip = (ctx.ip || '').toLowerCase();
  if (!LOOPBACK_IPS.has(ip)) return false;
  return true;
}

/** Establish a demo admin session for this request when guest mode applies and none exists. */
export async function ensureLocalGuestSession(app: App, ctx: Ctx): Promise<void> {
  if (!localGuestOk(app, ctx)) return;
  const sid = ctx.cookies[SESSION_COOKIE];
  if (sid) {
    const existing = await app.db.get(
      `SELECT u.id FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`,
      sha256(sid),
      new Date().toISOString(),
    );
    if (existing) return;
  }
  const u = await app.db.get('SELECT id FROM users WHERE email = ?', LOCAL_GUEST_EMAIL);
  if (!u) return;
  const old = ctx.cookies[SESSION_COOKIE];
  if (old) await app.db.run('DELETE FROM sessions WHERE token_hash = ?', sha256(old));
  const t = token(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await app.db.insert('sessions', { token_hash: sha256(t), user_id: u.id, created_at: now(), expires_at: expires });
  await app.services.onSessionStart?.(sha256(t), ctx, u.id);
  ctx.cookies[SESSION_COOKIE] = t;
  ctx.setCookie(SESSION_COOKIE, t, { maxAge: SESSION_DAYS * 86400 });
}
