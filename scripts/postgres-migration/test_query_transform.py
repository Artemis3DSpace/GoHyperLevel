import json
import subprocess
import sys
import unittest
from pathlib import Path

SCRIPT = str(Path(__file__).with_name('translate-query.py'))

class QueryTranslationTests(unittest.TestCase):
    def translate(self, query):
        return subprocess.run([sys.executable, SCRIPT], input=json.dumps({'sql': query}), text=True, capture_output=True, check=False)

    def test_only_bind_tokens_are_marked_in_order(self):
        result = self.translate("SELECT '?' AS literal, account FROM acc_receipts WHERE location_id = ? AND supplier_key = ?")
        self.assertEqual(result.returncode, 0, result.stderr)
        output = json.loads(result.stdout)
        self.assertIn("'?'", output['sql'])
        self.assertEqual(output['sql'].count('/*pghl-bind*/?'), 2)
        self.assertEqual(output['parameters'], 2)

    def test_sqlite_specific_functions_are_rejected(self):
        self.assertNotEqual(self.translate("SELECT json_extract(data, '$.a') FROM items WHERE id = ?").returncode, 0)

    def test_nullable_comparisons_and_in_are_translated(self):
        query = "SELECT id FROM jobs WHERE status IN ('queued', 'running') AND (due_at IS NULL OR due_at <= ?) ORDER BY COALESCE(due_at, '') LIMIT ?"
        result = self.translate(query)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout)['parameters'], 2)

    def test_simple_parameterised_mutations_and_unsafe_conflicts(self):
        for query in ['INSERT INTO items (id, value) VALUES (?, ?)', 'UPDATE items SET value = ? WHERE id = ?', 'DELETE FROM items WHERE id = ?']:
            result = self.translate(query)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn('/*pghl-bind*/?', json.loads(result.stdout)['sql'])
        self.assertNotEqual(self.translate('INSERT OR REPLACE INTO items (id) VALUES (?)').returncode, 0)
        self.assertNotEqual(self.translate('INSERT OR IGNORE INTO items (id) VALUES (?)').returncode, 0)
        self.assertNotEqual(self.translate('DELETE FROM items').returncode, 0)

    def test_numbered_or_multiple_statements_are_rejected(self):
        self.assertNotEqual(self.translate('SELECT id FROM items WHERE id = ?1').returncode, 0)
        self.assertNotEqual(self.translate('SELECT id FROM items; DELETE FROM items').returncode, 0)

if __name__ == '__main__':
    unittest.main()
