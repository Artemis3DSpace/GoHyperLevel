import { asyncFilter, asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import { bad, notFound, str } from '../core/http.js';
import { now } from '../core/util.js';
import { licenseInfo, requirePro } from '../services/werkstatt/license.js';
import { FLAG_NAME_RE, FLAG_STAGES, PRO_STAGES, decide, type FlagContext, type FlagRow, type FlagStage } from '../services/flags.js';

/**
 * Feature flags for core features: `app.services.flags.enabled(name, { locationId, userId })` decides by the
 * rollout stage (Aus → Privat → Sub-Account → Prozent → Alle). A core feature calls `flags.define(name, …)` once
 * so the flag shows up in the admin list (Werkstatt → Funktionen) – new flags start switched off. Unknown names
 * count as off. Admin routes: /api/flags; every login can ask which flags are on for it (/api/flags/me).
 */

const row = (r: any): FlagRow => ({ ...r, users: JSON.parse(r.users || '[]'), locations: JSON.parse(r.locations || '[]') });

export const flagsModule: Module = {
  name: 'flags',
  migrations: [
    [
      '001-init',
      `CREATE TABLE feature_flags (
        name TEXT PRIMARY KEY, description TEXT NOT NULL DEFAULT '', stage TEXT NOT NULL DEFAULT 'off',
        percent INTEGER NOT NULL DEFAULT 0, users TEXT NOT NULL DEFAULT '[]', locations TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );`,
    ],
  ],
  register(app) {
    const { db, router } = app;
    const get = async (name: string): Promise<FlagRow | undefined> => {
      const r = (await db.get('SELECT * FROM feature_flags WHERE name = ?', name));
      return r ? row(r) : undefined;
    };
    const list = async (): Promise<FlagRow[]> => (await db.all('SELECT * FROM feature_flags ORDER BY name')).map(row);

    app.services.flags = {
      enabled: async (name: string, ctx: FlagContext = {}): Promise<boolean> => {
        const f = (await get(name));
        return f ? decide(f, ctx) : false;
      },
      /** Registers a flag of a core feature (no-op when it exists). `on: true` starts it at "Alle". */
      define: async (name: string, o: { description?: string; on?: boolean } = {}) => {
        if (!FLAG_NAME_RE.test(name) || (await get(name))) return;
        await db.insert('feature_flags', { name, description: String(o.description ?? '').slice(0, 300), stage: o.on ? 'all' : 'off', percent: 0, users: '[]', locations: '[]', created_at: now(), updated_at: now() });
      },
      list,
      get,
    };

    const clean = async (b: Record<string, any>, cur?: FlagRow) => {
      const patch: Record<string, any> = { updated_at: now() };
      if (b.description !== undefined) patch.description = str(b.description, 'Beschreibung', { max: 300 });
      if (b.stage !== undefined) {
        if (!FLAG_STAGES.some(([k]) => k === b.stage)) throw bad('Stufe: off, private, location, percent oder all.');
        // Rolling out to a share of the sub-accounts is the advanced rollout (Pro); privat, Sub-Account and alle are free.
        if (PRO_STAGES.includes(b.stage) && b.stage !== cur?.stage) requirePro(app, 'rollout');
        patch.stage = b.stage as FlagStage;
      }
      if (b.percent !== undefined) {
        const n = Math.round(Number(b.percent));
        if (!Number.isFinite(n) || n < 0 || n > 100) throw bad('Prozent: 0 bis 100.');
        patch.percent = n;
      }
      const ids = (v: unknown, what: string) => {
        if (!Array.isArray(v)) throw bad(`${what} als Liste angeben.`);
        return [...new Set(v.map((x) => String(x).trim()).filter(Boolean))].slice(0, 500);
      };
      if (b.users !== undefined) patch.users = JSON.stringify((await asyncFilter(ids(b.users, 'Nutzer'), async (u) => (await db.get('SELECT 1 FROM users WHERE id = ?', u)))));
      if (b.locations !== undefined) patch.locations = JSON.stringify((await asyncFilter(ids(b.locations, 'Sub-Accounts'), async (l) => (await app.location(l)))));
      return patch;
    };

    router.get('/api/flags', 'admin', async (ctx) => ({
      stages: FLAG_STAGES,
      pro_stages: PRO_STAGES,
      license: licenseInfo(app),
      flags: (await asyncMap((await list()), async (f) => ({ ...f, on_for_me: decide(f, { userId: ctx.user?.id, locationId: ctx.locationId || undefined }), locations_named: (await asyncMap(f.locations, async (id) => ({ id, name: (await app.location(id))?.name ?? id }))) }))),
      users: (await db.all(`SELECT id, name, email FROM users ORDER BY name LIMIT 500`)),
      sub_accounts: (await db.all('SELECT id, name FROM locations ORDER BY name LIMIT 500')),
    }));
    router.post('/api/flags', 'admin', async (ctx) => {
      const name = String(ctx.body?.name ?? '').trim().toLowerCase();
      if (!FLAG_NAME_RE.test(name)) throw bad('Name: a-z, 0-9 und . _ -, mit Buchstabe beginnend (2–60 Zeichen).');
      if ((await get(name))) throw bad('Dieses Flag gibt es schon.');
      await db.insert('feature_flags', { name, description: '', stage: 'off', percent: 0, users: '[]', locations: '[]', created_at: now(), updated_at: now() });
      const patch = await clean(ctx.body ?? {});
      await db.run(`UPDATE feature_flags SET ${Object.keys(patch).map((k) => `${k} = ?`).join(', ')} WHERE name = ?`, ...Object.values(patch), name);
      return (await get(name));
    });
    router.put('/api/flags/:name', 'admin', async (ctx) => {
      const cur = (await get(ctx.params.name));
      if (!cur) throw notFound('Flag nicht gefunden');
      const patch = await clean(ctx.body ?? {}, cur);
      await db.run(`UPDATE feature_flags SET ${Object.keys(patch).map((k) => `${k} = ?`).join(', ')} WHERE name = ?`, ...Object.values(patch), cur.name);
      return (await get(cur.name));
    });
    router.delete('/api/flags/:name', 'admin', async (ctx) => {
      if (!(await db.run('DELETE FROM feature_flags WHERE name = ?', ctx.params.name)).changes) throw notFound('Flag nicht gefunden');
      return { ok: true };
    });
    /** Which flags are on for the signed-in user in the current sub-account (for gating UI of a core feature). */
    router.get('/api/flags/me', 'location', async (ctx) => Object.fromEntries((await list()).map((f) => [f.name, decide(f, { userId: ctx.user?.id, locationId: ctx.locationId })])));
  },
};
