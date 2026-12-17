import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { afterAll, describe, expect, it } from 'vitest';
import { sql, type SQL } from 'drizzle-orm';
import { createApp } from '../server/core/app.js';
import { createPostgresDatabase } from '../server/core/postgres.js';
import { MODULES } from '../server/modules/index.js';
import { installExperimentalPgContacts } from '../server/services/experimental-pg-contacts.js';
import { installExperimentalPgAuthentication } from '../server/services/experimental-pg-auth.js';
import { client } from './security-fixtures.js';

const url = process.env.PGHL_POSTGRES_TEST_URL;
const isolated = url && /^pghl_migration_[a-z0-9_]+$/.test(new URL(url).pathname.slice(1));
if (url && !isolated) throw new Error('Only an isolated migration database is permitted');

describe.skipIf(!isolated)('experimental PostgreSQL authentication intersection', () => {
  const pg = createPostgresDatabase(url || 'postgres://invalid');
  afterAll(async () => { await pg.close(); });
  it('requires matching live sessions, principals, location and scoped keys in both stores', async () => {
    const dataDir = resolve('../../.local/batch4-test-runtime');
    mkdirSync(dataDir, {recursive:true});
    const instance = (await createApp({port:0, host:'127.0.0.1', dataDir, dbFile:':memory:', baseUrl:'http://localhost', webDir:dataDir, behindProxy:false, tickMs:0, secret:'batch4-test-only'}, MODULES));
    const server = await instance.listen();
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const setup = client(base, {'x-pghl':'1'});
    const unique = randomUUID();
    try {
      expect((await setup('POST','/api/auth/setup',{email:`admin-${unique}@example.test`,password:'test-password-123',name:'Admin',locationName:'A'})).status).toBe(200);
      const me = await setup('GET','/api/me');
      const locA: string = me.data.locations[0].id;
      const adminId: string = me.data.user.id;
      const admin = client(base, {cookie:setup.cookie(),'x-pghl':'1','x-location-id':locA});
      const locBResponse = await admin('POST','/api/locations',{name:'B'});
      expect(locBResponse.status).toBe(200);
      const locB: string = locBResponse.data.id;
      const member = await admin('POST','/api/users',{email:`member-${unique}@example.test`,password:'test-password-123',name:'Member',locations:[locA],permissions:['contacts']});
      expect(member.status).toBe(200);
      const memberId: string = member.data.id;
      const alice = client(base, {'x-pghl':'1','x-location-id':locA});
      expect((await alice('POST','/api/auth/login',{email:`member-${unique}@example.test`,password:'test-password-123'})).status).toBe(200);
      const keyResult = await admin('POST','/api/api-keys',{name:'batch4 key',user_id:memberId,scope:'read'});
      expect(keyResult.status).toBe(200);
      const keyId: string = keyResult.data.id, keyValue: string = keyResult.data.key;
      const apiKey = client(base, {authorization:`Bearer ${keyValue}`,'x-location-id':locA});
      await expect(pg.tx(async tx => {
        await tx.execute(sql`SET LOCAL ROLE pghl_migration_20261216`);
        for (const id of [locA,locB]) await tx.insert(['migration_full_01','locations'], (await instance.app.db.get('SELECT * FROM locations WHERE id = ?',id)));
        for (const id of [adminId,memberId]) await tx.insert(['migration_full_01','users'], (await instance.app.db.get('SELECT * FROM users WHERE id = ?',id)));
        const contactId = `batch4-${unique}`;
        const otherContactId = `batch4-other-${unique}`;
        const at = new Date().toISOString();
        await tx.insert(['migration_full_01','contacts'], {id:contactId,location_id:locA,first_name:'Batch4',email:'hidden@example.test',assigned_to:memberId,created_at:at,updated_at:at});
        await tx.insert(['migration_full_01','contacts'], {id:otherContactId,location_id:locA,first_name:'Batch4Other',email:'other@example.test',assigned_to:adminId,created_at:at,updated_at:at});
        await tx.insert(['migration_full_01','record_access_settings'], {location_id:locA,enabled:1,unassigned:'hide',updated_at:at});
        await tx.insert(['migration_full_01','record_access_rules'], {location_id:locA,subject_type:'default',subject_id:'',levels:{contacts:'own'},hidden:{contacts:['email']},updated_at:at});
        const counts = {authentication:0, contactsAndPolicy:0};
        const counted = (kind: keyof typeof counts) => ({ ...tx,
          get: async (query: SQL) => { counts[kind]++; return (await tx.get(query)); },
          all: async (query: SQL) => { counts[kind]++; return (await tx.all(query)); },
          run: async (query: SQL) => { counts[kind]++; return (await tx.run(query)); },
        });
        installExperimentalPgContacts(instance.app,counted('contactsAndPolicy'),'migration_full_01');
        instance.app.config.localGuestAccess = true;
        try { expect(() => installExperimentalPgAuthentication(instance.app,counted('authentication'),'migration_full_01')).toThrow(); }
        finally { instance.app.config.localGuestAccess = false; }
        installExperimentalPgAuthentication(instance.app,counted('authentication'),'migration_full_01');
        expect((await fetch(`${base}/api/contacts`, {headers:{'x-location-id':locA}})).status).toBe(401);
        expect((await admin('GET','/api/contacts')).status).toBe(401);
        for (const id of [adminId,memberId]) {
          const session = (await instance.app.db.get('SELECT * FROM sessions WHERE user_id = ?',id));
          expect(session).toBeDefined();
          await tx.insert(['migration_full_01','sessions'], session);
        }
        const success = await alice('GET','/api/contacts?q=Batch4');
        expect(success.status).toBe(200);
        expect(success.headers.get('x-pghl-auth-source')).toBe('postgresql-and-sqlite');
        expect(success.headers.get('x-pghl-contacts-source')).toBe('postgresql-experimental');
        expect(success.data.contacts.map((row: {id:string}) => row.id)).toEqual([contactId]);
        expect(success.data.contacts[0].email).toBe('');
        expect(success.data.contacts[0].hidden_fields).toContain('email');
        const teamId = `team-${unique}`;
        await tx.insert(['migration_full_01','sales_teams'], {id:teamId,location_id:locA,name:'Batch4 team',description:'',created_at:at});
        for (const id of [adminId,memberId]) await tx.insert(['migration_full_01','sales_team_members'], {team_id:teamId,location_id:locA,user_id:id,role:'member',created_at:at});
        await tx.run(sql`UPDATE migration_full_01.record_access_rules SET levels=${JSON.stringify({contacts:'team'})} WHERE location_id=${locA} AND subject_type=${'default'} AND subject_id=${''}`);
        const team = await alice('GET','/api/contacts?q=Batch4');
        expect(team.status).toBe(200);
        expect(team.data.contacts.map((row: {id:string}) => row.id).sort()).toEqual([contactId,otherContactId].sort());
        expect(team.data.contacts.every((row: {email:string}) => row.email === '')).toBe(true);
        await instance.app.db.insert('record_access_settings', {location_id:locA,enabled:1,unassigned:'hide',updated_at:at});
        await instance.app.db.insert('record_access_rules', {location_id:locA,subject_type:'default',subject_id:'',levels:{contacts:'own'},hidden:{contacts:['email']},updated_at:at});
        const intersection = await alice('GET','/api/contacts?q=Batch4');
        expect(intersection.status).toBe(200);
        expect(intersection.data.contacts.map((row: {id:string}) => row.id)).toEqual([contactId]);
        await tx.run(sql`UPDATE migration_full_01.record_access_rules SET levels=${'{'} WHERE location_id=${locA} AND subject_type=${'default'} AND subject_id=${''}`);
        expect((await alice('GET','/api/contacts')).status).toBe(403);
        await tx.run(sql`UPDATE migration_full_01.record_access_rules SET levels=${JSON.stringify({contacts:'team'})} WHERE location_id=${locA} AND subject_type=${'default'} AND subject_id=${''}`);
        expect((await alice('GET','/api/contacts',undefined,{'x-location-id':locB})).status).toBe(403);
        expect((await apiKey('GET','/api/contacts')).status).toBe(401);
        const localKey = (await instance.app.db.get('SELECT * FROM api_keys WHERE id = ?', keyId));
        await tx.insert(['migration_full_01','api_keys'], localKey);
        expect((await apiKey('GET','/api/contacts?q=Batch4')).status).toBe(200);
        expect((await instance.app.db.get('SELECT last_used_at FROM api_keys WHERE id = ?',keyId))?.last_used_at).toBeNull();
        await tx.update(['migration_full_01','api_keys'],keyId,{scope:'write'});
        expect((await apiKey('GET','/api/contacts')).status).toBe(401);
        await tx.update(['migration_full_01','api_keys'],keyId,{scope:'read'});
        await tx.update(['migration_full_01','users'],memberId,{permissions:['dashboard']});
        expect((await alice('GET','/api/contacts')).status).toBe(403);
        expect((await apiKey('GET','/api/contacts')).status).toBe(403);
        await tx.update(['migration_full_01','users'],memberId,{permissions:['contacts']});
        const session = (await instance.app.db.get('SELECT token_hash FROM sessions WHERE user_id = ?',memberId));
        await tx.run(sql`UPDATE migration_full_01.sessions SET expires_at=${'2000-01-01T00:00:00.000Z'} WHERE token_hash=${session.token_hash}`);
        expect((await alice('GET','/api/contacts')).status).toBe(401);
        expect((await admin('POST','/api/auth/logout')).status).toBe(501);
        expect((await admin('POST','/api/auth/login',{})).status).toBe(501);
        expect(counts.authentication).toBeGreaterThan(0);
        expect(counts.contactsAndPolicy).toBeGreaterThan(0);
        console.info('PostgreSQL statements exercised:', counts);
        throw new Error('batch4-rollback');
      })).rejects.toThrow('batch4-rollback');
    } finally { await instance.close(); }
  }, 120_000);
});
