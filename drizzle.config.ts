import { defineConfig } from 'drizzle-kit';

const url = process.env.PGHL_POSTGRES_URL;
if (!url) throw new Error('PGHL_POSTGRES_URL is required');
const out = process.env.PGHL_DRIZZLE_OUT ?? './drizzle';

export default defineConfig({
  dialect: 'postgresql',
  schema: `${out}/schema.ts`,
  out,
  schemaFilter: [process.env.PGHL_POSTGRES_SCHEMA ?? 'public'],
  dbCredentials: { url },
});
