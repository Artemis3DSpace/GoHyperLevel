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
  type: 'ws' | 'comment' | 'string' | 'ident' | 'dollar' | 'param' | 'word' | 'number' | 'punct';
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

    // Numeric literal (digits, optional fractional part; handles scientific notation without identifier chars)
    if (ch >= '0' && ch <= '9') {
      const start = i;
      i++;
      while (i < n && sql[i] >= '0' && sql[i] <= '9') i++;
      if (sql[i] === '.' && sql[i + 1] >= '0' && sql[i + 1] <= '9') {
        i++;
        while (i < n && sql[i] >= '0' && sql[i] <= '9') i++;
      }
      if ((sql[i] === 'e' || sql[i] === 'E') && (sql[i + 1] === '+' || sql[i + 1] === '-' || (sql[i + 1] >= '0' && sql[i + 1] <= '9'))) {
        i++;
        if (sql[i] === '+' || sql[i] === '-') i++;
        while (i < n && sql[i] >= '0' && sql[i] <= '9') i++;
      }
      tokens.push({ type: 'number', raw: sql.slice(start, i) });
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

function prevSigIndex(tokens: Token[], before: number): number {
  for (let i = before; i >= 0; i--) {
    if (tokens[i].type !== 'ws' && tokens[i].type !== 'comment') return i;
  }
  return -1;
}

function findMatchingParen(tokens: Token[], openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < tokens.length; i++) {
    if (tokens[i].type === 'punct') {
      if (tokens[i].raw === '(') depth++;
      else if (tokens[i].raw === ')') {
        depth--;
        if (depth === 0) return i;
      }
    }
  }
  return -1;
}

function hasTopLevelComma(tokens: Token[], openIdx: number, closeIdx: number): boolean {
  let depth = 0;
  for (let i = openIdx + 1; i < closeIdx; i++) {
    if (tokens[i].type === 'punct') {
      if (tokens[i].raw === '(') depth++;
      else if (tokens[i].raw === ')') depth = Math.max(0, depth - 1);
      else if (tokens[i].raw === ',' && depth === 0) return true;
    }
  }
  return false;
}

function isNumericTokenAfter(tokens: Token[], idx: number): boolean {
  if (idx < 0) return false;
  if (tokens[idx].type === 'number') return true;
  if (tokens[idx].type === 'punct' && (tokens[idx].raw === '-' || tokens[idx].raw === '+')) {
    const n1 = nextSigIndex(tokens, idx + 1);
    return n1 >= 0 && tokens[n1].type === 'number';
  }
  return false;
}

function isComparisonOp(tokens: Token[], opIdx: number): { afterOpIdx: number } | null {
  if (opIdx < 0 || tokens[opIdx].type !== 'punct') return null;
  const r = tokens[opIdx].raw;
  if (r === '=') return { afterOpIdx: nextSigIndex(tokens, opIdx + 1) };
  if (r === '!' || r === '<' || r === '>') {
    const n1 = nextSigIndex(tokens, opIdx + 1);
    if (r === '!' && (n1 !== opIdx + 1 || tokens[n1]?.raw !== '=')) return null;
    if (n1 === opIdx + 1 && tokens[n1].type === 'punct' && ((r === '<' && (tokens[n1].raw === '=' || tokens[n1].raw === '>')) || (r === '>' && tokens[n1].raw === '=') || (r === '!' && tokens[n1].raw === '='))) {
      return { afterOpIdx: nextSigIndex(tokens, n1 + 1) };
    }
    if (r === '<' || r === '>') return { afterOpIdx: n1 };
  }
  return null;
}

function shouldWrapJsonExtractAsNum(tokens: Token[], fnIdx: number, openIdx: number, closeIdx: number): boolean {
  const after = nextSigIndex(tokens, closeIdx + 1);
  // json_extract(...) <cmp> <num>
  const cmpRight = isComparisonOp(tokens, after);
  if (cmpRight && isNumericTokenAfter(tokens, cmpRight.afterOpIdx)) return true;

  // <num> <cmp> json_extract(...)
  const before = prevSigIndex(tokens, fnIdx - 1);
  if (before >= 0 && tokens[before].type === 'punct') {
    if (tokens[before].raw === '=') {
      const lhs = prevSigIndex(tokens, before - 1);
      if (lhs >= 0 && tokens[lhs].type === 'number') return true;
    } else if (before > 0 && tokens[before - 1].type === 'punct' && (tokens[before - 1].raw === '<' || tokens[before - 1].raw === '>' || tokens[before - 1].raw === '!') && (tokens[before].raw === '=' || tokens[before].raw === '>')) {
      const lhs = prevSigIndex(tokens, before - 2);
      if (lhs >= 0 && tokens[lhs].type === 'number') return true;
    } else if (tokens[before].raw === '<' || tokens[before].raw === '>') {
      const lhs = prevSigIndex(tokens, before - 1);
      if (lhs >= 0 && tokens[lhs].type === 'number') return true;
    }
  }

  // COALESCE(json_extract(...), <num>) or IFNULL(json_extract(...), <num>) or SUM(json_extract(...))
  if (before >= 0 && tokens[before].type === 'punct' && tokens[before].raw === '(') {
    const outerFn = prevSigIndex(tokens, before - 1);
    if (outerFn >= 0 && tokens[outerFn].type === 'word') {
      const outerName = outerFn >= 0 ? tokens[outerFn].raw.toUpperCase() : '';
      if (outerName === 'SUM' && after >= 0 && tokens[after].type === 'punct' && tokens[after].raw === ')') {
        return true;
      }
      if ((outerName === 'COALESCE' || outerName === 'IFNULL') && after >= 0 && tokens[after].type === 'punct' && tokens[after].raw === ',') {
        const arg2 = nextSigIndex(tokens, after + 1);
        if (isNumericTokenAfter(tokens, arg2)) return true;
        // COALESCE(json_extract(...), ROUND(...)/CAST(...)) – a function call in the second argument is numeric here.
        if (arg2 >= 0 && tokens[arg2].type === 'word') {
          const n2 = nextSigIndex(tokens, arg2 + 1);
          if (n2 >= 0 && tokens[n2].type === 'punct' && tokens[n2].raw === '(') return true;
        }
      }
    }
  }
  return false;
}

function translateTokens(tokens: Token[]): TranslatedSql {
  const out: string[] = [];
  let paramCount = 0;
  let needsConflictDoNothing = false;
  let hasOnConflict = false;
  let parenDepth = 0;
  const closeWrapAt = new Map<number, number>();

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];

    if (tok.type === 'punct') {
      if (tok.raw === '(') parenDepth++;
      else if (tok.raw === ')') parenDepth = Math.max(0, parenDepth - 1);
    }

    if (tok.type === 'param') {
      paramCount++;
      out.push(`$${paramCount}`);
    } else if (tok.type === 'word') {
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

      // json_extract( in numeric context -> pghl_json_num(json_extract(...))
      if (upper === 'JSON_EXTRACT') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].raw === '(') {
          const closeIdx = findMatchingParen(tokens, i1);
          if (closeIdx > i1 && shouldWrapJsonExtractAsNum(tokens, i, i1, closeIdx)) {
            out.push('pghl_json_num(');
            out.push(tok.raw);
            closeWrapAt.set(closeIdx, (closeWrapAt.get(closeIdx) ?? 0) + 1);
            continue;
          }
        }
      }

      // SQLite scalar MAX(a, b, ...) / MIN(a, b, ...) -> GREATEST(...) / LEAST(...)
      if (upper === 'MAX' || upper === 'MIN') {
        const i1 = nextSigIndex(tokens, i + 1);
        if (i1 >= 0 && tokens[i1].raw === '(') {
          const closeIdx = findMatchingParen(tokens, i1);
          if (closeIdx > i1 && hasTopLevelComma(tokens, i1, closeIdx)) {
            out.push(upper === 'MAX' ? 'GREATEST' : 'LEAST');
            continue;
          }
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

      out.push(tok.raw);
    } else if (needsConflictDoNothing && !hasOnConflict && parenDepth === 0 && tok.type === 'punct' && tok.raw === ';') {
      out.push(' ON CONFLICT DO NOTHING;');
      needsConflictDoNothing = false;
    } else {
      out.push(tok.raw);
    }

    const closeWraps = closeWrapAt.get(i);
    if (closeWraps) {
      for (let w = 0; w < closeWraps; w++) out.push(')');
    }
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
