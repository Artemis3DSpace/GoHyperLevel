#!/usr/bin/env python3
"""Convert the fixed SQLite RAISE(ABORT) guards to PostgreSQL triggers and safe HTTP messages."""
import json, re, sys
import sqlglot
from sqlglot import exp

if len(sys.argv) != 5 or not re.fullmatch(r'migration_[a-z0-9_]+', sys.argv[2]):
    raise SystemExit('Usage: translate-guard-triggers.py INVENTORY SCHEMA MIGRATION OUTPUT_TYPESCRIPT')
source = json.load(open(sys.argv[1], encoding='utf-8'))
pattern = re.compile(r"^CREATE TRIGGER\s+(?P<name>\w+)\s+BEFORE\s+(?P<event>DELETE|UPDATE(?:\s+OF\s+[\w,\s]+?)?)\s+ON\s+(?P<table>\w+)(?:\s+WHEN\s+(?P<when>.*?))?\s+BEGIN\s+SELECT\s+RAISE\(ABORT,\s*'(?P<message>(?:[^']|'')*)'\);\s*END\s*$", re.I | re.S)
allowed = {'And', 'Column', 'EQ', 'Exists', 'From', 'Identifier', 'Is', 'Literal', 'NEQ', 'Not', 'Null', 'NullSafeNEQ', 'Or', 'Paren', 'Select', 'Table', 'Where'}
schema = sys.argv[2]
quote = lambda name: '"' + name.replace('"', '""') + '"'
triggers = []
for obj in source['objects']:
    if obj['type'] != 'trigger':
        continue
    match = pattern.match(obj.get('sql') or '')
    if not match:
        continue
    trigger = match.groupdict()
    if trigger['name'] != obj['name'] or trigger['table'] != obj['tbl_name']:
        raise ValueError('Trigger identity mismatch')
    condition = trigger['when']
    if condition:
        condition = sqlglot.parse_one('SELECT 1 WHERE ' + condition, read='sqlite').args['where'].this
        if any(type(node).__name__ not in allowed for node in condition.walk()):
            raise ValueError('Unsupported guard condition: ' + trigger['name'])
        for table in condition.find_all(exp.Table):
            if table.name not in {'locations', 'acc_entries', 'invoices'}:
                raise ValueError('Unexpected table in trigger guard')
            table.set('db', exp.to_identifier(schema))
        condition = condition.sql(dialect='postgres', identify=True).replace('"OLD".', 'OLD.').replace('"NEW".', 'NEW.')
    trigger['condition'] = condition
    triggers.append(trigger)
triggers.sort(key=lambda t: t['name'])
statements, messages = [], {}
for number, trigger in enumerate(triggers, 1):
    code = f'P1{number:03d}'
    messages[code] = trigger['message'].replace("''", "'")
    fn = quote('guard_' + trigger['name'])
    statement = f"RAISE EXCEPTION USING ERRCODE = '{code}', MESSAGE = '{trigger['message']}';"
    if trigger['condition']:
        statement = f"IF {trigger['condition']} THEN {statement} END IF;"
    returned = 'OLD' if trigger['event'].upper() == 'DELETE' else 'NEW'
    statements.append(f"CREATE FUNCTION {quote(schema)}.{fn}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN {statement} RETURN {returned}; END $$;")
    statements.append(f"CREATE TRIGGER {quote(trigger['name'])} BEFORE {trigger['event']} ON {quote(schema)}.{quote(trigger['table'])} FOR EACH ROW EXECUTE FUNCTION {quote(schema)}.{fn}();")
with open(sys.argv[3], 'w', encoding='utf-8') as file:
    file.write('-- SQLGlot-converted immutability and record-retention guards.\n' + '\n--> statement-breakpoint\n'.join(statements) + '\n')
with open(sys.argv[4], 'w', encoding='utf-8') as file:
    file.write('// Generated from the source trigger messages by translate-guard-triggers.py.\nexport const POSTGRES_GUARD_ERRORS: Readonly<Record<string, string>> = ' + json.dumps(messages, ensure_ascii=False, indent=2) + ';\n')
print(json.dumps({'converted': len(triggers), 'statements': len(statements)}))
