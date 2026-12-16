import type { Db } from '../core/db.js';

/**
 * Search helpers for Wiki and Team-Chat on PostgreSQL.
 * Uses PostgreSQL ILIKE filtering + plainSnippet highlighting without SQLite FTS5 virtual tables.
 */

export const HIT_START = '\u0001';
export const HIT_END = '\u0002';

export interface Fts {
  ok: boolean;
  table: string;
  upsert(rowid: number, values: Record<string, string>): Promise<void>;
  remove(rowid: number): Promise<void>;
  clear(): Promise<void>;
  backfill(rows: () => Promise<{ rowid: number; values: Record<string, string> }[]> | { rowid: number; values: Record<string, string> }[]): Promise<void>;
}

export function createFts(_db: Db, table: string, _columns: string[]): Fts {
  return {
    ok: false,
    table,
    async upsert() {},
    async remove() {},
    async clear() {},
    async backfill() {},
  };
}

/** Words of a user's search text (letters and digits only, at most 8). */
export function searchWords(q: string): string[] {
  return String(q ?? '')
    .slice(0, 300)
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 8);
}

/** Legacy helper kept for compatibility; returns null on PostgreSQL so callers use ILIKE search. */
export function matchExpr(q: string): string | null {
  const words = searchWords(q);
  return words.length ? words.map((w) => `"${w.replace(/"/g, '')}"*`).join(' ') : null;
}

/** LIKE/ILIKE pattern (escape character "\"). */
export const likePattern = (word: string) => `%${word.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Snippet around the first hit. */
export function plainSnippet(text: string, words: string[], width = 140): string {
  const t = String(text ?? '').replace(/\s+/g, ' ');
  const lower = t.toLowerCase();
  let at = -1;
  for (const w of words) {
    const k = lower.indexOf(w);
    if (k >= 0 && (at < 0 || k < at)) at = k;
  }
  const start = Math.max(0, (at < 0 ? 0 : at) - Math.floor(width / 3));
  let out = t.slice(start, start + width);
  for (const w of words) out = out.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `${HIT_START}${m}${HIT_END}`);
  return `${start > 0 ? '…' : ''}${out}${start + width < t.length ? '…' : ''}`;
}
