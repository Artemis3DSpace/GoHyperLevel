#!/usr/bin/env python3
"""Convert supported DELETE cleanup triggers from the source inventory with SQLGlot."""
import json, re, sys
import sqlglot
from sqlglot import exp
if len(sys.argv) != 4 or not re.fullmatch(r'migration_[a-z0-9_]+', sys.argv[2]):
    raise SystemExit('Usage: translate-delete-triggers.py INVENTORY SCHEMA OUTPUT')
source = json.load(open(sys.argv[1], encoding='utf-8'))
pattern = re.compile(r'^CREATE TRIGGER\s+(\w+)\s+AFTER DELETE ON\s+(\w+)\s+BEGIN\s+(.*?)\s*END\s*$', re.I | re.S)
allowed = {'And', 'Column', 'Delete', 'EQ', 'Identifier', 'Literal', 'Or', 'Paren', 'Table', 'Where'}
schema = sys.argv[2]
quote = lambda name: '"' + name.replace('"', '""') + '"'
statements, converted, rejected = [], [], []
for obj in source['objects']:
    if obj['type'] != 'trigger':
        continue
    match = pattern.match(obj.get('sql') or '')
    if not match:
        continue
    name, table, body = match.groups()
    if name != obj['name'] or table != obj['tbl_name']:
        raise ValueError('Trigger identity mismatch')
    if re.search(r'\browid\b|\b\w+_fts\b', body, re.I):
        rejected.append(name)
        continue
    commands = [q for q in sqlglot.parse(body, read='sqlite') if q]
    if not commands or any(not isinstance(q, exp.Delete) or any(type(n).__name__ not in allowed for n in q.walk()) for q in commands):
        raise ValueError('Unsupported cleanup trigger: ' + name)
    for command in commands:
        for target in command.find_all(exp.Table):
            target.set('db', exp.to_identifier(schema))
    body_sql = ' '.join(q.sql(dialect='postgres', identify=True).replace('"OLD".', 'OLD.') + ';' for q in commands)
    function = quote('cleanup_' + name)
    statements.append(f'CREATE FUNCTION {quote(schema)}.{function}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN {body_sql} RETURN OLD; END $$;')
    statements.append(f'CREATE TRIGGER {quote(name)} AFTER DELETE ON {quote(schema)}.{quote(table)} FOR EACH ROW EXECUTE FUNCTION {quote(schema)}.{function}();')
    converted.append(name)
with open(sys.argv[3], 'w', encoding='utf-8') as file:
    file.write('-- SQLGlot-converted record cleanup triggers.\n' + '\n--> statement-breakpoint\n'.join(statements) + '\n')
print(json.dumps({'converted': len(converted), 'rejected': rejected}))
