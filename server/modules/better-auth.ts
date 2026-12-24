import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { organization } from 'better-auth/plugins';
import { drizzle } from 'drizzle-orm/postgres-js';
import { SESSION_COOKIE, type App, type LocationRow, type Module } from '../core/app.js';
import type { Ctx } from '../core/http.js';
import type { ResolvedAuthSession } from '../core/authentication.js';
import { betterAuthSchema } from '../core/better-auth-schema.js';
import { escapeHtml } from '../core/template.js';
import { hashPasswordAsync, id, sha256, slugify, verifyPasswordAsync } from '../core/util.js';
import { deliverEmail, type OutMail } from '../services/messaging.js';
import { accountLocked, clearLoginFailure, loginIpBlocked, recordLoginFailure } from '../services/auth-guard.js';
import { hostMethods, signupAllowed } from '../services/login-policy.js';

export const BETTER_AUTH_BASE_PATH = '/api/auth';
export const BETTER_AUTH_COOKIE_PREFIX = 'pghl_ba';
const SESSION_DAYS = 30;
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60;
const BA_COOKIE_RE = /(?:^|;\s*)(?:__Secure-)?pghl_ba\.session_token=/;
const BA_SESSION_COOKIE_RE = /^(?:__Secure-)?pghl_ba\.session_token$/;

type LegacyUser = {
  id: string;
  email: string;
  name: string;
  role?: string;
  locations?: string | string[];
  permissions?: string | string[] | null;
  password_hash?: string;
  password_set?: number | boolean;
  totp_enabled?: number | boolean;
  created_at?: string;
};

type LegacyLocation = {
  id: string;
  name: string;
  timezone?: string;
  created_at?: string;
};

export type BetterAuthSessionCookie = { name: string; value: string; maxAge?: number };

export interface BetterAuthService {
  readonly auth: any;
  readonly basePath: string;
  handler(req: Request): Promise<Response>;
  resolveSession(cookieHeader: string): Promise<ResolvedAuthSession>;
  isSessionActive(userId: string, sessionId: string): Promise<boolean>;
  signInEmail(input: { email: string; password: string; headers: Headers }): Promise<{
    headers: Headers;
    response: { user?: { id: string }; token?: string };
    sessionId?: string;
  }>;
  signOut(cookieHeader: string): Promise<void>;
  hasSessionCookie(cookieHeader: string): boolean;
  revokeOtherSessionsForUser(userId: string, keep: { baSessionId?: string | null; legacyTokenHash?: string | null }): Promise<number>;
  revokeUserSessions(userId: string): Promise<number>;
  listBaSessions(userId: string): Promise<any[]>;
  sessionCookieFromHeaders(headers: Headers): BetterAuthSessionCookie | undefined;
  syncLegacyUser(user: any): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  syncOrganizations(): Promise<void>;
}

function toDate(value: unknown): Date {
  const parsed = value ? new Date(String(value)) : new Date();
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toIso(value: unknown): string {
  return toDate(value).toISOString();
}

function locationIds(user: LegacyUser): string[] {
  if (user.role === 'admin') return [];
  try {
    const parsed: unknown = typeof user.locations === 'string' ? JSON.parse(user.locations || '[]') : (user.locations ?? []);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function parseLegacyCookie(cookieHeader: string, name: string): string | undefined {
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}

async function senderLocation(app: App): Promise<LocationRow | undefined> {
  const first = await app.db.get<{ id: string }>('SELECT id FROM locations ORDER BY created_at LIMIT 1');
  return first ? app.location(first.id) : undefined;
}

async function sendAuthEmail(app: App, to: string, subject: string, intro: string, link: string): Promise<void> {
  const text = `${intro}\n\n${link}\n\nIf you did not request this, you can ignore this email.`;
  const htmlBody = `<!doctype html><html><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1f2937"><p>${escapeHtml(intro).replace(/\n/g, '<br>')}</p><p><a href="${escapeHtml(link)}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Continue</a></p><p>If you did not request this, you can ignore this email.</p></body></html>`;
  const loc = await senderLocation(app);
  const mail: OutMail = { to, subject, text, html: htmlBody };
  if (!loc) {
    // Never write reset/verification links, tokens or credentials to logs.
    console.warn('[better-auth] email delivery skipped: no sending location configured');
    return;
  }
  const mailer = (app.services.authMailer ?? deliverEmail) as (loc: LocationRow, mail: OutMail) => Promise<{ status?: string } | void>;
  try {
    const result = await mailer(loc, mail);
    if (result?.status === 'logged') console.warn('[better-auth] email delivery logged by mailer (content withheld)');
  } catch {
    console.error('[better-auth] email delivery failed');
  }
}

function sessionCookieFromSetCookieHeaders(headers: Headers): BetterAuthSessionCookie | undefined {
  const values = typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [headers.get('set-cookie') ?? ''];
  for (const entry of values) {
    if (!entry) continue;
    const [pair, ...attrs] = entry.split(';');
    const eq = pair.indexOf('=');
    if (eq < 0) continue;
    const name = pair.slice(0, eq).trim();
    if (!BA_SESSION_COOKIE_RE.test(name)) continue;
    const rawValue = pair.slice(eq + 1).trim();
    let value = rawValue;
    try {
      value = decodeURIComponent(rawValue);
    } catch {
      value = rawValue;
    }
    const ageAttr = attrs.map((s) => s.trim()).find((s) => /^max-age=/i.test(s));
    const maxAge = ageAttr ? Number(ageAttr.split('=')[1]) : undefined;
    return { name, value, maxAge: Number.isFinite(maxAge) ? maxAge : undefined };
  }
  return undefined;
}

function rawTokenFromSignedCookie(value: string): string | undefined {
  const raw = String(value ?? '').split('.')[0]?.trim();
  return raw || undefined;
}

/** Read (never trust unverified) the payload of a Better Auth JWT token, e.g. the email verification link. */
function jwtPayloadFromToken(token: string): any | undefined {
  const part = String(token ?? '').split('.')[1];
  if (!part) return undefined;
  try {
    const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
  } catch {
    return undefined;
  }
}

function jsonResponse(status: number, body: unknown, headers?: Headers): Response {
  const h = new Headers(headers);
  h.set('content-type', 'application/json');
  return new Response(JSON.stringify(body), { status, headers: h });
}

async function readJsonClone(req: Request): Promise<{ ok: true; body: any } | { ok: false }> {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') return { ok: true, body: {} };
  const text = await req.clone().text();
  if (!text) return { ok: true, body: {} };
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

function isSafeLocalRedirect(target: string, trustedOrigins: Set<string>): boolean {
  if (!target) return true;
  try {
    if (target.startsWith('/') && !target.startsWith('//') && !target.includes('\\')) return true;
    return trustedOrigins.has(new URL(target).origin);
  } catch {
    return false;
  }
}

export const betterAuthModule: Module = {
  name: 'better-auth',
  async register(app) {
    const { db } = app;
    const drizzleDb = drizzle(app.db.client as any, { schema: betterAuthSchema });
    const secureCookies = app.config.baseUrl.startsWith('https://');

    const trustedOriginSet = async (): Promise<Set<string>> => {
      const origins = new Set<string>();
      for (const candidate of [app.config.baseUrl, app.baseUrl()]) {
        try {
          origins.add(new URL(candidate).origin);
        } catch {
          /* ignore malformed configured URL */
        }
      }
      return origins;
    };

    /** Keep the signed session cookie's lifetime equal to the actual session row (login policy). */
    async function alignSessionCookieMaxAge(headers: Headers): Promise<void> {
      const values = typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [headers.get('set-cookie') ?? ''].filter(Boolean);
      if (!values.length) return;
      let changed = false;
      const out: string[] = [];
      for (const entry of values) {
        if (!entry) continue;
        const [pair] = entry.split(';');
        const eq = pair.indexOf('=');
        if (eq < 0) {
          out.push(entry);
          continue;
        }
        const name = pair.slice(0, eq).trim();
        const rawValue = pair.slice(eq + 1).trim();
        if (!BA_SESSION_COOKIE_RE.test(name) || !rawValue) {
          out.push(entry);
          continue;
        }
        let decoded = rawValue;
        try {
          decoded = decodeURIComponent(rawValue);
        } catch {
          /* keep raw */
        }
        const token = rawTokenFromSignedCookie(decoded);
        if (!token) {
          out.push(entry);
          continue;
        }
        const row = await db.get<{ expires_at: unknown }>('SELECT expires_at FROM "session" WHERE token = ?', token);
        if (!row) {
          out.push(entry);
          continue;
        }
        const maxAge = Math.max(0, Math.floor((toDate(row.expires_at).getTime() - Date.now()) / 1000));
        let rewritten = entry.replace(/;\s*Max-Age=\d+/i, `; Max-Age=${maxAge}`);
        if (!/;\s*Max-Age=/i.test(rewritten)) rewritten += `; Max-Age=${maxAge}`;
        rewritten = rewritten.replace(/;\s*Expires=[^;]+/i, '');
        if (rewritten !== entry) changed = true;
        out.push(rewritten);
      }
      if (!changed) return;
      headers.delete('set-cookie');
      for (const entry of out) headers.append('set-cookie', entry);
    }

    async function syncLegacyPasswordFromBetterAuth(baUserId: string): Promise<void> {
      const account = await db.get<{ password: string | null }>('SELECT password FROM account WHERE user_id = ? AND provider_id = ? ORDER BY created_at LIMIT 1', baUserId, 'credential');
      if (!account?.password) return;
      await db.run('UPDATE users SET password_hash = ? WHERE id = ?', account.password, baUserId);
    }

    async function syncLegacyUser(raw: any): Promise<void> {
      const user = raw as LegacyUser;
      if (!user?.id || !user.email) return;
      await db.tx(async () => {
        const createdAt = toIso(user.created_at);
        const updatedAt = new Date().toISOString();
        const displayName = user.name || user.email;
        const email = user.email.toLowerCase();
        const hash = user.password_hash || `!unset-${id(8)}`;
        const existing = await db.get<{ id: string; name: string; email: string }>('SELECT id, name, email FROM "user" WHERE id = ?', user.id);
        if (existing) {
          if (existing.name !== displayName || String(existing.email ?? '').toLowerCase() !== email) {
            await db.run('UPDATE "user" SET name = ?, email = ?, updated_at = ? WHERE id = ?', displayName, email, updatedAt, user.id);
          }
        } else {
          await db.run(
            'INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING',
            user.id,
            displayName,
            email,
            true,
            createdAt,
            updatedAt,
          );
        }
        const baUser = await db.get<{ id: string }>('SELECT id FROM "user" WHERE id = ? OR email = ? ORDER BY CASE WHEN id = ? THEN 0 ELSE 1 END LIMIT 1', user.id, user.email.toLowerCase(), user.id);
        if (!baUser) return;
        const account = await db.get<{ id: string; password: string | null }>('SELECT id, password FROM account WHERE user_id = ? AND provider_id = ? ORDER BY created_at LIMIT 1', baUser.id, 'credential');
        if (!account) {
          await db.run(
            'INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            id(16),
            baUser.id,
            'credential',
            baUser.id,
            hash,
            createdAt,
            updatedAt,
          );
        } else if (account.password !== hash) {
          await db.run('UPDATE account SET password = ?, updated_at = ? WHERE id = ?', hash, updatedAt, account.id);
        }
      });
    }

    async function syncOrganizations(): Promise<void> {
      await db.tx(async () => {
        // Serialize concurrent syncs (multiple app instances / simultaneous user or location edits).
        await db.all("SELECT pg_advisory_xact_lock(hashtext('pghl:better-auth:org-sync'))");
        const users = await db.all<LegacyUser>('SELECT id, email, name, role, locations, password_hash, created_at FROM users ORDER BY created_at');
        for (const user of users) await syncLegacyUser(user);
        const locations = await db.all<LegacyLocation>('SELECT id, name, timezone, created_at FROM locations ORDER BY created_at');
        const knownLocationIds = new Set<string>();
        for (const loc of locations) {
          knownLocationIds.add(loc.id);
          const createdAt = toIso(loc.created_at);
          const slug = `${slugify(loc.name || 'location')}-${loc.id.toLowerCase()}`.slice(0, 100);
          const metadata = JSON.stringify({ locationId: loc.id, timezone: loc.timezone ?? '' });
          const existing = await db.get<{ id: string }>('SELECT id FROM organization WHERE id = ?', loc.id);
          if (existing) {
            await db.run('UPDATE organization SET name = ?, slug = ?, metadata = ? WHERE id = ?', loc.name, slug, metadata, loc.id);
          } else {
            await db.run(
              'INSERT INTO organization (id, name, slug, created_at, metadata) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, slug = excluded.slug, metadata = excluded.metadata',
              loc.id,
              loc.name,
              slug,
              createdAt,
              metadata,
            );
          }
        }
        // Authoritative membership model: legacy users.role/locations only. Native org mutations are disabled.
        const desired = new Map<string, { orgId: string; userId: string; role: string; createdAt: string }>();
        for (const user of users) {
          const access = user.role === 'admin' ? [...knownLocationIds] : locationIds(user).filter((locId) => knownLocationIds.has(locId));
          for (const locId of access) {
            const memberId = `pghl_${sha256(`${user.id}:${locId}`).slice(0, 24)}`;
            desired.set(memberId, {
              orgId: locId,
              userId: user.id,
              role: user.role === 'admin' ? 'admin' : 'member',
              createdAt: toIso(user.created_at),
            });
          }
        }
        const existingMembers = await db.all<{ id: string }>('SELECT id FROM member');
        for (const row of existingMembers) {
          if (!desired.has(row.id)) await db.run('DELETE FROM member WHERE id = ?', row.id);
        }
        for (const [memberId, m] of desired) {
          await db.run(
            'INSERT INTO member (id, organization_id, user_id, role, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET organization_id = excluded.organization_id, user_id = excluded.user_id, role = excluded.role',
            memberId,
            m.orgId,
            m.userId,
            m.role,
            m.createdAt,
          );
        }
        const existingOrgs = await db.all<{ id: string }>('SELECT id FROM organization');
        for (const row of existingOrgs) {
          if (!knownLocationIds.has(row.id)) await db.run('DELETE FROM organization WHERE id = ?', row.id);
        }
      });
    }

    const auth = betterAuth({
      baseURL: app.config.baseUrl.replace(/\/$/, ''),
      basePath: BETTER_AUTH_BASE_PATH,
      secret: app.config.secret,
      trustedOrigins: async () => [...(await trustedOriginSet())],
      logger: {
        level: 'error',
        log: (level: string, message: string) => {
          if (level !== 'error') return;
          // Never log credentials, reset/verification links or tokens. Error messages are redacted
          // before they reach stdout/stderr.
          const safe = String(message ?? '')
            .replace(/https?:\/\/\S+/gi, '[url]')
            .replace(/[A-Za-z0-9_~.-]{24,}/g, '[redacted]')
            .slice(0, 240);
          console.error('[better-auth]', safe);
        },
      },
      database: drizzleAdapter(drizzleDb, { provider: 'pg', schema: betterAuthSchema }),
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 1024,
        requireEmailVerification: true,
        autoSignIn: false,
        revokeSessionsOnPasswordReset: true,
        password: {
          hash: (password: string) => hashPasswordAsync(password),
          verify: async ({ hash, password }: { hash: string; password: string }) => verifyPasswordAsync(password, hash),
        },
        sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
          await sendAuthEmail(app, user.email, 'Reset your password', 'Use the link below to reset your password. It is valid for one hour.', url);
        },
        onPasswordReset: async ({ user }: { user: { id: string } }) => {
          await syncLegacyPasswordFromBetterAuth(user.id);
          // Password reset ends every session in both stores.
          await db.run('DELETE FROM sessions WHERE user_id = ?', user.id);
          await db.run('DELETE FROM "session" WHERE user_id = ?', user.id);
        },
      },
      emailVerification: {
        sendVerificationEmail: async ({ user, url }: { user: { email: string }; url: string }) => {
          await sendAuthEmail(app, user.email, 'Verify your email address', 'Please confirm your email address to finish setting up your account.', url);
        },
        sendOnSignUp: true,
        autoSignInAfterVerification: false,
      },
      session: {
        expiresIn: SESSION_SECONDS,
        updateAge: 24 * 60 * 60,
        disableSessionRefresh: true,
        // Always check the session row so revoked/expired sessions cannot be trusted from a signed cookie.
        cookieCache: { enabled: false },
      },
      advanced: {
        cookiePrefix: BETTER_AUTH_COOKIE_PREFIX,
        useSecureCookies: secureCookies,
        defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
        database: { generateId: () => id(16) },
      },
      plugins: [
        organization({
          allowUserToCreateOrganization: false,
          creatorRole: 'owner',
        }),
      ],
      databaseHooks: {
        session: {
          create: {
            before: async (session: any) => {
              // Align the Better Auth session lifetime with the GoHyperLevel login policy (session_days).
              const days = Math.min(365, Math.max(1, Number(await app.services.sessionDays?.(session?.userId)) || SESSION_DAYS));
              return { data: { expiresAt: new Date(Date.now() + days * 864e5) } };
            },
          },
        },
        account: {
          create: {
            after: async (account: any) => {
              if (account?.providerId !== 'credential' || !account?.userId) return;
              const baUser = await db.get<{ id: string; email: string; name: string; created_at: Date | string }>('SELECT id, email, name, created_at FROM "user" WHERE id = ?', account.userId);
              if (!baUser) return;
              const existing = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', baUser.email.toLowerCase());
              if (existing) return;
              // Newly registered customers never receive location access by default.
              await db.run(
                'INSERT INTO users (id, email, name, password_hash, role, locations, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING',
                baUser.id,
                baUser.email.toLowerCase(),
                baUser.name || baUser.email,
                account.password || `!unset-${id(8)}`,
                'member',
                '[]',
                toIso(baUser.created_at),
              );
            },
          },
          update: {
            after: async (account: any) => {
              if (account?.providerId !== 'credential' || !account?.userId || !account?.password) return;
              await db.run('UPDATE users SET password_hash = ? WHERE id = ?', account.password, account.userId);
            },
          },
        },
      },
    });

    async function resolveSession(cookieHeader: string): Promise<ResolvedAuthSession> {
      if (!cookieHeader || !BA_COOKIE_RE.test(cookieHeader)) return { status: 'none' };
      try {
        const session: any = await auth.api.getSession({ headers: new Headers({ cookie: cookieHeader }) });
        const userId = session?.user?.id ? String(session.user.id) : '';
        const email = session?.user?.email ? String(session.user.email) : '';
        const sessionId = session?.session?.id ? String(session.session.id) : '';
        if (!userId || !email || !sessionId) return { status: 'invalid' };
        // Identity-matching rule: a Better Auth session is only usable for the legacy GoHyperLevel
        // user with the same id and e-mail. Deleted or reassigned accounts are treated as invalid.
        const legacy = await db.get<{ id: string; email: string }>('SELECT id, email FROM users WHERE id = ?', userId);
        if (!legacy || String(legacy.email ?? '').toLowerCase() !== email.toLowerCase()) return { status: 'invalid' };
        if (session.user.emailVerified !== true) return { status: 'unverified', id: userId, email };
        return { status: 'valid', id: userId, email, sessionId };
      } catch {
        return { status: 'invalid' };
      }
    }

    async function baSessionFromCookieHeader(cookieHeader: string): Promise<{ sessionId: string; userId: string } | undefined> {
      const names = [`${secureCookies ? '__Secure-' : ''}${BETTER_AUTH_COOKIE_PREFIX}.session_token`, `${BETTER_AUTH_COOKIE_PREFIX}.session_token`];
      let raw: string | undefined;
      for (const name of names) {
        raw = parseLegacyCookie(cookieHeader, name);
        if (raw) break;
      }
      if (!raw) return undefined;
      const token = rawTokenFromSignedCookie(raw);
      if (!token) return undefined;
      const row = await db.get<{ id: string; user_id: string }>('SELECT id, user_id FROM "session" WHERE token = ?', token);
      return row ? { sessionId: String(row.id), userId: String(row.user_id) } : undefined;
    }

    async function listBaSessions(userId: string): Promise<any[]> {
      const rows = await db.all<any>('SELECT id, created_at, expires_at, ip_address, user_agent FROM "session" WHERE user_id = ? ORDER BY created_at DESC', userId);
      return rows.filter((row) => toDate(row.expires_at).getTime() > Date.now());
    }

    async function revokeOtherSessionsForUser(
      userId: string,
      keep: { baSessionId?: string | null; legacyTokenHash?: string | null },
    ): Promise<number> {
      return db.tx(async () => {
        let baKeep = keep.baSessionId ?? null;
        if (baKeep) {
          const owned = await db.get<{ id: string }>('SELECT id FROM "session" WHERE id = ? AND user_id = ?', baKeep, userId);
          if (!owned) baKeep = null;
        }
        if (!baKeep && keep.legacyTokenHash) {
          const linked = await db.get<{ ba_session_id?: string | null }>(
            'SELECT ba_session_id FROM sessions WHERE token_hash = ? AND user_id = ?',
            keep.legacyTokenHash,
            userId,
          );
          baKeep = linked?.ba_session_id ? String(linked.ba_session_id) : null;
        }
        // Keep at most one legacy mirror row: the one linked to the surviving Better Auth session when
        // present, otherwise the browser's current legacy session. Every other device row is revoked.
        let legacyKeep = keep.legacyTokenHash ?? null;
        if (baKeep) {
          const linked = await db.get<{ token_hash: string }>(
            'SELECT token_hash FROM sessions WHERE user_id = ? AND ba_session_id = ? LIMIT 1',
            userId,
            baKeep,
          );
          if (linked?.token_hash) legacyKeep = String(linked.token_hash);
        }
        let count = 0;
        if (legacyKeep) count += (await db.run('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?', userId, legacyKeep)).changes;
        else count += (await db.run('DELETE FROM sessions WHERE user_id = ?', userId)).changes;
        if (baKeep) count += (await db.run('DELETE FROM "session" WHERE user_id = ? AND id != ?', userId, baKeep)).changes;
        else count += (await db.run('DELETE FROM "session" WHERE user_id = ?', userId)).changes;
        return count;
      });
    }

    async function revokeUserSessions(userId: string): Promise<number> {
      return db.tx(async () => {
        const legacy = (await db.run('DELETE FROM sessions WHERE user_id = ?', userId)).changes;
        const ba = (await db.run('DELETE FROM "session" WHERE user_id = ?', userId)).changes;
        return Number(legacy) + Number(ba);
      });
    }

    async function signOutSession(cookieHeader: string): Promise<void> {
      if (!cookieHeader) return;
      const known = await baSessionFromCookieHeader(cookieHeader);
      if (BA_COOKIE_RE.test(cookieHeader)) {
        try {
          await auth.api.signOut({ headers: new Headers({ cookie: cookieHeader }) });
        } catch {
          /* already signed out or malformed cookie */
        }
      }
      if (known) {
        await db.run('DELETE FROM "session" WHERE id = ?', known.sessionId);
        await db.run('DELETE FROM sessions WHERE ba_session_id = ?', known.sessionId);
      }
      // A legacy-only mirror cookie must still end the linked Better Auth session.
      const legacy = parseLegacyCookie(cookieHeader, SESSION_COOKIE);
      if (legacy) {
        const hash = sha256(legacy);
        const row = await db.get<{ ba_session_id?: string | null }>('SELECT ba_session_id FROM sessions WHERE token_hash = ?', hash);
        if (row?.ba_session_id) {
          await db.run('DELETE FROM "session" WHERE id = ?', row.ba_session_id);
          await db.run('DELETE FROM sessions WHERE ba_session_id = ?', row.ba_session_id);
        } else {
          await db.run('DELETE FROM sessions WHERE token_hash = ?', hash);
        }
      }
    }

    async function signInEmail(input: { email: string; password: string; headers: Headers }) {
      const result = (await auth.api.signInEmail({
        body: { email: input.email, password: input.password },
        headers: input.headers,
        returnHeaders: true,
      })) as { headers: Headers; response: { user?: { id: string }; token?: string } };
      await alignSessionCookieMaxAge(result.headers);
      const cookie = sessionCookieFromSetCookieHeaders(result.headers);
      const candidates = [rawTokenFromSignedCookie(cookie?.value ?? ''), String(result.response?.token ?? '')].filter(Boolean) as string[];
      let sessionId: string | undefined;
      for (const token of candidates) {
        const row = await db.get<{ id: string }>('SELECT id FROM "session" WHERE token = ?', token);
        if (row) {
          sessionId = String(row.id);
          break;
        }
      }
      return { headers: result.headers, response: result.response, sessionId };
    }

    const nativeHits = new Map<string, number[]>();
    function rateLimited(key: string, max: number, windowMs: number): boolean {
      const t = Date.now();
      const list = (nativeHits.get(key) ?? []).filter((x) => t - x < windowMs);
      list.push(t);
      nativeHits.set(key, list);
      if (nativeHits.size > 50_000) nativeHits.clear();
      return list.length > max;
    }

    function nativeCtx(req: Request, ip: string): Ctx {
      const host = req.headers.get('host') ?? '';
      return {
        req: { headers: { host } },
        ip,
        method: req.method,
        path: new URL(req.url).pathname,
        query: new URL(req.url).searchParams,
        cookies: {},
        locationId: '',
        viaApiKey: false,
      } as unknown as Ctx;
    }

    function requestIp(req: Request): string {
      return req.headers.get('x-pghl-resolved-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    }

    async function originRefusal(req: Request): Promise<Response | null> {
      const method = req.method.toUpperCase();
      if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null;
      const originHeader = req.headers.get('origin');
      let origin = originHeader ?? '';
      if (!origin) {
        const referer = req.headers.get('referer');
        if (referer) {
          try {
            origin = new URL(referer).origin;
          } catch {
            origin = '';
          }
        }
      }
      if (origin) {
        const allowed = await trustedOriginSet();
        if (!allowed.has(origin)) return jsonResponse(403, { error: 'Invalid Origin' });
        return null;
      }
      if (req.headers.get('x-pghl') === '1') return null;
      return jsonResponse(403, { error: 'Origin is missing' });
    }

    async function handleNativeSignIn(req: Request, body: any, ip: string): Promise<Response> {
      if (rateLimited(`ba:signin:${ip}`, 60, 60_000)) return jsonResponse(429, { error: 'Too many attempts – please wait a moment' });
      if (loginIpBlocked(ip)) return jsonResponse(429, { error: 'Too many attempts – please wait a moment' });
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body?.password === 'string' ? body.password : '';
      if (typeof body?.callbackURL === 'string' && body.callbackURL && !isSafeLocalRedirect(body.callbackURL, await trustedOriginSet())) {
        return jsonResponse(400, { error: 'Invalid redirection' });
      }
      if (!email || !password || password.length > 1024) {
        recordLoginFailure(ip, email || 'unknown');
        await app.services.audit?.({ action: 'login.failed', summary: email });
        return jsonResponse(401, { error: 'Incorrect email address or password' });
      }
      const refused = await app.services.passwordRefused?.(nativeCtx(req, ip), email);
      if (refused) {
        await app.services.audit?.({ action: 'login.refused', summary: `${email}: ${refused}` });
        return jsonResponse(403, { error: refused });
      }
      if (accountLocked(email)) {
        await app.services.audit?.({ action: 'login.locked', summary: email });
        return jsonResponse(429, { error: 'Too many failed attempts for this account – please try again in 15 minutes' });
      }
      const legacy = await db.get<LegacyUser>('SELECT * FROM users WHERE email = ?', email);
      const lp = app.services.loginPolicy as
        | { adminNeeds2fa?: (u: any) => Promise<boolean> }
        | undefined;
      if (!legacy) {
        // Uniform password hashing cost, never create a BA-only identity without a GoHyperLevel user row.
        await verifyPasswordAsync(password, undefined);
        recordLoginFailure(ip, email);
        await app.services.audit?.({ action: 'login.failed', summary: email });
        return jsonResponse(401, { error: 'Incorrect email address or password' });
      }
      const adminGate = !!(await lp?.adminNeeds2fa?.(legacy));
      const hasPasskey = !!(await app.services.passkeys?.count?.(legacy.id));
      // TOTP users and admins subject to the 2FA policy with a passkey need GoHyperLevel's second-factor
      // flow. An admin who still has to set up 2FA logs in here and is then restricted by the GoHL 2FA gate.
      const needsGoHL = !!legacy.totp_enabled || (adminGate && hasPasskey);
      if (needsGoHL) {
        const valid = await verifyPasswordAsync(password, legacy.password_hash);
        if (!valid) {
          recordLoginFailure(ip, email);
          await app.services.audit?.({ action: 'login.failed', summary: email, userId: legacy.id });
          return jsonResponse(401, { error: 'Incorrect email address or password' });
        }
        await app.services.audit?.({ action: 'login.refused', summary: `${email}: MFA erforderlich (Better Auth)`, userId: legacy.id, actor: legacy.name });
        return jsonResponse(403, {
          error: 'Two-factor authentication is required for this account – please log in via /api/auth/login',
        });
      }
      await syncLegacyUser(legacy);
      const headers = new Headers();
      if (req.headers.get('user-agent')) headers.set('user-agent', String(req.headers.get('user-agent')));
      if (ip && ip !== 'unknown') headers.set('x-forwarded-for', ip);
      const oldCookieHeader = req.headers.get('cookie') ?? '';
      const oldSession = await baSessionFromCookieHeader(oldCookieHeader);
      const oldLegacyToken = parseLegacyCookie(oldCookieHeader, 'pghl_session');
      try {
        const result = await signInEmail({ email, password, headers });
        if (result.response?.user?.id && String(result.response.user.id) !== String(legacy.id)) {
          if (result.sessionId) await db.run('DELETE FROM "session" WHERE id = ?', result.sessionId);
          await app.services.audit?.({ ctx: nativeCtx(req, ip), action: 'login.failed', summary: `${email}: Identity does not match`, userId: legacy.id });
          return jsonResponse(403, { error: 'Registration not permitted' });
        }
        const cookie = sessionCookieFromSetCookieHeaders(result.headers);
        const raw = rawTokenFromSignedCookie(cookie?.value ?? '');
        const newRow = raw ? await db.get<{ id: string }>('SELECT id FROM "session" WHERE token = ?', raw) : undefined;
        const newSessionId = result.sessionId ?? (newRow?.id ? String(newRow.id) : undefined);
        if (oldSession && newSessionId && oldSession.sessionId !== newSessionId) {
          await db.run('DELETE FROM sessions WHERE ba_session_id = ?', oldSession.sessionId);
          await db.run('DELETE FROM "session" WHERE id = ?', oldSession.sessionId);
        }
        if (oldLegacyToken) {
          // A stale GoHyperLevel cookie from a previous login must not survive a native account switch.
          await db.run('DELETE FROM sessions WHERE token_hash = ?', sha256(oldLegacyToken));
        }
        clearLoginFailure(ip, email);
        await app.services.audit?.({ action: 'login', summary: `${email} (better-auth)`, userId: legacy.id, actor: legacy.name });
        const outHeaders = new Headers(result.headers);
        outHeaders.append('set-cookie', `pghl_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureCookies ? '; Secure' : ''}`);
        return jsonResponse(200, result.response, outHeaders);
      } catch (e) {
        const err = e as any;
        const status = String(err?.status ?? '');
        const code = String(err?.body?.code ?? err?.code ?? '');
        if (status === 'UNAUTHORIZED' || err?.statusCode === 401) {
          recordLoginFailure(ip, email);
          await app.services.audit?.({ action: 'login.failed', summary: email, userId: legacy.id });
          return jsonResponse(401, { error: 'Incorrect email address or password' });
        }
        if ((status === 'FORBIDDEN' || err?.statusCode === 403) && (code.includes('EMAIL_NOT_VERIFIED') || /verify/i.test(String(err?.body?.message ?? err?.message ?? '')))) {
          return jsonResponse(403, { error: 'Your email address has not yet been confirmed' });
        }
        if (status === 'TOO_MANY_REQUESTS' || err?.statusCode === 429) return jsonResponse(429, { error: 'Too many attempts – please wait a moment' });
        if (status === 'FORBIDDEN' || err?.statusCode === 403) return jsonResponse(403, { error: String(err?.body?.message ?? 'Registration not permitted') });
        return jsonResponse(400, { error: String(err?.body?.message ?? 'Anmeldung fehlgeschlagen') });
      }
    }

    async function handleNativeSignUp(req: Request, body: any, ip: string): Promise<Response> {
      if (rateLimited(`ba:signup:${ip}`, 20, 60 * 60_000)) return jsonResponse(429, { error: 'Too many enquiries – please wait a moment' });
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return jsonResponse(400, { error: 'Invalid email address' });
      if (password.length < 8) return jsonResponse(400, { error: 'Passwort braucht mindestens 8 Zeichen' });
      if (password.length > 1024) return jsonResponse(400, { error: 'The password is too long' });
      if (typeof body?.callbackURL === 'string' && body.callbackURL && !isSafeLocalRedirect(body.callbackURL, await trustedOriginSet())) {
        return jsonResponse(400, { error: 'Invalid redirection' });
      }
      const lp = app.services.loginPolicy;
      if (!lp) return jsonResponse(403, { error: 'Registration is not available' });
      const policy = await lp.get();
      const host = await lp.hostInfo(nativeCtx(req, ip));
      if (!hostMethods(policy, host.locationId).password) {
        return jsonResponse(403, { error: 'Logging in with a password is disabled here' });
      }
      const refused = await app.services.passwordRefused?.(nativeCtx(req, ip), email);
      if (refused) {
        await app.services.audit?.({ action: 'user.signup_refused', summary: `${email}: ${refused}` });
        return jsonResponse(403, { error: refused });
      }
      const invite = await lp.inviteOf(email);
      if (!signupAllowed(policy, email, !!invite)) {
        await app.services.audit?.({ action: 'user.signup_refused', summary: email });
        return jsonResponse(403, { error: 'Registration is not permitted for this address' });
      }
      const legacyExisting = await db.get<LegacyUser>('SELECT * FROM users WHERE email = ?', email);
      if (legacyExisting) {
        const baExisting = await db.get('SELECT id FROM "user" WHERE email = ?', email);
        if (!baExisting) await syncLegacyUser(legacyExisting);
      }
      // Invite locations are applied only after the address has been verified (handleVerifyEmail).
      // The response is a synthetic no-session response (token: null): a new account has no app access yet.
      return auth.handler(req);
    }

    async function handleNativeSignOut(req: Request): Promise<Response> {
      const cookieHeader = req.headers.get('cookie') ?? '';
      const known = await baSessionFromCookieHeader(cookieHeader);
      const response = await auth.handler(req);
      if (known) await db.run('DELETE FROM sessions WHERE ba_session_id = ?', known.sessionId);
      const legacy = parseLegacyCookie(cookieHeader, 'pghl_session');
      if (legacy) {
        const hash = sha256(legacy);
        const row = await db.get<{ ba_session_id?: string | null }>('SELECT ba_session_id FROM sessions WHERE token_hash = ?', hash);
        if (row?.ba_session_id) {
          await db.run('DELETE FROM "session" WHERE id = ?', row.ba_session_id);
          await db.run('DELETE FROM sessions WHERE ba_session_id = ?', row.ba_session_id);
        } else {
          await db.run('DELETE FROM sessions WHERE token_hash = ?', hash);
        }
      }
      const headers = new Headers(response.headers);
      headers.append('set-cookie', `pghl_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureCookies ? '; Secure' : ''}`);
      return new Response(await response.text(), { status: response.status, statusText: response.statusText, headers });
    }

    async function handleResetRequest(req: Request, body: any, ip: string): Promise<Response> {
      if (rateLimited(`ba:reset:${ip}`, 10, 15 * 60_000)) return jsonResponse(429, { error: 'Too many enquiries – please wait a moment' });
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!email) return jsonResponse(400, { error: 'Invalid email address' });
      if (typeof body?.redirectTo === 'string' && body.redirectTo && !isSafeLocalRedirect(body.redirectTo, await trustedOriginSet())) {
        return jsonResponse(400, { error: 'Invalid redirection' });
      }
      const refused = await app.services.passwordRefused?.(nativeCtx(req, ip), email);
      if (refused) return jsonResponse(403, { error: refused });
      if (rateLimited(`ba:reset-email:${email}`, 5, 15 * 60_000)) return jsonResponse(429, { error: 'Too many enquiries – please wait a moment' });
      return auth.handler(req);
    }

    async function handleResetSubmit(req: Request, body: any, ip: string): Promise<Response> {
      if (rateLimited(`ba:reset-submit:${ip}`, 20, 15 * 60_000)) return jsonResponse(429, { error: 'Too many enquiries – please wait a moment' });
      const pw = typeof body?.newPassword === 'string' ? body.newPassword : '';
      if (pw.length < 8) return jsonResponse(400, { error: 'Passwort braucht mindestens 8 Zeichen' });
      if (pw.length > 1024) return jsonResponse(400, { error: 'The password is too long' });
      const token = String(body?.token ?? new URL(req.url).searchParams.get('token') ?? '');
      if (token) {
        const verification = await db.get<{ value: string }>('SELECT value FROM verification WHERE identifier = ? AND expires_at > ?', `reset-password:${token}`, new Date().toISOString());
        if (verification?.value) {
          const legacy = await db.get<{ email: string }>('SELECT email FROM users WHERE id = ?', verification.value);
          if (legacy?.email) {
            const refused = await app.services.passwordRefused?.(nativeCtx(req, ip), legacy.email.toLowerCase());
            if (refused) return jsonResponse(403, { error: refused });
            if (accountLocked(legacy.email.toLowerCase())) return jsonResponse(429, { error: 'Too many failed attempts for this account – please try again in 15 minutes' });
          }
        }
      }
      const policy = app.services.loginPolicy ? await app.services.loginPolicy.get() : null;
      if (policy) {
        const host = await app.services.loginPolicy.hostInfo(nativeCtx(req, ip));
        const m = hostMethods(policy, host.locationId);
        if (!m.password) return jsonResponse(403, { error: 'Logging in with a password is disabled here' });
      }
      return auth.handler(req);
    }

    async function handleResetCallback(req: Request): Promise<Response> {
      const url = new URL(req.url);
      const cb = url.searchParams.get('callbackURL') ?? '';
      if (!isSafeLocalRedirect(cb, await trustedOriginSet())) return jsonResponse(400, { error: 'Invalid redirection' });
      return auth.handler(req);
    }

    async function handleVerifyEmail(req: Request, ip: string): Promise<Response> {
      if (rateLimited(`ba:verify:${ip}`, 60, 60_000)) return jsonResponse(429, { error: 'Too many enquiries – please wait a moment' });
      const url = new URL(req.url);
      const cb = url.searchParams.get('callbackURL') ?? '';
      if (!isSafeLocalRedirect(cb, await trustedOriginSet())) return jsonResponse(400, { error: 'Invalid redirection' });
      const token = url.searchParams.get('token') ?? '';
      const response = await auth.handler(req);
      // Error redirects are 3xx as well: confirm verification in the database before granting anything.
      const payload = token ? jwtPayloadFromToken(token) : undefined;
      const email =
        payload && typeof payload.email === 'string' && !payload.requestType && !payload.updateTo ? payload.email.toLowerCase() : '';
      if (email) {
        const baUser = await db.get<{ id: string; email_verified: boolean }>('SELECT id, email_verified FROM "user" WHERE email = ?', email);
        if (baUser?.email_verified) {
          const invite = await (app.services.loginPolicy as any)?.inviteOf?.(email);
          if (invite) {
            const known = new Set((await db.all<{ id: string }>('SELECT id FROM locations')).map((l) => l.id));
            const locs = ((invite.locations as string[]) ?? []).filter((l) => known.has(l));
            await db.tx(async () => {
              await db.run(
                'UPDATE users SET locations = ?, permissions = ? WHERE id = ? AND email = ?',
                JSON.stringify(locs),
                invite.permissions ? JSON.stringify(invite.permissions) : null,
                baUser.id,
                email,
              );
              await db.run('DELETE FROM login_invites WHERE email = ?', email);
            });
          }
          try {
            await syncOrganizations();
          } catch {
            console.error('[better-auth] organization sync failed after verification');
          }
        }
      }
      return response;
    }

    async function handleGetSession(req: Request): Promise<Response> {
      const cookieHeader = req.headers.get('cookie') ?? '';
      const resolved = await resolveSession(cookieHeader);
      if (resolved.status === 'invalid') return jsonResponse(401, { error: 'Not logged in' });
      if (resolved.status === 'unverified') return jsonResponse(403, { error: 'Your email address has not yet been confirmed' });
      const response = await auth.handler(req);
      if (resolved.status !== 'valid') return response;
      const headers = new Headers(response.headers);
      const text = await response.text();
      if (response.status === 200) {
        try {
          const data = JSON.parse(text);
          if (
            data?.user &&
            (data.user.emailVerified !== true ||
              String(data.user.id) !== resolved.id ||
              String(data.user.email).toLowerCase() !== resolved.email.toLowerCase())
          ) {
            return jsonResponse(401, { error: 'Not logged in' });
          }
        } catch {
          /* non-JSON response: pass through */
        }
      }
      return new Response(text, { status: response.status, statusText: response.statusText, headers });
    }

    async function handleOrganizationList(req: Request): Promise<Response> {
      const resolved = await resolveSession(req.headers.get('cookie') ?? '');
      if (resolved.status === 'unverified') return jsonResponse(403, { error: 'Your email address has not yet been confirmed' });
      if (resolved.status !== 'valid') return jsonResponse(401, { error: 'Not logged in' });
      return auth.handler(req);
    }

    async function handler(req: Request): Promise<Response> {
      const url = new URL(req.url);
      const suffix = url.pathname.slice(BETTER_AUTH_BASE_PATH.length) || '/';
      const method = req.method.toUpperCase();
      const ip = requestIp(req);
      if (rateLimited(`ba:global:${ip}`, 900, 60_000)) return jsonResponse(429, { error: 'Too many enquiries – please wait a moment' });
      const parsed = await readJsonClone(req);
      if (!parsed.ok) return jsonResponse(400, { error: 'Invalid JSON body' });
      const body = parsed.body;
      const originBlock = await originRefusal(req);
      if (originBlock) return originBlock;

      const route = `${method} ${suffix}`;
      if (route === 'POST /sign-in/email') return handleNativeSignIn(req, body, ip);
      if (route === 'POST /sign-up/email') return handleNativeSignUp(req, body, ip);
      if (route === 'GET /get-session' || route === 'POST /get-session') return handleGetSession(req);
      if (route === 'POST /sign-out') return handleNativeSignOut(req);
      if (route === 'POST /request-password-reset') return handleResetRequest(req, body, ip);
      if (route === 'POST /reset-password') return handleResetSubmit(req, body, ip);
      if (method === 'GET' && /^\/reset-password\/[^/]+$/.test(suffix)) return handleResetCallback(req);
      if (route === 'GET /verify-email') return handleVerifyEmail(req, ip);
      if (route === 'GET /organization/list') return handleOrganizationList(req);

      if (suffix.startsWith('/organization')) {
        return jsonResponse(403, { error: 'Organisations are managed exclusively via GoHyperLevel sub-accounts' });
      }
      const knownNative = new Set([
        '/change-password',
        '/change-email',
        '/update-user',
        '/delete-user',
        '/delete-user/callback',
        '/send-verification-email',
        '/list-sessions',
        '/revoke-session',
        '/revoke-sessions',
        '/revoke-other-sessions',
        '/update-session',
        '/sign-in/social',
        '/link-social',
        '/list-accounts',
        '/account-info',
        '/verify-password',
        '/get-access-token',
        '/refresh-token',
        '/callback',
        '/ok',
        '/error',
      ]);
      const baseSuffix = suffix.split('/').slice(0, 2).join('/');
      if (knownNative.has(suffix) || knownNative.has(baseSuffix)) {
        return jsonResponse(403, { error: 'This Better-Auth endpoint is not enabled in GoHyperLevel' });
      }
      return jsonResponse(404, { error: 'Not found' });
    }

    const service: BetterAuthService = {
      auth,
      basePath: BETTER_AUTH_BASE_PATH,
      handler,
      resolveSession,
      async isSessionActive(userId: string, sessionId: string): Promise<boolean> {
        if (!userId || !sessionId) return false;
        const row = await db.get<{ expires_at: unknown }>('SELECT expires_at FROM "session" WHERE id = ? AND user_id = ?', sessionId, userId);
        return !!row && toDate(row.expires_at).getTime() > Date.now();
      },
      signInEmail,
      signOut: signOutSession,
      hasSessionCookie(cookieHeader: string): boolean {
        return BA_COOKIE_RE.test(cookieHeader);
      },
      revokeOtherSessionsForUser,
      revokeUserSessions,
      listBaSessions,
      sessionCookieFromHeaders: sessionCookieFromSetCookieHeaders,
      syncLegacyUser,
      async deleteUser(userId: string): Promise<void> {
        await db.tx(async () => {
          await db.run('DELETE FROM sessions WHERE user_id = ?', userId);
          await db.run('DELETE FROM "session" WHERE user_id = ?', userId);
          await db.run('DELETE FROM member WHERE user_id = ?', userId);
          await db.run('DELETE FROM account WHERE user_id = ?', userId);
          await db.run('DELETE FROM invitation WHERE inviter_id = ?', userId);
          await db.run('DELETE FROM "user" WHERE id = ?', userId);
        });
      },
      syncOrganizations,
    };

    app.services.betterAuth = service;
    app.mounts.push({ prefix: BETTER_AUTH_BASE_PATH, handler: (req) => service.handler(req) });

    // Keep Better Auth organizations/memberships in lockstep with the authoritative legacy users/locations
    // tables after every relevant authenticated mutation (locations, users, cloud/agency client accounts).
    app.afterWrite.push(async (ctx, route) => {
      if (ctx.method === 'GET' || ctx.method === 'HEAD') return;
      const p = route.pattern;
      const relevant =
        p === '/api/users' ||
        p === '/api/users/:id' ||
        p === '/api/locations' ||
        p === '/api/locations/:id' ||
        p === '/api/location' ||
        p === '/api/agency/clients' ||
        p.startsWith('/api/academy/sandbox') ||
        p === '/api/feedback/settings/setup' ||
        p.startsWith('/api/cloud/team') ||
        p.startsWith('/api/cloud/clients') ||
        p.startsWith('/api/cloud');
      if (relevant) await syncOrganizations();
    });

    // Mirror existing users/accounts and map sub-accounts to organization memberships before the app accepts requests.
    try {
      await syncOrganizations();
    } catch {
      console.error('[better-auth] initial sync failed');
    }
  },
};

/** Helper used by core routes to obtain the Better Auth service without importing the module type everywhere. */
export function betterAuthOf(app: App): BetterAuthService | undefined {
  return app.services.betterAuth as BetterAuthService | undefined;
}

/** Clear the Better Auth session cookie when another GoHL login method starts its own session. */
export function clearBetterAuthCookie(app: App, ctx: Ctx): void {
  const name = `${app.config.baseUrl.startsWith('https://') ? '__Secure-' : ''}${BETTER_AUTH_COOKIE_PREFIX}.session_token`;
  ctx.setCookie(name, '', { maxAge: 0 });
}

/**
 * Revoke every session of `userId` in both auth stores except the browser's current login
 * (the current Better Auth session when valid for this user, and the current legacy mirror row).
 */
export async function revokeOtherSessionsForCurrent(app: App, ctx: Ctx, userId: string): Promise<number> {
  const ba = betterAuthOf(app);
  const sid = ctx.cookies[SESSION_COOKIE];
  const legacyTokenHash = sid ? sha256(sid) : null;
  if (ba) {
    const resolved = await ba.resolveSession(String(ctx.req.headers.cookie ?? ''));
    return ba.revokeOtherSessionsForUser(userId, {
      baSessionId: resolved.status === 'valid' && resolved.id === userId ? resolved.sessionId : null,
      legacyTokenHash,
    });
  }
  return (await app.db.run('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?', userId, legacyTokenHash ?? '')).changes;
}
