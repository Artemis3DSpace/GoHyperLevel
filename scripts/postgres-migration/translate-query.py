#!/usr/bin/env python3
"""Translate a conservative static SELECT; emit compiler-marked bound parameters."""
import json, sys
import sqlglot
from sqlglot import Dialect, exp
from sqlglot.errors import ErrorLevel
from translate import numbered_parameters

request = json.load(sys.stdin)
source = request['sql']
numbered, parameter_count = numbered_parameters(source)
statements = sqlglot.parse(source, read='sqlite')
if len(statements) != 1 or statements[0] is None:
    raise ValueError('MULTIPLE_OR_EMPTY_STATEMENTS')
tree = statements[0]
allowed = {'Select', 'Column', 'Identifier', 'From', 'Table', 'Where', 'And', 'EQ', 'NEQ', 'Literal', 'Count', 'Star', 'Alias', 'Group', 'Order', 'Ordered', 'Max', 'Limit', 'Placeholder', 'Insert', 'Update', 'Delete', 'Schema', 'Tuple', 'Values', 'Or', 'Paren', 'Is', 'Null', 'LTE', 'LT', 'GTE', 'In', 'Coalesce', 'GT', 'Not', 'Join', 'TableAlias', 'OnConflict', 'Var'}
unknown = sorted({type(node).__name__ for node in tree.walk()} - allowed)
if not isinstance(tree, (exp.Select, exp.Insert, exp.Update, exp.Delete)) or unknown:
    raise ValueError('UNSUPPORTED_SQL_AST:' + ','.join(unknown))
if isinstance(tree, exp.Insert):
    if tree.args.get('alternative') or tree.args.get('returning'):
        raise ValueError('UNSAFE_INSERT_CONFLICT_SEMANTICS')
    conflict = tree.args.get('conflict')
    if conflict:
        keys = conflict.args.get('conflict_keys') or []
        if str(conflict.args.get('action')) != 'DO NOTHING' or not keys or conflict.args.get('where') or any(not isinstance(key, exp.Ordered) or not isinstance(key.this, exp.Column) or key.this.table for key in keys):
            raise ValueError('UNSAFE_INSERT_CONFLICT_SEMANTICS')
if isinstance(tree, (exp.Update, exp.Delete)) and not tree.args.get('where'):
    raise ValueError('UNSCOPED_MUTATION')
numbered_tree = sqlglot.parse_one(numbered, read='sqlite')
conflict = numbered_tree.args.get('conflict') if isinstance(numbered_tree, exp.Insert) else None
if conflict:
    conflict.set('conflict_keys', [key.this.copy() for key in conflict.args['conflict_keys']])
translated = [numbered_tree.sql(dialect='postgres', unsupported_level=ErrorLevel.RAISE)]
if len(translated) != 1:
    raise ValueError('MULTIPLE_STATEMENTS')
result = translated[0]
tokens = Dialect.get_or_raise('postgres').tokenize(result)
positions = []
for i, token in enumerate(tokens):
    if token.token_type.name == 'PARAMETER':
        if i + 1 >= len(tokens) or tokens[i + 1].token_type.name != 'NUMBER' or tokens[i + 1].start != token.end + 1:
            raise ValueError('UNSUPPORTED_PARAMETER')
        positions.append((token.start, tokens[i + 1].end, int(tokens[i + 1].text)))
if [n for _, _, n in positions] != list(range(1, parameter_count + 1)):
    raise ValueError('PARAMETER_ORDER_CHANGED')
for start, end, _ in reversed(positions):
    result = result[:start] + '/*pghl-bind*/?' + result[end + 1:]
print(json.dumps({'sql': result, 'parameters': len(positions), 'classification': 'conditional', 'reason': 'POSTGRES_RESULT_TYPES_REQUIRE_RUNTIME_VERIFICATION'}))
