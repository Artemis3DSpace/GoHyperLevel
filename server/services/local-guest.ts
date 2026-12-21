/**
 * Artemis Fusion local-evaluation helper (not for Railway/production).
 * When PGHL_LOCAL_GUEST_ACCESS=1 and the process is loopback-only, plant a
 * session for one of the configured local personas without changing production auth.
 *
 * Personas come from PGHL_LOCAL_GUEST_EMAILS (comma-separated, default demo@example.com).
 * Pick one for the current browser with ?pghl_as=<alias-or-email> (e.g. ?pghl_as=admin);
 * the choice is remembered in a cookie so every later URL stays signed in.
 */
import { SESSION_COOKIE, type App } from '../core/app.js';
import type { Ctx } from '../core/http.js';
import { now, sha256, token } from '../core/util.js';

export const LOCAL_GUEST_EMAIL = 'demo@example.com';
const SESSION_DAYS = 30;
const SELECT_COOKIE = 'pghl_guest_as';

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

/** Configured personas, normalised; always at least the historical demo address. */
function guestEmails(app: App): string[] {
  const list = (app.config.localGuestEmails ?? []).map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.length ? list : [LOCAL_GUEST_EMAIL];
}

/** Match a `?pghl_as=` value against the allowlist by full address or local-part alias. */
function matchSelector(app: App, raw: string | null | undefined): string | undefined {
  const value = (raw ?? '').trim().toLowerCase();
  if (!value) return undefined;
  const emails = guestEmails(app);
  return emails.find((e) => e === value) ?? emails.find((e) => e.split('@')[0] === value);
}

/** Establish a local persona session for this request when guest mode applies. */
export async function ensureLocalGuestSession(app: App, ctx: Ctx): Promise<void> {
  if (!localGuestOk(app, ctx)) return;
  const requested = matchSelector(app, ctx.query.get('pghl_as'));
  const remembered = matchSelector(app, ctx.cookies[SELECT_COOKIE]);
  const sid = ctx.cookies[SESSION_COOKIE];
  let currentUserId: string | undefined;
  if (sid) {
    const existing = await app.db.get(
      `SELECT u.id FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`,
      sha256(sid),
      new Date().toISOString(),
    );
    currentUserId = existing?.id as string | undefined;
    // A live session is kept unless this request explicitly asks to switch persona.
    if (currentUserId && !requested) return;
  }
  const email = requested ?? remembered ?? guestEmails(app)[0];
  const u = await app.db.get('SELECT id FROM users WHERE email = ?', email);
  if (!u) return;
  if (currentUserId === u.id) {
    if (requested) ctx.setCookie(SELECT_COOKIE, email, { maxAge: SESSION_DAYS * 86400 });
    return;
  }
  const old = ctx.cookies[SESSION_COOKIE];
  if (old) await app.db.run('DELETE FROM sessions WHERE token_hash = ?', sha256(old));
  const t = token(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await app.db.insert('sessions', { token_hash: sha256(t), user_id: u.id, created_at: now(), expires_at: expires });
  await app.services.onSessionStart?.(sha256(t), ctx, u.id);
  ctx.cookies[SESSION_COOKIE] = t;
  ctx.setCookie(SESSION_COOKIE, t, { maxAge: SESSION_DAYS * 86400 });
  ctx.setCookie(SELECT_COOKIE, email, { maxAge: SESSION_DAYS * 86400 });
}
