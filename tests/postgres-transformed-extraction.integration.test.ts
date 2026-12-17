import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import { createPostgresDatabase } from '../server/core/postgres.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('transformed receipt extraction statements', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('executes the exact transformed reads and updates with SQLite/PostgreSQL parity', async () => {
    const path = 'server/modules/accounting-receipts.ts';
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const queries: string[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === 'extract' && node.body) {
        const collect = (child: ts.Node) => {
          if (ts.isCallExpression(child) && ts.isPropertyAccessExpression(child.expression) && ['get','run'].includes(child.expression.name.text) && child.arguments[0] && ts.isStringLiteral(child.arguments[0])) queries.push(child.arguments[0].text);
          ts.forEachChild(child, collect);
        };
        collect(node.body);
      } else ts.forEachChild(node, visit);
    };
    visit(source);
    expect(queries).toHaveLength(4);
    expect(queries.every(query => query.includes('/*pghl-bind*/?'))).toBe(true);
    const sqlite = new Db(':memory:');
    sqlite.raw.exec("CREATE TABLE acc_receipts (id text, location_id text, extraction text, updated_at text); INSERT INTO acc_receipts VALUES ('receipt', 'loc-a', '', 'old');");
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE acc_receipts (id text, location_id text, extraction text, updated_at text)`);
        await tx.execute(sql`INSERT INTO acc_receipts VALUES ('receipt', 'loc-a', '', 'old')`);
        expect(await tx.get(queries[0], 'receipt', 'loc-a')).toEqual(sqlite.get(queries[0], 'receipt', 'loc-a'));
        expect(await tx.get(queries[0], 'receipt', 'loc-b')).toBeUndefined();
        for (const [i, query] of queries.slice(1).entries()) {
          const values = [JSON.stringify({status:'manual', step:i}), `time-${i}`, 'receipt'];
          expect(await tx.run(query, ...values)).toEqual(sqlite.run(query, ...values));
        }
        const stored = await tx.get(sql`SELECT extraction, updated_at FROM acc_receipts WHERE id = 'receipt'`);
        expect(stored).toEqual(sqlite.get('SELECT extraction, updated_at FROM acc_receipts WHERE id = ?', 'receipt'));
        throw new Error('rollback-extraction');
      })).rejects.toThrow('rollback-extraction');
    } finally { sqlite.close(); }
  });
});
