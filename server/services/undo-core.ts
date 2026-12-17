import { createHash } from 'node:crypto';
import type { Db, Row } from '../core/db.js';

/**
 * Building blocks of the undo journal (modules/undo.ts): what a "snapshot" of a record is, how the
 * rows a delete takes along are found and put back, and how two snapshots are compared.
 *
 * A snapshot is plain JSON: the changed row, "parts" (small related sets that belong to it, e.g. the
 * assignees of a task) and – only for deletes – "kids": the rows the foreign keys (ON DELETE CASCADE)
 * remove with it, plus the rows whose link is set to NULL (ON DELETE SET NULL). That is what makes
 * "delete contact → undo" bring notes, tasks and deals back with the same ids. The journal keeps only
 * the changed rows, never copies of whole tables.
 */

export interface PartData {
  table: string;
  pk: string[];
  /** Only these columns are stored and restored (the rest of the row is left alone). */
  cols?: string[];
  /** `replace`: the set is exactly as snapshotted (extra rows are removed); `patch`: only the stored columns of existing rows are set. */
  mode: 'replace' | 'patch';
  /** Takes part in the "did it change since" comparison (false for parts that are only read when a request touches them). */
  fp: boolean;
  rows: Row[];
}

export interface NullRef {
  table: string;
  pk: Record<string, unknown>;
  col: string;
  value: unknown;
}

export interface Snapshot {
  v: 1;
  entity: string;
  id: string;
  row: Row;
  parts?: Record<string, PartData>;
  kids?: Record<string, Row[]>;
  nulls?: NullRef[];
  /** Entity specific data (e.g. the next occurrence a recurring task spawned). */
  extra?: Record<string, unknown>;
}

export class TooBig extends Error {
  constructor() {
    super('Too many linked records for Trash');
  }
}

export const LIMITS = { rows: 20_000, bytes: 8_000_000 };

// --- schema knowledge ------------------------------------------------------------------------------

interface TableMeta {
  cols: string[];
  pk: string[];
}
interface Fk {
  child: string;
  from: string;
  to: string | null;
  onDelete: string;
}
interface SchemaInfo {
  tables: Map<string, TableMeta>;
  fks: Map<string, Fk[]>;
}
const schemaInfoCache = new WeakMap<Db, Promise<SchemaInfo>>();

/** Loads all columns, primary keys and foreign keys of the schema in two queries (instead of two per table). */
async function schemaInfo(db: Db): Promise<SchemaInfo> {
  let pending = schemaInfoCache.get(db);
  if (!pending) {
    pending = (async () => {
      const columns = await db.all<{ table: string; name: string; pk: number }>(
        `SELECT c.table_name AS "table", c.column_name AS name, COALESCE(pk.seq, 0) AS pk
         FROM information_schema.columns c
         LEFT JOIN (
           SELECT kcu.table_schema, kcu.table_name, kcu.column_name, kcu.ordinal_position AS seq
           FROM information_schema.table_constraints tc
           JOIN information_schema.key_column_usage kcu
             ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
           WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = ?
         ) pk ON pk.table_schema = c.table_schema AND pk.table_name = c.table_name AND pk.column_name = c.column_name
         WHERE c.table_schema = ?
         ORDER BY c.table_name, c.ordinal_position`,
        db.schema,
        db.schema,
      );
      const building = new Map<string, { cols: string[]; pk: { name: string; seq: number }[] }>();
      for (const c of columns) {
        let t = building.get(c.table);
        if (!t) building.set(c.table, (t = { cols: [], pk: [] }));
        t.cols.push(c.name);
        if (Number(c.pk) > 0) t.pk.push({ name: c.name, seq: Number(c.pk) });
      }
      const tables = new Map<string, TableMeta>();
      for (const [name, t] of building) tables.set(name, { cols: t.cols, pk: t.pk.sort((a, b) => a.seq - b.seq).map((c) => c.name) });

      const rows = await db.all<{ child: string; from: string; table: string; to: string | null; on_delete: string }>(
        `SELECT child.relname AS child, ca.attname AS "from", parent.relname AS "table", pa.attname AS "to",
                CASE con.confdeltype
                  WHEN 'c' THEN 'CASCADE' WHEN 'n' THEN 'SET NULL' WHEN 'r' THEN 'RESTRICT'
                  WHEN 'd' THEN 'SET DEFAULT' ELSE 'NO ACTION'
                END AS on_delete
         FROM pg_constraint con
         JOIN pg_class child ON child.oid = con.conrelid
         JOIN pg_namespace cn ON cn.oid = child.relnamespace
         JOIN pg_class parent ON parent.oid = con.confrelid
         JOIN unnest(con.conkey, con.confkey) WITH ORDINALITY AS k(from_attnum, to_attnum, ord) ON true
         JOIN pg_attribute ca ON ca.attrelid = con.conrelid AND ca.attnum = k.from_attnum
         JOIN pg_attribute pa ON pa.attrelid = con.confrelid AND pa.attnum = k.to_attnum
         WHERE con.contype = 'f' AND cn.nspname = ?
         ORDER BY child.relname, con.conname, k.ord`,
        db.schema,
      );
      const fks = new Map<string, Fk[]>();
      for (const fk of rows) {
        const list = fks.get(fk.table) ?? [];
        list.push({ child: fk.child, from: fk.from, to: fk.to, onDelete: String(fk.on_delete).toUpperCase() });
        fks.set(fk.table, list);
      }
      return { tables, fks };
    })();
    schemaInfoCache.set(db, pending);
    pending.catch(() => schemaInfoCache.delete(db));
  }
  return pending;
}

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;

export async function tableMeta(db: Db, table: string): Promise<TableMeta> {
  return (await schemaInfo(db)).tables.get(table) ?? { cols: [], pk: [] };
}

/** Tables that point at `table` with a foreign key (and what happens to them when a row is deleted). */
export async function fkChildren(db: Db, table: string): Promise<Fk[]> {
  return (await schemaInfo(db)).fks.get(table) ?? [];
}

// --- row encoding ------------------------------------------------------------------------------------

export function encodeRow(row: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) out[k] = v instanceof Uint8Array ? { __b64: Buffer.from(v).toString('base64') } : typeof v === 'bigint' ? Number(v) : v;
  return out;
}
export function decodeRow(row: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) out[k] = v && typeof v === 'object' && typeof (v as any).__b64 === 'string' ? Buffer.from((v as any).__b64, 'base64') : v;
  return out;
}

const size = (row: Row) => {
  let n = 16;
  for (const v of Object.values(row)) n += typeof v === 'string' ? v.length : 8;
  return n;
};
const keyOf = (row: Row, pk: string[]) => (pk.length ? JSON.stringify(pk.map((c) => row[c])) : JSON.stringify(row));
const chunks = <T>(xs: T[], n = 400): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
};

// --- what a delete takes along ----------------------------------------------------------------------------

/** Tables whose rows are credentials of the deleted person: never copied into the journal. */
export const NEVER_KEEP = new Set(['member_sessions', 'member_login_tokens', 'sessions', 'chat_visitors']);

/**
 * The rows the database removes (CASCADE) or detaches (SET NULL) when `rows` of `table` are deleted,
 * found by walking the foreign keys breadth first (so parents come before their children).
 */
export async function collectKids(db: Db, table: string, rows: Row[], skip: Set<string> = NEVER_KEEP): Promise<{ kids: Record<string, Row[]>; nulls: NullRef[] }> {
  const kids: Record<string, Row[]> = {};
  const nulls: NullRef[] = [];
  const seen = new Map<string, Set<string>>();
  const mark = (t: string, pk: string[], row: Row) => {
    let s = seen.get(t);
    if (!s) seen.set(t, (s = new Set()));
    const k = keyOf(row, pk);
    if (s.has(k)) return false;
    s.add(k);
    return true;
  };
  for (const r of rows) mark(table, (await tableMeta(db, table)).pk, r);
  let total = 0;
  let bytes = 0;
  let level: { table: string; rows: Row[] }[] = [{ table, rows }];
  while (level.length) {
    const next: { table: string; rows: Row[] }[] = [];
    for (const { table: parent, rows: prows } of level) {
      const parentPk = (await tableMeta(db, parent)).pk;
      for (const fk of (await fkChildren(db, parent))) {
        if (skip.has(fk.child) || (fk.onDelete !== 'CASCADE' && fk.onDelete !== 'SET NULL')) continue;
        const refCol = fk.to ?? parentPk[0];
        const vals = [...new Set(prows.map((r) => r[refCol]).filter((v) => v !== null && v !== undefined))];
        if (!vals.length) continue;
        const cm = (await tableMeta(db, fk.child));
        for (const part of chunks(vals)) {
          const marks = part.map(() => '?').join(',');
          if (fk.onDelete === 'CASCADE') {
            const found = (await db.all(`SELECT * FROM ${ident(fk.child)} WHERE ${ident(fk.from)} IN (${marks})`, ...(part as any[])));
            const fresh = found.filter((r) => mark(fk.child, cm.pk, r));
            if (!fresh.length) continue;
            total += fresh.length;
            for (const r of fresh) bytes += size(r);
            if (total > LIMITS.rows || bytes > LIMITS.bytes) throw new TooBig();
            (kids[fk.child] ??= []).push(...fresh.map(encodeRow));
            next.push({ table: fk.child, rows: fresh });
          } else {
            const idCols = cm.pk.length ? cm.pk : ['rowid'];
            const found = (await db.all(`SELECT ${idCols.map(ident).join(', ')}, ${ident(fk.from)} AS __v FROM ${ident(fk.child)} WHERE ${ident(fk.from)} IN (${marks})`, ...(part as any[])));
            total += found.length;
            if (total > LIMITS.rows) throw new TooBig();
            for (const r of found) nulls.push({ table: fk.child, pk: Object.fromEntries(idCols.map((c) => [c, r[c]])), col: fk.from, value: r.__v });
          }
        }
      }
    }
    level = next;
  }
  return { kids, nulls };
}

// --- writing rows back ------------------------------------------------------------------------------------------

/** Insert the row, or update it when its key exists (never REPLACE: that would delete – and cascade – first). */
export async function upsertRow(db: Db, table: string, row: Row, only?: string[]) {
  const meta = (await tableMeta(db, table));
  const cols = Object.keys(row).filter((c) => meta.cols.includes(c) && (!only || only.includes(c) || meta.pk.includes(c)));
  if (!cols.length) return;
  const values = cols.map((c) => (row[c] === undefined ? null : row[c])) as any[];
  const sets = cols.filter((c) => !meta.pk.includes(c));
  const conflict = meta.pk.length ? ` ON CONFLICT(${meta.pk.map(ident).join(', ')}) DO ${sets.length ? `UPDATE SET ${sets.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(', ')}` : 'NOTHING'}` : '';
  await db.run(`INSERT INTO ${ident(table)} (${cols.map(ident).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})${conflict}`, ...values);
}

/** Sets some columns of an existing row (found by its primary key). */
export async function updateRow(db: Db, table: string, row: Row, cols: string[]) {
  const meta = (await tableMeta(db, table));
  const sets = cols.filter((c) => meta.cols.includes(c) && !meta.pk.includes(c));
  if (!sets.length || !meta.pk.length) return;
  await db.run(`UPDATE ${ident(table)} SET ${sets.map((c) => `${ident(c)} = ?`).join(', ')} WHERE ${meta.pk.map((c) => `${ident(c)} = ?`).join(' AND ')}`, ...(sets.map((c) => row[c] ?? null) as any[]), ...(meta.pk.map((c) => row[c]) as any[]));
}

/** Puts a part (a small related set) back: `replace` makes the set exactly the snapshotted one, `patch` sets columns of existing rows. */
export async function applyPart(db: Db, part: PartData, where: { sql: string; params: unknown[] } | undefined) {
  if (part.mode === 'patch') {
    const meta = (await tableMeta(db, part.table));
    for (const raw of part.rows) {
      const row = decodeRow(raw);
      const sets = (part.cols ?? Object.keys(row)).filter((c) => !part.pk.includes(c) && meta.cols.includes(c));
      if (!sets.length) continue;
      await db.run(`UPDATE ${ident(part.table)} SET ${sets.map((c) => `${ident(c)} = ?`).join(', ')} WHERE ${part.pk.map((c) => `${ident(c)} = ?`).join(' AND ')}`, ...(sets.map((c) => row[c] ?? null) as any[]), ...(part.pk.map((c) => row[c]) as any[]));
    }
    return;
  }
  const keep = new Set(part.rows.map((r) => keyOf(r, part.pk)));
  if (where) {
    for (const cur of (await db.all(`SELECT * FROM ${ident(part.table)} WHERE ${where.sql}`, ...(where.params as any[])))) if (!keep.has(keyOf(encodeRow(cur), part.pk))) await db.run(`DELETE FROM ${ident(part.table)} WHERE ${part.pk.map((c) => `${ident(c)} = ?`).join(' AND ')}`, ...(part.pk.map((c) => cur[c]) as any[]));
  }
  for (const raw of part.rows) await upsertRow(db, part.table, decodeRow(raw));
}

/** Rows a delete took along go back, ordered so every referenced row exists before its children (PostgreSQL checks FKs immediately). */
export async function applyKids(db: Db, snap: Snapshot) {
  const kids = snap.kids ?? {};
  const tables = Object.keys(kids);
  if (tables.length) {
    const tableSet = new Set(tables);
    interface Link { parent: string; from: string; to: string }
    const incoming = new Map<string, Link[]>();
    const parentMeta = new Map<string, TableMeta>();
    for (const parent of tables) {
      const pm = await tableMeta(db, parent);
      parentMeta.set(parent, pm);
      for (const fk of await fkChildren(db, parent)) {
        if (!tableSet.has(fk.child)) continue;
        const to = fk.to ?? pm.pk[0];
        if (!to) continue;
        const list = incoming.get(fk.child) ?? [];
        list.push({ parent, from: fk.from, to });
        incoming.set(fk.child, list);
      }
    }
    interface Node { key: string; table: string; row: Row; deps: Set<string>; dependents: Set<string> }
    const nodes = new Map<string, Node>();
    const indexes = new Map<string, string>();
    const indexKey = (table: string, col: string, value: unknown) => `${table}\u0000${col}\u0000${JSON.stringify(value ?? null)}`;
    const rowKey = (table: string, row: Row, pk: string[]) => `${table}\u0000${keyOf(row, pk)}`;
    for (const table of tables) {
      const pk = (await tableMeta(db, table)).pk;
      for (const row of kids[table]) {
        const key = rowKey(table, row, pk);
        nodes.set(key, { key, table, row, deps: new Set(), dependents: new Set() });
      }
    }
    for (const links of incoming.values()) {
      for (const link of links) {
        if (!parentMeta.has(link.parent)) continue;
        const parentPk = parentMeta.get(link.parent)!.pk;
        for (const prow of kids[link.parent] ?? []) {
          indexes.set(indexKey(link.parent, link.to, prow[link.to]), rowKey(link.parent, prow, parentPk));
        }
      }
    }
    for (const node of nodes.values()) {
      for (const link of incoming.get(node.table) ?? []) {
        if (!parentMeta.has(link.parent)) continue;
        const val = node.row[link.from];
        if (val === null || val === undefined) continue;
        const parentKey = indexes.get(indexKey(link.parent, link.to, val));
        if (!parentKey || parentKey === node.key) continue;
        node.deps.add(parentKey);
        nodes.get(parentKey)!.dependents.add(node.key);
      }
    }
    const ready: Node[] = [];
    for (const node of nodes.values()) if (!node.deps.size) ready.push(node);
    const inserted = new Set<string>();
    while (ready.length) {
      const node = ready.shift()!;
      await upsertRow(db, node.table, decodeRow(node.row));
      inserted.add(node.key);
      for (const dk of node.dependents) {
        const dep = nodes.get(dk)!;
        dep.deps.delete(node.key);
        if (!dep.deps.size) ready.push(dep);
      }
    }
    if (inserted.size !== nodes.size) {
      const left = [...nodes.values()].filter((n) => !inserted.has(n.key)).map((n) => `${n.table}:${n.row.id ?? ''}`);
      throw new Error(`Cannot restore linked records because of a circular reference (${left.slice(0, 5).join(', ')})`);
    }
  }
  for (const n of snap.nulls ?? []) {
    const cols = Object.keys(n.pk);
    // Only where nothing else has been linked in the meantime.
    await db.run(`UPDATE ${ident(n.table)} SET ${ident(n.col)} = ? WHERE ${cols.map((c) => `${ident(c)} = ?`).join(' AND ')} AND ${ident(n.col)} IS NULL`, ...([n.value, ...cols.map((c) => n.pk[c])] as any[]));
  }
}

// --- comparing ---------------------------------------------------------------------------------------------------

export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

/**
 * A fingerprint of what a snapshot says about the record (volatile columns such as updated_at left out). Rows come from
 * `SELECT *`, so their keys always have the same order and plain JSON is stable enough – no sorting needed.
 */
export function fingerprint(s: Snapshot | null, volatile: string[] = [], withKids = true): string {
  if (!s) return 'absent';
  let row = s.row;
  if (volatile.length) {
    row = {};
    for (const k in s.row) if (!volatile.includes(k)) row[k] = s.row[k];
  }
  let parts: Record<string, Row[]> | null = null;
  if (s.parts) for (const k in s.parts) if (s.parts[k].fp) (parts ??= {})[k] = s.parts[k].rows;
  return createHash('sha1').update(JSON.stringify([row, parts, withKids ? (s.kids ?? null) : null])).digest('hex');
}

/** JSON-ish equality of two column values (a task's `done` 0 vs "0" is the same state). */
export const sameValue = (a: unknown, b: unknown) => a === b || canonical(a ?? null) === canonical(b ?? null);

export function changedColumns(a: Row | undefined, b: Row | undefined, skip: string[] = []): string[] {
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);
  return [...keys].filter((k) => !skip.includes(k) && !sameValue(a?.[k], b?.[k]));
}

/** Rows per table, e.g. "3 Notizen, 2 Aufgaben" (the trash shows what comes back with a record). */
export function kidCounts(kids: Record<string, Row[]> | undefined): Record<string, number> {
  return Object.fromEntries(Object.entries(kids ?? {}).map(([t, r]) => [t, r.length]));
}

export const KID_NOUNS: Record<string, [string, string]> = {
  notes: ['note', 'notes'],
  tasks: ['task', 'tasks'],
  opportunities: ['deal', 'deals'],
  appointments: ['appointment', 'appointments'],
  conversations: ['conversation', 'conversations'],
  messages: ['message', 'messages'],
  activities: ['activity', 'activities'],
  form_submissions: ['form submission', 'form submissions'],
  funnel_pages: ['page', 'pages'],
  workflow_versions: ['version', 'versions'],
  workflow_runs: ['workflow run', 'workflow runs'],
  canvas_elements: ['element', 'elements'],
  invoices: ['invoice', 'invoices'],
  tickets: ['ticket', 'tickets'],
};

export function kidsText(counts: Record<string, number>, max = 4): string {
  const parts = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([t, n]) => {
      const noun = KID_NOUNS[t];
      return noun ? `${n} ${n === 1 ? noun[0] : noun[1]}` : null;
    })
    .filter(Boolean) as string[];
  const rest = Object.entries(counts).filter(([t, n]) => n > 0 && !KID_NOUNS[t]).reduce((s, [, n]) => s + n, 0);
  const shown = parts.slice(0, max);
  if (rest || parts.length > max) shown.push('further entries');
  return shown.join(', ');
}
