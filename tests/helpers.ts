import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { AddressInfo } from 'node:net';
import postgres from 'postgres';
import { createApp, type Config } from '../server/core/app.js';
import { addDaysYmd, ymdInTz } from '../server/core/time.js';
import { MODULES } from '../server/modules/index.js';

export const DEFAULT_TEST_DATABASE_URL = process.env.DATABASE_URL || process.env.PGHL_POSTGRES_URL || 'postgresql:///pghl_migration_20261216?host=/tmp';

const VALID_IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const qIdent = (name: string) => {
  if (!VALID_IDENT.test(name)) throw new Error(`Invalid SQL identifier: ${name}`);
  return `"${name}"`;
};

const migratedWorkerSchemas = new Set<string>();
const activeSchemaSlots = new Set<number>();

function acquireSchemaSlot(): { slot: number; suffix: string } {
  let slot = 0;
  while (activeSchemaSlots.has(slot)) slot++;
  activeSchemaSlots.add(slot);
  return { slot, suffix: slot === 0 ? '' : `s${slot}` };
}

export function testWorkerSchema(suffix = ''): string {
  const workerId = String(process.env.VITEST_POOL_ID || '1').replace(/[^A-Za-z0-9_]/g, '_');
  const raw = suffix ? `pghl_test_w${workerId}_${suffix.replace(/[^A-Za-z0-9_]/g, '_')}` : `pghl_test_w${workerId}`;
  return raw.slice(0, 63);
}

/**
 * Truncates only non-empty user tables in `schema` (in <= 5-table auto-committed chunks so PG `max_locks_per_transaction = 64`
 * is never exhausted), preserving `_pghl_pg_migrations`. Returns true when all baseline migrations are already applied.
 */
export async function resetPostgresSchema(databaseUrl: string, schema: string): Promise<boolean> {
  const qSchema = qIdent(schema);
  const expectedFiles = existsSync(resolve('./drizzle'))
    ? readdirSync(resolve('./drizzle'))
        .filter((f) => /^\d+_.+\.sql$/.test(f))
        .sort()
    : [];
  const sql = postgres(databaseUrl, { prepare: false, max: 1, onnotice: () => {} });
  try {
    const [{ exists }] = await sql<{ exists: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = ${schema}) AS exists
    `;
    if (!exists) return false;

    const [{ mig }] = await sql<{ mig: string | null }[]>`
      SELECT to_regclass(${`${qSchema}._pghl_pg_migrations`})::text AS mig
    `;
    const applied = mig
      ? new Set((await sql.unsafe<{ name: string }[]>(`SELECT name FROM ${qSchema}._pghl_pg_migrations`)).map((r) => r.name))
      : new Set<string>();
    const allApplied = expectedFiles.length > 0 && expectedFiles.every((f) => applied.has(f));

    const tableRows = await sql<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables
      WHERE schemaname = ${schema} AND tablename != '_pghl_pg_migrations'
      ORDER BY tablename
    `;
    const tables = tableRows.map((r) => r.tablename);
    const nonEmpty: string[] = [];
    for (let i = 0; i < tables.length; i += 40) {
      const batch = tables.slice(i, i + 40);
      const union = batch
        .map((t) => `SELECT '${t.replace(/'/g, "''")}'::text AS t WHERE EXISTS (SELECT 1 FROM ${qSchema}.${qIdent(t)} LIMIT 1)`)
        .join(' UNION ALL ');
      const hits = await sql.unsafe<{ t: string }[]>(union);
      for (const h of hits) nonEmpty.push(`${qSchema}.${qIdent(h.t)}`);
    }

    if (nonEmpty.length) {
      // DELETE with FK triggers disabled avoids TRUNCATE's CASCADE lock storm (which can exhaust PG's lock table
      // when many non-empty tables reference locations/contacts and several test workers reset in parallel).
      // Non-superuser roles cannot set session_replication_role, so fall back cleanly to TRUNCATE ... CASCADE.
      try {
        await sql.unsafe(`SET session_replication_role = replica`);
        for (const table of nonEmpty) await sql.unsafe(`DELETE FROM ${table}`);
        await sql.unsafe(`SET session_replication_role = origin`);
      } catch (err: any) {
        if (err?.code === '42501') {
          await sql.unsafe(`TRUNCATE TABLE ${nonEmpty.join(', ')} RESTART IDENTITY CASCADE`);
        } else {
          throw err;
        }
      }
    }

    if (allApplied) migratedWorkerSchemas.add(`${databaseUrl}::${schema}`);
    return allApplied;
  } finally {
    await sql.end({ timeout: 2 }).catch(() => {});
  }
}

/**
 * Moves `new Date()` / `Date.now()` to an instant that then keeps running at full millisecond resolution (a fixed offset to the
 * real clock; timers are untouched, and message/row timestamps stay distinct), so a test can run at 22:30 UTC = 00:30 the next
 * day in Berlin whatever the real time is. SQLite's own `'now'` keeps the real time. Undo with `unpinClock()`.
 */
const RealDate = Date;
export function pinClock(iso: string) {
  unpinClock();
  const offset = RealDate.parse(iso) - RealDate.now();
  const now = () => RealDate.now() + offset;
  const Pinned = function (this: unknown, ...args: unknown[]) {
    if (!new.target) return new RealDate(now()).toString();
    return Reflect.construct(RealDate, args.length ? args : [now()], new.target);
  } as any;
  Object.setPrototypeOf(Pinned, RealDate);
  Pinned.prototype = RealDate.prototype;
  Pinned.now = now;
  globalThis.Date = Pinned as DateConstructor;
}
export function unpinClock() {
  globalThis.Date = RealDate;
}
// PGHL_TEST_NOW=2026-06-15T22:30:00Z npx vitest run tests/mobile.test.ts … runs a file at that instant. Pinned when this module loads,
// i.e. before the test file's own top-level `new Date()` (an explicit pinClock in a test wins from then on).
if (process.env.PGHL_TEST_NOW) pinClock(process.env.PGHL_TEST_NOW);

/** The date (YYYY-MM-DD) in Berlin – the default sub-account's zone – `offsetDays` from today. Tests must not take "today" from the UTC date. */
export const berlinDay = (offsetDays = 0, at = new Date()) => addDaysYmd(ymdInTz(at, 'Europe/Berlin'), offsetDays);

export async function startTestApp(overrides: Partial<Config> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pghl-'));
  const databaseUrl = overrides.databaseUrl ?? DEFAULT_TEST_DATABASE_URL;
  const leased = overrides.postgresSchema ? undefined : acquireSchemaSlot();
  const postgresSchema = overrides.postgresSchema ?? testWorkerSchema(leased!.suffix);
  const cacheKey = `${databaseUrl}::${postgresSchema}`;
  let skipMigrations = overrides.skipMigrations;
  let instance: Awaited<ReturnType<typeof createApp>> | undefined;
  try {
    if (skipMigrations === undefined) {
      const alreadyMigrated = await resetPostgresSchema(databaseUrl, postgresSchema);
      skipMigrations = alreadyMigrated || migratedWorkerSchemas.has(cacheKey);
    }
    instance = await createApp(
      {
        port: 0,
        host: '127.0.0.1',
        dataDir: dir,
        databaseUrl,
        postgresSchema,
        postgresMaxConnections: overrides.postgresMaxConnections ?? 4,
        skipMigrations,
        baseUrl: 'http://localhost',
        webDir: join(dir, 'web'),
        behindProxy: false,
        tickMs: 0,
        secret: 'test-secret',
        ...overrides,
      },
      MODULES,
    );
  } catch (err) {
    if (leased) activeSchemaSlots.delete(leased.slot);
    throw err;
  }
  migratedWorkerSchemas.add(cacheKey);
  const server = await instance.listen();
  const port = (server.address() as AddressInfo).port;
  const base = `http://127.0.0.1:${port}`;
  let cookie = '';
  let locationId = '';

  async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = await fetch(base + path, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-pghl': '1',
        ...(cookie ? { cookie } : {}),
        ...(locationId ? { 'x-location-id': locationId } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual',
    });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = r.headers.get('content-type') ?? '';
    const data = type.includes('json') ? await r.json() : await r.text();
    return { status: r.status, data: data as any, headers: r.headers };
  }

  const api = {
    get: async (p: string, h?: Record<string, string>) => (await call('GET', p, undefined, h)),
    post: async (p: string, b?: unknown, h?: Record<string, string>) => (await call('POST', p, b ?? {}, h)),
    patch: async (p: string, b?: unknown) => (await call('PATCH', p, b ?? {})),
    put: async (p: string, b?: unknown) => (await call('PUT', p, b ?? {})),
    del: async (p: string) => (await call('DELETE', p)),
    raw: (p: string, init?: RequestInit) => fetch(base + p, init),
    setLocation: (l: string) => (locationId = l),
    clearCookie: () => (cookie = ''),
    get location() {
      return locationId;
    },
    get cookie() {
      return cookie;
    },
  };

  async function setup() {
    const r = await api.post('/api/auth/setup', { email: 'chef@example.com', password: 'geheim123', name: 'Chef', locationName: 'Testfirma' });
    if (r.status !== 200) throw new Error(JSON.stringify(r.data));
    const me = await api.get('/api/me');
    api.setLocation(me.data.locations[0].id);
    return me.data;
  }

  return {
    app: instance.app,
    api,
    base,
    setup,
    async close() {
      try {
        await instance!.close();
      } finally {
        if (leased) activeSchemaSlots.delete(leased.slot);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}
