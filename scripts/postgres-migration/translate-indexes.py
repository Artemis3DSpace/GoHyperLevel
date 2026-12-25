#!/usr/bin/env python3
"""Convert the existing quarantined index inventory using a restricted SQLGlot AST."""
import json, re, sys
import sqlglot
from sqlglot import exp

if len(sys.argv) != 5 or not re.fullmatch(r'migration_[a-z0-9_]+', sys.argv[3]):
    raise SystemExit('Usage: translate-indexes.py INVENTORY CONSTRAINTS SCHEMA CANDIDATES')
inventory = json.load(open(sys.argv[1], encoding='utf-8'))
constraints = json.load(open(sys.argv[2], encoding='utf-8'))
source = {o['name']: o['sql'] for o in inventory['objects'] if o['type'] == 'index'}
allowed = {'And', 'Coalesce', 'Column', 'Create', 'EQ', 'GT', 'Identifier', 'In', 'Index', 'IndexParameters', 'Is', 'Literal', 'NEQ', 'Not', 'Null', 'Ordered', 'Table', 'Where'}
converted, rejected = [], []
for entry in constraints['indexes']:
    if entry['status'] == 'created':
        continue
    name, table = entry['name'], entry['table']
    try:
        statement = source.get(name)
        if not statement:
            raise ValueError('missing source SQL')
        tree = sqlglot.parse_one(statement, read='sqlite')
        if not isinstance(tree, exp.Create) or tree.args.get('kind') != 'INDEX' or not isinstance(tree.this, exp.Index):
            raise ValueError('unsupported index statement')
        if any(type(node).__name__ not in allowed for node in tree.walk()):
            raise ValueError('unsupported expression or collation')
        if tree.this.name != name or tree.this.args['table'].name != table:
            raise ValueError('source identity mismatch')
        tree.this.args['table'].set('db', exp.to_identifier(sys.argv[3]))
        converted.append({'name': name, 'table': table, 'sql': tree.sql(dialect='postgres', identify=True) + ';'})
    except Exception as error:
        rejected.append({'name': name, 'table': table, 'reason': str(error)})
with open(sys.argv[4], 'w', encoding='utf-8') as f:
    json.dump({'sqlglot': sqlglot.__version__, 'converted': converted, 'rejected': rejected}, f, indent=2)
print(json.dumps({'candidates': len(converted), 'rejected': len(rejected)}))
