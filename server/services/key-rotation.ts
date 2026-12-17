import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Db } from '../core/db.js';
import { SEALED_IN_TEXT, kidOf, openWith, sealWith } from '../core/secrets.js';

/**
 * Re-seals every stored secret with a new data key (used by `npm run rotate-secret`).
 * Sealed values are found by their format in every text column (also inside JSON blobs), opened with the
 * old keys and sealed again – all in one PostgreSQL transaction.
 */

export interface RotateOptions {
  dataDir: string;
  databaseUrl: string;
  postgresSchema?: string;
  secret: string;
  dataKey?: string;
  previousDataKeys?: string[];
  /** Hex key to switch to (default: a new random one). */
  newKey?: string;
  dryRun?: boolean;
  /** Keys come from the environment (PGHL_DATA_KEY): nothing is written to disk, the new key is printed. */
  keysFromEnv?: boolean;
}

export interface RotateResult {
  values: number;
  rows: number;
  tables: string[];
  failed: string[];
  newKey: string;
  kid: string;
  wroteKeyFile: boolean;
}

export async function rotateDataKey(o: RotateOptions): Promise<RotateResult> {
  const newKey = (o.newKey ?? randomBytes(32).toString('hex')).trim();
  if (!/^[0-9a-f]{64}$/i.test(newKey)) throw new Error('Neuer Schlüssel: 64 Hex-Zeichen erwartet');
  const oldCfg = { secret: o.secret, dataKey: o.dataKey, previousDataKeys: o.previousDataKeys ?? [] };
  const newCfg = { secret: o.secret, dataKey: newKey, previousDataKeys: [] };
  const db = await Db.connect({ connectionString: o.databaseUrl, schema: o.postgresSchema, skipMigrations: true });
  const result: RotateResult = { values: 0, rows: 0, tables: [], failed: [], newKey, kid: kidOf(Buffer.from(newKey, 'hex')), wroteKeyFile: false };
  const updates: { table: string; col: string; ctid: string; value: string }[] = [];
  try {
    const tables = await db.all<{ name: string }>('SELECT tablename AS name FROM pg_tables WHERE schemaname = ?', db.schema);
    // Batch-check which tables actually contain any rows so empty tables cost zero column queries.
    const nonEmpty: string[] = [];
    for (let i = 0; i < tables.length; i += 40) {
      const batch = tables.slice(i, i + 40);
      const sql = batch.map((x) => `SELECT '${x.name.replace(/'/g, "''")}' AS name WHERE EXISTS (SELECT 1 FROM "${x.name.replace(/"/g, '""')}" LIMIT 1)`).join(' UNION ALL ');
      const hit = await db.all<{ name: string }>(sql);
      for (const r of hit) nonEmpty.push(r.name);
    }
    for (const t of nonEmpty) {
      const cols = (await db.tableInfo(t)).filter((c) => /text|character|varchar/i.test(c.type));
      for (const { name: c } of cols) {
        const q = `SELECT ctid::text AS r, "${c.replace(/"/g, '""')}" AS v FROM "${t.replace(/"/g, '""')}" WHERE "${c.replace(/"/g, '""')}" LIKE '%v1:%' OR "${c.replace(/"/g, '""')}" LIKE '%v2:%'`;
        const rows = await db.all<{ r: string; v: unknown }>(q);
        for (const row of rows) {
          if (typeof row.v !== 'string') continue;
          let n = 0;
          const next = row.v.replace(SEALED_IN_TEXT, (m) => {
            try {
              const plain = openWith(oldCfg, m);
              n++;
              return sealWith(newCfg, plain);
            } catch {
              result.failed.push(`${t}.${c} (ctid ${row.r})`);
              return m;
            }
          });
          if (n) {
            updates.push({ table: t, col: c, ctid: row.r, value: next });
            result.values += n;
            if (!result.tables.includes(t)) result.tables.push(t);
          }
        }
      }
    }
    result.rows = updates.length;
    if (o.dryRun || result.failed.length) return result;

    const nextFile = join(o.dataDir, 'data.key.next');
    if (!o.keysFromEnv) writeFileSync(nextFile, `${newKey}\n`, { mode: 0o600 });
    try {
      await db.tx(async () => {
        for (const u of updates) {
          await db.run(`UPDATE "${u.table.replace(/"/g, '""')}" SET "${u.col.replace(/"/g, '""')}" = ? WHERE ctid = ?::tid`, u.value, u.ctid);
        }
      });
    } catch (e) {
      if (!o.keysFromEnv) rmSync(nextFile, { force: true });
      throw e;
    }
    if (!o.keysFromEnv) {
      const keyFile = join(o.dataDir, 'data.key');
      if (o.dataKey) appendFileSync(join(o.dataDir, 'data.key.previous'), `${o.dataKey}\n`, { mode: 0o600 });
      renameSync(nextFile, keyFile);
      result.wroteKeyFile = true;
    }
    return result;
  } finally {
    await db.close();
  }
}

/** A new signing secret (data/secret); old unsubscribe, survey and tracking links stop working. */
export function rotateSigningSecret(dataDir: string): { file: string; backup: string } {
  const file = join(dataDir, 'secret');
  const backup = join(dataDir, `secret.old-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  if (existsSync(file)) writeFileSync(backup, readFileSync(file), { mode: 0o600 });
  writeFileSync(`${file}.next`, randomBytes(32).toString('hex'), { mode: 0o600 });
  renameSync(`${file}.next`, file);
  return { file, backup };
}
