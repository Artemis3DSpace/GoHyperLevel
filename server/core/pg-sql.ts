/**
 * Lexer-aware runtime SQL translator from SQLite-dialect app queries to PostgreSQL.
 * Preserves string literals, quoted identifiers, dollar-quoted blocks, and comments.
 */

export interface TranslatedSql {
  text: string;
  paramCount: number;
}

const CACHE_LIMIT = 2000;
const cache = new Map<string, TranslatedSql>();

interface Token {
  type: 'ws' | 'comment' | 'string' | 'ident' | 'dollar' | 'param' | 'word' | 'punct';
  raw: string;
}

function tokenizeSql(sql: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = sql.length;

  while (i < n) {
    const ch = sql[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      const start = i;
      while (i < n && (sql[i] === ' ' || sql[i] === '\t' || sql[i] === '\n' || sql[i] === '\r')) i++;
      tokens.push({ type: 'ws', raw: sql.slice(start, i) });
      continue;
    }

    // Line comment
    if (ch === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i + 2);
      const next = end < 0 ? n : end + 1;
      tokens.push({ type: 'comment', raw: sql.slice(i, next) });
      i = next;
      continue;
    }

    // Existing marked bind placeholder
    if (sql.startsWith('/*pghl-bind*/?', i)) {
      tokens.push({ type: 'param', raw: '/*pghl-bind*/?' });
      i += 14;
      continue;
    }

    // Block comment
    if (ch === '/' && sql[i + 1] === '*') {
      const start = i;
      let depth = 1;
      i += 2;
      while (i < n && depth > 0) {
        if (sql[i] === '/' && sql[i + 1] === '*') {
          depth++;
          i += 2;
        } else if (sql[i] === '*' && sql[i + 1] === '/') {
          depth--;
          i += 2;
        } else {
          i++;
        }
      }
      tokens.push({ type: 'comment', raw: sql.slice(start, i) });
      continue;
    }

    // Single-quoted string literal
    if (ch === "'") {
      const start = i;
      i++;
      while (i < n) {
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") {
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      tokens.push({ type: 'string', raw: sql.slice(start, i) });
      continue;
    }

    // Double-quoted identifier
    if (ch === '"') {
      const start = i;
      i++;
      while (i < n) {
        if (sql[i] === '"') {
          if (sql[i + 1] === '"') {
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      tokens.push({ type: 'ident', raw: sql.slice(start, i) });
      continue;
    }

    // Dollar-quoted string
    if (ch === '$') {
      const m = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (m) {
        const tag = m[0];
        const end = sql.indexOf(tag, i + tag.length);
        const next = end < 0 ? n : end + tag.length;
        tokens.push({ type: 'dollar', raw: sql.slice(i, next) });
        i = next;
        continue;
      }
    }

    // Positional placeholder
    if (ch === '?') {
      tokens.push({ type: 'param', raw: '?' });
      i++;
      continue;
    }

    // Identifier / keyword
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i;
      i++;
      while (i < n && ((sql[i] >= 'a' && sql[i] <= 'z') || (sql[i] >= 'A' && sql[i] <= 'Z') || (sql[i] >= '0' && sql[i] <= '9') || sql[i] === '_')) i++;
      tokens.push({ type: 'word', raw: sql.slice(start, i) });
      continue;
    }

    tokens.push({ type: 'punct', raw: ch });
    i++;
  }

  return tokens;
}

function nextSigIndex(tokens: Token[], from: number): number {
  for (let i = from; i < tokens.length; i++) {
    if (tokens[i].type !== 'ws' && tokens[i].type !== 'comment') return i;
  }
  return -1;
}

function translateTokens(tokens: Token[]): TranslatedSql {
  const out: string[] = [];
  let paramCount = 0;
  let needsConflictDoNothing = false;
  let hasOnConflict = false;
  let parenDepth = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];

    if (tok.type === 'punct') {
      if (tok.raw === '(') parenDepth++;
      else if (tok.raw === ')') parenDepth = Math.max(0, parenDepth - 1);
    }

    if (tok.type === 'param') {
      paramCount++;
      out.push(`$${paramCount}`);
      continue;
    }

    if (tok.type === 'word') {
      const upper = tok.raw.toUpperCase();

      // INSERT OR IGNORE INTO -> INSERT INTO ... ON CONFLICT DO NOTHING
      if (upper === 'INSERT') {
        const i1 = nextSigIndex(tokens, i + 1);
        const i2 = i1 >= 0 ? nextSigIndex(tokens, i1 + 1) : -1;
        if (
          i1 >= 0 &&
          i2 >= 0 &&
          tokens[i1].type === 'word' &&
          tokens[i1].raw.toUpperCase() === 'OR' &&
          tokens[i2].type === 'word' &&
          tokens[i2].raw.toUpperCase() === 'IGNORE'
        ) {
          out.push('INSERT');
          i = i2;
          needsConflictDoNothing = true;
          continue;
        }
      }

      if (upper === 'ON' && parenDepth === 0) {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].type === 'word' && tokens[i1].raw.toUpperCase() === 'CONFLICT') {
          hasOnConflict = true;
        }
      }

      // If INSERT OR IGNORE had a RETURNING or trailing semicolon at top level, insert ON CONFLICT DO NOTHING before it
      if (needsConflictDoNothing && !hasOnConflict && parenDepth === 0 && upper === 'RETURNING') {
        out.push('ON CONFLICT DO NOTHING ');
        needsConflictDoNothing = false;
      }

      // COLLATE NOCASE -> remove at token level (index/order/comparison compatibility)
      if (upper === 'COLLATE') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].type === 'word' && tokens[i1].raw.toUpperCase() === 'NOCASE') {
          i = i1;
          continue;
        }
      }

      // json_each( -> pghl_json_each(
      if (upper === 'JSON_EACH') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].raw === '(') {
          out.push('pghl_json_each');
          continue;
        }
      }

      // json( -> pghl_json(
      if (upper === 'JSON') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].raw === '(') {
          out.push('pghl_json');
          continue;
        }
      }

      // IFNULL( -> COALESCE(
      if (upper === 'IFNULL') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].raw === '(') {
          out.push('COALESCE');
          continue;
        }
      }

      // SQLite LIKE is ASCII case-insensitive; PostgreSQL LIKE is case-sensitive.
      if (upper === 'LIKE') {
        out.push('ILIKE');
        continue;
      }

      // SQLite randomblob(n) -> gen_random_bytes(n) or md5 fallback; rarely used except triggers
      if (upper === 'RANDOMBLOB') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].raw === '(') {
          out.push('gen_random_bytes');
          continue;
        }
      }

      // SQLite `IS ?` / `IS NOT ?` null-safe equality -> PostgreSQL `IS NOT DISTINCT FROM $N` / `IS DISTINCT FROM $N`
      if (upper === 'IS') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].type === 'param') {
          paramCount++;
          out.push(`IS NOT DISTINCT FROM $${paramCount}`);
          i = i1;
          continue;
        }
        if (i1 >= 0 && tokens[i1].type === 'word' && tokens[i1].raw.toUpperCase() === 'NOT') {
          const i2 = nextSigIndex(tokens, i1 + 1);
          if (i2 >= 0 && tokens[i2].type === 'param') {
            paramCount++;
            out.push(`IS DISTINCT FROM $${paramCount}`);
            i = i2;
            continue;
          }
        }
      }

      // SQLite physical rowid -> PostgreSQL ctid (for ORDER BY ..., rowid and WHERE rowid IN (...))
      if (upper === 'ROWID') {
        out.push('ctid');
        continue;
      }
    }

    if (needsConflictDoNothing && !hasOnConflict && parenDepth === 0 && tok.type === 'punct' && tok.raw === ';') {
      out.push(' ON CONFLICT DO NOTHING;');
      needsConflictDoNothing = false;
      continue;
    }

    out.push(tok.raw);
  }

  if (needsConflictDoNothing && !hasOnConflict) {
    out.push(' ON CONFLICT DO NOTHING');
  }

  return { text: out.join(''), paramCount };
}

export function translateSqlToPostgres(sql: string): TranslatedSql {
  const hit = cache.get(sql);
  if (hit) {
    cache.delete(sql);
    cache.set(sql, hit);
    return hit;
  }
  const translated = translateTokens(tokenizeSql(sql));
  cache.set(sql, translated);
  if (cache.size > CACHE_LIMIT) {
    cache.delete(cache.keys().next().value!);
  }
  return translated;
}
