import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { createPostgresDatabase } from '../server/core/postgres.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only an isolated migration database is permitted');

describe.skipIf(!isolated)('PostgreSQL imported contact/company schema', () => {
  const db = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await db.close(); });
  it('creates, scopes, edits and relates synthetic rows and rolls everything back', async () => {
    const contactId = `batch2-${randomUUID()}`;
    const companyId = `batch2-${randomUUID()}`;
    await expect(db.tx(async tx => {
      await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
      const database = await tx.get(sql`SELECT current_database() AS name`);
      expect(database?.name).toMatch(/^pghl_migration_/);
      const location = await tx.get(sql`SELECT location_id FROM migration_full_01.contacts WHERE location_id IS NOT NULL LIMIT 1`);
      if (typeof location?.location_id !== 'string') throw new Error('A test location is required');
      const scope = location.location_id;
      const at = new Date().toISOString();
      expect(await tx.insert(['migration_full_01','contacts'], { id:contactId, location_id:scope, first_name:'BatchTwo', created_at:at, updated_at:at })).toEqual({changes:1});
      expect(await tx.insert(['migration_full_01','companies'], { id:companyId, location_id:scope, name:'BatchTwo Company', created_at:at, updated_at:at })).toEqual({changes:1});
      expect(await tx.update(['migration_full_01','contacts'], contactId, {first_name:'BatchTwo Edited'}, '__other_scope__')).toBe(0);
      expect(await tx.update(['migration_full_01','contacts'], contactId, {first_name:'BatchTwo Edited'}, scope)).toBe(1);
      expect(await tx.update(['migration_full_01','companies'], companyId, {name:'BatchTwo Company Edited'}, scope)).toBe(1);
      const contacts = await tx.all(sql`SELECT id, first_name FROM migration_full_01.contacts WHERE location_id=${scope} AND first_name LIKE ${'BatchTwo%'} ORDER BY first_name LIMIT ${10} OFFSET ${0}`);
      expect(contacts.some(row => row.id === contactId && row.first_name === 'BatchTwo Edited')).toBe(true);
      const companies = await tx.all(sql`SELECT id, name FROM migration_full_01.companies WHERE location_id=${scope} AND name LIKE ${'BatchTwo%'} ORDER BY name LIMIT ${10} OFFSET ${0}`);
      expect(companies.some(row => row.id === companyId && row.name === 'BatchTwo Company Edited')).toBe(true);
      await tx.insert(['migration_full_01','associations'], {id:`batch2-${randomUUID()}`,location_id:scope,a_type:'contacts',a_id:contactId,b_type:'companies',b_id:companyId,labels:[],primary_of:'',created_at:at});
      const related = await tx.get(sql`SELECT id FROM migration_full_01.associations WHERE location_id=${scope} AND a_id=${contactId} AND b_id=${companyId}`);
      expect(related).toBeDefined();
      await expect(tx.tx(async nested => {
        await nested.insert(['migration_full_01','associations'], {id:`batch2-${randomUUID()}`,location_id:scope,a_type:'contacts',a_id:contactId,b_type:'companies',b_id:companyId,labels:[],primary_of:'',created_at:at});
      })).rejects.toThrow();
      throw new Error('batch2-rollback');
    })).rejects.toThrow('batch2-rollback');
    expect(await db.get(sql`SELECT id FROM migration_full_01.contacts WHERE id=${contactId}`)).toBeUndefined();
    expect(await db.get(sql`SELECT id FROM migration_full_01.companies WHERE id=${companyId}`)).toBeUndefined();
  });
});
