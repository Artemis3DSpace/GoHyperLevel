import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { SQL } from 'drizzle-orm';

/** Experimental async boundary. It is not connected to the production application. */
export function createPostgresDatabase(connectionString: string) {
  if (!connectionString) throw new Error('A PostgreSQL connection string is required');
  const client = postgres(connectionString, { prepare: false, max: 5 });
  const db = drizzle(client);
  return {
    execute: (query: SQL) => db.execute(query),
    transaction: <T>(work: (tx: { execute: (query: SQL) => ReturnType<typeof db.execute> }) => Promise<T>) =>
      db.transaction(tx => work({ execute: query => tx.execute(query) })),
    close: () => client.end(),
  };
}
