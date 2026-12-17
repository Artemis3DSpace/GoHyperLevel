import { sql } from 'drizzle-orm';
import { createPostgresDatabase } from '../../server/core/postgres.js';

const url = process.env.PGHL_POSTGRES_URL ?? '';
if (!/^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1))) throw new Error('Use an isolated migration database');
const db = createPostgresDatabase(url);
try {
  const one = await db.execute(sql`SELECT ${1}::integer AS value`);
  if (one[0]?.value !== 1) throw new Error('parameterised select failed');
  let rolledBack = false;
  try {
    await db.transaction(async tx => {
      await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
      await tx.execute(sql`CREATE TABLE migration_trial_01.contract_test (id text primary key, location_id text not null)`);
      await tx.execute(sql`INSERT INTO migration_trial_01.contract_test (id, location_id) VALUES (${'test'}, ${'location-a'})`);
      const own = await tx.execute(sql`SELECT id FROM migration_trial_01.contract_test WHERE location_id = ${'location-a'}`);
      const other = await tx.execute(sql`SELECT id FROM migration_trial_01.contract_test WHERE location_id = ${'location-b'}`);
      if (own.length !== 1 || other.length !== 0) throw new Error('scoped query failed');
      throw new Error('rollback-probe');
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== 'rollback-probe') throw error;
    rolledBack = true;
  }
  const check = await db.execute(sql`SELECT to_regclass('migration_trial_01.contract_test') AS name`);
  if (!rolledBack || check[0]?.name !== null) throw new Error('transaction rollback failed');
  console.log('Postgres contract: parameter binding, scoped query and rollback passed');
} finally { await db.close(); }
