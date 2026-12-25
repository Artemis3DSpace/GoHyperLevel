import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import postgres from 'postgres';
import { HttpError } from './http.js';
import { translateSqlToPostgres } from './pg-sql.js';
import { PostgresOperationError } from './postgres.js';

export type Row = Record<string, any>;
export type Param = string | number | bigint | Uint8Array | boolean | null | undefined;

export interface DbConnectOptions {
  connectionString: string;
  schema?: string;
  maxConnections?: number;
  ssl?: string | boolean;
  skipMigrations?: boolean;
  migrationsDir?: string;
}

// Keep the packaged baseline independent of directory contents and the partial Drizzle journal.
const REQUIRED_MIGRATIONS = [
  '0000_magical_kid_colt.sql',
  '0001_literal_defaults.sql',
  '0002_converted_indexes.sql',
  '0003_guard_triggers.sql',
  '0004_cleanup_triggers.sql',
  '0005_postgres_compat_functions.sql',
  '0006_identity_columns.sql',
  '0007_pg_compat_fixes.sql',
  '0008_pg_sum_boolean.sql',
  '0009_pg_json_group_array.sql',
  '0010_module_triggers.sql',
  '0011_pm_triggers.sql',
  '0012_messages_fts.sql',
  '0013_pg_perf_indexes.sql',
  '0014_pg_task_indexes.sql',
  '0015_better_auth.sql',
  '0016_better_auth_hardening.sql',
  '0017_treg_usage.sql',
  '0018_treg_ledger.sql',
  '0019_treg_ledger_fixes.sql',
];

function migrationFiles(dir: string, packaged: boolean): string[] {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort() : [];
  if (!packaged) return files; // Custom migration sets can intentionally be partial or empty.
  const missing = REQUIRED_MIGRATIONS.filter((file) => {
    const path = resolve(dir, file);
    return !files.includes(file) || !statSync(path).isFile() || !readFileSync(path, 'utf8').trim();
  });
  if (missing.length) throw new Error(`Missing or empty required PostgreSQL migrations in ${dir}: ${missing.join(', ')}`);
  return files;
}

/** PGHL_RESULT_CACHE=0 turns the result cache (db.memo) off – the benchmarks use it to show the uncached cost. */
const MEMO_ON = process.env.PGHL_RESULT_CACHE !== '0';
const VALID_IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

type SqlHandle = postgres.Sql<any>;
type TxHandle = postgres.TransactionSql<any>;

function quoteIdent(name: string): string {
  if (!VALID_IDENT.test(name)) throw new Error(`Invalid SQL identifier: ${name}`);
  return `"${name}"`;
}

function parseSslOption(ssl: string | boolean | undefined): postgres.Options<any>['ssl'] {
  if (ssl === true || ssl === 'require' || ssl === '1' || ssl === 'true') return 'require';
  if (ssl === false || ssl === 'disable' || ssl === '0' || ssl === 'false') return false;
  if (ssl === 'prefer' || ssl === 'allow' || ssl === 'verify-full') return ssl;
  return undefined;
}

function splitStatements(sqlText: string): string[] {
  return sqlText
    .split('--> statement-breakpoint')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Asynchronous PostgreSQL wrapper preserving GoHyperLevel's Db query, JSON, memo, and transaction contracts. */
export class Db {
  readonly schema: string;
  private readonly sql: SqlHandle;
  private readonly txStore = new AsyncLocalStorage<TxHandle>();
  private writeEpoch = 0;
  private memos = new Map<string, { at: number; epoch: number; value: unknown }>();
  private closed = false;

  /** Queries slower than this (ms) go to `onSlow`; 0 = no timing (PGHL_SLOW_QUERY_MS, see core/perf.ts). */
  slowMs = 0;
  onSlow?: (sql: string, ms: number) => void;

  private constructor(sql: SqlHandle, schema: string) {
    this.sql = sql;
    this.schema = schema;
  }

  /** Connects to PostgreSQL (explicitly failing if unavailable) and ensures schema + baseline migrations. */
  static async connect(options: DbConnectOptions): Promise<Db> {
    const connectionString = (options.connectionString ?? '').trim();
    if (!connectionString) {
      throw new Error('PostgreSQL connection string is required (set DATABASE_URL or PGHL_POSTGRES_URL). SQLite fallback is disabled.');
    }
    const schema = (options.schema ?? 'public').trim() || 'public';
    if (!VALID_IDENT.test(schema)) {
      throw new Error(`Invalid PostgreSQL schema name: ${schema}`);
    }
    const max = options.maxConnections ?? 10;
    if (!Number.isInteger(max) || max < 1) {
      throw new Error('maxConnections must be a positive integer');
    }

    const migrationsDir = options.migrationsDir ?? resolve('./drizzle');
    const files = options.skipMigrations ? [] : migrationFiles(migrationsDir, options.migrationsDir === undefined);

    const sql = postgres(connectionString, {
      prepare: false,
      max,
      ssl: parseSslOption(options.ssl),
      connection: {
        search_path: `${quoteIdent(schema)}, public`,
      },
      onnotice: () => {},
      types: {
        bigint: {
          from: [20],
          parse: (raw: string) => Number(raw),
        },
        numeric: {
          from: [1700],
          parse: (raw: string) => Number(raw),
        },
      },
    });

    const db = new Db(sql, schema);
    try {
      await sql.unsafe('SELECT 1');
      if (files.length) {
        await db.runBaselineMigrations(migrationsDir, files);
      }
      return db;
    } catch (error) {
      await sql.end({ timeout: 2 }).catch(() => {});
      throw error;
    }
  }

  private current(): SqlHandle | TxHandle {
    return this.txStore.getStore() ?? this.sql;
  }

  /** Shared postgres.js pool for adapters (Better Auth Drizzle) that must honor the same schema search_path. */
  get client() {
    return this.sql;
  }
  /** Runs `fn` outside the current transaction context (used for deferred event listeners). */
  runOutsideTransaction<T>(fn: () => T): T {
    return this.txStore.exit(fn);
  }


  get inTransaction(): boolean {
    return this.txStore.getStore() !== undefined;
  }

  private async timed<T>(sql: string, fn: () => Promise<T>): Promise<T> {
    if (!this.slowMs) return fn();
    const t = performance.now();
    try {
      return await fn();
    } finally {
      const ms = performance.now() - t;
      if (ms > this.slowMs) this.onSlow?.(sql, ms);
    }
  }

  private async runBaselineMigrations(dir: string, files: string[]): Promise<void> {
    const qSchema = quoteIdent(this.schema);
    const conn = await this.sql.reserve();
    let locked = false;
    try {
      await conn.unsafe(`SELECT pg_advisory_lock(hashtext($1))`, [`gohyperlevel:pg-migrations:${this.schema}`]);
      locked = true;

      const schemaExists = await conn.unsafe<{ exists: boolean }[]>(
        `SELECT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = $1) AS exists`,
        [this.schema],
      );
      if (!schemaExists[0]?.exists) {
        await conn.unsafe(`CREATE SCHEMA IF NOT EXISTS ${qSchema}`);
      }

      await conn.unsafe(`SET search_path TO ${qSchema}, public`);
      await conn.unsafe(`CREATE TABLE IF NOT EXISTS ${qSchema}._pghl_pg_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`);
      const appliedRows = await conn.unsafe<{ name: string }[]>(`SELECT name FROM ${qSchema}._pghl_pg_migrations`);
      const applied = new Set(appliedRows.map((r) => r.name));

      // Existing imported schemas (e.g. migration_full_01) already contain the 688 baseline tables/triggers.
      if (!applied.has('0000_magical_kid_colt.sql')) {
        const reg = await conn.unsafe<{ tbl: string | null }[]>(`SELECT to_regclass('${qSchema}.locations')::text AS tbl`);
        if (reg[0]?.tbl) {
          const nowIso = new Date().toISOString();
          for (const baseline of [
            '0000_magical_kid_colt.sql',
            '0001_literal_defaults.sql',
            '0002_converted_indexes.sql',
            '0003_guard_triggers.sql',
            '0004_cleanup_triggers.sql',
          ]) {
            if (files.includes(baseline)) {
              await conn.unsafe(`INSERT INTO ${qSchema}._pghl_pg_migrations (name, applied_at) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [baseline, nowIso]);
              applied.add(baseline);
            }
          }
        }
      }

      for (const file of files) {
        if (applied.has(file)) continue;
        const raw = readFileSync(resolve(dir, file), 'utf8')
          .replace(/CREATE\s+SCHEMA\s+"migration_full_01"/gi, `CREATE SCHEMA IF NOT EXISTS ${qSchema}`)
          .replaceAll('"migration_full_01"', qSchema);
        // Execute DDL statements auto-committed outside a single giant transaction so large schemas stay well under PG max_locks_per_transaction.
        for (const stmt of splitStatements(raw)) {
          await conn.unsafe(stmt);
        }
        await conn.unsafe(`INSERT INTO ${qSchema}._pghl_pg_migrations (name, applied_at) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [
          file,
          new Date().toISOString(),
        ]);
      }
    } finally {
      if (locked) {
        await conn.unsafe(`SELECT pg_advisory_unlock(hashtext($1))`, [`gohyperlevel:pg-migrations:${this.schema}`]).catch(() => {});
      }
      conn.release();
    }
  }

  private async executeRaw(sql: string, params: Param[]) {
    const translated = translateSqlToPostgres(sql);
    const bound = norm(params);
    if (bound.length !== translated.paramCount) {
      throw new Error(`SQL parameter count mismatch: expected ${translated.paramCount}, got ${bound.length} for query: ${sql.slice(0, 160)}`);
    }
    try {
      return await this.current().unsafe(translated.text, bound as any[]);
    } catch (error) {
      throw new PostgresOperationError(error);
    }
  }

  async all<T = Row>(sql: string, ...params: Param[]): Promise<T[]> {
    return this.timed(sql, async () => Array.from(await this.executeRaw(sql, params)) as T[]);
  }

  async get<T = Row>(sql: string, ...params: Param[]): Promise<T | undefined> {
    return this.timed(sql, async () => {
      const rows = await this.executeRaw(sql, params);
      return rows[0] as T | undefined;
    });
  }

  async run(sql: string, ...params: Param[]): Promise<{ changes: number }> {
    return this.timed(sql, async () => {
      const res = await this.executeRaw(sql, params);
      this.writeEpoch++;
      return { changes: Number(res.count ?? 0) };
    });
  }

  async exec(sql: string): Promise<void> {
    await this.timed(sql, async () => {
      try {
        await this.current().unsafe(sql);
        this.writeEpoch++;
      } catch (error) {
        throw new PostgresOperationError(error);
      }
    });
  }

  async changeToken(): Promise<string> {
    return String(this.writeEpoch);
  }

  /**
   * Result cache for read-only aggregates (dashboards, overviews): `fn()` runs again after any write
   * or after `ttlMs`.
   */
  async memo<T>(key: string, ttlMs: number, fn: () => Promise<T> | T): Promise<T> {
    if (!MEMO_ON) return await fn();
    const epoch = this.writeEpoch;
    const hit = this.memos.get(key);
    if (hit && hit.epoch === epoch && Date.now() - hit.at < ttlMs) return hit.value as T;
    const value = await fn();
    this.memos.set(key, { at: Date.now(), epoch: this.writeEpoch === epoch ? epoch : -1, value });
    if (this.memos.size > 500) this.memos.delete(this.memos.keys().next().value!);
    return value;
  }

  async optimize(_all = false): Promise<void> {
    /* PostgreSQL autovacuum/autoanalyze manages planner statistics. */
  }

  async pragmas(): Promise<Record<string, unknown>> {
    const row = await this.get<{ version: string }>('SELECT version() AS version');
    return {
      engine: 'postgresql',
      schema: this.schema,
      version: row?.version ?? 'unknown',
    };
  }

  /** One transaction; called inside another, it becomes a PostgreSQL savepoint on that transaction. */
  async tx<T>(fn: (txDb: Db) => Promise<T> | T): Promise<T> {
    const parent = this.txStore.getStore();
    if (parent) {
      return parent.savepoint(async (sp) => this.txStore.run(sp, () => fn(this)));
    }
    return this.sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL search_path TO ${quoteIdent(this.schema)}, public`);
      return this.txStore.run(tx, () => fn(this));
    }) as Promise<T>;
  }

  /** Read-only transaction with statement timeout for user-supplied report queries. */
  async readOnlyTx<T>(fn: (txDb: Db) => Promise<T> | T, timeoutMs = 5000): Promise<T> {
    const ms = Math.max(100, Math.floor(timeoutMs));
    const parent = this.txStore.getStore();
    if (parent) {
      return parent.savepoint(async (sp) => {
        await sp.unsafe(`SET LOCAL statement_timeout = ${ms}`);
        return this.txStore.run(sp, () => fn(this));
      });
    }
    return this.sql.begin('READ ONLY', async (tx) => {
      await tx.unsafe(`SET LOCAL search_path TO ${quoteIdent(this.schema)}, public`);
      await tx.unsafe(`SET LOCAL statement_timeout = ${ms}`);
      return this.txStore.run(tx, () => fn(this));
    }) as Promise<T>;
  }

  async tableColumns(table: string): Promise<string[]> {
    const rows = await this.all<{ column_name: string }>(
      'SELECT column_name FROM information_schema.columns WHERE table_schema = ? AND table_name = ? ORDER BY ordinal_position',
      this.schema,
      table,
    );
    return rows.map((r) => r.column_name);
  }

  async tableExists(table: string): Promise<boolean> {
    const row = await this.get<{ ok: number }>(
      'SELECT 1 AS ok FROM information_schema.tables WHERE table_schema = ? AND table_name = ? LIMIT 1',
      this.schema,
      table,
    );
    return !!row;
  }

  async tableInfo(table: string): Promise<{ name: string; type: string; pk: number }[]> {
    const cols = await this.all<{ name: string; type: string; pos: number }>(
      `SELECT column_name AS name, data_type AS type, ordinal_position AS pos
       FROM information_schema.columns
       WHERE table_schema = ? AND table_name = ?
       ORDER BY ordinal_position`,
      this.schema,
      table,
    );
    const pks = await this.all<{ name: string; seq: number }>(
      `SELECT kcu.column_name AS name, kcu.ordinal_position AS seq
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
       WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = ? AND tc.table_name = ?
       ORDER BY kcu.ordinal_position`,
      this.schema,
      table,
    );
    const pkMap = new Map(pks.map((p, idx) => [p.name, idx + 1]));
    return cols.map((c) => ({ name: c.name, type: c.type, pk: pkMap.get(c.name) ?? 0 }));
  }

  async foreignKeyList(table: string): Promise<{ table: string; from: string; to: string | null; on_delete: string }[]> {
    return this.all<{ table: string; from: string; to: string | null; on_delete: string }>(
      `SELECT
         ccu.table_name AS "table",
         kcu.column_name AS "from",
         ccu.column_name AS "to",
         COALESCE(rc.delete_rule, 'NO ACTION') AS on_delete
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
       JOIN information_schema.constraint_column_usage ccu
         ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.table_schema
       LEFT JOIN information_schema.referential_constraints rc
         ON tc.constraint_name = rc.constraint_name AND tc.table_schema = rc.constraint_schema
       WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = ? AND tc.table_name = ?
       ORDER BY kcu.ordinal_position`,
      this.schema,
      table,
    );
  }

  /** Insert a plain object; objects/arrays are stored as JSON text. */
  async insert(table: string, row: Row): Promise<{ changes: number }> {
    const keys = Object.keys(row).filter((k) => row[k] !== undefined);
    if (!keys.length) throw new Error('Insert requires at least one column');
    const sql = `INSERT INTO ${quoteIdent(table)} (${keys.map(quoteIdent).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
    return this.run(sql, ...keys.map((k) => toSql(row[k])));
  }

  /** Updates one row by id; with `locationId` only when it belongs to that sub-account. */
  async update(table: string, id: string, patch: Row, locationId?: string): Promise<number> {
    const keys = Object.keys(patch).filter((k) => patch[k] !== undefined);
    const tbl = quoteIdent(table);
    if (!keys.length) {
      return (await this.get(`SELECT id FROM ${tbl} WHERE id = ?${locationId ? ' AND location_id = ?' : ''}`, id, ...(locationId ? [locationId] : []))) ? 1 : 0;
    }
    const scope = locationId ? ' AND location_id = ?' : '';
    const sql = `UPDATE ${tbl} SET ${keys.map((k) => `${quoteIdent(k)} = ?`).join(', ')} WHERE id = ?${scope}`;
    return (await this.run(sql, ...keys.map((k) => toSql(patch[k])), id, ...(locationId ? [locationId] : []))).changes;
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    this.memos.clear();
    await this.sql.end({ timeout: 5 });
  }
}

export function toSql(v: unknown): Param {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'object' && !(v instanceof Uint8Array)) return JSON.stringify(v);
  return v as Param;
}

function norm(params: Param[]): (string | number | Uint8Array | null)[] {
  return params.map((p) => {
    if (p === undefined || p === null) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (typeof p === 'bigint') return Number(p);
    // A plain object or array is never a column value.
    if (typeof p === 'object' && !ArrayBuffer.isView(p)) throw new HttpError(400, 'Ungültiger Wert: erwartet wird Text oder eine Zahl');
    return p;
  });
}

/** Parse the JSON columns named in `cols` of a row (in place) and return it. */
export function parseJson<T extends Row | undefined>(row: T, cols: string[]): T {
  if (!row) return row;
  for (const c of cols) {
    const v = row[c];
    if (typeof v === 'string') {
      try {
        (row as Row)[c] = JSON.parse(v);
      } catch {
        /* leave as text */
      }
    }
  }
  return row;
}

export function parseRows<T extends Row>(rows: T[], cols: string[]): T[] {
  return rows.map((r) => parseJson(r, cols));
}
