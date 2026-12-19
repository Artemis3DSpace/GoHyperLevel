import { SESSION_COOKIE, type App, type Module } from '../core/app.js';
import { normalizeDomain } from '../core/domains.js';
import { HttpError, bad, notFound, str, type Ctx } from '../core/http.js';
import { hashPassword, id, now, sha256, token } from '../core/util.js';
import {
  DEFAULT_POLICY,
  PolicyError,
  assertUsable,
  cleanPerms,
  emailDomain,
  hostMethods,
  patchPolicy,
  readPolicy,
  signupAllowed,
  socialReady,
  type LoginPolicy,
} from '../services/login-policy.js';
import { SOCIAL_IDS, SOCIAL_LABEL } from '../services/social-login.js';
import { getBranding } from './agency.js';
import { startSession } from './core.js';
import { betterAuthOf } from './better-auth.js';
import { openSecret, sealSecret } from './mail-sync.js';
import { clientConfig, redirectUriFor } from './oauth-connect.js';

/**
 * Sign-in policy for the whole installation: allowed methods (also per client login domain), who gets
 * an account on first login (closed / invite / e-mail domains), 2FA for admins, session lifetime.
 * Also the one place where every login method ends: `finish()` checks the policy (SSO enforced for the
 * e-mail domain …), asks for the second factor where needed and starts the session.
 * Other modules: app.services.loginPolicy (sso, passkeys, magic-link), sessionDays + passwordRefused (core).
 */

const MASK = '••••••';
const TICKET_TTL = 10 * 60_000;
/** Escape hatch when SSO is broken: admins may use their password again (set in the environment, restart). */
const breakGlass = () => process.env.PGHL_AUTH_BREAK_GLASS === '1';

export interface HostInfo {
  /** Origin the browser is on, e.g. https://crm.kunde.de */
  origin: string;
  host: string;
  /** Sub-account whose own login domain this is. */
  locationId?: string;
  /** Main address or live agency domain (redirect URIs are registered for these). */
  canonical: boolean;
}

export interface FinishOptions {
  method: 'password' | 'passkey' | 'magic' | 'sso';
  /** Provider id for SSO (google, oidc:<id> …). */
  provider?: string;
  /** Already two factors (passkey with user verification, IdP-side MFA, second factor done). */
  mfa?: boolean;
  next?: string;
}

export type FinishResult = { done: true; user: { id: string; email: string; name: string; role: string }; next: string } | { second_factor: Record<string, any> };

/** Only paths inside the app; anything else becomes /app. */
export function safeNext(v: unknown): string {
  const s = String(v ?? '');
  return /^\/app(\/[A-Za-z0-9/_\-.?=&%]*)?$/.test(s) && !s.includes('//') && s.length < 300 ? s : '/app';
}

export async function hostInfo(app: App, ctx: Ctx): Promise<HostInfo> {
  const base = new URL(app.config.baseUrl);
  const host = String(ctx.req.headers.host ?? '').toLowerCase();
  if (!host || host === base.host) return { origin: base.origin, host: base.host, canonical: true };
  let bare = '';
  try {
    bare = normalizeDomain(host);
  } catch {
    bare = '';
  }
  const agency = (await getBranding(app)).app_domain;
  if (bare && agency && bare === agency) return { origin: `${base.protocol}//${host}`, host, canonical: true };
  const loc = bare ? (await app.db.get(`SELECT id FROM locations WHERE json_extract(settings, '$.branding.app_domain') = ?`, bare)) : undefined;
  if (loc) return { origin: `${base.protocol}//${host}`, host, locationId: loc.id, canonical: false };
  // Unknown host (IP, internal name): behave like the main address.
  const pub = new URL((await app.baseUrl()));
  return { origin: pub.origin, host: pub.host, canonical: true };
}

export const loginPolicyModule: Module = {
  name: 'login-policy',
  migrations: [
    [
      '001-init',
      `
      ALTER TABLE sessions ADD COLUMN auth_method TEXT NOT NULL DEFAULT 'password';
      ALTER TABLE sessions ADD COLUMN auth_mfa INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN password_set INTEGER NOT NULL DEFAULT 1;
      CREATE TABLE auth_tickets (
        token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, user_id TEXT, cookie_hash TEXT,
        data TEXT NOT NULL DEFAULT '{}', attempts INTEGER NOT NULL DEFAULT 0, expires_at TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX auth_tickets_cookie ON auth_tickets(cookie_hash);
      CREATE TABLE login_invites (
        email TEXT PRIMARY KEY, locations TEXT NOT NULL DEFAULT '[]', permissions TEXT,
        invited_by TEXT, expires_at TEXT NOT NULL, created_at TEXT NOT NULL
      );
      `,
    ],
    // Tasks & projects became their own area (core 004): open invites keep what they promised.
    ['002-tasks-area', `UPDATE login_invites SET permissions = json_insert(permissions, '$[#]', 'tasks')
       WHERE permissions IS NOT NULL AND json_valid(permissions) = 1
         AND EXISTS (SELECT 1 FROM json_each(login_invites.permissions) WHERE value = 'contacts')
         AND NOT EXISTS (SELECT 1 FROM json_each(login_invites.permissions) WHERE value = 'tasks');`],
  ],
  register(app) {
    const { db, router } = app;

    // --- policy storage (cached; saved only here) ---------------------------------------
    let cached: LoginPolicy | null = null;
    const policy = async (): Promise<LoginPolicy> => {
      if (!cached) {
        const row = (await db.get('SELECT value FROM agency_settings WHERE key = ?', 'login_policy'));
        cached = readPolicy(row ? JSON.parse(row.value) : DEFAULT_POLICY);
      }
      return cached;
    };
    const save = async (p: LoginPolicy) => {
      await db.run('INSERT INTO agency_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', 'login_policy', JSON.stringify(p));
      cached = null;
    };
    const oauthReady = async (p: 'google' | 'microsoft') => !!(await clientConfig(app, p));
    const secret = (sealed?: string) => {
      if (!sealed) return '';
      try {
        return openSecret(app, sealed);
      } catch {
        return '';
      }
    };

    // --- tickets: short-lived, single-use steps between requests (handoff, second factor, link) ----
    const tickets = {
      async create(kind: string, data: Record<string, any>, o: { userId?: string | null; cookieHash?: string | null; ttlMs?: number } = {}): Promise<string> {
        const t = token(32);
        await db.run('DELETE FROM auth_tickets WHERE expires_at < ?', now());
        await db.insert('auth_tickets', { token_hash: sha256(t), kind, user_id: o.userId ?? null, cookie_hash: o.cookieHash ?? null, data: JSON.stringify(data), expires_at: new Date(Date.now() + (o.ttlMs ?? TICKET_TTL)).toISOString(), created_at: now() });
        return t;
      },
      /** Reads without using it up (second factor allows a few attempts). */
      async peek(t: string, kind: string) {
        if (typeof t !== 'string' || !/^[A-Za-z0-9_-]{20,100}$/.test(t)) return undefined;
        const row = (await db.get('SELECT * FROM auth_tickets WHERE token_hash = ? AND kind = ? AND expires_at > ?', sha256(t), kind, now()));
        return row ? { ...row, user_id: row.user_id as string, data: JSON.parse(row.data) } : undefined;
      },
      async take(t: string, kind: string) {
        if (typeof t !== 'string' || !/^[A-Za-z0-9_-]{20,100}$/.test(t)) return undefined;
        const row = (await db.get('DELETE FROM auth_tickets WHERE token_hash = ? AND kind = ? RETURNING *', sha256(t), kind));
        return row && row.expires_at > now() ? { ...row, data: JSON.parse(row.data) } : undefined;
      },
      /** The ticket waiting for the browser that holds this flow cookie. */
      async takeByCookie(cookieHash: string, kinds: string[]) {
        const row = (await db.get(`DELETE FROM auth_tickets WHERE token_hash = (SELECT token_hash FROM auth_tickets WHERE cookie_hash = ? AND kind IN (${kinds.map(() => '?').join(',')}) AND expires_at > ? ORDER BY created_at DESC LIMIT 1) RETURNING *`, cookieHash, ...kinds, now()));
        return row ? { ...row, data: JSON.parse(row.data) } : undefined;
      },
      async failed(t: string): Promise<number> {
        await db.run('UPDATE auth_tickets SET attempts = attempts + 1 WHERE token_hash = ?', sha256(t));
        return (await db.get('SELECT attempts FROM auth_tickets WHERE token_hash = ?', sha256(t)))?.attempts ?? 99;
      },
      drop: async (t: string) => void (await db.run('DELETE FROM auth_tickets WHERE token_hash = ?', sha256(t))),
    };

    // --- who may do what ----------------------------------------------------------------------
    const userRow = async (uid: string) => (await db.get('SELECT * FROM users WHERE id = ?', uid));
    const hasPasskey = async (uid: string) => !!(await app.services.passkeys?.count?.(uid));
    const has2fa = async (u: any) => !!u.totp_enabled || (await hasPasskey(u.id));
    const adminNeeds2fa = async (u: any) => u.role === 'admin' && (await policy()).require_2fa_admins && !breakGlass();
    /** SSO provider that owns this e-mail domain ("SSO erzwingen"), if any. */
    const enforced = async (email: string): Promise<{ id: string; label: string } | null> => (await app.services.ssoEnforced?.(email)) ?? null;

    /** Why this user may not sign in this way (German), or null. */
    async function refusal(u: any, o: FinishOptions, host?: HostInfo): Promise<string | null> {
      if (breakGlass() && u.role === 'admin') return null;
      const sso = await enforced(u.email);
      if (sso && !(o.method === 'sso' && o.provider === sso.id)) return `Für @${emailDomain(u.email)} ist die Anmeldung über „${sso.label}“ vorgeschrieben`;
      if (host) {
        const m = hostMethods((await policy()), host.locationId);
        if (o.method === 'password' && !m.password) return 'Anmelden mit Passwort ist hier ausgeschaltet';
        if (o.method === 'passkey' && !m.passkey) return 'Anmelden mit Passkey ist hier ausgeschaltet';
        if (o.method === 'magic' && !m.magic_link) return 'Anmelden per E-Mail-Link ist hier ausgeschaltet';
      }
      return null;
    }

    /** Second factor after a login that proved only one: TOTP users always; admins with a passkey when 2FA is required. */
    const secondFactorNeeded = async (u: any, o: FinishOptions) => !o.mfa && o.method !== 'password' && (!!u.totp_enabled || ((await adminNeeds2fa(u)) && (await hasPasskey(u.id))));
    const secondFactorInfo = async (u: any, ctx: Ctx) => ({ methods: u.totp_enabled ? ['code'] : [], ...((await app.services.secondFactorOptions?.(u, ctx)) ?? {}) });

    const methodLabel = (o: FinishOptions) => (o.method === 'sso' ? `sso:${o.provider ?? ''}` : o.method).slice(0, 60);

    async function complete(ctx: Ctx, u: any, o: FinishOptions): Promise<FinishResult> {
      const hash = (await startSession(ctx, app, u.id));
      await db.run('UPDATE sessions SET auth_method = ?, auth_mfa = ? WHERE token_hash = ?', methodLabel(o), o.mfa ? 1 : 0, hash);
      await app.services.audit?.({ ctx, action: 'login', summary: `${u.email} (${methodLabel(o)})`, userId: u.id, actor: u.name });
      return { done: true, user: { id: u.id, email: u.email, name: u.name, role: u.role }, next: safeNext(o.next) };
    }

    /** Every login method ends here. Throws HttpError(403) when the policy refuses. */
    async function finish(ctx: Ctx, u: any, o: FinishOptions): Promise<FinishResult> {
      const why = (await refusal(u, o, (await hostInfo(app, ctx))));
      if (why) {
        await app.services.audit?.({ ctx, action: 'login.refused', summary: `${u.email}: ${why}`, userId: u.id });
        throw new HttpError(403, why);
      }
      const baIdentity = await db.get<{ email_verified: boolean }>('SELECT email_verified FROM "user" WHERE id = ?', u.id);
      if (baIdentity && !baIdentity.email_verified) {
        await app.services.audit?.({ ctx, action: 'login.unverified', summary: u.email, userId: u.id });
        throw new HttpError(403, 'E-Mail-Adresse ist noch nicht bestätigt');
      }
      if ((await secondFactorNeeded(u, o))) {
        const t = await tickets.create('second_factor', { method: o.method, provider: o.provider ?? null, next: safeNext(o.next) }, { userId: u.id, ttlMs: 5 * 60_000 });
        return { second_factor: { token: t, ...(await secondFactorInfo(u, ctx)) } };
      }
      return complete(ctx, u, o);
    }

    // --- accounts created on first login --------------------------------------------------------
    const inviteOf = async (email: string) => {
      const row = (await db.get('SELECT * FROM login_invites WHERE email = ? AND expires_at > ?', email, now()));
      return row ? { ...row, locations: JSON.parse(row.locations || '[]'), permissions: row.permissions ? JSON.parse(row.permissions) : null } : undefined;
    };
    async function createUser(o: { email: string; name: string; role: 'admin' | 'member'; locations: string[]; permissions: string[] | null; via: string }) {
      const known = new Set((await db.all('SELECT id FROM locations')).map((l) => l.id));
      const u = { id: id(), email: o.email, name: o.name || o.email, password_hash: hashPassword(token(24)), role: o.role, locations: o.locations.filter((l) => known.has(l)), permissions: o.role === 'admin' ? null : o.permissions, created_at: now(), password_set: 0 };
      await db.insert('users', u);
      const ba = betterAuthOf(app);
      if (ba) {
        await ba.syncLegacyUser(u);
        await ba.syncOrganizations();
      }
      await app.services.audit?.({ action: 'user.provisioned', summary: `${o.email} (${o.via})`, userId: u.id, actor: 'Anmeldung' });
      return userRow(u.id);
    }
    /** Social login / magic link for an unknown e-mail: invite or allowed domain → new member, else null. */
    async function provision(email: string, name: string, via: string) {
      const p = (await policy());
      const inv = (await inviteOf(email));
      if (!signupAllowed(p, email, !!inv)) return null;
      const user = inv
        ? await createUser({ email, name, role: 'member', locations: inv.locations, permissions: inv.permissions, via: `${via}, Einladung` })
        : await createUser({ email, name, role: 'member', locations: p.signup.locations, permissions: p.signup.permissions, via });
      if (inv) await db.run('DELETE FROM login_invites WHERE email = ?', email);
      return user;
    }

    // --- providers the login page offers ----------------------------------------------------------
    const oauthReadyMap = async () => {
      const [g, m] = [await oauthReady('google'), await oauthReady('microsoft')];
      return (p: 'google' | 'microsoft') => (p === 'google' ? g : m);
    };
    async function providersFor(h: HostInfo) {
      const p = (await policy());
      const readyFn = await oauthReadyMap();
      const social: { id: string; label: string; icon: string; location_id?: string | null }[] = SOCIAL_IDS.filter((s) => socialReady(p, s, readyFn)).map((s) => ({ id: s, label: SOCIAL_LABEL[s], icon: s }));
      const oidc: { id: string; label: string; icon: string; location_id?: string | null }[] = (await app.services.ssoProviders?.(h.locationId)) ?? [];
      const all = [...social, ...oidc];
      const allowed = hostMethods(p, h.locationId).providers;
      // A client's domain: its own IdP always, the rest as configured for that client.
      return all.filter((x) => !allowed || allowed.includes(x.id) || (h.locationId && x.location_id === h.locationId)).map(({ id, label, icon }) => ({ id, label, icon }));
    }
    const providerAllowedHere = async (h: HostInfo, providerId: string) => (await providersFor(h)).some((x) => x.id === providerId);

    app.services.loginPolicy = { get: policy, hostInfo: async (ctx: Ctx) => (await hostInfo(app, ctx)), finish, refusal, tickets, provision, createUser, inviteOf, adminNeeds2fa, providerAllowedHere, secret, breakGlass };
    app.services.sessionDays = async () => (await policy()).session_days;
    app.services.passwordRefused = async (ctx: Ctx, email: string): Promise<string | null> => {
      if (breakGlass() && (await db.get(`SELECT id FROM users WHERE email = ? AND role = 'admin'`, email))) return null;
      const m = hostMethods((await policy()), (await hostInfo(app, ctx)).locationId);
      if (!m.password) return 'Anmelden mit Passwort ist ausgeschaltet – bitte eine andere Anmeldeart wählen';
      const sso = await enforced(email);
      return sso ? `Für @${emailDomain(email)} ist die Anmeldung über „${sso.label}“ vorgeschrieben` : null;
    };

    // --- 2FA duty for admins: until set up, only the setup screens work ---------------------------------
    const GATE_OPEN = ['/api/me/2fa', '/api/me/passkeys', '/api/auth/gate', '/api/auth/logout', '/api/branding/me', '/api/me/sessions'];
    const gated = async (ctx: Ctx) => {
      const u = ctx.user;
      if (!u || ctx.via !== 'session' || !(await adminNeeds2fa(u))) return false;
      const row = (await userRow(u.id));
      if (!row || (await has2fa(row))) return false;
      const s = (await db.get('SELECT auth_mfa FROM sessions WHERE token_hash = ?', sha256(ctx.cookies[SESSION_COOKIE] ?? '')));
      return !s?.auth_mfa;
    };
    app.guards.push(async (ctx) => {
      if (ctx.path === '/api/me' && ctx.method === 'GET') return;
      if (GATE_OPEN.some((p) => ctx.path === p || ctx.path.startsWith(p + '/'))) return;
      if ((await gated(ctx))) throw new HttpError(403, 'Zwei-Faktor-Login ist für Admins Pflicht – bitte zuerst einrichten');
    });
    router.get('/api/auth/gate', 'user', async (ctx) => {
      const row = (await userRow(ctx.user!.id));
      return { require_2fa: await gated(ctx), has_2fa: !!row && (await has2fa(row)), passkeys: (await policy()).passkey };
    });

    // --- public: what the login page shows -----------------------------------------------------
    router.get('/api/auth/methods', 'public', async (ctx) => {
      const h = (await hostInfo(app, ctx));
      const m = hostMethods((await policy()), h.locationId);
      return { password: m.password, magic_link: m.magic_link, passkey: m.passkey, providers: await providersFor(h), break_glass: breakGlass() };
    });

    const discoverHits = new Map<string, number[]>();
    /** Home-realm discovery: which SSO the typed e-mail must use (domain-level, no account lookup). */
    router.post('/api/auth/discover', 'public', async (ctx) => {
      const t = Date.now();
      const list = (discoverHits.get(ctx.ip) ?? []).filter((x) => t - x < 60_000);
      list.push(t);
      discoverHits.set(ctx.ip, list);
      if (discoverHits.size > 20_000) discoverHits.clear();
      if (list.length > 60) throw new HttpError(429, 'Zu viele Anfragen – bitte kurz warten');
      const email = str(ctx.body.email, 'E-Mail', { max: 200 }).toLowerCase();
      const sso = email.includes('@') ? await enforced(email) : null;
      const m = hostMethods((await policy()), (await hostInfo(app, ctx)).locationId);
      return { sso: sso && !breakGlass() ? sso : null, password: m.password && !(sso && !breakGlass()) };
    });

    // --- second factor after SSO, magic link or passkey without verification ------------------------
    router.post('/api/auth/second-factor', 'public', async (ctx) => {
      const t = String(ctx.body.token ?? '');
      const tk = (await tickets.peek(t, 'second_factor'));
      if (!tk) throw new HttpError(410, 'Die Anmeldung ist abgelaufen – bitte noch einmal anmelden');
      const u = (await userRow(tk.user_id));
      if (!u) throw new HttpError(410, 'Konto nicht gefunden');
      const r = (await app.services.secondFactor?.(u, ctx.body.code, ctx)) ?? 'ok';
      if (r === 'needed') throw bad('Bitte den Code eingeben oder mit Passkey bestätigen');
      if (r === 'invalid') {
        if ((await tickets.failed(t)) >= 5) {
          await tickets.drop(t);
          throw new HttpError(429, 'Zu viele Fehlversuche – bitte neu anmelden');
        }
        throw new HttpError(401, 'Code falsch');
      }
      if (!(await tickets.take(t, 'second_factor'))) throw new HttpError(410, 'Die Anmeldung ist abgelaufen – bitte noch einmal anmelden');
      return complete(ctx, u, { method: tk.data.method, provider: tk.data.provider ?? undefined, mfa: true, next: tk.data.next });
    });

    // --- agency settings ------------------------------------------------------------------------------
    const out = async () => {
      const p = (await policy());
      const origins = [...new Set([app.config.baseUrl.replace(/\/$/, ''), (await app.services.publicBaseUrl?.())].filter(Boolean) as string[])];
      const readyFn = await oauthReadyMap();
      return {
        ...p,
        social: {
          google: { ...p.social.google, oauth_configured: readyFn('google'), redirect_uris: origins.map((o) => `${o}/auth/sso/google/callback`), calendar_redirect_uris: origins.map((o) => redirectUriFor(o, 'google')) },
          microsoft: { ...p.social.microsoft, oauth_configured: readyFn('microsoft'), tenant: (await clientConfig(app, 'microsoft'))?.tenant ?? 'common', redirect_uris: origins.map((o) => `${o}/auth/sso/microsoft/callback`) },
          github: { enabled: p.social.github.enabled, client_id: p.social.github.client_id, client_secret: p.social.github.client_secret ? MASK : '', redirect_uris: origins.map((o) => `${o}/auth/sso/github/callback`) },
          apple: { enabled: p.social.apple.enabled, client_id: p.social.apple.client_id, team_id: p.social.apple.team_id, key_id: p.social.apple.key_id, private_key: p.social.apple.private_key ? MASK : '', redirect_uris: origins.map((o) => `${o}/auth/sso/apple/callback`) },
        },
        ready: Object.fromEntries(SOCIAL_IDS.map((s) => [s, socialReady(p, s, readyFn)])),
        break_glass: breakGlass(),
        invites: (await db.all('SELECT email, locations, permissions, expires_at, created_at FROM login_invites WHERE expires_at > ? ORDER BY created_at DESC', now())).map((r) => ({ ...r, locations: JSON.parse(r.locations || '[]'), permissions: r.permissions ? JSON.parse(r.permissions) : null })),
      };
    };
    router.get('/api/agency/login', 'admin', async () => (await out()));
    router.put('/api/agency/login', 'admin', async (ctx) => {
      const b = ctx.body ?? {};
      let next: LoginPolicy;
      const locIds = new Set((await db.all<{ id: string }>('SELECT id FROM locations')).map((l) => l.id));
      try {
        next = patchPolicy((await policy()), b, { locationExists: (lid) => locIds.has(lid) });
      } catch (e) {
        if (e instanceof PolicyError) throw bad(e.message);
        throw e;
      }
      const so = b.social ?? {};
      for (const s of SOCIAL_IDS) if (typeof so[s]?.enabled === 'boolean') next.social[s].enabled = so[s].enabled;
      if (so.github) {
        if (so.github.client_id !== undefined) next.social.github.client_id = str(so.github.client_id, 'GitHub Client-ID', { max: 100 });
        if (so.github.client_secret === null) delete next.social.github.client_secret;
        else if (typeof so.github.client_secret === 'string' && so.github.client_secret.trim() && so.github.client_secret !== MASK) next.social.github.client_secret = sealSecret(app, str(so.github.client_secret, 'GitHub Client-Secret', { max: 200 }));
      }
      if (so.apple) {
        for (const k of ['client_id', 'team_id', 'key_id'] as const) if (so.apple[k] !== undefined) next.social.apple[k] = str(so.apple[k], `Apple ${k}`, { max: k === 'client_id' ? 200 : 20 });
        if (next.social.apple.team_id && !/^[A-Z0-9]{10}$/.test(next.social.apple.team_id)) throw bad('Apple Team-ID: 10 Zeichen (A–Z, 0–9)');
        if (next.social.apple.key_id && !/^[A-Z0-9]{10}$/.test(next.social.apple.key_id)) throw bad('Apple Key-ID: 10 Zeichen (A–Z, 0–9)');
        if (so.apple.private_key === null) delete next.social.apple.private_key;
        else if (typeof so.apple.private_key === 'string' && so.apple.private_key.trim() && so.apple.private_key !== MASK) {
          const pem = so.apple.private_key.trim();
          if (!/^-----BEGIN PRIVATE KEY-----[\s\S]+-----END PRIVATE KEY-----$/.test(pem) || pem.length > 2000) throw bad('Apple-Schlüssel: Inhalt der .p8-Datei einfügen (BEGIN PRIVATE KEY …)'); // oss-check: allow
          next.social.apple.private_key = sealSecret(app, pem);
        }
      }
      try {
        const extra = ((await app.services.ssoProviders?.(undefined)) ?? []).length;
        const readyFn = await oauthReadyMap();
        assertUsable(next, SOCIAL_IDS.filter((s) => socialReady(next, s, readyFn)).length + extra);
      } catch (e) {
        throw bad((e as Error).message);
      }
      await save(next);
      await app.services.audit?.({ ctx, action: 'login_policy.update', summary: 'Anmelde-Einstellungen geändert' });
      return (await out());
    });

    // --- invites (sign-up mode "invite") ------------------------------------------------------------
    router.post('/api/agency/login/invites', 'admin', async (ctx) => {
      const email = str(ctx.body.email, 'E-Mail', { required: true, max: 200 }).toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('E-Mail ungültig');
      if ((await db.get('SELECT id FROM users WHERE email = ?', email))) throw bad('Für diese E-Mail gibt es schon ein Konto');
      if ((await policy()).signup.mode === 'closed') throw bad('Neue Konten sind geschlossen – stelle die Registrierung erst auf „Nur mit Einladung“');
      const locations = Array.isArray(ctx.body.locations) ? ctx.body.locations.map(String) : [];
      for (const l of locations) if (!(await app.location(l))) throw notFound('Sub-Account nicht gefunden');
      const days = Math.min(90, Math.max(1, Number(ctx.body.days) || 14));
      await db.run(
        `INSERT INTO login_invites (email, locations, permissions, invited_by, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET locations = excluded.locations, permissions = excluded.permissions, invited_by = excluded.invited_by, expires_at = excluded.expires_at`,
        email,
        JSON.stringify(locations),
        ctx.body.permissions === undefined || ctx.body.permissions === null ? null : JSON.stringify(cleanPerms(ctx.body.permissions)),
        ctx.user!.id,
        new Date(Date.now() + days * 864e5).toISOString(),
        now(),
      );
      let mail = 'skipped';
      if (ctx.body.send && app.services.magicLink?.sendInvite) mail = await app.services.magicLink.sendInvite(email, (await hostInfo(app, ctx)).origin, days);
      return { email, mail, mode: (await policy()).signup.mode };
    });
    router.delete('/api/agency/login/invites/:email', 'admin', async (ctx) => {
      await db.run('DELETE FROM login_invites WHERE email = ?', String(ctx.params.email).toLowerCase());
      return { ok: true };
    });

    app.onTick(async () => void (await db.run('DELETE FROM auth_tickets WHERE expires_at < ?', now())));
  },
};
