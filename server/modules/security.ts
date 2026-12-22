import { asyncMap } from '../core/async.js';
import type { App, Module } from '../core/app.js';
import { SESSION_COOKIE } from '../core/app.js';
import { HttpError, notFound, type Ctx, clampLimit } from '../core/http.js';
import { id, now, sha256 } from '../core/util.js';
import { betterAuthOf, clearBetterAuthCookie } from './better-auth.js';

/**
 * Security: an audit log of every write (who, how – session, API key, agency key, MCP – from where,
 * on which sub-account) plus the list of signed-in devices with sign-out.
 */

interface AuditInput {
  ctx?: Ctx;
  action: string;
  summary?: string;
  userId?: string | null;
  actor?: string;
  locationId?: string | null;
  entityId?: string | null;
  route?: string;
}

export async function writeAudit(app: App, a: AuditInput) {
  const ctx = a.ctx;
  await app.db.insert('audit_log', {
    id: id(),
    at: now(),
    user_id: a.userId ?? ctx?.user?.id ?? null,
    actor: (a.actor ?? ctx?.user?.name ?? (ctx?.viaApiKey ? 'API key' : '')).slice(0, 200),
    via: ctx?.via ?? (ctx ? 'public' : 'system'),
    ip: ctx?.ip ?? '',
    action: a.action.slice(0, 120),
    route: (a.route ?? '').slice(0, 200),
    location_id: a.locationId ?? (ctx?.locationId || null),
    entity_id: a.entityId ?? null,
    summary: (a.summary ?? '').slice(0, 500),
  });
}

/** "POST /api/contacts/:id/notes" → "contacts.notes.create" */
export function actionOf(method: string, pattern: string): string {
  const verb = method === 'POST' ? 'create' : method === 'DELETE' ? 'delete' : 'update';
  const parts = pattern
    .replace(/^\/api\//, '')
    .split('/')
    .filter((p) => p && !p.startsWith(':'));
  return [...parts, verb].join('.');
}

export const securityModule: Module = {
  name: 'security',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE audit_log (
        id TEXT PRIMARY KEY, at TEXT NOT NULL, user_id TEXT, actor TEXT NOT NULL DEFAULT '', via TEXT NOT NULL DEFAULT '',
        ip TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, route TEXT NOT NULL DEFAULT '', location_id TEXT, entity_id TEXT,
        summary TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX audit_at ON audit_log(at);
      CREATE INDEX audit_loc ON audit_log(location_id, at);
      ALTER TABLE sessions ADD COLUMN ip TEXT NOT NULL DEFAULT '';
      ALTER TABLE sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT '';
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    app.services.audit = async (a: AuditInput) => (await writeAudit(app, a));
    app.services.onSessionStart = async (hash: string, ctx: Ctx) => {
      await db.run('UPDATE sessions SET ip = ?, user_agent = ? WHERE token_hash = ?', ctx.ip, String(ctx.req.headers['user-agent'] ?? '').slice(0, 300), hash);
    };

    app.afterWrite.push(async (ctx, route, result) => {
      // Marking a conversation as read is not worth a log line.
      if (route.pattern === '/api/conversations/:id' && ctx.method === 'PATCH') return;
      const r = result as any;
      await writeAudit(app, {
        ctx,
        action: actionOf(ctx.method, route.pattern),
        route: `${ctx.method} ${route.pattern}`,
        entityId: ctx.params.id ?? (r && typeof r === 'object' && typeof r.id === 'string' ? r.id : null),
        summary: r && typeof r === 'object' ? String(r.name ?? r.title ?? r.subject ?? r.email ?? '').slice(0, 200) : '',
      });
    });
    // Data leaving the system is a security event too: exports, downloads, backups, privacy exports.
    const EXPORT = /(export|\.csv$|\.xml$|backups?(\/|$)|download|privacy-export|\/feed$)/;
    app.afterRead.push(async (ctx, route) => {
      if (!EXPORT.test(route.pattern)) return;
      await writeAudit(app, { ctx, action: `export:${route.pattern.replace(/^\/api\//, '')}`, route: `GET ${route.pattern}`, entityId: ctx.params.id ?? ctx.params.name ?? null, summary: ctx.url.search.slice(0, 200) });
    });
    // Changes to people and their rights get a readable summary (which fields changed).
    app.afterWrite.push(async (ctx, route) => {
      if (route.pattern !== '/api/users/:id' || ctx.method !== 'PATCH') return;
      const fields = ['role', 'locations', 'permissions', 'password', 'name'].filter((k) => ctx.body?.[k] !== undefined);
      if (fields.length) await writeAudit(app, { ctx, action: 'users.rights.update', route: `PATCH ${route.pattern}`, entityId: ctx.params.id, summary: `geändert: ${fields.join(', ')}${ctx.body?.role ? ` (Rolle: ${String(ctx.body.role).slice(0, 20)})` : ''}` });
    });
    // Old entries go after a year.
    let lastPrune = 0;
    app.onTick(async () => {
      if (Date.now() - lastPrune < 864e5) return;
      lastPrune = Date.now();
      await db.run('DELETE FROM audit_log WHERE at < ?', new Date(Date.now() - 365 * 864e5).toISOString());
      await db.run('DELETE FROM sessions WHERE expires_at < ?', now());
      await db.run('DELETE FROM "session" WHERE expires_at < ?', now());
    });

    const list = async (where: string[], params: any[], ctx: Ctx) => {
      const before = ctx.query.get('before');
      if (before) {
        where.push('at < ?');
        params.push(before);
      }
      const q = ctx.query.get('q');
      if (q) {
        where.push(`(action || ' ' || actor || ' ' || summary || ' ' || route) LIKE ?`);
        params.push(`%${q}%`);
      }
      return (await db.all(`SELECT * FROM audit_log ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY at DESC LIMIT ?`, ...params, clampLimit(ctx.query.get('limit'), 100, 500)));
    };
    router.get('/api/admin/audit', 'admin', async (ctx) => {
      const where: string[] = [];
      const params: any[] = [];
      // Cloud mode: the log of a customer's sub-account (what was changed, with names) is theirs unless they opened the account for support.
      const hidden = (await app.services.hiddenLocations?.(ctx.user)) as Set<string> | undefined;
      if (hidden?.size) {
        where.push('(location_id IS NULL OR location_id NOT IN (SELECT value FROM json_each(?)))');
        params.push(JSON.stringify([...hidden]));
      }
      const loc = ctx.query.get('location_id');
      if (loc) {
        where.push('location_id = ?');
        params.push(loc);
      }
      const via = ctx.query.get('via');
      if (via) {
        where.push('via = ?');
        params.push(via);
      }
      return (await asyncMap((await list(where, params, ctx)), async (r) => ({ ...r, location: r.location_id ? (await app.location(r.location_id))?.name : null })));
    });
    router.get('/api/audit', 'location', (ctx) => list(['location_id = ?'], [ctx.locationId], ctx));

    // --- signed-in devices ------------------------------------------------------------
    const handle = (hash: string) => hash.slice(0, 16);
    const iso = (v: unknown) => {
      if (v instanceof Date) return v.toISOString();
      const d = new Date(String(v ?? ''));
      return Number.isNaN(d.getTime()) ? String(v ?? '') : d.toISOString();
    };
    const clearLegacyCookie = (ctx: Ctx) => ctx.setCookie(SESSION_COOKIE, '', { maxAge: 0 });
    const currentBaId = async (ctx: Ctx): Promise<string | null> => {
      const ba = betterAuthOf(app);
      if (!ba) return null;
      const resolved = await ba.resolveSession(String(ctx.req.headers.cookie ?? ''));
      return resolved.status === 'valid' && resolved.id === ctx.user!.id ? resolved.sessionId : null;
    };
    router.get('/api/me/sessions', 'user', async (ctx) => {
      if (ctx.via !== 'session') throw new HttpError(403, 'By registration only');
      const userId = ctx.user!.id;
      const curHash = sha256(ctx.cookies[SESSION_COOKIE] ?? '');
      const ba = betterAuthOf(app);
      const baRows = ba ? await ba.listBaSessions(userId) : [];
      const nowIso = now();
      const legacyRows = await db.all<any>(
        'SELECT token_hash, created_at, expires_at, ip, user_agent, ba_session_id FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC',
        userId,
        nowIso,
      );
      const baIds = new Set(baRows.map((s) => String(s.id)));
      const baCurrent = await currentBaId(ctx);
      const linkedCurrent = legacyRows.some((s) => s.ba_session_id && s.token_hash === curHash && baIds.has(String(s.ba_session_id)));
      const keepId = baCurrent ?? (linkedCurrent ? String(legacyRows.find((s) => s.token_hash === curHash)!.ba_session_id) : null);
      let markedCurrent = false;
      const items: any[] = [];
      for (const s of baRows) {
        const isCurrent = !markedCurrent && (String(s.id) === keepId || (String(s.id) === baCurrent && !!baCurrent));
        if (isCurrent) markedCurrent = true;
        items.push({
          id: `ba-${String(s.id)}`,
          created_at: iso(s.created_at),
          expires_at: iso(s.expires_at),
          ip: String(s.ip_address ?? ''),
          user_agent: String(s.user_agent ?? ''),
          current: isCurrent,
        });
      }
      // Legacy rows remain visible only when they are not already represented by a live Better Auth session.
      // A linked legacy row whose Better Auth session has disappeared is dead and hidden (never listed as usable).
      for (const s of legacyRows) {
        if (s.ba_session_id) continue;
        const isCurrent = !markedCurrent && s.token_hash === curHash;
        if (isCurrent) markedCurrent = true;
        items.push({
          id: handle(s.token_hash),
          created_at: iso(s.created_at),
          expires_at: iso(s.expires_at),
          ip: String(s.ip ?? ''),
          user_agent: String(s.user_agent ?? ''),
          current: isCurrent,
        });
      }
      // Guarantee exactly one current row even if the pair was partially revoked while the request was in flight.
      if (!markedCurrent && items.length && (baCurrent || curHash)) {
        const idx = items.findIndex((i) => i.id === `ba-${baCurrent}` || i.id === handle(curHash));
        if (idx >= 0) items[idx].current = true;
      }
      items.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      return items;
    });
    router.delete('/api/me/sessions/:id', 'user', async (ctx) => {
      if (ctx.via !== 'session') throw new HttpError(403, 'By registration only');
      const userId = ctx.user!.id;
      const target = String(ctx.params.id ?? '');
      const curHash = sha256(ctx.cookies[SESSION_COOKIE] ?? '');
      const hasLegacyCookie = !!ctx.cookies[SESSION_COOKIE];
      const current = await currentBaId(ctx);
      let targetBa: string | null = null;
      let targetLegacy: string | null = null;
      let clearBaCookie = false;
      let clearLegacy = false;

      if (target.startsWith('ba-')) {
        const sid = target.slice(3);
        const row = await db.get<{ id: string }>('SELECT id FROM "session" WHERE id = ? AND user_id = ?', sid, userId);
        if (!row) throw notFound();
        targetBa = String(row.id);
        const linked = await db.all<{ token_hash: string }>('SELECT token_hash FROM sessions WHERE user_id = ? AND ba_session_id = ?', userId, targetBa);
        const linkedCurrent = hasLegacyCookie && linked.some((l) => l.token_hash === curHash);
        clearBaCookie = current === targetBa || linkedCurrent;
        clearLegacy = linkedCurrent;
      } else {
        const row = (await db.all<any>('SELECT token_hash, ba_session_id FROM sessions WHERE user_id = ?', userId)).find(
          (s) => handle(s.token_hash) === target,
        );
        if (!row) throw notFound();
        targetLegacy = String(row.token_hash);
        targetBa = row.ba_session_id ? String(row.ba_session_id) : null;
        clearLegacy = targetLegacy === curHash;
        clearBaCookie = !!targetBa && current === targetBa;
      }
      if (targetBa) {
        await db.run('DELETE FROM "session" WHERE id = ? AND user_id = ?', targetBa, userId);
        await db.run('DELETE FROM sessions WHERE user_id = ? AND ba_session_id = ?', userId, targetBa);
      } else if (targetLegacy) {
        await db.run('DELETE FROM sessions WHERE token_hash = ? AND user_id = ?', targetLegacy, userId);
      }
      // If the revoked item was part of the browser's current login, remove its cookies as well.
      if (clearBaCookie) clearBetterAuthCookie(app, ctx);
      if (clearLegacy || (hasLegacyCookie && (await db.get('SELECT 1 AS ok FROM sessions WHERE token_hash = ? AND user_id = ?', curHash, userId)) === undefined)) {
        clearLegacyCookie(ctx);
      }
      return { ok: true };
    });
    router.post('/api/me/sessions/revoke-others', 'user', async (ctx) => {
      if (ctx.via !== 'session') throw new HttpError(403, 'By registration only');
      const userId = ctx.user!.id;
      const curHash = sha256(ctx.cookies[SESSION_COOKIE] ?? '');
      const ba = betterAuthOf(app);
      if (ba) {
        const resolved = await ba.resolveSession(String(ctx.req.headers.cookie ?? ''));
        const baKeep = resolved.status === 'valid' && resolved.id === userId ? resolved.sessionId : null;
        const revoked = await ba.revokeOtherSessionsForUser(userId, { baSessionId: baKeep, legacyTokenHash: curHash });
        return { ok: true, revoked };
      }
      const n = (await db.run('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?', userId, curHash)).changes;
      return { ok: true, revoked: n };
    });
    router.post('/api/users/:id/sessions/revoke', 'admin', async (ctx) => {
      if (!(await db.get('SELECT id FROM users WHERE id = ?', ctx.params.id))) throw notFound();
      const ba = betterAuthOf(app);
      const revoked = ba ? await ba.revokeUserSessions(ctx.params.id) : (await db.run('DELETE FROM sessions WHERE user_id = ?', ctx.params.id)).changes;
      return { ok: true, revoked };
    });
  },
};
