import type { Module } from '../core/app.js';
import { toCsv } from '../core/csv.js';
import { sliceTimer } from '../core/perf.js';
import { HttpError, type Ctx, type RawResult } from '../core/http.js';
import { actorOf } from '../services/pm-core.js';
import {
  addCost,
  budgetStatus,
  burndownOf,
  checkAllBudgets,
  checkBudget,
  deleteBudget,
  deleteCost,
  linkableReceipts,
  listBudgets,
  listCostRates,
  listCosts,
  profitCsv,
  profitability,
  saveBudget,
  saveCostSettings,
  setCostRate,
  updateCost,
} from '../services/pm-costing.js';
import { retainerFacts } from '../services/pm-retainers.js';
import { viewerOf } from '../services/pm-time.js';
import { registerTriggers } from '../services/wfx-kit.js';
import { grants } from '../core/permissions.js';

/**
 * Job costing (docs/projects.md#job-costing-and-retainers): project budgets with alert thresholds (notification, audit line and the
 * workflow trigger `project.budget_threshold`), internal cost rates per person, external costs per project (optionally a receipt of
 * the bookkeeping) and the profitability report with CSV export and burn-down. Everything sits under /api/pm/billing (area
 * "Rechnungen & Produkte"); cost rates, margins and budget changes are for the Leitung.
 */

const MIGRATION = `
CREATE TABLE pm_cost_settings (
  location_id TEXT PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE,
  default_cost_cents INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL
);
CREATE TABLE pm_cost_rates (
  id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, cost_cents INTEGER NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE (location_id, user_id)
);
CREATE TABLE pm_costs (
  id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES pm_projects(id) ON DELETE CASCADE,
  day TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', amount_cents INTEGER NOT NULL,
  receipt_id TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX pm_costs_project ON pm_costs(location_id, project_id, day);
CREATE UNIQUE INDEX pm_costs_receipt ON pm_costs(location_id, receipt_id) WHERE receipt_id IS NOT NULL;
CREATE TABLE pm_budgets (
  id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL UNIQUE REFERENCES pm_projects(id) ON DELETE CASCADE,
  hours REAL, amount_cents INTEGER, include_costs INTEGER NOT NULL DEFAULT 1,
  thresholds TEXT NOT NULL DEFAULT '[80,100]', notify TEXT NOT NULL DEFAULT '[]', fired TEXT NOT NULL DEFAULT '{}',
  created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX pm_budgets_loc ON pm_budgets(location_id);
`;

/** Agency admins, keys and people without restrictions have every area; a member needs it listed. */
const hasArea = (ctx: Ctx, area: string) => !ctx.user || ctx.user.role === 'admin' || !ctx.user.permissions || grants(ctx.user.permissions, area);

export const pmCostingModule: Module = {
  name: 'pm-costing',
  migrations: [['001-init', MIGRATION]],
  register(app) {
    const { router } = app;
    const leitung = (ctx: Ctx, what: string) => {
      if (!viewerOf(ctx).manager) throw new HttpError(403, `${what} nur die Leitung`);
    };
    const ymd = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

    // --- cost rates -----------------------------------------------------------------------------------------------------------------
    router.get('/api/pm/billing/cost-rates', 'location', (ctx) => {
      leitung(ctx, 'Cost rates are shown');
      return listCostRates(app, ctx.locationId);
    });
    router.put('/api/pm/billing/cost-rates', 'location', async (ctx) => {
      leitung(ctx, 'Changes to rate cards');
      const b = ctx.body ?? {};
      if (b.default_cost_cents !== undefined) await saveCostSettings(app, ctx.locationId, b);
      if (b.user_id !== undefined) await setCostRate(app, ctx.locationId, b);
      return listCostRates(app, ctx.locationId);
    });

    // --- external costs ---------------------------------------------------------------------------------------------------------------
    router.get('/api/pm/billing/costs', 'location', async (ctx) => ({ costs: (await listCosts(app, ctx.locationId, { project_id: ctx.query.get('project_id') ?? undefined, from: ymd(ctx.query.get('from')), to: ymd(ctx.query.get('to')), limit: Number(ctx.query.get('limit')) || undefined })) }));
    router.post('/api/pm/billing/costs', 'location', async (ctx) => {
      const b = ctx.body ?? {};
      if (b.receipt_id && !hasArea(ctx, 'accounting')) throw new HttpError(403, 'Belege verknüpfen nur Personen mit Zugriff auf die Buchhaltung');
      const row = (await addCost(app, ctx.locationId, b, actorOf(ctx)));
      await checkBudget(app, ctx.locationId, row.project_id);
      return row;
    });
    router.patch('/api/pm/billing/costs/:id', 'location', async (ctx) => {
      const row = (await updateCost(app, ctx.locationId, ctx.params.id, ctx.body ?? {}, viewerOf(ctx)));
      await checkBudget(app, ctx.locationId, row.project_id);
      return row;
    });
    router.delete('/api/pm/billing/costs/:id', 'location', async (ctx) => {
      const r = (await deleteCost(app, ctx.locationId, ctx.params.id, viewerOf(ctx)));
      await checkBudget(app, ctx.locationId, r.project_id);
      return { ok: true };
    });
    router.get('/api/pm/billing/receipts', 'location', async (ctx) => {
      if (!hasArea(ctx, 'accounting')) throw new HttpError(403, 'Belege sehen nur Personen mit Zugriff auf die Buchhaltung');
      return { receipts: (await linkableReceipts(app, ctx.locationId, ctx.query.get('q') ?? '')) };
    });

    // --- budgets ------------------------------------------------------------------------------------------------------------------------
    router.get('/api/pm/billing/budgets', 'location', async (ctx) => ({ budgets: (await listBudgets(app, ctx.locationId)) }));
    router.get('/api/pm/billing/budgets/:projectId', 'location', (ctx) => budgetStatus(app, ctx.locationId, ctx.params.projectId));
    router.put('/api/pm/billing/budgets/:projectId', 'location', (ctx) => {
      leitung(ctx, 'Budget changes');
      return saveBudget(app, ctx.locationId, ctx.params.projectId, ctx.body ?? {}, actorOf(ctx));
    });
    router.delete('/api/pm/billing/budgets/:projectId', 'location', (ctx) => {
      leitung(ctx, 'Budgets removed');
      return deleteBudget(app, ctx.locationId, ctx.params.projectId);
    });
    router.get('/api/pm/billing/burndown/:projectId', 'location', (ctx) => burndownOf(app, ctx.locationId, ctx.params.projectId));

    // --- profitability ------------------------------------------------------------------------------------------------------------------
    const filter = (ctx: Ctx) => ({ group: ctx.query.get('group') ?? undefined, from: ymd(ctx.query.get('from')), to: ymd(ctx.query.get('to')), project_id: ctx.query.get('project_id') || undefined });
    router.get('/api/pm/billing/profitability', 'location', async (ctx) => {
      leitung(ctx, 'Profitability looks');
      return profitability(app, ctx.locationId, filter(ctx), (await retainerFacts(app, ctx.locationId)));
    });
    router.get('/api/pm/billing/profitability/export.csv', 'location', async (ctx): Promise<RawResult> => {
      leitung(ctx, 'Profitability looks');
      const report = (await profitability(app, ctx.locationId, filter(ctx), (await retainerFacts(app, ctx.locationId))));
      return { __raw: true, status: 200, headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="rentabilitaet-${report.group === 'client' ? 'kunden' : 'projekte'}.csv"` }, body: '﻿' + toCsv(profitCsv(report)) };
    });

    // --- thresholds ---------------------------------------------------------------------------------------------------------------------
    app.events.on('time.logged', async (e) => {
      const pid = e.data?.entry?.project_id;
      if (pid) await checkBudget(app, e.locationId, pid);
    });
    let last = 0;
    // In slices of ~40 ms, so requests are answered in between (docs/performance.md).
    app.onTick(async () => {
      if (Date.now() - last < 10 * 60_000) return;
      last = Date.now();
      const pause = sliceTimer(40);
      for (const r of (await app.db.all<{ location_id: string; project_id: string }>('SELECT location_id, project_id FROM pm_budgets LIMIT 5000'))) {
        await checkBudget(app, r.location_id, r.project_id);
        await pause();
      }
    });
    app.services.pmCosting = { checkBudget: (loc: string, pid: string) => checkBudget(app, loc, pid), checkAll: () => checkAllBudgets(app) };

    registerTriggers(app, [
      {
        type: 'project.budget_threshold',
        label: 'Project budget: threshold reached',
        category: 'sales',
        summary: 'A project has reached a budget threshold (e.g. 80 per cent or 100 per cent of the hours or the monetary budget).',
        doc: '{{event.project.name}}, {{event.kind}} (hours or amount), {{event.threshold}} (threshold in %), {{event.percent}}, {{event.used}} and {{event.budget}} (hours or pence). Triggers for the project’s client – projects without a client do not trigger a workflow.',
        fields: [
          { key: 'project_id', label: 'For project (ID) only', type: 'text' },
          { key: 'kind', label: 'Budget', type: 'select', options: [['', 'Hours or money'], ['hours', 'Stunden'], ['amount', 'Geld']] },
          { key: 'threshold', label: 'Only at the threshold (%)', type: 'number', placeholder: 'z. B. 100' },
        ],
        sample: { contactId: 'c1', projectId: 'p1', project: { id: 'p1', name: 'Website-Relaunch' }, kind: 'hours', threshold: 80, percent: 82.5, used: 33, budget: 40, unit: 'hours' },
        keywords: 'budget project hours quota threshold exceeded warning costs',
      },
    ]);
    app.services.workflowTriggerFilters = {
      ...(app.services.workflowTriggerFilters ?? {}),
      'project.budget_threshold': (c: any, d: any) => (!c.project_id || c.project_id === d.projectId) && (!c.kind || c.kind === d.kind) && (c.threshold === undefined || c.threshold === '' || c.threshold === null || Number(c.threshold) === Number(d.threshold)),
    };
  },
};
