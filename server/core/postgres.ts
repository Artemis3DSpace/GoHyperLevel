import postgres from 'postgres';
import { sql, type SQL } from 'drizzle-orm';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { migrate as migrateDrizzle } from 'drizzle-orm/postgres-js/migrator';
import type { MigrationConfig } from 'drizzle-orm/migrator';
import { POSTGRES_GUARD_ERRORS } from './postgres-guard-errors.js';

type Row = Record<string, unknown>;
type TableName = readonly [string, ...string[]];

export class PostgresOperationError extends Error {
  readonly code?: string;
  /** Column named by a constraint error when PostgreSQL reports one. */
  readonly column?: string;
  constructor(error: unknown) {
    const cause = typeof error === 'object' && error !== null && 'cause' in error ? (error as { cause?: unknown }).cause : error;
    const c = typeof cause === 'object' && cause !== null ? (cause as Record<string, unknown>) : {};
    const rawCode = c.code;
    const code = typeof rawCode === 'string' && /^[A-Z0-9]{5}$/.test(rawCode) ? rawCode : undefined;
    const guardMessage = code && Object.hasOwn(POSTGRES_GUARD_ERRORS, code) ? POSTGRES_GUARD_ERRORS[code] : undefined;
    super(guardMessage ?? 'PostgreSQL operation failed', { cause: error });
    this.name = 'PostgresOperationError';
    this.code = code;
    const msg = typeof c.message === 'string' ? c.message : '';
    const col = typeof c.column_name === 'string' ? c.column_name : /column "([^"]+)"/.exec(msg)?.[1];
    this.column = col || undefined;
  }
}

/** Decode JSON-text columns while retaining non-JSON values, matching the SQLite helper. */
export function parsePostgresJson(row: Row | undefined, keys: readonly string[]): Row | undefined {
  if (!row) return undefined;
  for (const key of keys) {
    const value = row[key];
    if (typeof value !== 'string') continue;
    try { row[key] = JSON.parse(value); } catch { /* preserve malformed or non-JSON text */ }
  }
  return row;
}

/** SQLite's object helpers store objects and arrays as JSON text. */
function columnValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value !== null && typeof value === 'object' && !(value instanceof Uint8Array)) return JSON.stringify(value);
  return value;
}

function tableName(parts: TableName): SQL {
  if (parts.some(part => !part || part.includes('\0'))) throw new Error('Invalid table identifier');
  return sql.join(parts.map(part => sql.identifier(part)), sql`.`);
}

function columns(row: Row): [string, unknown][] {
  return Object.entries(row).filter(([, value]) => value !== undefined);
}


/** Bind compiler-produced placeholder markers without interpreting quoted text as parameters. */
export function bindStaticQuery(query: string, params: readonly unknown[]): SQL {
  const parts: SQL[] = [];
  let start = 0, i = 0, index = 0;
  while (i < query.length) {
    const ch = query[i];
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i++;
      let closed = false;
      while (i < query.length) {
        if (query[i] === quote) {
          if (query[i + 1] === quote) { i += 2; continue; }
          i++; closed = true; break;
        }
        if (query[i] === '\\' && quote === "'") throw new Error('Backslash string literals need explicit SQL fragments');
        i++;
      }
      if (!closed) throw new Error('Unterminated SQL quote');
      continue;
    }
    if (query.startsWith('--', i)) {
      const end = query.indexOf('\n', i + 2);
      i = end < 0 ? query.length : end + 1;
      continue;
    }
    if (query.startsWith('/*pghl-bind*/?', i)) {
      if (index >= params.length) throw new Error('Not enough SQL parameters');
      const value = params[index++];
      if (value !== null && typeof value === 'object' && !(value instanceof Uint8Array)) throw new Error('Invalid SQL parameter');
      parts.push(sql.raw(query.slice(start, i)), sql`${columnValue(value)}`);
      i += '/*pghl-bind*/?'.length; start = i;
      continue;
    }
    if (query.startsWith('/*', i)) {
      let depth = 1; i += 2;
      while (i < query.length && depth) {
        if (query.startsWith('/*', i)) { depth++; i += 2; }
        else if (query.startsWith('*/', i)) { depth--; i += 2; }
        else i++;
      }
      if (depth) throw new Error('Unterminated SQL comment');
      continue;
    }
    if (ch === '$') {
      const tag = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(query.slice(i))?.[0];
      if (tag) {
        const end = query.indexOf(tag, i + tag.length);
        if (end < 0) throw new Error('Unterminated dollar quote');
        i = end + tag.length; continue;
      }
      if (/^\$\d/.test(query.slice(i))) throw new Error('Numbered parameters require a Drizzle SQL fragment');
    }
    if (ch === '?') throw new Error('Unmarked question mark requires a Drizzle SQL fragment');
    i++;
  }
  if (index !== params.length) throw new Error('Too many SQL parameters');
  parts.push(sql.raw(query.slice(start)));
  return sql.join(parts, sql``);
}

/** Static converted SQL uses marked parameters; dynamic queries must be Drizzle SQL fragments. */
function createContract(connection: PostgresJsDatabase) {
  async function execute(query: SQL | string, ...params: unknown[]) {
    if (typeof query !== 'string' && params.length) throw new Error('SQL fragments cannot take positional parameters');
    const bound = typeof query === 'string' ? bindStaticQuery(query, params) : query;
    try { return await connection.execute(bound); } catch (error) { throw new PostgresOperationError(error); }
  }
  async function all(query: SQL | string, ...params: unknown[]): Promise<Row[]> {
    return Array.from(await execute(query, ...params));
  }
  async function get(query: SQL | string, ...params: unknown[]): Promise<Row | undefined> {
    return (await all(query, ...params))[0];
  }
  async function run(query: SQL | string, ...params: unknown[]): Promise<{ changes: number }> {
    const result = await execute(query, ...params);
    if (result.count === null) throw new Error('PostgreSQL did not report an affected-row count');
    return { changes: result.count };
  }
  async function insert(table: TableName, row: Row): Promise<{ changes: number }> {
    const entries = columns(row);
    if (!entries.length) throw new Error('Insert requires at least one column');
    const names = sql.join(entries.map(([key]) => sql.identifier(key)), sql`, `);
    const values = sql.join(entries.map(([, value]) => sql`${columnValue(value)}`), sql`, `);
    return run(sql`INSERT INTO ${tableName(table)} (${names}) VALUES (${values})`);
  }
  async function update(table: TableName, id: string, patch: Row, locationId?: string): Promise<number> {
    const entries = columns(patch);
    const scope = locationId === undefined ? sql`` : sql` AND ${sql.identifier('location_id')} = ${locationId}`;
    if (!entries.length) return (await get(sql`SELECT 1 FROM ${tableName(table)} WHERE ${sql.identifier('id')} = ${id}${scope}`)) ? 1 : 0;
    const values = sql.join(entries.map(([key, value]) => sql`${sql.identifier(key)} = ${columnValue(value)}`), sql`, `);
    return (await run(sql`UPDATE ${tableName(table)} SET ${values} WHERE ${sql.identifier('id')} = ${id}${scope}`)).changes;
  }
  async function remove(table: TableName, id: string, locationId?: string): Promise<number> {
    const scope = locationId === undefined ? sql`` : sql` AND ${sql.identifier('location_id')} = ${locationId}`;
    return (await run(sql`DELETE FROM ${tableName(table)} WHERE ${sql.identifier('id')} = ${id}${scope}`)).changes;
  }
  /** Serialize migrations across app instances and keep all steps in the caller's transaction. */
  async function migrate(config: MigrationConfig): Promise<void> {
    await connection.transaction(async transaction => {
      await transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtext('gohyperlevel:drizzle-migrations'))`);
      await migrateDrizzle(transaction, config);
    });
  }
  async function tx<T>(work: (transaction: PostgresContract) => Promise<T>): Promise<T> {
    return connection.transaction(transaction => work(createContract(transaction)));
  }
  return { execute, get, all, run, insert, update, remove, migrate, tx, transaction: tx };
}

export type PostgresContract = ReturnType<typeof createContract>;

/** Experimental asynchronous boundary; the existing application still uses SQLite. */
export function createPostgresDatabase(connectionString: string, options: { maxConnections?: number; prepare?: boolean } = {}) {
  if (!connectionString) throw new Error('A PostgreSQL connection string is required');
  const max = options.maxConnections ?? 5;
  if (!Number.isInteger(max) || max < 1) throw new Error('maxConnections must be a positive integer');
  const client = postgres(connectionString, { prepare: options.prepare ?? false, max });
  const contract = createContract(drizzle(client));
  return { ...contract, close: () => client.end() };
}
