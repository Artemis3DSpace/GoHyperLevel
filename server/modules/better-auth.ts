import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { organization } from 'better-auth/plugins';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { App, LocationRow, Module } from '../core/app.js';
import type { Ctx } from '../core/http.js';
import { betterAuthSchema } from '../core/better-auth-schema.js';
import { escapeHtml } from '../core/template.js';
import { hashPasswordAsync, id, sha256, slugify, verifyPasswordAsync } from '../core/util.js';
import { deliverEmail, type OutMail } from '../services/messaging.js';

export const BETTER_AUTH_BASE_PATH = '/api/auth';
export const BETTER_AUTH_COOKIE_PREFIX = 'pghl_ba';
const SESSION_DAYS = 30;
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60;
const BA_COOKIE_RE = /(?:^|;\s*)(?:__Secure-)?pghl_ba\.session_token=/;

type LegacyUser = {
  id: string;
  email: string;
  name: string;
  role?: string;
  locations?: string | string[];
  password_hash?: string;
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
  getSession(cookieHeader: string): Promise<{ id: string } | null>;
  signInEmail(input: { email: string; password: string; headers: Headers }): Promise<{
    headers: Headers;
    response: { user?: { id: string }; token?: string };
  }>;
  signOut(cookieHeader: string): Promise<void>;
  hasSessionCookie(cookieHeader: string): boolean;
  revokeOtherSessions(cookieHeader: string): Promise<void>;
  revokeUserSessions(userId: string): Promise<void>;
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
    console.log(`[better-auth] ${subject} -> ${to}: ${link}`);
    return;
  }
  const mailer = (app.services.authMailer ?? deliverEmail) as (loc: LocationRow, mail: OutMail) => Promise<{ status?: string } | void>;
  try {
    const result = await mailer(loc, mail);
    if (result?.status === 'logged') console.log(`[better-auth] ${subject} -> ${to}: ${link}`);
  } catch (e) {
    console.error('[better-auth] email delivery failed:', (e as Error).message);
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
    if (!/^(?:__Secure-)?pghl_ba\.session_token$/.test(name)) continue;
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

export const betterAuthModule: Module = {
  name: 'better-auth',
  async register(app) {
    const { db } = app;
    const drizzleDb = drizzle(app.db.client as any, { schema: betterAuthSchema });

    async function syncLegacyPasswordFromBetterAuth(baUserId: string): Promise<void> {
      const account = await db.get<{ password: string | null }>('SELECT password FROM account WHERE user_id = ? AND provider_id = ? ORDER BY created_at LIMIT 1', baUserId, 'credential');
      if (!account?.password) return;
      await db.run('UPDATE users SET password_hash = ? WHERE id = ?', account.password, baUserId);
    }

    async function syncLegacyUser(raw: any): Promise<void> {
      const user = raw as LegacyUser;
      if (!user?.id || !user.email) return;
      const createdAt = toIso(user.created_at);
      const updatedAt = new Date().toISOString();
      const displayName = user.name || user.email;
      const hash = user.password_hash || `!unset-${id(8)}`;
      const existing = await db.get<{ id: string }>('SELECT id FROM "user" WHERE id = ?', user.id);
      if (existing) {
        await db.run('UPDATE "user" SET name = ?, email = ?, updated_at = ? WHERE id = ?', displayName, user.email.toLowerCase(), updatedAt, user.id);
      } else {
        await db.run(
          'INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING',
          user.id,
          displayName,
          user.email.toLowerCase(),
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
    }

    async function syncOrganizations(): Promise<void> {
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
      await db.run("DELETE FROM member WHERE id LIKE 'pghl_%'");
      for (const user of users) {
        const access = user.role === 'admin' ? [...knownLocationIds] : locationIds(user).filter((locId) => knownLocationIds.has(locId));
        for (const locId of access) {
          const memberId = `pghl_${sha256(`${user.id}:${locId}`).slice(0, 24)}`;
          const role = user.role === 'admin' ? 'admin' : 'member';
          await db.run(
            'INSERT INTO member (id, organization_id, user_id, role, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET organization_id = excluded.organization_id, user_id = excluded.user_id, role = excluded.role',
            memberId,
            locId,
            user.id,
            role,
            toIso(user.created_at),
          );
        }
      }
    }

    const secureCookies = app.config.baseUrl.startsWith('https://');
    const auth = betterAuth({
      baseURL: app.config.baseUrl.replace(/\/$/, ''),
      basePath: BETTER_AUTH_BASE_PATH,
      secret: app.config.secret,
      trustedOrigins: async () => {
        const origins = new Set<string>();
        for (const candidate of [app.config.baseUrl, app.baseUrl()]) {
          try {
            origins.add(new URL(candidate).origin);
          } catch {
            /* ignore malformed configured URL */
          }
        }
        return [...origins];
      },
      database: drizzleAdapter(drizzleDb, { provider: 'pg', schema: betterAuthSchema }),
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 1024,
        password: {
          hash: (password: string) => hashPasswordAsync(password),
          verify: async ({ hash, password }: { hash: string; password: string }) => verifyPasswordAsync(password, hash),
        },
        sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
          await sendAuthEmail(app, user.email, 'Reset your password', 'Use the link below to reset your password. It is valid for one hour.', url);
        },
        onPasswordReset: async ({ user }: { user: { id: string } }) => {
          await syncLegacyPasswordFromBetterAuth(user.id);
          await db.run('DELETE FROM sessions WHERE user_id = ?', user.id);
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
        account: {
          create: {
            after: async (account: any) => {
              if (account?.providerId !== 'credential' || !account?.userId) return;
              const baUser = await db.get<{ id: string; email: string; name: string; created_at: Date | string }>('SELECT id, email, name, created_at FROM "user" WHERE id = ?', account.userId);
              if (!baUser) return;
              const existing = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', baUser.email.toLowerCase());
              if (existing) return;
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

    const service: BetterAuthService = {
      auth,
      basePath: BETTER_AUTH_BASE_PATH,
      async handler(req: Request): Promise<Response> {
        const pathname = new URL(req.url).pathname;
        const suffix = pathname.slice(BETTER_AUTH_BASE_PATH.length);
        if (suffix.startsWith('/organization') || suffix === '/sign-up/email') {
          await syncOrganizations();
        }
        const response = await auth.handler(req);
        if (suffix === '/sign-out') {
          // Keep the legacy mirror session in step when a client signs out through the Better Auth endpoint.
          const cookieHeader = req.headers.get('cookie') ?? '';
          const legacy = parseLegacyCookie(cookieHeader, 'pghl_session');
          if (legacy) await db.run('DELETE FROM sessions WHERE token_hash = ?', sha256(legacy));
          const headers = new Headers(response.headers);
          headers.append('set-cookie', `pghl_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureCookies ? '; Secure' : ''}`);
          return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
        }
        return response;
      },
      async getSession(cookieHeader: string): Promise<{ id: string } | null> {
        if (!cookieHeader || !BA_COOKIE_RE.test(cookieHeader)) return null;
        try {
          const session = await auth.api.getSession({ headers: new Headers({ cookie: cookieHeader }) });
          const userId = session?.user?.id;
          return userId ? { id: String(userId) } : null;
        } catch {
          return null;
        }
      },
      async signInEmail(input) {
        const result = await auth.api.signInEmail({
          body: { email: input.email, password: input.password },
          headers: input.headers,
          returnHeaders: true,
        });
        return result as { headers: Headers; response: { user?: { id: string }; token?: string } };
      },
      hasSessionCookie(cookieHeader: string): boolean {
        return BA_COOKIE_RE.test(cookieHeader);
      },
      async signOut(cookieHeader: string): Promise<void> {
        if (!cookieHeader || !BA_COOKIE_RE.test(cookieHeader)) return;
        try {
          await auth.api.signOut({ headers: new Headers({ cookie: cookieHeader }) });
        } catch {
          /* already signed out or malformed cookie */
        }
      },
      async revokeOtherSessions(cookieHeader: string): Promise<void> {
        if (!cookieHeader || !BA_COOKIE_RE.test(cookieHeader)) return;
        try {
          await auth.api.revokeOtherSessions({ headers: new Headers({ cookie: cookieHeader }) });
        } catch {
          /* no active Better Auth session */
        }
      },
      async revokeUserSessions(userId: string): Promise<void> {
        await db.run('DELETE FROM "session" WHERE user_id = ?', userId);
      },
      sessionCookieFromHeaders: sessionCookieFromSetCookieHeaders,
      syncLegacyUser,
      async deleteUser(userId: string): Promise<void> {
        await db.run('DELETE FROM member WHERE user_id = ?', userId);
        await db.run('DELETE FROM "user" WHERE id = ?', userId);
      },
      syncOrganizations,
    };

    app.services.betterAuth = service;
    app.mounts.push({ prefix: BETTER_AUTH_BASE_PATH, handler: (req) => service.handler(req) });

    // Mirror existing users/accounts and map sub-accounts to organization memberships before the app accepts requests.
    try {
      await syncOrganizations();
    } catch (e) {
      console.error('[better-auth] initial sync failed:', e);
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


