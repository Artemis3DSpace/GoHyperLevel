import { createApp } from './core/app.js';
import { loadConfig } from './config.js';
import { MODULES } from './modules/index.js';
import { bootstrapAdmin } from './bootstrap.js';

if (process.env.PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_URL || process.env.PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_AUTH === '1') throw new Error('The hybrid PostgreSQL Contacts modes have been retired');
const config = loadConfig();
const instance = await createApp(config, MODULES);
await bootstrapAdmin(instance.app, process.env);
await instance.listen();
console.log(`HyperLevel läuft auf ${config.baseUrl} (lauscht auf ${config.host}:${config.port}, PostgreSQL-Schema ${instance.app.db.schema}, Daten in ${config.dataDir})`);

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    await instance.close();
    process.exit(0);
  });
}
