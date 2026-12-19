import type { Param } from './db.js';
import { HttpError, type Auth, type Ctx, type User } from './http.js';
import { sha256 } from './util.js';

export const SESSION_COOKIE = 'pghl_session';
const CSRF_HEADER = 'x-pghl';
type Row = Record<string, unknown>;

/** All identity reads and key usage writes for the request use this explicit dependency. */
export interface AuthenticationStore {
  sessionUser(hash: string, at: string): Promise<Row | undefined>;
  key(hash: string): Promise<Row | undefined>;
  user(id: string): Promise<Row | undefined>;
  locationExists(id: string): Promise<boolean>;
  keyUsed(id: string, at: string): Promise<void>;
  revokeSession(hash: string): Promise<void>;
}

interface AuthenticationQueries {
  get(query: string, ...params: Param[]): Row | undefined | Promise<Row | undefined>;
  run(query: string, ...params: Param[]): { changes: number } | Promise<{ changes: number }>;
}

/** One implementation: the supplied database determines where identity is stored. */
export function createAuthenticationStore(db: AuthenticationQueries): AuthenticationStore {
  return {
    async sessionUser(hash, at) { return (await db.get("SELECT u.*, s.ba_session_id AS ba_session_id FROM sessions AS s JOIN users AS u ON u.id = s.user_id WHERE s.token_hash = /*pghl-bind*/? AND s.expires_at > /*pghl-bind*/?", hash, at)); },
    async key(hash) { return (await db.get("SELECT * FROM api_keys WHERE key_hash = /*pghl-bind*/?", hash)); },
    async user(id) { return (await db.get("SELECT * FROM users WHERE id = /*pghl-bind*/?", id)); },
    async locationExists(id) { return !!(await db.get("SELECT id FROM locations WHERE id = /*pghl-bind*/?", id)); },
    async keyUsed(id, at) { (await db.run("UPDATE api_keys SET last_used_at = /*pghl-bind*/? WHERE id = /*pghl-bind*/?", at, id)); },
    async revokeSession(hash) { (await db.run("DELETE FROM sessions WHERE token_hash = /*pghl-bind*/?", hash)); },
  };
}

function array(value: unknown): string[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed) || !parsed.every(item => typeof item === 'string')) throw new Error('Invalid authentication data');
  return parsed;
}
function principal(row: Row): User {
  if (typeof row.id !== 'string' || typeof row.email !== 'string' || typeof row.name !== 'string' || (row.role !== 'admin' && row.role !== 'member')) throw new Error('Invalid authentication data');
  return { id: row.id, email: row.email, name: row.name, role: row.role, locations: array(row.locations || '[]'), permissions: row.permissions ? array(row.permissions) : null };
}

/** Result of resolving the Better Auth session cookie, including why a present cookie is unusable. */
export type ResolvedAuthSession =
  | { status: 'none' }
  | { status: 'invalid' }
  | { status: 'unverified'; id?: string; email?: string }
  | { status: 'valid'; id: string; email: string; sessionId: string };

type Options = {
  store: AuthenticationStore;
  bearer: (ctx: Ctx, value: string, auth: Auth) => boolean | Promise<boolean>;
  relay: (ctx: Ctx) => boolean;
  /** Better Auth session lookup on the request's cookie header. */
  resolveSession?: (cookieHeader: string) => Promise<ResolvedAuthSession>;
  /** Whether the Better Auth session linked to a legacy mirror row still exists and is unexpired. */
  linkedSessionActive?: (userId: string, baSessionId: string) => Promise<boolean>;
};

/** Existing request authentication rules, independent of a particular database implementation. */
export async function authenticateRequest(ctx: Ctx, auth: Auth, { store, bearer, relay, resolveSession, linkedSessionActive }: Options): Promise<void> {
  if (auth === 'public') return;
  const supplied = String(ctx.req.headers.authorization ?? '').match(/^Bearer\s+(.+)$/i)?.[1];
  if (supplied) {
    if (await bearer(ctx, supplied, auth)) return;
    if (auth !== 'location') throw new HttpError(403, 'API-Schlüssel gelten nur für Sub-Account-Endpunkte');
    const key = await store.key(sha256(supplied));
    if (!key) throw new HttpError(401, 'Ungültiger API-Schlüssel');
    if (typeof key.id !== 'string' || typeof key.location_id !== 'string' || (key.user_id !== null && key.user_id !== undefined && typeof key.user_id !== 'string')) throw new Error('Invalid authentication data');
    let keyUser: User | undefined;
    if (key.user_id) {
      const row = await store.user(key.user_id);
      if (!row) throw new HttpError(401, 'Der Nutzer dieses API-Schlüssels existiert nicht mehr');
      keyUser = principal(row);
      if (keyUser.role !== 'admin' && !keyUser.locations.includes(key.location_id)) throw new HttpError(403, 'Der Nutzer dieses API-Schlüssels hat keinen Zugriff mehr auf den Sub-Account');
    }
    await store.keyUsed(key.id, new Date().toISOString());
    ctx.locationId = key.location_id;
    ctx.viaApiKey = true;
    ctx.via = relay(ctx) ? 'mcp' : 'api_key';
    if (keyUser) ctx.user = keyUser;
    if (key.scope === 'read') ctx.scope = 'read';
    return;
  }
  let row: Row | undefined;
  const cookieHeader = String(ctx.req.headers.cookie ?? '');
  const baSession = resolveSession ? await resolveSession(cookieHeader) : ({ status: 'none' } as const);
  // A present Better Auth cookie is authoritative: if it is invalid, expired, revoked or unverified we
  // refuse outright and never fall back to an unrelated legacy session cookie in the same browser.
  if (baSession.status === 'invalid') throw new HttpError(401, 'Nicht angemeldet');
  if (baSession.status === 'unverified') throw new HttpError(403, 'E-Mail-Adresse ist noch nicht bestätigt');
  if (baSession.status === 'valid') {
    const baUser = await store.user(baSession.id);
    if (!baUser || typeof baUser.email !== 'string' || baUser.email.toLowerCase() !== baSession.email.toLowerCase()) throw new HttpError(401, 'Nicht angemeldet');
    row = baUser;
  } else {
    const sid = ctx.cookies[SESSION_COOKIE];
    if (sid) {
      const hash = sha256(sid);
      row = await store.sessionUser(hash, new Date().toISOString());
      // Compatibility rule: a legacy mirror row linked to a Better Auth session is only usable while that
      // Better Auth session still exists and has not expired or been revoked. This prevents an old legacy
      // cookie from silently surviving a Better Auth revocation/expiry.
      if (row && row.ba_session_id) {
        const active = linkedSessionActive ? await linkedSessionActive(String(row.id), String(row.ba_session_id)) : true;
        if (!active) {
          await store.revokeSession(hash);
          row = undefined;
        }
      }
    }
  }
  if (!row) throw new HttpError(401, 'Nicht angemeldet');
  if (ctx.method !== 'GET' && ctx.req.headers[CSRF_HEADER] !== '1') throw new HttpError(403, 'CSRF-Schutz: Header fehlt');
  const user = principal(row);
  ctx.user = user;
  ctx.via = 'session';
  if (auth === 'admin' && user.role !== 'admin') throw new HttpError(403, 'Nur für Admins');
  if (auth === 'location') {
    const loc = String(ctx.req.headers['x-location-id'] ?? ctx.query.get('locationId') ?? '');
    if (!loc) throw new HttpError(400, 'Kein Sub-Account gewählt (x-location-id)');
    if (user.role !== 'admin' && !user.locations.includes(loc)) throw new HttpError(403, 'Kein Zugriff auf diesen Sub-Account');
    if (!(await store.locationExists(loc))) throw new HttpError(404, 'Sub-Account nicht gefunden');
    ctx.locationId = loc;
  }
}
