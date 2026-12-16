import { sql } from 'drizzle-orm';
import { SESSION_COOKIE, type App } from '../core/app.js';
import { HttpError, type Auth, type Ctx, type User } from '../core/http.js';
import type { PostgresContract } from '../core/postgres.js';
import { sha256 } from '../core/util.js';

function strings(value: unknown): string[] | null {
  try {
    const decoded: unknown = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(decoded) || !decoded.every(item => typeof item === 'string')) return null;
    return decoded;
  } catch { return null; }
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const left = [...a].sort(), right = [...b].sort();
  return left.every((value, index) => value === right[index]);
}

/** The PostgreSQL principal must agree with SQLite until all guards and policies move together. */
async function matchingUser(pg: PostgresContract, schema: string, user: User): Promise<void> {
  const row = await pg.get(sql`SELECT id, email, role, locations, permissions FROM ${sql.identifier(schema)}.${sql.identifier('users')} WHERE id = ${user.id}`);
  const locations = strings(row?.locations);
  const permissions = row?.permissions === null ? null : strings(row?.permissions);
  const permissionsMatch = user.permissions === null ? row?.permissions === null : permissions !== null && sameSet(user.permissions, permissions);
  if (!row || row.id !== user.id || row.email !== user.email || row.role !== user.role || !locations || !sameSet(user.locations, locations) || !permissionsMatch) {
    throw new HttpError(403, 'Experimental authentication stores disagree');
  }
}

/** Optional local-only intersection: no SQLite-authenticated request is accepted without PostgreSQL verification. */
export function installExperimentalPgAuthentication(app: App, pg: PostgresContract, schema: string) {
  if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost', '::1'].includes(app.config.host) || app.config.localGuestAccess || app.config.behindProxy || app.config.cloudMode || !/^migration_[a-z0-9_]+$/.test(schema) || !app.services.experimentalPgContacts) {
    throw new Error('Experimental PostgreSQL authentication requires the isolated Contacts runtime without guest access');
  }
  const sessions = sql`${sql.identifier(schema)}.${sql.identifier('sessions')}`;
  const users = sql`${sql.identifier(schema)}.${sql.identifier('users')}`;
  const locations = sql`${sql.identifier(schema)}.${sql.identifier('locations')}`;
  const keys = sql`${sql.identifier(schema)}.${sql.identifier('api_keys')}`;
  app.services.experimentalPgAuth = async (ctx: Ctx, auth: Auth) => {
    if (auth === 'public') return;
    const bearer = String(ctx.req.headers.authorization ?? '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (bearer) {
      const hash = sha256(bearer);
      const local = (await app.db.get('SELECT id, location_id, user_id, scope FROM api_keys WHERE key_hash = ?', hash));
      const key = await pg.get(sql`SELECT id, location_id, user_id, scope FROM ${keys} WHERE key_hash = ${hash}`);
      if (!local || !key || local.id !== key.id || local.location_id !== key.location_id || local.user_id !== key.user_id || local.scope !== key.scope || ctx.locationId !== key.location_id) throw new HttpError(401, 'Experimental API key verification failed');
      if (ctx.user) await matchingUser(pg, schema, ctx.user);
      else if (key.user_id !== null) throw new HttpError(401, 'Experimental API key verification failed');
      await pg.run(sql`UPDATE ${keys} SET last_used_at = ${new Date().toISOString()} WHERE id = ${key.id}`);
    } else {
      const sid = ctx.cookies[SESSION_COOKIE];
      if (!sid || !ctx.user) throw new HttpError(401, 'Experimental session verification failed');
      const session = await pg.get(sql`SELECT u.id FROM ${sessions} s JOIN ${users} u ON u.id = s.user_id WHERE s.token_hash = ${sha256(sid)} AND s.expires_at > ${new Date().toISOString()}`);
      if (!session || session.id !== ctx.user.id) throw new HttpError(401, 'Experimental session verification failed');
      await matchingUser(pg, schema, ctx.user);
    }
    if (auth === 'location' && !(await pg.get(sql`SELECT id FROM ${locations} WHERE id = ${ctx.locationId}`))) throw new HttpError(404, 'Sub-Account nicht gefunden');
    ctx.res.setHeader('x-pghl-auth-source', 'postgresql-and-sqlite');
  };
}
