import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { authenticateRequest, createAuthenticationStore } from '../server/core/authentication.js';
import type { Ctx } from '../server/core/http.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { sha256 } from '../server/core/util.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only an isolated migration database is permitted');

function request(options: { cookie?: string; authorization?: string; location?: string; method?: string; csrf?: string } = {}): Ctx {
  const headers = { authorization: options.authorization, 'x-location-id': options.location, 'x-pghl': options.csrf };
  return { req: { headers }, method: options.method ?? 'GET', query: new URLSearchParams(), cookies: options.cookie ? { pghl_session: options.cookie } : {}, locationId: '', viaApiKey: false, ip: '127.0.0.1' } as Ctx;
}

describe.skipIf(!isolated)('PostgreSQL authentication store', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('authenticates PostgreSQL-only sessions and keys, then observes permission changes and revocation', async () => {
    const unique = randomUUID(), loc = `auth-loc-${unique}`, other = `auth-other-${unique}`, user = `auth-user-${unique}`;
    const token = `session-${unique}`, key = `key-${unique}`, at = new Date().toISOString();
    await expect(pg.tx(async tx => {
      await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
      await tx.execute(sql`SET LOCAL search_path TO migration_full_01, pg_catalog`);
      for (const id of [loc, other]) await tx.insert(['migration_full_01', 'locations'], { id, name: id, timezone: 'Europe/London', settings: {}, created_at: at });
      await tx.insert(['migration_full_01', 'users'], { id: user, email: `${unique}@example.test`, name: 'Postgres only', password_hash: 'unused', role: 'member', locations: [loc], permissions: ['contacts'], totp_enabled: 0, password_set: 1, created_at: at });
      await tx.insert(['migration_full_01', 'sessions'], { token_hash: sha256(token), user_id: user, created_at: at, ip: '', user_agent: '', auth_method: 'password', auth_mfa: 0, expires_at: '2999-01-01T00:00:00.000Z' });
      await tx.insert(['migration_full_01', 'api_keys'], { id: `key-${unique}`, location_id: loc, name: 'test', key_hash: sha256(key), prefix: 'test', created_at: at, user_id: user, scope: 'read' });
      const store = createAuthenticationStore(tx);
      const options = { store, bearer: () => false, relay: () => false };
      const valid = request({ cookie: token, location: loc });
      await authenticateRequest(valid, 'location', options);
      expect(valid.user?.id).toBe(user);
      expect(valid.user?.permissions).toEqual(['contacts']);
      await expect(authenticateRequest(request({ cookie: token, location: other }), 'location', options)).rejects.toMatchObject({ status: 403 });
      await expect(authenticateRequest(request({ cookie: token, method: 'POST' }), 'user', options)).rejects.toMatchObject({ status: 403 });
      const api = request({ authorization: `Bearer ${key}` });
      await authenticateRequest(api, 'location', options);
      expect(api.user?.id).toBe(user);
      expect(api.scope).toBe('read');
      expect((await tx.get(sql`SELECT last_used_at FROM migration_full_01.api_keys WHERE key_hash=${sha256(key)}`))?.last_used_at).toBeTruthy();
      await tx.run(sql`UPDATE migration_full_01.users SET permissions=${JSON.stringify(['dashboard'])} WHERE id=${user}`);
      const changed = request({ cookie: token, location: loc });
      await authenticateRequest(changed, 'location', options);
      expect(changed.user?.permissions).toEqual(['dashboard']);
      await tx.run(sql`UPDATE migration_full_01.sessions SET expires_at=${'2000-01-01T00:00:00.000Z'} WHERE token_hash=${sha256(token)}`);
      await expect(authenticateRequest(request({ cookie: token, location: loc }), 'location', options)).rejects.toMatchObject({ status: 401 });
      await tx.run(sql`UPDATE migration_full_01.sessions SET expires_at=${'2999-01-01T00:00:00.000Z'} WHERE token_hash=${sha256(token)}`);
      await store.revokeSession(sha256(token));
      await expect(authenticateRequest(request({ cookie: token, location: loc }), 'location', options)).rejects.toMatchObject({ status: 401 });
      throw new Error('rollback authentication fixtures');
    })).rejects.toThrow('rollback authentication fixtures');
  });
});
