import { sql } from 'drizzle-orm';
import type { Db } from './db.js';
import { HttpError, type Auth, type Ctx, type User } from './http.js';
import type { PostgresContract } from './postgres.js';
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

export function sqliteAuthenticationStore(db: Db): AuthenticationStore {
  return {
    async sessionUser(hash, at) { return db.get('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?', hash, at); },
    async key(hash) { return db.get('SELECT * FROM api_keys WHERE key_hash = ?', hash); },
    async user(id) { return db.get('SELECT * FROM users WHERE id = ?', id); },
    async locationExists(id) { return !!db.get('SELECT id FROM locations WHERE id = ?', id); },
    async keyUsed(id, at) { db.run('UPDATE api_keys SET last_used_at = ? WHERE id = ?', at, id); },
    async revokeSession(hash) { db.run('DELETE FROM sessions WHERE token_hash = ?', hash); },
  };
}

/** Uses only the provided PostgreSQL connection, including within a caller's transaction. */
export function postgresAuthenticationStore(pg: PostgresContract, schema: string): AuthenticationStore {
  if (!/^migration_[a-z0-9_]+$/.test(schema)) throw new Error('Invalid migration schema');
  const table = (name: string) => sql`${sql.identifier(schema)}.${sql.identifier(name)}`;
  return {
    sessionUser: (hash, at) => pg.get(sql`SELECT u.* FROM ${table('sessions')} s JOIN ${table('users')} u ON u.id = s.user_id WHERE s.token_hash = ${hash} AND s.expires_at > ${at}`),
    key: hash => pg.get(sql`SELECT * FROM ${table('api_keys')} WHERE key_hash = ${hash}`),
    user: id => pg.get(sql`SELECT * FROM ${table('users')} WHERE id = ${id}`),
    async locationExists(id) { return !!(await pg.get(sql`SELECT id FROM ${table('locations')} WHERE id = ${id}`)); },
    async keyUsed(id, at) { await pg.run(sql`UPDATE ${table('api_keys')} SET last_used_at = ${at} WHERE id = ${id}`); },
    async revokeSession(hash) { await pg.run(sql`DELETE FROM ${table('sessions')} WHERE token_hash = ${hash}`); },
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

type Options = {
  store: AuthenticationStore;
  bearer: (ctx: Ctx, value: string, auth: Auth) => boolean;
  relay: (ctx: Ctx) => boolean;
};

/** Existing request authentication rules, independent of a particular database implementation. */
export async function authenticateRequest(ctx: Ctx, auth: Auth, { store, bearer, relay }: Options): Promise<void> {
  if (auth === 'public') return;
  const supplied = String(ctx.req.headers.authorization ?? '').match(/^Bearer\s+(.+)$/i)?.[1];
  if (supplied) {
    if (bearer(ctx, supplied, auth)) return;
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
  const sid = ctx.cookies[SESSION_COOKIE];
  const row = sid ? await store.sessionUser(sha256(sid), new Date().toISOString()) : undefined;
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
