import { mkdirSync } from 'node:fs';
import { resolve as pathResolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { afterAll, describe, expect, it } from 'vitest';
import { sql, type SQL } from 'drizzle-orm';
import { createApp } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { MODULES } from '../server/modules/index.js';
import { installExperimentalPgContacts, validateExperimentalPostgresUrl } from '../server/services/experimental-pg-contacts.js';
import { client } from './security-fixtures.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only an isolated migration database is permitted');

describe.skipIf(!isolated)('experimental authenticated PostgreSQL Contacts endpoint', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('uses PostgreSQL rows after existing SQLite authentication and enforces location and record rules', async () => {
    expect(() => validateExperimentalPostgresUrl('postgresql://localhost/pghl_migration_local?host=%2Ftmp')).not.toThrow();
    expect(() => validateExperimentalPostgresUrl('postgresql://example.com/pghl_migration_local')).toThrow();
    expect(() => validateExperimentalPostgresUrl('postgresql://localhost/production')).toThrow();
    expect(() => validateExperimentalPostgresUrl('postgresql://localhost/pghl_migration_local?host=%2Ftmp&host=example.com')).toThrow();
    const dataDir = pathResolve('../../.local/batch3-test-runtime');
    mkdirSync(dataDir, { recursive:true });
    const instance = (await createApp({ port:0, host:'127.0.0.1', dataDir, dbFile:':memory:', baseUrl:'http://localhost', webDir:dataDir, behindProxy:false, tickMs:0, secret:'batch3-test-only' }, MODULES));
    const server = await instance.listen();
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const setup = client(base, { 'x-pghl':'1' });
    const contactA = `batch3-${randomUUID()}`, contactB = `batch3-${randomUUID()}`, contactOther = `batch3-${randomUUID()}`;
    try {
      expect((await setup('POST', '/api/auth/setup', {email:'batch3-admin@example.com', password:'batch3-test-password', name:'Admin', locationName:'A'})).status).toBe(200);
      const me = await setup('GET', '/api/me');
      const locA: string = me.data.locations[0].id;
      const admin = client(base, {cookie:setup.cookie(), 'x-pghl':'1', 'x-location-id':locA});
      const createdB = await admin('POST', '/api/locations', {name:'B'});
      expect(createdB.status).toBe(200);
      const locB: string = createdB.data.id;
      const member = await admin('POST', '/api/users', {email:'batch3-member@example.com', password:'batch3-test-password', name:'Member', locations:[locA], permissions:['contacts']});
      expect(member.status).toBe(200);
      const memberId: string = member.data.id;
      const teammate = await admin('POST', '/api/users', {email:'batch3-teammate@example.com', password:'batch3-test-password', name:'Teammate', locations:[locA], permissions:['contacts']});
      expect(teammate.status).toBe(200);
      const teammateId: string = teammate.data.id;
      const alice = client(base, {'x-pghl':'1', 'x-location-id':locA});
      expect((await alice('POST','/api/auth/login',{email:'batch3-member@example.com',password:'batch3-test-password'})).status).toBe(200);
      await expect(pg.tx(async tx => {
        await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
        const dbName = await tx.get(sql`SELECT current_database() AS name`);
        expect(dbName?.name).toMatch(/^pghl_migration_/);
        for (const loc of [locA,locB]) {
          const row = (await instance.app.db.get('SELECT * FROM locations WHERE id = ?', loc));
          expect(row).toBeDefined();
          await tx.insert(['migration_full_01','locations'], row);
        }
        const at = new Date().toISOString();
        const fixtures = [
          {id:contactA,location_id:locA,first_name:'PgAlpha',email:'alpha@example.test',assigned_to:memberId,tags:['test'],custom:{origin:'postgres'},created_at:at,updated_at:at},
          {id:contactB,location_id:locA,first_name:'PgHidden',email:'hidden@example.test',assigned_to:teammateId,created_at:at,updated_at:at},
          {id:contactOther,location_id:locB,first_name:'PgOther',created_at:at,updated_at:at},
        ];
        for (const fixture of fixtures) {
          await instance.app.db.insert('contacts', fixture);
          await tx.insert(['migration_full_01','contacts'], fixture);
        }
        const baseline = await admin('GET','/api/contacts?q=Pg&sort=name&dir=asc&limit=1&offset=0');
        expect(baseline.status).toBe(200);
        const originalHost = instance.app.config.host;
        try {
          instance.app.config.host = '0.0.0.0';
          expect(() => installExperimentalPgContacts(instance.app,tx,'migration_full_01')).toThrow();
        } finally { instance.app.config.host = originalHost; }
        let contactQueries = 0;
        const tracked = { ...tx,
          get: async (query: SQL) => { contactQueries++; return (await tx.get(query)); },
          all: async (query: SQL) => { contactQueries++; return (await tx.all(query)); },
        };
        installExperimentalPgContacts(instance.app,tracked,'migration_full_01');
        const unauth = await fetch(`${base}/api/contacts`, {headers:{'x-location-id':locA}});
        expect(unauth.status).toBe(401);
        const visible = await admin('GET','/api/contacts?q=Pg&sort=name&dir=asc&limit=1&offset=0');
        expect(visible.status).toBe(200);
        expect(visible.headers.get('x-pghl-contacts-source')).toBe('postgresql-experimental');
        expect(visible.data.total).toBe(2);
        expect(visible.data.contacts[0]).toMatchObject({id:contactA,tags:['test'],custom:{origin:'postgres'}});
        expect(visible.data).toEqual(baseline.data);
        await tx.update(['migration_full_01','contacts'], contactA, {first_name:'PgAlphaPostgres'}, locA);
        const postgresOnly = await admin('GET','/api/contacts?q=PgAlphaPostgres');
        expect(postgresOnly.data.contacts.map((row: {id:string}) => row.id)).toEqual([contactA]);
        const second = await admin('GET','/api/contacts?q=Pg&sort=name&dir=asc&limit=1&offset=1');
        expect(second.data.contacts.map((row: {id:string}) => row.id)).toEqual([contactB]);
        expect((await admin('GET','/api/contacts?tag=test&follow_up=hide')).data.contacts.map((row: {id:string}) => row.id)).toEqual([contactA]);
        expect((await admin('GET','/api/contacts?notTag=test')).data.contacts.map((row: {id:string}) => row.id)).toEqual([contactB]);
        expect((await admin('GET','/api/contacts?health=good')).status).toBe(400);
        expect((await admin('GET','/api/contacts?sort=__proto__')).status).toBe(400);
        expect((await admin('POST','/api/contacts',{first_name:'MustNotWrite'})).status).toBe(501);
        expect((await admin('GET',`/api/contacts/${contactA}`)).status).toBe(501);
        expect((await instance.app.db.get('SELECT id FROM contacts WHERE first_name = ?', 'MustNotWrite'))).toBeUndefined();
        const rules = await admin('PUT','/api/sales/access',{enabled:true,unassigned:'hide',rules:{default:{levels:{contacts:'own'},hidden:{contacts:['email']}}}});
        expect(rules.status).toBe(200);
        const own = await alice('GET','/api/contacts');
        expect(own.status).toBe(200);
        expect(own.data.contacts.map((row: {id:string}) => row.id)).toEqual([contactA]);
        expect(own.data.contacts[0].email).toBe('');
        expect(own.data.contacts[0].hidden_fields).toContain('email');
        expect((await admin('POST','/api/sales/teams',{name:'Batch3 Team',members:[{user_id:memberId},{user_id:teammateId}]})).status).toBe(200);
        expect((await admin('PUT','/api/sales/access',{enabled:true,unassigned:'hide',rules:{default:{levels:{contacts:'team'},hidden:{contacts:['email']}}}})).status).toBe(200);
        const team = await alice('GET','/api/contacts');
        expect(team.status).toBe(200);
        expect(team.data.contacts.map((row: {id:string}) => row.id).sort()).toEqual([contactA, contactB].sort());
        expect(team.data.contacts.every((row: {email:string}) => row.email === '')).toBe(true);
        expect((await alice('GET','/api/contacts',undefined,{'x-location-id':locB})).status).toBe(403);
        const switched = await admin('GET','/api/contacts',undefined,{'x-location-id':locB});
        expect(switched.status).toBe(200);
        expect(switched.data.contacts.map((row: {id:string}) => row.id)).toEqual([contactOther]);
        expect(contactQueries).toBe(16);
        const unavailableUrl = new URL(url || 'postgres://invalid');
        unavailableUrl.pathname = `/pghl_migration_missing_${randomUUID().replaceAll('-', '')}`;
        const unavailable = createPostgresDatabase(unavailableUrl.toString(), {maxConnections:1});
        try {
          installExperimentalPgContacts(instance.app,unavailable,'migration_full_01');
          const failed = await admin('GET','/api/contacts?q=Pg');
          expect(failed.status).toBe(500);
          expect(failed.headers.get('x-pghl-contacts-source')).toBeNull();
        } finally { await unavailable.close(); }
        throw new Error('fixture-rollback');
      })).rejects.toThrow('fixture-rollback');
      expect(await pg.get(sql`SELECT id FROM migration_full_01.contacts WHERE id=${contactA}`)).toBeUndefined();
    } finally { await instance.close(); }
  }, 120_000);
});
