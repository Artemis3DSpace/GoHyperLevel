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

const FOLD_MAP: Record<string, string> = {
  'ä': 'a', 'ö': 'o', 'ü': 'u', 'ß': 's', 'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'å': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
  'ó': 'o', 'ò': 'o', 'ô': 'o', 'õ': 'o', 'ø': 'o', 'ú': 'u', 'ù': 'u', 'û': 'u',
  'ñ': 'n', 'ç': 'c', 'ý': 'y', 'ÿ': 'y',
};

/** Case- and accent-insensitive folding, matching PostgreSQL pghl_fold_text (same string length for highlighting). */
export const foldText = (s: unknown): string => String(s ?? '').toLowerCase().replace(/[äöüßáàâãåéèêëíìîïóòôõøúùûñçýÿ]/g, (c) => FOLD_MAP[c] ?? c);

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

/** Snippet around the first hit (case- and accent-insensitive, prefix-aware highlighting). */
export function plainSnippet(text: string, words: string[], width = 140): string {
  const t = String(text ?? '').replace(/\s+/g, ' ');
  const ft = foldText(t);
  const folded = words.map(foldText).filter(Boolean);
  let at = -1;
  for (const w of folded) {
    const k = ft.indexOf(w);
    if (k >= 0 && (at < 0 || k < at)) at = k;
  }
  const start = Math.max(0, (at < 0 ? 0 : at) - Math.floor(width / 3));
  const end = Math.min(t.length, start + width);
  const ranges: [number, number][] = [];
  for (const w of folded) {
    let from = 0;
    for (;;) {
      const k = ft.indexOf(w, from);
      if (k < 0 || k >= end) break;
      if (k >= start) ranges.push([Math.max(k, start), Math.min(k + w.length, end)]);
      from = k + w.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    if (r[1] <= r[0]) continue;
    const prev = merged[merged.length - 1];
    if (prev && r[0] <= prev[1]) prev[1] = Math.max(prev[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  let out = '';
  let pos = start;
  for (const [a, b] of merged) {
    out += t.slice(pos, a) + HIT_START + t.slice(a, b) + HIT_END;
    pos = b;
  }
  out += t.slice(pos, end);
  return `${start > 0 ? '…' : ''}${out}${end < t.length ? '…' : ''}`;
}
