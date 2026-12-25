import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import { createPostgresDatabase } from '../server/core/postgres.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('transformed conversion queue insert', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('preserves explicit conflict handling and location separation', async () => {
    const path = 'server/modules/ads-conversions.ts', source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const queries: string[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === 'enqueue' && node.body) {
        const collect = (child: ts.Node) => { if (ts.isCallExpression(child) && ts.isPropertyAccessExpression(child.expression) && child.expression.name.text === 'run' && child.arguments[0] && ts.isStringLiteral(child.arguments[0])) queries.push(child.arguments[0].text); ts.forEachChild(child, collect); };
        collect(node.body);
      } else ts.forEachChild(node, visit);
    };
    visit(source);
    expect(queries).toHaveLength(1);
    const schema = 'id text, location_id text, event text, order_id text, contact_id text, conversion_action text, value integer, currency text, occurred_at text, status text, next_at text, error text, created_at text, UNIQUE(location_id, order_id, conversion_action)';
    const sqlite = new Db(':memory:'); sqlite.raw.exec(`CREATE TABLE ads_gconv_queue (${schema})`);
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql.raw(`CREATE TEMP TABLE ads_gconv_queue (${schema})`));
        const inputs = [
          ['id-a','loc-a','purchase',"order'--",null,'action',null,'GBP','now','blocked','now','','now'],
          ['id-duplicate','loc-a','purchase',"order'--",null,'action',null,'GBP','now','blocked','now','','now'],
          ['id-b','loc-b','purchase',"order'--",null,'action',null,'GBP','now','blocked','now','','now'],
        ];
        for (const values of inputs) expect(await tx.run(queries[0], ...values)).toEqual(sqlite.run(queries[0], ...values));
        expect(await tx.all(sql`SELECT id, location_id FROM ads_gconv_queue ORDER BY id`)).toEqual(sqlite.all('SELECT id, location_id FROM ads_gconv_queue ORDER BY id'));
        throw new Error('rollback-insert');
      })).rejects.toThrow('rollback-insert');
    } finally { sqlite.close(); }
  });
});
