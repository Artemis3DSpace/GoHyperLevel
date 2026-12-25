import { execFile } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { App, Module } from '../core/app.js';
import { notFound } from '../core/http.js';

const execFileAsync = promisify(execFile);

/**
 * Daily PostgreSQL snapshots in <data>/backups, keeping the newest PGHL_BACKUP_KEEP (default 14).
 * PGHL_BACKUPS=0 turns it off.
 */

const NAME = /^pghl-\d{4}-\d{2}-\d{2}(-\d{6})?\.(sql|json)$/;

export function backupDir(app: App) {
  return join(app.config.dataDir, 'backups');
}

export function listBackups(app: App) {
  const dir = backupDir(app);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => NAME.test(f))
    .map((f) => ({ name: f, size: statSync(join(dir, f)).size, at: statSync(join(dir, f)).mtime.toISOString() }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

const inFlight = new Set<string>();

function target(app: App, at: Date, ext: 'sql' | 'json' = 'sql') {
  const dir = backupDir(app);
  mkdirSync(dir, { recursive: true });
  const stamp = at.toISOString().slice(0, 19).replace('T', '-').replace(/:/g, '');
  const name = `pghl-${stamp.slice(0, 10)}-${stamp.slice(11)}.${ext}`;
  if (existsSync(join(dir, name)) || inFlight.has(name)) return target(app, new Date(at.getTime() + 1000), ext);
  return { name, file: join(dir, name) };
}

function prune(app: App) {
  const keep = Math.max(1, Number(process.env.PGHL_BACKUP_KEEP ?? 14));
  for (const old of listBackups(app).slice(keep)) rmSync(join(backupDir(app), old.name), { force: true });
}

/** Exports a consistent PostgreSQL snapshot into `file` using pg_dump when available, or logical JSON export via Db. */
export async function snapshotInto(app: App, file: string): Promise<void> {
  try {
    await execFileAsync('pg_dump', ['--no-owner', '--no-acl', '--schema', app.db.schema, '--file', file, app.config.databaseUrl], {
      timeout: 120_000,
    });
    return;
  } catch {
    // Fallback when pg_dump binary is absent in container: logical read-only snapshot over Db.
  }
  const data: Record<string, unknown[]> = {};
  await app.db.readOnlyTx(async () => {
    const tables = await app.db.all<{ name: string }>('SELECT tablename AS name FROM pg_tables WHERE schemaname = ? ORDER BY tablename', app.db.schema);
    for (const { name } of tables) {
      data[name] = await app.db.all(`SELECT * FROM "${name.replace(/"/g, '""')}"`);
    }
  }, 60_000);
  writeFileSync(file, JSON.stringify({ engine: 'postgresql', schema: app.db.schema, exported_at: new Date().toISOString(), tables: data }));
}

export async function makeBackup(app: App, at = new Date()): Promise<string> {
  return (await makeBackupAsync(app, at));
}

export async function makeBackupAsync(app: App, at = new Date()): Promise<string> {
  const { name, file } = target(app, at, 'sql');
  inFlight.add(name);
  try {
    await snapshotInto(app, file);
  } finally {
    inFlight.delete(name);
  }
  prune(app);
  return name;
}

export const backupsModule: Module = {
  name: 'backups',
  register(app) {
    const { router } = app;
    let busy = false;
    app.onTick(async () => {
      if (process.env.PGHL_BACKUPS === '0' || busy) return;
      const last = listBackups(app)[0];
      if (last && Date.now() - new Date(last.at).getTime() < 24 * 3600_000) return;
      busy = true;
      try {
        console.log('[backups]', await makeBackupAsync(app));
      } catch (e) {
        console.error('[backups]', e);
      } finally {
        busy = false;
      }
    });

    router.get('/api/admin/backups', 'admin', () => ({ dir: backupDir(app), enabled: process.env.PGHL_BACKUPS !== '0', backups: listBackups(app) }));
    router.post('/api/admin/backups', 'admin', async () => ({ name: await makeBackupAsync(app) }));
    router.get('/api/admin/backups/:name', 'admin', (ctx) => {
      const name = ctx.params.name;
      if (!NAME.test(name) || !existsSync(join(backupDir(app), name))) throw notFound();
      const file = join(backupDir(app), name);
      return {
        __raw: true,
        status: 200,
        headers: { 'content-type': 'application/sql; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'content-length': String(statSync(file).size) },
        body: createReadStream(file),
      };
    });
  },
};
