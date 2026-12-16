#!/usr/bin/env python3
"""Shared SQLGlot translation primitives and inventory translation command."""
import json
import sys
from collections import Counter

import sqlglot
from sqlglot import Dialect
from sqlglot.errors import ErrorLevel, SqlglotError

def numbered_parameters(sql):
    # Use lexer offsets, never regex: quoted question marks and comments are not bind parameters.
    tokens = Dialect.get_or_raise('sqlite').tokenize(sql)
    placeholders = [token for token in tokens if token.token_type.name == 'PLACEHOLDER']
    if any(token.text != '?' or (token.end + 1 < len(sql) and sql[token.end + 1].isdigit()) for token in placeholders):
        raise ValueError('named or explicitly numbered SQLite parameters need review')
    for number, token in reversed(list(enumerate(placeholders, 1))):
        sql = sql[:token.start] + f'${number}' + sql[token.end + 1:]
    return sql, len(placeholders)

def main():
    if len(sys.argv) != 3:
        raise SystemExit('Usage: translate.py INVENTORY.json REPORT.json')
    with open(sys.argv[1], encoding='utf-8') as file:
        inventory = json.load(file)
    results = []
    for call in inventory['calls']:
        sql = call['sql']
        if sql is None:
            continue
        entry = {k: call[k] for k in ('file', 'line', 'method', 'classification')}
        try:
            numbered, parameters = numbered_parameters(sql)
            translated = sqlglot.transpile(numbered, read='sqlite', write='postgres', unsupported_level=ErrorLevel.RAISE)
            if not translated or any(not s for s in translated):
                raise ValueError('empty translation')
            entry['result'] = 'parsed_candidate'
            entry['translated'] = translated
            entry['parameters'] = parameters
        except (SqlglotError, ValueError, RecursionError):
            entry['result'] = 'needs_review'
        results.append(entry)
    counts = dict(Counter(r['result'] for r in results))
    counts['with_numbered_parameters'] = sum(bool(r.get('parameters')) for r in results)
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        json.dump({'sqlglot': sqlglot.__version__, 'counts': counts, 'results': results}, f, indent=2)
        f.write('\n')
    print(json.dumps({'counts': counts, 'output': sys.argv[2]}))

if __name__ == '__main__':
    main()
