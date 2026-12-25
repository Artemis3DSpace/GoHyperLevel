import { asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import { HttpError, bad, num, type Ctx } from '../core/http.js';
import { id, now } from '../core/util.js';
import { boardWidgets, type View, type WidgetCtx } from '../services/boards-widgets.js';
import { cleanCurrency } from '../services/opportunities.js';
import { METRICS, METRIC_LABEL, PERIODS, currentPeriod, pct, periodRange, periodStart, rank, shiftPeriod, standings, type Metric, type PeriodKind, type Standing } from '../services/quotas.js';
import { canConfigure, limits, mustConfigure, resolve } from '../services/record-access.js';
import { peopleOf } from '../services/team-people.js';
import type { Tool } from './mcp.js';

/**
 * Quoten und Rangliste (docs/sales.md): Ziele je Person und Team für Monat oder Quartal (gewonnener Umsatz oder gewonnene Deals),
 * Zielerreichung mit Zeitfortschritt und Pipeline, Rangliste, und zwei Widgets für die Living Boards. Die Rechenregeln stehen in
 * services/quotas.ts.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-account/project ID (from ghl_list_projects); omit if using a sub-account key' } };
const WHEN = { period: { type: 'string', enum: [...PERIODS] }, start: { type: 'string', description: 'First day of the period (YYYY-MM-DD), default: current' }, metric: { type: 'string', enum: [...METRICS] } };
const qs = (a: Record<string, unknown>) => new URLSearchParams(Object.fromEntries(Object.entries(a).filter(([k, v]) => ['period', 'start', 'metric', 'scope'].includes(k) && v !== undefined && v !== '') as [string, string][])).toString();

const TOOLS: Tool[] = [
  {
    name: 'ghl_quota_list',
    title: 'Targets and achievement of targets',
    description: 'Quota, achievements (revenue generated or deals won), percentage of target achieved, progress to date, pipeline and backlog per person and team for the month or quarter. Read-only.',
    inputSchema: { type: 'object', properties: { ...LOC, ...WHEN }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/quotas?${qs(a)}`, { location: a.location_id }),
  },
  {
    name: 'ghl_quota_set',
    title: 'Quote festlegen',
    description: 'Sets quotas for a period: quotas = [{scope: user|team, subject_id: user or team ID, target: number}]; a target of 0 or an empty target removes the quota. Admin rights required.',
    inputSchema: {
      type: 'object',
      properties: { ...LOC, ...WHEN, quotas: { type: 'array', items: { type: 'object', properties: { scope: { type: 'string', enum: ['user', 'team'] }, subject_id: { type: 'string' }, target: { type: 'number' } }, required: ['scope', 'subject_id'] } } },
      required: ['quotas'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: (call, a) => call.api('PUT', '/api/quotas', { location: a.location_id, body: { period: a.period, start: a.start, metric: a.metric, quotas: a.quotas } }),
  },
  {
    name: 'ghl_leaderboard',
    title: 'Vertriebs-Rangliste',
    description: 'Ranking of individuals (scope=user) or teams (scope=team) by revenue won or deals closed in a given period, including quota and achievement rate. Read-only.',
    inputSchema: { type: 'object', properties: { ...LOC, ...WHEN, scope: { type: 'string', enum: ['user', 'team'] } }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/leaderboard?${qs(a)}`, { location: a.location_id }),
  },
];

export const quotasModule: Module = {
  name: 'quotas',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE sales_quotas (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        scope TEXT NOT NULL, subject_id TEXT NOT NULL, period TEXT NOT NULL, period_start TEXT NOT NULL,
        metric TEXT NOT NULL DEFAULT 'won_value', target REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'EUR',
        created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE(location_id, scope, subject_id, period, period_start, metric)
      );
      CREATE INDEX sales_quotas_period ON sales_quotas(location_id, period, period_start);
      CREATE TABLE quota_settings (
        location_id TEXT PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE,
        leaderboard TEXT, currency TEXT NOT NULL DEFAULT 'EUR', updated_at TEXT NOT NULL
      );
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];

    // --- what a person may see ----------------------------------------------------------------------------------------------------
    const settingsOf = async (loc: string) => {
      const r = (await db.get<{ leaderboard: string | null; currency: string }>('SELECT leaderboard, currency FROM quota_settings WHERE location_id = ?', loc));
      return { leaderboard: (r?.leaderboard === 'all' || r?.leaderboard === 'own' || r?.leaderboard === 'off' ? r.leaderboard : null) as 'all' | 'own' | 'off' | null, currency: r?.currency || 'EUR' };
    };
    /** Who sees whose numbers: a setting; without one everybody sees all – except people whose deals are limited by record access, who see their own. */
    const visibility = async (ctx: Ctx | WidgetCtx['ctx']): Promise<'all' | 'own' | 'off'> => {
      const s = (await settingsOf(ctx.locationId)).leaderboard;
      if (s === 'off') return (await canConfigure(app, ctx)) ? 'all' : 'off';
      if (s) return s;
      return limits((await resolve(app, ctx)), 'deals') ? 'own' : 'all';
    };

    const tzOf = async (loc: string) => (await app.location(loc))?.timezone ?? 'Europe/Berlin';
    const teamsOf = async (loc: string) =>
      (await asyncMap((await db.all<{ id: string; name: string }>('SELECT id, name FROM sales_teams WHERE location_id = ? ORDER BY name', loc)), async (t) => ({
        ...t,
        members: (await db.all<{ user_id: string }>('SELECT user_id FROM sales_team_members WHERE team_id = ?', t.id)).map((m) => m.user_id),
      })));
    const people = async (loc: string) => (await peopleOf(app, loc, '')).map((p) => ({ id: p.id, name: p.name }));

    const parseWhen = async (loc: string, q: URLSearchParams | Record<string, unknown>) => {
      const get = (k: string) => (q instanceof URLSearchParams ? q.get(k) : (q[k] as string | undefined));
      const kind = (PERIODS as readonly string[]).includes(String(get('period'))) ? (get('period') as PeriodKind) : 'month';
      const metric = (METRICS as readonly string[]).includes(String(get('metric'))) ? (get('metric') as Metric) : 'won_value';
      const raw = String(get('start') ?? '');
      let start: string;
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(`${raw}T00:00:00Z`)) && new Date(`${raw}T00:00:00Z`).toISOString().slice(0, 10) === raw) start = periodStart(kind, raw);
      else if (raw) throw bad('Start: Enter the date in the format YYYY-MM-DD');
      else start = currentPeriod(kind, new Date(), (await tzOf(loc))).start;
      return { kind, metric, start };
    };

    const build = async (loc: string, when: { kind: PeriodKind; start: string; metric: Metric }) => (await standings(app, loc, { ...when, currency: (await settingsOf(loc)).currency, tz: (await tzOf(loc)), people: (await people(loc)), teams: (await teamsOf(loc)) }));

    /** The rows this person may see (their own and their teams' when numbers are private). */
    const visible = async (ctx: Ctx | WidgetCtx['ctx'], rows: Standing[]): Promise<Standing[]> => {
      const mode = (await visibility(ctx));
      if (mode === 'all') return rows;
      if (mode === 'off') return [];
      const me = ctx.user?.id;
      const myTeams = new Set((await teamsOf(ctx.locationId)).filter((t) => me && t.members.includes(me)).map((t) => t.id));
      return rows.filter((r) => (r.scope === 'user' && r.subject_id === me) || (r.scope === 'team' && myTeams.has(r.subject_id)));
    };

    // --- quotas -----------------------------------------------------------------------------------------------------------------------
    router.get('/api/quotas', 'location', async (ctx) => {
      const when = (await parseWhen(ctx.locationId, ctx.query));
      const mode = (await visibility(ctx));
      const b = (await build(ctx.locationId, when));
      const s = (await settingsOf(ctx.locationId));
      return {
        period: { kind: when.kind, start: b.range.start, end: b.range.end, label: b.range.label, prev: shiftPeriod(when.kind, when.start, -1), next: shiftPeriod(when.kind, when.start, 1), elapsed_pct: b.elapsed_pct, days_left: b.days_left },
        metric: when.metric,
        metric_labels: METRIC_LABEL,
        currency: s.currency,
        rows: (await visible(ctx, b.rows)),
        can_edit: await canConfigure(app, ctx),
        leaderboard: s.leaderboard,
        visibility: mode,
        people: (await canConfigure(app, ctx)) ? people(ctx.locationId) : [],
        teams: (await canConfigure(app, ctx)) ? (await teamsOf(ctx.locationId)).map((t) => ({ id: t.id, name: t.name, members: t.members.length })) : [],
        quotas: (await canConfigure(app, ctx)) ? (await db.all<{ id: string; scope: string; subject_id: string; target: number }>('SELECT id, scope, subject_id, target FROM sales_quotas WHERE location_id = ? AND period = ? AND period_start = ? AND metric = ? AND currency = ?', ctx.locationId, when.kind, b.range.start, when.metric, s.currency)) : [],
      };
    });

    router.put('/api/quotas', 'location', async (ctx) => {
      await mustConfigure(app, ctx);
      const loc = ctx.locationId;
      const when = (await parseWhen(loc, ctx.body ?? {}));
      const list = ctx.body?.quotas;
      if (!Array.isArray(list) || !list.length) throw bad('quotas: List of {scope, subject_id, target} expected');
      if (list.length > 500) throw bad('A maximum of 500 quotas at any one time');
      const peopleIds = new Set((await people(loc)).map((p) => p.id));
      const teamIds = new Set((await teamsOf(loc)).map((t) => t.id));
      const currency = (await settingsOf(loc)).currency;
      await db.tx(async () => {
        for (const q of list) {
          const scope = q?.scope === 'team' ? 'team' : q?.scope === 'user' ? 'user' : null;
          if (!scope) throw bad('scope: user or team');
          const subject = String(q.subject_id ?? '');
          if (!(scope === 'user' ? peopleIds : teamIds).has(subject)) throw bad(scope === 'user' ? 'This person is not associated with this sub-account' : 'There is no such team');
          const target = q.target === null || q.target === '' || q.target === undefined ? 0 : num(q.target, NaN);
          if (!Number.isFinite(target) || target < 0 || target > 1e12) throw bad('Target: a number between 0 and 1,000,000,000,000');
          if (!target) {
            await db.run('DELETE FROM sales_quotas WHERE location_id = ? AND scope = ? AND subject_id = ? AND period = ? AND period_start = ? AND metric = ?', loc, scope, subject, when.kind, when.start, when.metric);
            continue;
          }
          await db.run(
            `INSERT INTO sales_quotas (id, location_id, scope, subject_id, period, period_start, metric, target, currency, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(location_id, scope, subject_id, period, period_start, metric) DO UPDATE SET target = excluded.target, currency = excluded.currency, updated_at = excluded.updated_at`,
            id(),
            loc,
            scope,
            subject,
            when.kind,
            when.start,
            when.metric,
            target,
            currency,
            ctx.user?.id ?? null,
            now(),
            now(),
          );
        }
      });
      await app.services.audit?.({ action: 'quota.set', summary: `Ratios ${periodRange(when.kind, when.start, (await tzOf(loc))).label}: ${list.length} entry/entries`, locationId: loc, userId: ctx.user?.id });
      const b = (await build(loc, when));
      return { ok: true, rows: b.rows };
    });

    /** Last month's (quarter's) targets as this one's – the usual start of a new period. */
    router.post('/api/quotas/copy', 'location', async (ctx) => {
      await mustConfigure(app, ctx);
      const loc = ctx.locationId;
      const to = (await parseWhen(loc, ctx.body ?? {}));
      const from = shiftPeriod(to.kind, to.start, -1);
      const rows = (await db.all<{ scope: string; subject_id: string; target: number; currency: string }>('SELECT scope, subject_id, target, currency FROM sales_quotas WHERE location_id = ? AND period = ? AND period_start = ? AND metric = ?', loc, to.kind, from, to.metric));
      if (!rows.length) throw new HttpError(409, 'There are no quotas to copy from the previous period');
      let n = 0;
      for (const r of rows) {
        n += (await db.run(
          `INSERT OR IGNORE INTO sales_quotas (id, location_id, scope, subject_id, period, period_start, metric, target, currency, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          id(),
          loc,
          r.scope,
          r.subject_id,
          to.kind,
          to.start,
          to.metric,
          r.target,
          r.currency,
          ctx.user?.id ?? null,
          now(),
          now(),
        )).changes;
      }
      return { ok: true, copied: n, skipped: rows.length - n };
    });

    // --- leaderboard ------------------------------------------------------------------------------------------------------------------------
    const board = async (ctx: Ctx | WidgetCtx['ctx'], when: { kind: PeriodKind; start: string; metric: Metric }, scope: 'user' | 'team') => {
      const mode = (await visibility(ctx));
      if (mode === 'off') throw new HttpError(403, 'The leaderboard is disabled in this sub-account');
      const b = (await build(ctx.locationId, when));
      const prev = (await standings(app, ctx.locationId, { ...when, start: shiftPeriod(when.kind, when.start, -1), currency: (await settingsOf(ctx.locationId)).currency, tz: (await tzOf(ctx.locationId)), people: (await people(ctx.locationId)), teams: (await teamsOf(ctx.locationId)) }));
      const before = new Map(prev.rows.filter((r) => r.scope === scope).map((r) => [r.subject_id, r.achieved]));
      const ranked = rank(b.rows.filter((r) => r.scope === scope && (r.achieved > 0 || r.target !== null)));
      const all = ranked.map((r) => ({ ...r, previous: before.get(r.subject_id) ?? 0 }));
      const me = ctx.user?.id;
      const myTeams = new Set((await teamsOf(ctx.locationId)).filter((t) => me && t.members.includes(me)).map((t) => t.id));
      const shown = mode === 'all' ? all : all.filter((r) => (scope === 'user' ? r.subject_id === me : myTeams.has(r.subject_id)));
      return { range: b.range, elapsed_pct: b.elapsed_pct, days_left: b.days_left, mode, total: all.length, rows: shown.map((r) => ({ rank: r.rank, scope: r.scope, subject_id: r.subject_id, name: r.name, achieved: r.achieved, won_value: r.won_value, won_count: r.won_count, target: r.target, attainment_pct: r.attainment_pct, pace: r.pace, pace_label: r.pace_label, previous: r.previous, me: r.scope === 'user' && r.subject_id === me })) };
    };

    router.get('/api/leaderboard', 'location', async (ctx) => {
      const when = (await parseWhen(ctx.locationId, ctx.query));
      const scope = ctx.query.get('scope') === 'team' ? 'team' : 'user';
      const r = (await board(ctx, when, scope));
      return { period: { kind: when.kind, start: r.range.start, end: r.range.end, label: r.range.label, prev: shiftPeriod(when.kind, when.start, -1), next: shiftPeriod(when.kind, when.start, 1), elapsed_pct: r.elapsed_pct, days_left: r.days_left }, metric: when.metric, metric_labels: METRIC_LABEL, currency: (await settingsOf(ctx.locationId)).currency, scope, visibility: r.mode, total: r.total, rows: r.rows };
    });

    // --- settings ------------------------------------------------------------------------------------------------------------------------------
    router.get('/api/quota-settings', 'location', async (ctx) => ({ ...(await settingsOf(ctx.locationId)), can_edit: await canConfigure(app, ctx), effective: (await visibility(ctx)) }));
    router.put('/api/quota-settings', 'location', async (ctx) => {
      await mustConfigure(app, ctx);
      const cur = (await settingsOf(ctx.locationId));
      const b = ctx.body ?? {};
      let leaderboard = cur.leaderboard;
      if (b.leaderboard !== undefined) {
        if (b.leaderboard === null || b.leaderboard === '') leaderboard = null;
        else if (b.leaderboard === 'all' || b.leaderboard === 'own' || b.leaderboard === 'off') leaderboard = b.leaderboard;
        else throw bad('Ranking: all, own or off');
      }
      let currency = cur.currency;
      if (b.currency !== undefined) {
        try {
          currency = cleanCurrency(b.currency);
        } catch (e) {
          throw bad((e as Error).message);
        }
      }
      await db.run(
        `INSERT INTO quota_settings (location_id, leaderboard, currency, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(location_id) DO UPDATE SET leaderboard = excluded.leaderboard, currency = excluded.currency, updated_at = excluded.updated_at`,
        ctx.locationId,
        leaderboard,
        currency,
        now(),
      );
      return { ...(await settingsOf(ctx.locationId)), can_edit: true };
    });

    // --- widgets for the living boards ---------------------------------------------------------------------------------------------------------
    const reg = boardWidgets(app);
    const money = (n: number, cur: string) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n);
    const periodField = { key: 'period', label: 'Period', type: 'select' as const, options: [['month', 'Month'], ['quarter', 'Quarter']] as [string, string][], default: 'month' };
    const metricField = { key: 'metric', label: 'Metric', type: 'select' as const, options: METRICS.map((m) => [m, METRIC_LABEL[m]] as [string, string]), default: 'won_value' };
    const whenOf = (w: WidgetCtx, c: Record<string, unknown>) => {
      const kind = c.period === 'quarter' ? 'quarter' : 'month';
      return { kind: kind as PeriodKind, metric: (c.metric === 'won_count' ? 'won_count' : 'won_value') as Metric, start: currentPeriod(kind, w.now, w.tz).start };
    };
    const tone = (p: Standing['pace']) => (p === 'reached' || p === 'ahead' ? 'green' : p === 'behind' || p === 'closed' ? 'red' : 'blue');

    reg.register({
      type: 'quota_attainment',
      label: 'Quota: Attainment',
      description: 'How far you (or the whole team) are towards your quota this month or quarter: achieved, target, attainment %, weighted pipeline.',
      icon: 'chart',
      category: 'zahlen',
      keywords: ['quote', 'ziel', 'umsatz', 'vertrieb', 'target', 'quota'],
      access: '/api/quotas',
      accessLabel: 'Sales',
      size: { w: 4, h: 3 },
      source: 'sales',
      fields: [{ key: 'who', label: 'For', type: 'select', options: [['me', 'Me'], ['all', 'Everyone combined']], default: 'me' }, periodField, metricField],
      data: async (w, c): Promise<View> => {
        const when = whenOf(w, c);
        const cur = (await settingsOf(w.locationId)).currency;
        const fmt = (n: number) => (when.metric === 'won_value' ? money(n, cur) : String(n));
        const b = (await build(w.locationId, when));
        const mode = (await visibility(w.ctx));
        if (mode === 'off') return { kind: 'locked', reason: 'Quotas are disabled in this sub-account.' };
        const user = b.rows.filter((r) => r.scope === 'user');
        if (c.who === 'all' && mode === 'all') {
          const target = user.reduce((n, r) => n + (r.target ?? 0), 0);
          const achieved = user.reduce((n, r) => n + r.achieved, 0);
          if (!target) return { kind: 'message', text: 'No quota set for this period yet.', tone: 'yellow', action: { label: 'Set quotas', url: 'sales' } };
          const att = pct(achieved, target);
          return { kind: 'numbers', title: `Quota ${b.range.label}`, items: [{ label: 'Achieved', value: fmt(achieved) }, { label: 'Target', value: fmt(target) }, { label: 'Attainment', value: att, format: 'percent', tone: att >= 100 ? 'green' : 'blue' }, { label: 'Weighted pipeline', value: money(user.reduce((n, r) => n + r.weighted_pipeline, 0), cur) }], hint: `${b.days_left} days left – ${Math.round(b.elapsed_pct)}% of period elapsed`, url: 'sales' };
        }
        const mine = user.find((r) => r.subject_id === w.user?.id);
        if (!mine || mine.target === null) return { kind: 'message', text: mine && mine.achieved ? `You have won ${fmt(mine.achieved)} – a quota for you has not been set yet.` : 'No quota set for you in this period yet.', tone: 'yellow', action: { label: 'Go to quotas', url: 'sales' } };
        return {
          kind: 'numbers',
          title: `My quota ${b.range.label}`,
          items: [{ label: 'Achieved', value: fmt(mine.achieved) }, { label: 'Target', value: fmt(mine.target) }, { label: 'Attainment', value: mine.attainment_pct, format: 'percent', tone: tone(mine.pace) }, { label: 'Weighted pipeline', value: money(mine.weighted_pipeline, cur) }],
          hint: `${mine.pace_label} – ${b.days_left} days left, ${Math.round(b.elapsed_pct)}% of period elapsed`,
          url: 'sales',
        };
      },
    });

    reg.register({
      type: 'sales_leaderboard',
      label: 'Sales leaderboard',
      description: 'Who has won the most this month or quarter – people or teams, with quota and attainment.',
      icon: 'chart',
      category: 'listen',
      keywords: ['leaderboard', 'ranking', 'sales', 'competition'],
      access: '/api/leaderboard',
      accessLabel: 'Sales',
      size: { w: 5, h: 4 },
      source: 'sales',
      fields: [{ key: 'scope', label: 'Who', type: 'select', options: [['user', 'People'], ['team', 'Teams']], default: 'user' }, periodField, metricField, { key: 'limit', label: 'Limit', type: 'number', default: 5, min: 1, max: 20 }],
      data: async (w, c): Promise<View> => {
        const when = whenOf(w, c);
        const scope = c.scope === 'team' ? 'team' : 'user';
        let r: Awaited<ReturnType<typeof board>>;
        try {
          r = (await board(w.ctx, when, scope));
        } catch {
          return { kind: 'locked', reason: 'The leaderboard is disabled in this sub-account.' };
        }
        const cur = (await settingsOf(w.locationId)).currency;
        const fmt = (n: number) => (when.metric === 'won_value' ? money(n, cur) : String(n));
        const limit = Math.min(20, Math.max(1, Math.round(Number(c.limit) || 5)));
        return {
          kind: 'table',
          title: `Leaderboard ${r.range.label}`,
          columns: [{ key: 'rank', label: '#' }, { key: 'name', label: scope === 'team' ? 'Team' : 'Name' }, { key: 'achieved', label: METRIC_LABEL[when.metric], align: 'right' }, { key: 'attainment', label: 'Quota', align: 'right' }],
          rows: r.rows.slice(0, limit).map((x) => ({ rank: x.rank, name: x.me ? `${x.name} (you)` : x.name, achieved: fmt(x.achieved), attainment: x.attainment_pct === null ? '–' : `${x.attainment_pct}%` })),
          total: r.total,
          empty: 'Nothing won in this period yet.',
          url: 'sales',
        };
      },
    });
  },
};

