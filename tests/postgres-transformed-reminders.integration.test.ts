import { afterAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { Db } from '../server/core/db.js';
import type { App } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { sendNoShow } from '../server/services/booking-messages.js';
import { resendConfirmation } from '../server/services/webinar-register.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only the isolated migration database is permitted');

describe.skipIf(!isolated)('automatically transformed reminder lookups', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('matches SQLite for absent appointments and recently sent confirmations', async () => {
    const local = new Db(':memory:');
    local.raw.exec("CREATE TABLE appointments (id text, status text, contact_id text, start_at text); CREATE TABLE webinar_reminders (registration_id text, key text, channel text, sent_at text); INSERT INTO webinar_reminders VALUES ('registration', 'confirmation', 'email', '2026-01-01T12:00:00.000Z');");
    const services = { webinarNow: () => Date.parse('2026-01-01T12:05:00.000Z') };
    try {
      await expect(pg.tx(async tx => {
        await tx.execute(sql`CREATE TEMP TABLE appointments (id text, status text, contact_id text, start_at text)`);
        await tx.execute(sql`CREATE TEMP TABLE webinar_reminders (registration_id text, key text, channel text, sent_at text)`);
        await tx.execute(sql`INSERT INTO webinar_reminders VALUES ('registration', 'confirmation', 'email', '2026-01-01T12:00:00.000Z')`);
        const sqliteApp = { db: local, services } as App;
        const pgApp = { db: tx, services } as unknown as App;
        const webinar = {} as Parameters<typeof resendConfirmation>[1];
        const registration = { id: 'registration' } as Parameters<typeof resendConfirmation>[2];
        expect(await sendNoShow(pgApp, { id: "missing' OR 1=1 --" })).toBe(await sendNoShow(sqliteApp, { id: "missing' OR 1=1 --" }));
        expect(await resendConfirmation(pgApp, webinar, registration)).toBe(await resendConfirmation(sqliteApp, webinar, registration));
        expect(await resendConfirmation(pgApp, webinar, registration)).toBe(false);
        throw new Error('rollback-reminders');
      })).rejects.toThrow('rollback-reminders');
    } finally { local.close(); }
  });
});
