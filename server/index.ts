import { createApp } from './core/app.js';
import { loadConfig } from './config.js';
import { MODULES } from './modules/index.js';
import { bootstrapAdmin } from './bootstrap.js';
import { createPostgresDatabase } from './core/postgres.js';
import { installExperimentalPgContacts, validateExperimentalPostgresUrl } from './services/experimental-pg-contacts.js';
import { installExperimentalPgAuthentication } from './services/experimental-pg-auth.js';

const config = loadConfig();
const instance = createApp(config, MODULES);
const experimentalUrl = process.env.PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_URL;
let experimentalContacts: ReturnType<typeof createPostgresDatabase> | undefined;
if (experimentalUrl) {
  validateExperimentalPostgresUrl(experimentalUrl);
  experimentalContacts = createPostgresDatabase(experimentalUrl);
  installExperimentalPgContacts(instance.app, experimentalContacts, process.env.PGHL_EXPERIMENTAL_CONTACTS_SCHEMA ?? '');
  if (process.env.PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_AUTH === '1') {
    installExperimentalPgAuthentication(instance.app, experimentalContacts, process.env.PGHL_EXPERIMENTAL_CONTACTS_SCHEMA ?? '');
    console.warn('Experimental Contacts: PostgreSQL and SQLite authentication and policy intersection; other routes unavailable. Local evaluation only.');
  } else {
    console.warn('Experimental Contacts: PostgreSQL reads; SQLite authentication, policies and other operations. Local evaluation only.');
  }
}
if (!experimentalUrl && process.env.PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_AUTH === '1') throw new Error('Experimental authentication requires the PostgreSQL Contacts experiment');
bootstrapAdmin(instance.app, process.env);
await instance.listen();
console.log(`HyperLevel läuft auf ${config.baseUrl} (lauscht auf ${config.host}:${config.port}, Daten in ${config.dataDir})`);

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    try { await instance.close(); } finally { await experimentalContacts?.close(); }
    process.exit(0);
  });
}
