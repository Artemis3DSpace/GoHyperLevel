import { createHmac } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { safeFetch } from '../services/net.js';
import { join } from 'node:path';
import { SESSION_COOKIE, type App, type Module } from '../core/app.js';
import { createAuthenticationStore } from '../core/authentication.js';
import { parseRows } from '../core/db.js';
import { contentMatches, extFor } from '../core/files.js';
import { HttpError, bad, notFound, str, text, type Ctx } from '../core/http.js';
import { cleanPermissions, visibleLocations } from '../core/permissions.js';
import { isValidTz } from '../core/time.js';
import { hashPassword, hashPasswordAsync, id, needsRehash, now, sha256, token, verifyPasswordAsync } from '../core/util.js';
import { openIfSealed, sealSecret, sealSettings } from '../core/secrets.js';
import { snapshotInto } from './backups.js';
import { eraseLocations } from '../services/cloud-export.js';
import { forgetUser } from '../services/user-erase.js';
import { fe } from '../i18n/fusion-en.js';
import { betterAuthOf, clearBetterAuthCookie, revokeOtherSessionsForCurrent, type BetterAuthSessionCookie } from './better-auth.js';
import { accountLocked, checkPasswordPolicy as checkPassword, clearAccountFailures, clearLoginFailure, loginIpBlocked, recordAccountFailure, recordLoginFailure } from '../services/auth-guard.js';

const SESSION_DAYS = 30;

/** Settings fields whose values are secrets: never sent back to the browser. */
const SECRET_KEYS = ['pass', 'password', 'authToken', 'apiKey', 'secret', 'token', 'inbound_key'];

export function maskSettings(s: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(s ?? {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = maskSettings(v);
    else out[k] = SECRET_KEYS.includes(k) && v ? '••••••' : v;
  }
  return out;
}

/** Deep-merges a settings patch, keeping stored secrets the browser only saw masked. */
export function mergeSettings(cur: Record<string, any>, patch: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...(cur ?? {}) };
  for (const [k, v] of Object.entries(patch ?? {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = mergeSettings(cur?.[k] ?? {}, v);
    else if (v === '••••••') continue;
    else out[k] = v;
  }
  return out;
}

function userOut(u: any) {
  const perms = typeof u.permissions === 'string' ? JSON.parse(u.permissions) : (u.permissions ?? null);
  return { id: u.id, email: u.email, name: u.name, role: u.role, locations: JSON.parse(u.locations || '[]'), permissions: perms, created_at: u.created_at, totp_enabled: !!u.totp_enabled };
}

/** Signs the browser in; returns the session's token hash. Lifetime: login policy (app.services.sessionDays) or 30 days. */
export async function startSession(ctx: Ctx, app: App, userId: string, opts: { baSessionId?: string | null } = {}): Promise<string> {
  // A Better Auth identity whose e-mail is not verified never receives a session through any login method.
  // Migrated/legacy accounts without a Better Auth row keep working unchanged.
  const baIdentity = await app.db.get<{ email_verified: boolean }>('SELECT email_verified FROM "user" WHERE id = ?', userId);
  if (baIdentity && !baIdentity.email_verified) throw new HttpError(403, 'Your email address has not yet been confirmed');
  const ba = betterAuthOf(app);
  const baCookieHeader = String(ctx.req.headers.cookie ?? '');
  // A different sign-in method in the same browser replaces any Better Auth session cookie.
  if (ba?.hasSessionCookie(baCookieHeader)) {
    await ba.signOut(baCookieHeader);
    clearBetterAuthCookie(app, ctx);
  }
  // A session id the browser brought along (planted by someone else, or the previous user's) never survives a login.
  const old = ctx.cookies[SESSION_COOKIE];
  if (old) {
    const oldHash = sha256(old);
    const oldRow = await app.db.get<{ ba_session_id?: string | null }>('SELECT ba_session_id FROM sessions WHERE token_hash = ?', oldHash);
    if (oldRow?.ba_session_id) {
      // The previous browser login was a linked Better Auth + legacy pair: end both, not just the mirror.
      await app.db.run('DELETE FROM "session" WHERE id = ?', oldRow.ba_session_id);
      await app.db.run('DELETE FROM sessions WHERE ba_session_id = ?', oldRow.ba_session_id);
      if (!ba?.hasSessionCookie(baCookieHeader)) clearBetterAuthCookie(app, ctx);
    } else {
      await app.db.run('DELETE FROM sessions WHERE token_hash = ?', oldHash);
    }
  }
  const t = token(32);
  const days = Math.min(365, Math.max(1, Number(await app.services.sessionDays?.(userId)) || SESSION_DAYS));
  const expires = new Date(Date.now() + days * 864e5).toISOString();
  await app.db.insert('sessions', { token_hash: sha256(t), user_id: userId, created_at: now(), expires_at: expires, ba_session_id: opts.baSessionId ?? null });
  // Device info for "signed-in devices" (security module).
  await app.services.onSessionStart?.(sha256(t), ctx, userId);
  ctx.setCookie(SESSION_COOKIE, t, { maxAge: days * 86400 });
  return sha256(t);
}

/**
 * The team user a new API key is bound to (`user_id` in the body; empty = unbound, the whole sub-account).
 * The user needs access to the sub-account, and nobody hands out more than they have: only agency admins bind
 * keys to admins, a member only to people whose areas are within their own.
 */
export async function keyUserFor(app: App, ctx: Ctx, raw: unknown): Promise<string | null> {
  const userId = typeof raw === 'string' ? raw.trim() : '';
  if (!userId) return null;
  const me = ctx.user;
  if (!me || ctx.viaApiKey) throw new HttpError(403, 'Link keys to users only upon registration');
  const u = (await app.db.get('SELECT id, role, locations, permissions FROM users WHERE id = ?', userId));
  if (!u) throw bad('User not found');
  const locs: string[] = JSON.parse(u.locations || '[]');
  if (u.role !== 'admin' && !locs.includes(ctx.locationId!)) throw bad('This user does not have access to the sub-account');
  if (me.role !== 'admin' && u.id !== me.id) {
    if (u.role === 'admin') throw new HttpError(403, 'Only agency admins can link keys to admins');
    const theirs: string[] | null = u.permissions ? JSON.parse(u.permissions) : null;
    if (me.permissions && (!theirs || theirs.some((p) => !me.permissions!.includes(p)))) throw new HttpError(403, 'This user has sections that you don’t have yourself');
  }
  return u.id;
}

export async function createLocation(db: any, name: string, timezone = 'Europe/Berlin', extra: Record<string, any> = {}) {
  const loc = {
    id: id(),
    name,
    timezone,
    email: extra.email ?? '',
    phone: extra.phone ?? '',
    address: extra.address ?? '',
    website: extra.website ?? '',
    settings: extra.settings ?? { email: { provider: 'log' }, sms: { provider: 'log' } },
    created_at: now(),
  };
  await db.insert('locations', loc);
  // Every sub-account starts with the default sales pipeline (English for Artemis Fusion).
  const pipeName = fe('Vertrieb', 'Sales');
  const stageNames = fe(
    ['Neuer Lead', 'Kontaktiert', 'Appointment booked', 'Offer', 'Gewonnen'],
    ['New lead', 'Contacted', 'Appointment booked', 'Proposal', 'Won'],
  );
  await db.insert('pipelines', {
    id: id(),
    location_id: loc.id,
    name: pipeName,
    stages: stageNames.map((n) => ({ id: id(8), name: n })),
    created_at: now(),
  });
  return loc;
}

export const coreModule: Module = {
  name: 'core',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE locations (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, timezone TEXT NOT NULL DEFAULT 'Europe/Berlin',
        email TEXT, phone TEXT, address TEXT, website TEXT, logo_url TEXT,
        settings TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
      );
      CREATE TABLE users (
        id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'member', locations TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL
      );
      CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL, expires_at TEXT NOT NULL
      );
      CREATE TABLE api_keys (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        name TEXT NOT NULL, key_hash TEXT NOT NULL UNIQUE, prefix TEXT NOT NULL,
        created_at TEXT NOT NULL, last_used_at TEXT
      );
      CREATE TABLE webhooks (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        url TEXT NOT NULL, events TEXT NOT NULL DEFAULT '["*"]', secret TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1, last_status TEXT, created_at TEXT NOT NULL
      );
      CREATE TABLE uploads (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL, name TEXT NOT NULL, file TEXT NOT NULL,
        mime TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL
      );
      `,
    ],
    ['002-user-permissions', `ALTER TABLE users ADD COLUMN permissions TEXT;`],
    // Optional team user behind a key (one per AI agent): the key gets that user's areas instead of the whole sub-account.
    ['003-api-key-user', `ALTER TABLE api_keys ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE;`],
    // Tasks & projects became their own area: whoever had contacts keeps them.
    [
      '004-tasks-area',
      `UPDATE users SET permissions = json_insert(permissions, '$[#]', 'tasks')
       WHERE permissions IS NOT NULL AND json_valid(permissions) = 1
         AND EXISTS (SELECT 1 FROM json_each(users.permissions) WHERE value = 'contacts')
         AND NOT EXISTS (SELECT 1 FROM json_each(users.permissions) WHERE value = 'tasks');`,
    ],
    // Read-only keys (scope "read"): only GET and read-only MCP tools, e.g. an agent that may look into a mailbox but never send.
    ['005-api-key-scope', `ALTER TABLE api_keys ADD COLUMN scope TEXT NOT NULL DEFAULT 'write';`],
  ],
  register(app) {
    const { db, router } = app;
    const uploadDir = join(app.config.dataDir, 'uploads');

    // --- auth ---------------------------------------------------------------
    router.get('/api/auth/status', 'public', async () => ({
      needsSetup: !(await db.get('SELECT id FROM users LIMIT 1')),
    }));

    router.post('/api/auth/setup', 'public', async (ctx) => {
      if ((await db.get('SELECT id FROM users LIMIT 1'))) throw new HttpError(409, 'Schon eingerichtet');
      const email = str(ctx.body.email, 'Email', { required: true }).toLowerCase();
      const password = checkPassword(ctx.body.password, 'Passwort');
      const user = { id: id(), email, name: str(ctx.body.name, 'Name') || email, password_hash: hashPassword(password), role: 'admin', locations: [], created_at: now() };
      await db.insert('users', user);
      await createLocation(db, str(ctx.body.locationName, 'Company') || 'My company', str(ctx.body.timezone, 'Zeitzone') || 'Europe/Berlin');
      const ba = betterAuthOf(app);
      if (ba) {
        await ba.syncLegacyUser(user);
        await ba.syncOrganizations();
      }
      await startSession(ctx, app, user.id);
      return { user: userOut({ ...user, locations: '[]' }) };
    });

    router.post('/api/auth/login', 'public', async (ctx) => {
      if (loginIpBlocked(ctx.ip)) throw new HttpError(429, 'Too many attempts – please wait a moment');
      const email = str(ctx.body.email, 'Email', { required: true, max: 320 }).toLowerCase();
      // Login policy (login-policy module): password sign-in off here, or SSO enforced for the domain.
      const refused = (await app.services.passwordRefused?.(ctx, email));
      if (refused) throw new HttpError(403, refused);
      if (accountLocked(email)) {
        await app.services.audit?.({ ctx, action: 'login.locked', summary: email });
        throw new HttpError(429, 'Too many failed attempts for this account – please try again in 15 minutes');
      }
      const failed = async (what: string, userId?: string) => {
        recordLoginFailure(ctx.ip, email);
        await app.services.audit?.({ ctx, action: what, summary: email, userId });
      };
      const u = (await db.get('SELECT * FROM users WHERE email = ?', email));
      // Unknown e-mails cost the same scrypt run, so response times don't reveal which accounts exist.
      const password = String(ctx.body.password ?? '').slice(0, 1024);
      if (!(await verifyPasswordAsync(password, u?.password_hash)) || !u) {
        await failed('login.failed', u?.id);
        throw new HttpError(401, 'Incorrect email address or password');
      }
      // A Better Auth account that has not verified its e-mail must not enter through the legacy route either.
      const baIdentity = await db.get<{ email_verified: boolean }>('SELECT email_verified FROM "user" WHERE id = ?', u.id);
      if (baIdentity && !baIdentity.email_verified) {
        await app.services.audit?.({ ctx, action: 'login.unverified', summary: email, userId: u.id });
        throw new HttpError(403, 'Your email address has not yet been confirmed');
      }
      // Optional second factor (twofactor module): ask for the code before starting a session.
      const second = (await app.services.secondFactor?.(u, ctx.body.code, ctx)) ?? 'ok';
      // Which second factors the user has (code, passkey) – passkeys module adds a WebAuthn challenge.
      if (second === 'needed') return { needs_code: true, ...((await app.services.secondFactorOptions?.(u, ctx)) ?? {}) };
      if (second === 'invalid') {
        // Wrong codes count against the account too: guessing 6 digits from many IPs must not work.
        await failed('login.2fa_failed', u.id);
        throw new HttpError(401, 'Code falsch');
      }
      if (needsRehash(u.password_hash)) {
        const rehashed = await hashPasswordAsync(password);
        await db.run('UPDATE users SET password_hash = ? WHERE id = ?', rehashed, u.id);
        u.password_hash = rehashed;
      }
      // The password login itself is performed by Better Auth; the legacy session row stays as the mirror for
      // modules that still read sessions (device list, login policy) and as a fallback for non-BA clients.
      const ba = betterAuthOf(app);
      let baSessionCookie: BetterAuthSessionCookie | undefined;
      let baSessionId: string | null = null;
      if (ba) {
        await ba.syncLegacyUser(u);
        const headers = new Headers();
        const cookieHeader = String(ctx.req.headers.cookie ?? '');
        if (cookieHeader) headers.set('cookie', cookieHeader);
        if (ctx.req.headers['user-agent']) headers.set('user-agent', String(ctx.req.headers['user-agent']));
        if (ctx.ip) headers.set('x-forwarded-for', ctx.ip);
        try {
          const result = await ba.signInEmail({ email: u.email, password, headers });
          if (result.response?.user?.id && String(result.response.user.id) !== String(u.id)) {
            if (result.sessionId) await db.run('DELETE FROM "session" WHERE id = ?', result.sessionId);
            await failed('login.failed', u.id);
            throw new HttpError(403, 'Registration not permitted');
          }
          baSessionCookie = ba.sessionCookieFromHeaders(result.headers);
          baSessionId = result.sessionId ?? null;
        } catch (e) {
          const err = e as { status?: string; statusCode?: number };
          if (err?.status === 'UNAUTHORIZED' || err?.statusCode === 401) {
            await failed('login.failed', u.id);
            throw new HttpError(401, 'Incorrect email address or password');
          }
          if (err?.status === 'FORBIDDEN' || err?.statusCode === 403) throw new HttpError(403, 'Your email address has not yet been confirmed');
          if (err?.status === 'TOO_MANY_REQUESTS' || err?.statusCode === 429) throw new HttpError(429, 'Too many attempts – please wait a moment');
          throw e;
        }
      }
      await startSession(ctx, app, u.id, { baSessionId });
      if (baSessionCookie) ctx.setCookie(baSessionCookie.name, baSessionCookie.value, { maxAge: baSessionCookie.maxAge });
      clearLoginFailure(ctx.ip, email);
      await app.services.audit?.({ ctx, action: 'login', summary: u.email, userId: u.id, actor: u.name });
      return { user: userOut(u) };
    });

    router.post('/api/auth/logout', 'user', async (ctx) => {
      const ba = betterAuthOf(app);
      if (ba) {
        // Revokes the Better Auth session, its linked legacy mirror row(s) and any legacy cookie session.
        await ba.signOut(String(ctx.req.headers.cookie ?? ''));
        clearBetterAuthCookie(app, ctx);
      }
      const sid = ctx.cookies[SESSION_COOKIE];
      if (sid) await createAuthenticationStore(db).revokeSession(sha256(sid));
      ctx.setCookie(SESSION_COOKIE, '', { maxAge: 0 });
      return { ok: true };
    });

    const meHandler = async (ctx: Ctx) => {
      const u = ctx.user!;
      const locs =
        u.role === 'admin'
          ? (await db.all('SELECT id, name, timezone FROM locations ORDER BY name'))
          : (await db.all(`SELECT id, name, timezone FROM locations WHERE id IN (SELECT value FROM json_each(?)) ORDER BY name`, JSON.stringify(u.locations)));
      // Modules add fields of their own to the user (app.services.meFields, e.g. the UI language of modules/language.ts).
      const extra: Record<string, unknown> = {};
      for (const fn of (app.services.meFields ?? []) as ((user: typeof u) => Record<string, unknown> | Promise<Record<string, unknown>>)[]) Object.assign(extra, (await fn(u)) ?? {});
      return { user: { ...extra, ...u }, locations: (await visibleLocations(app, u, locs)) };
    };
    router.get('/api/me', 'user', meHandler);
    router.get('/api/auth/me', 'user', meHandler);

    router.post('/api/me/password', 'user', async (ctx) => {
      const u = (await db.get('SELECT * FROM users WHERE id = ?', ctx.user!.id))!;
      // A stolen session must not be able to guess the current password at full speed.
      const lockKey = `pw:${u.id}`;
      if (accountLocked(lockKey)) throw new HttpError(429, 'Too many failed attempts – please try again in 15 minutes');
      if (!(await verifyPasswordAsync(String(ctx.body.current ?? '').slice(0, 1024), u.password_hash))) {
        recordAccountFailure(lockKey);
        throw bad('Aktuelles Passwort falsch');
      }
      clearAccountFailures(lockKey);
      const next = checkPassword(ctx.body.next, 'Neues Passwort');
      const nextHash = await hashPasswordAsync(next);
      await db.run('UPDATE users SET password_hash = ? WHERE id = ?', nextHash, u.id);
      await app.services.audit?.({ ctx, action: 'me.password.change', summary: u.email });
      // Other devices must sign in again with the new password; the current login stays.
      const ba = betterAuthOf(app);
      if (ba) await ba.syncLegacyUser({ ...u, password_hash: nextHash });
      await revokeOtherSessionsForCurrent(app, ctx, u.id);
      return { ok: true };
    });

    // --- users (agency level) ----------------------------------------------
    router.get('/api/users', 'admin', async () => (await db.all('SELECT * FROM users ORDER BY created_at')).map(userOut));
    router.post('/api/users', 'admin', async (ctx) => {
      const email = str(ctx.body.email, 'Email', { required: true }).toLowerCase();
      if ((await db.get('SELECT id FROM users WHERE email = ?', email))) throw bad('Email address already in use');
      const password = checkPassword(ctx.body.password, 'Passwort');
      const u = {
        id: id(),
        email,
        name: str(ctx.body.name, 'Name') || email,
        password_hash: await hashPasswordAsync(password),
        role: ctx.body.role === 'admin' ? 'admin' : 'member',
        locations: Array.isArray(ctx.body.locations) ? ctx.body.locations.map(String) : [],
        permissions: cleanPermissions(ctx.body.permissions),
        created_at: now(),
      };
      await db.insert('users', u);
      await betterAuthOf(app)?.syncLegacyUser(u);
      return userOut({ ...u, locations: JSON.stringify(u.locations) });
    });
    router.patch('/api/users/:id', 'admin', async (ctx) => {
      const patch: Record<string, any> = {};
      if (ctx.body.name !== undefined) patch.name = str(ctx.body.name, 'Name');
      if (ctx.body.role !== undefined) patch.role = ctx.body.role === 'admin' ? 'admin' : 'member';
      if (Array.isArray(ctx.body.locations)) patch.locations = ctx.body.locations.map(String);
      // null (or omitted list) = access to every area.
      if (ctx.body.permissions !== undefined) patch.permissions = cleanPermissions(ctx.body.permissions);
      if (ctx.body.password) patch.password_hash = await hashPasswordAsync(checkPassword(ctx.body.password, 'Passwort'));
      if (ctx.params.id === ctx.user!.id && patch.role === 'member') throw bad('You cannot remove the admin role from yourself');
      if (patch.permissions === null) {
        await db.run('UPDATE users SET permissions = NULL WHERE id = ?', ctx.params.id);
        delete patch.permissions;
      }
      if (!(await db.update('users', ctx.params.id, patch))) throw notFound();
      const updated = (await db.get('SELECT * FROM users WHERE id = ?', ctx.params.id))!;
      const ba = betterAuthOf(app);
      if (ba) {
        await ba.syncLegacyUser(updated);
        if (patch.role !== undefined || patch.locations !== undefined) await ba.syncOrganizations();
      }
      // A password set by the admin (lost or leaked password) signs the person out everywhere else.
      if (patch.password_hash) {
        const ba = betterAuthOf(app);
        if (ctx.params.id === ctx.user!.id) {
          await revokeOtherSessionsForCurrent(app, ctx, ctx.params.id);
        } else if (ba) {
          await ba.revokeUserSessions(ctx.params.id);
        } else {
          await db.run('DELETE FROM sessions WHERE user_id = ?', ctx.params.id);
        }
      }
      return userOut(updated);
    });
    router.delete('/api/users/:id', 'admin', async (ctx) => {
      if (ctx.params.id === ctx.user!.id) throw bad('You cannot delete yourself');
      // The login and what is private to it (AI chats, own credentials, private views …); the team's records keep the name.
      await db.tx(async () => {
        if ((await db.run('DELETE FROM users WHERE id = ?', ctx.params.id)).changes) await forgetUser(app, ctx.params.id);
      });
      const ba = betterAuthOf(app);
      if (ba) {
        await ba.deleteUser(ctx.params.id);
        await ba.syncOrganizations();
      }
      return { ok: true };
    });

    // --- locations (sub-accounts) -------------------------------------------
    router.get('/api/locations', 'admin', async (ctx) => (await visibleLocations(app, ctx.user, parseRows((await db.all('SELECT * FROM locations ORDER BY name')), ['settings']))).map((l) => ({ ...l, settings: maskSettings(l.settings) })));
    router.post('/api/locations', 'admin', (ctx) => {
      const tz = str(ctx.body.timezone, 'Zeitzone') || 'Europe/Berlin';
      if (!isValidTz(tz)) throw bad('Unbekannte Zeitzone');
      return createLocation(db, str(ctx.body.name, 'Name', { required: true, max: 120 }), tz, ctx.body);
    });
    router.delete('/api/locations/:id', 'admin', async (ctx) => {
      if ((await db.get<{ n: number }>('SELECT COUNT(*) n FROM locations'))!.n <= 1) throw bad('The last sub-account cannot be deleted');
      if (!/^[A-Za-z0-9_-]+$/.test(ctx.params.id)) throw notFound();
      // Everything of the sub-account goes – also rows without a foreign key (web hook payloads, tracked links …) and the people's
      // files (form uploads, HR documents, certificates, imports, recordings …). The media library stays (pages of other
      // sub-accounts may show its pictures), and so does the audit log (the agency's own record).
      return { ok: true, ...(await eraseLocations(app, [ctx.params.id], { keep: ['uploads', 'audit_log', 'docs'] })) };
    });

    /** The current sub-account's profile and settings (providers, branding, review link). */
    router.get('/api/location', 'location', async (ctx) => {
      const l = (await app.location(ctx.locationId))!;
      return { ...l, settings: maskSettings(l.settings) };
    });
    router.patch('/api/location', 'location', async (ctx) => {
      const cur = (await app.location(ctx.locationId))!;
      const patch: Record<string, any> = {};
      for (const k of ['name', 'email', 'phone', 'address', 'website', 'logo_url']) if (ctx.body[k] !== undefined) patch[k] = str(ctx.body[k], k, { max: 500 });
      if (ctx.body.timezone !== undefined) {
        if (!isValidTz(ctx.body.timezone)) throw bad('Unbekannte Zeitzone');
        patch.timezone = ctx.body.timezone;
      }
      if (ctx.body.settings) {
        // The client's branding (incl. its login domain) is set by the agency only.
        const { branding: _b, ...rest } = ctx.body.settings;
        patch.settings = sealSettings(app, mergeSettings(cur.settings, rest)).value;
      }
      await db.update('locations', ctx.locationId, patch);
      const l = (await app.location(ctx.locationId))!;
      return { ...l, settings: maskSettings(l.settings) };
    });

    // --- API keys -----------------------------------------------------------
    router.get('/api/api-keys', 'location', async (ctx) =>
      (await db.all(
        `SELECT k.id, k.name, k.prefix, k.scope, k.created_at, k.last_used_at, k.user_id, u.name AS user_name FROM api_keys k LEFT JOIN users u ON u.id = k.user_id
         WHERE k.location_id = ? ORDER BY k.created_at DESC`,
        ctx.locationId,
      )),
    );
    router.post('/api/api-keys', 'location', async (ctx) => {
      if (ctx.viaApiKey) throw new HttpError(403, 'API keys cannot create keys');
      const userId = await keyUserFor(app, ctx, ctx.body.user_id);
      const key = `pghl_${token(24)}`;
      const row = { id: id(), location_id: ctx.locationId, name: str(ctx.body.name, 'Name') || 'API', key_hash: sha256(key), prefix: key.slice(0, 10), user_id: userId, scope: ctx.body.scope === 'read' ? 'read' : 'write', created_at: now() };
      await db.insert('api_keys', row);
      return { id: row.id, name: row.name, user_id: userId, scope: row.scope, key };
    });
    router.delete('/api/api-keys/:id', 'location', async (ctx) => {
      await db.run('DELETE FROM api_keys WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId);
      return { ok: true };
    });

    // --- outbound webhooks --------------------------------------------------
    // Signing secrets are stored sealed; the owner sees them to verify deliveries.
    router.get('/api/webhooks', 'location', async (ctx) => parseRows((await db.all('SELECT * FROM webhooks WHERE location_id = ?', ctx.locationId)), ['events']).map((h) => ({ ...h, secret: openIfSealed(app, h.secret) })));
    router.post('/api/webhooks', 'location', async (ctx) => {
      const url = str(ctx.body.url, 'URL', { required: true, max: 2000 });
      if (!/^https?:\/\//.test(url)) throw bad('The URL must begin with http(s)://');
      const secret = token(18);
      const row = { id: id(), location_id: ctx.locationId, url, events: Array.isArray(ctx.body.events) && ctx.body.events.length ? ctx.body.events.map(String).slice(0, 100) : ['*'], secret: sealSecret(app, secret), active: 1, created_at: now() };
      await db.insert('webhooks', row);
      return { ...row, secret };
    });
    router.delete('/api/webhooks/:id', 'location', async (ctx) => {
      await db.run('DELETE FROM webhooks WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId);
      return { ok: true };
    });

    app.events.on('*', async (e) => {
      const hooks = parseRows((await db.all('SELECT * FROM webhooks WHERE location_id = ? AND active = 1', e.locationId)), ['events']);
      for (const h of hooks) {
        if (!h.events.includes('*') && !h.events.includes(e.type)) continue;
        const body = JSON.stringify({ type: e.type, locationId: e.locationId, at: e.at, data: e.data });
        const secret = openIfSealed(app, h.secret);
        try {
          const r = await safeFetch(h.url, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-pghl-signature': sha256(secret + body), 'x-pghl-signature-256': `sha256=${createHmac('sha256', secret).update(body, 'utf8').digest('hex')}` },
            body,
            timeoutMs: 10_000,
          });
          await db.run('UPDATE webhooks SET last_status = ? WHERE id = ?', `${r.status} ${e.type}`, h.id);
        } catch (err) {
          await db.run('UPDATE webhooks SET last_status = ? WHERE id = ?', `Fehler: ${(err as Error).message}`, h.id);
        }
      }
    });

    // --- uploads (images for funnels, logos) --------------------------------
    router.post('/api/uploads', 'location', async (ctx) => {
      const name = str(ctx.body.name, 'Dateiname', { required: true, max: 200 });
      const m = String(ctx.body.data ?? '').match(/^data:([\w/+.-]+);base64,(.+)$/);
      if (!m) throw bad('Expect a data:-URL');
      const mime = m[1];
      // No SVG: served from our own origin it could carry script.
      if (!/^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(mime)) throw bad('PNG, JPG, GIF, WebP or PDF only');
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 8 * 1024 * 1024) throw bad('File larger than 8 MB');
      // The bytes must match the claimed type (no HTML or scripts disguised as images).
      if (!contentMatches(mime, buf)) throw bad('The file contents do not match the file type');
      mkdirSync(uploadDir, { recursive: true });
      // The stored name's extension comes from the checked type, never from the client's file name.
      const file = `${id(20)}${extFor(mime)}`;
      writeFileSync(join(uploadDir, file), buf);
      const row = { id: id(), location_id: ctx.locationId, name, file, mime, size: buf.length, created_at: now() };
      await db.insert('uploads', row);
      return { ...row, url: `${app.baseUrl()}/uploads/${file}` };
    });
    router.get('/api/uploads', 'location', async (ctx) =>
      (await db.all('SELECT * FROM uploads WHERE location_id = ? ORDER BY created_at DESC', ctx.locationId)).map((u) => ({ ...u, url: `${app.baseUrl()}/uploads/${u.file}` })),
    );
    router.get('/uploads/:file', 'public', async (ctx) => {
      const row = (await db.get('SELECT * FROM uploads WHERE file = ?', ctx.params.file));
      const path = row && join(uploadDir, row.file);
      if (!row || !path || !existsSync(path)) throw notFound();
      return { __raw: true, status: 200, headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'" }, body: readFileSync(path) };
    });

    /** A consistent snapshot of the whole database, to download as a backup. */
    router.get('/api/admin/backup', 'admin', async () => {
      const file = join(app.config.dataDir, `backup-${Date.now()}-${id(6)}.sql`);
      await snapshotInto(app, file);
      const body = createReadStream(file);
      body.once('close', () => rmSync(file, { force: true }));
      return {
        __raw: true,
        status: 200,
        headers: { 'content-type': 'application/sql; charset=utf-8', 'content-disposition': `attachment; filename="pghl-backup-${new Date().toISOString().slice(0, 10)}.sql"`, 'content-length': String(statSync(file).size) },
        body,
      };
    });

    router.get('/healthz', 'public', () => text('ok'));
  },
};
