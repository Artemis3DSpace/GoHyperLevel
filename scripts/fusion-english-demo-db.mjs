#!/usr/bin/env node
/**
 * Artemis Fusion: targeted English migration of fictional demo content in the live SQLite DB.
 *
 * Prefers Python's sqlite3 (always available locally). Does not delete the database.
 *
 *   node scripts/fusion-english-demo-db.mjs [path/to/pghl.db]
 */
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = path.resolve(process.argv[2] || path.join(root, 'demo-data/pghl.db'));
const py = path.join(root, 'scripts/fusion-english-demo-db.py');

const r = spawnSync('python3', [py, dbPath], { cwd: root, encoding: 'utf8', stdio: 'inherit' });
process.exit(r.status ?? 1);
