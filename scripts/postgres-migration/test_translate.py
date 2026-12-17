#!/usr/bin/env python3
import json
import subprocess
import sys
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as temp:
    source = Path(temp) / 'inventory.json'
    output = Path(temp) / 'report.json'
    template = {'file': 'fixture.ts', 'line': 1, 'method': 'get', 'classification': 'A'}
    source.write_text(json.dumps({'calls': [
        {**template, 'sql': "SELECT ? AS a, '?' AS literal, (SELECT ?) AS b -- ?"},
        {**template, 'sql': 'SELECT ?1'},
    ]}))
    subprocess.run([sys.executable, str(Path(__file__).with_name('translate.py')), str(source), str(output)], check=True, capture_output=True)
    items = json.loads(output.read_text())['results']
    assert items[0]['parameters'] == 2
    assert '$1' in items[0]['translated'][0] and '$2' in items[0]['translated'][0]
    assert "'?'" in items[0]['translated'][0]
    assert items[1]['result'] == 'needs_review'
print('SQL token parameter tests passed')
