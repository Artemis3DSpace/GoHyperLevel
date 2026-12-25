import type { Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { bodyLocation, checkArea } from '../services/mobile.js';
import { PRESETS } from '../services/calc-presets.js';
import { METRIC_KEYS } from '../services/calc-summary.js';
import type { Tool } from './mcp.js';

/**
 * MCP tools of the Gewinnrechner (HyperLevel Agent, Claude, ChatGPT, Codex) and the native app's endpoints. Tools are thin
 * relays onto the REST routes (modules/calc.ts), so the key's sub-account, member rights and the audit log apply.
 * Calculating changes nothing (read-only tools, no audit entry); saving a scenario is a write.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-account / project ID (from ghl_list_projects)' } };
/** For pure calculations the sub-account does not matter: agency callers may leave it out. */
const LOC_OPT = { location_id: { type: 'string', description: 'Sub-account ID – optional for pure calculations (agency then uses the first project)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const RO = { readOnlyHint: true, openWorldHint: false };
const W = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

const INPUT_DOC = `input = partial input over the defaults or a template – only change what you know; objects merge field by field, lists replace wholesale, unknown fields are an error. Fields (amounts in €, percentages 0–100):
pricing.plans[] {name, mix (customer share %), base_price (€/month), included_units (included locations/seats/accounts), unit_price (per extra unit), cap (0 = none), setup_fee, users, avg_units, extra_cost}; pricing.price_basis net|gross; pricing.annual {share, discount}; pricing.addons[] {name, price, take_rate, per_unit}
customers {count, avg_units, unit_mix[{units, share}], b2b_share, eu_share, churn (%/month), growth {start, monthly_new, monthly_new_growth, months}}
vat {rate 19|7|0, kleinunternehmer}
costs.variable {payment.methods[{label, share, pct, fixed, cap}] (default Stripe 1.5 % + €0.25), hosting|ai|messaging {per_customer, per_user, per_unit}, support {minutes_per_customer, hourly_rate}, other, referral {commission_pct, share}, app_store {fee_pct, share}}; costs.fixed {servers_tools, salaries, insurance, marketing, other, one_time}; costs.cac
tax {legal_form: einzelunternehmen|kapitalgesellschaft|keine, est {year: 2024–2026}, joint, church, other_income, vorsorge_monat, gewerbesteuer {enabled, hebesatz (400)}, kst {…}}
matrix {customers[], columns: price|factor|plan, prices[], factors[], plan_index}
The full schema with all defaults is at GET /api/calc/schema.`;

const HINT =
  'Use this when someone asks about prices, profit, margin, break-even, customer value, costs, tax or “what’s left?”. In your reply, state the key figures (revenue, net profit, break-even point) AND the assumptions on which they are based, and note: “This is an estimate, not tax advice”. Ask whether the price or customer numbers are missing rather than making an educated guess.';

const PRESET_KEYS = PRESETS.map((p) => p.key);
const PRESET_DOC = `Template (preset): ${PRESETS.map((p) => `${p.key} = ${p.name}`).join('; ')}.`;

const common = {
  preset: { type: 'string', enum: PRESET_KEYS, description: 'Starting point instead of the defaults' },
  input: { type: 'object', description: 'Partial input (see the tool description)' },
  customers: { type: 'number', description: 'Customer count for the single calculation (default: customers.count of the input)' },
};

const link = (path: string) => `/app/${path}`;

type Caller = Parameters<Tool['run']>[0];
/** Agency callers need a sub-account for the route; calculations do not depend on it, so the first project will do. */
async function anyLocation(call: Caller, loc?: string) {
  if (!call.agency) {
    if (loc && loc !== call.locationId) throw new HttpError(403, 'This key is valid for one sub-account only');
    return undefined;
  }
  if (loc) return loc;
  const list: any[] = await call.api('GET', '/api/agency/projects');
  if (!list.length) throw new HttpError(400, 'No sub-account available');
  return list[0].id as string;
}

export const CALC_TOOLS: Tool[] = [
  {
    name: 'ghl_calc_run',
    title: 'Profit calculator: what is left?',
    description: `Profit calculator: what remains for a pricing model and customer count after VAT, payment fees, variable costs, fixed costs, CAC and tax (sole trader: income tax § 32a, soli, trade tax; GmbH: corporation tax). Answer: headline, warnings, focus (month/year figures, waterfall, LTV/CAC, payback, break-even, 12/24/36-month forecast, top levers) and a customers × price matrix for ONE metric. ${HINT} ${PRESET_DOC} ${INPUT_DOC}`,
    inputSchema: obj(
      {
        ...LOC_OPT,
        ...common,
        scenario_id: { type: 'string', description: 'Saved scenario as starting point (from ghl_calc_scenarios_list)' },
        column: { type: 'integer', minimum: -1, maximum: 11, description: 'Matrix price variant for the focus (−1 = prices as entered)' },
        sensitivity: { type: 'boolean', description: 'Include top levers (tornado); default true' },
        metric: { type: 'string', enum: METRIC_KEYS, description: 'Matrix metric: revenue_gross, revenue_net, contribution (after variable costs), ebit, net_profit (default), margin' },
        period: { type: 'string', enum: ['month', 'year'] },
      },
      [],
    ),
    annotations: RO,
    run: async (call, a) => {
      const location = await anyLocation(call, a.location_id);
      const r = await call.api('POST', '/api/calc/run', { location, body: { preset: a.preset, scenario_id: a.scenario_id, input: a.input, customers: a.customers, column: a.column, sensitivity: a.sensitivity !== false, metric: a.metric, period: a.period, compact: true } });
      return { ...r, link: link(a.scenario_id ? `calc/${a.scenario_id}` : 'calc') };
    },
  },
  {
    name: 'ghl_calc_breakeven',
    title: 'Profit calculator: break-even',
    description: `Profit calculator break-even: from how many customers the business is in profit before and after tax (per price variant), which minimum price is needed at N customers, and – with target_net_profit_month – how many customers or which price yield a desired net profit per month. ${HINT} ${PRESET_DOC} ${INPUT_DOC}`,
    inputSchema: obj({ ...LOC_OPT, ...common, scenario_id: { type: 'string' }, target_net_profit_month: { type: 'number', description: 'Desired net profit per month in € (after tax)' } }, []),
    annotations: RO,
    run: async (call, a) => {
      const location = await anyLocation(call, a.location_id);
      const r = await call.api('POST', '/api/calc/breakeven', { location, body: { preset: a.preset, scenario_id: a.scenario_id, input: a.input, customers: a.customers, target_net_profit_month: a.target_net_profit_month } });
      return { ...r, link: link(a.scenario_id ? `calc/${a.scenario_id}` : 'calc') };
    },
  },
  {
    name: 'ghl_calc_scenarios_list',
    title: 'Profit calculator: scenarios',
    description: 'Saved profit calculator scenarios (name, note, key figures such as net profit per month, break-even, LTV/CAC) and the templates (presets) that ghl_calc_run uses as a starting point.',
    inputSchema: obj({ ...LOC }, ['location_id']),
    annotations: RO,
    run: async (call, a) => {
      const [list, presets] = await Promise.all([call.api('GET', '/api/calc/scenarios', { location: a.location_id }), call.api('GET', '/api/calc/presets', { location: a.location_id })]);
      return {
        scenarios: (list as any[]).map((s) => ({ id: s.id, name: s.name, note: s.note, preset: s.preset, updated_at: s.updated_at, created_by: s.created_by, key_figures: s.summary, link: link(`calc/${s.id}`) })),
        presets,
        link: link('calc'),
      };
    },
  },
  {
    name: 'ghl_calc_scenario_run',
    title: 'Profit calculator: run scenario',
    description: `Recomputes a saved scenario, optionally with changes (input = partial input, e.g. another price or customer count) – without saving. With compare_with (further scenario IDs) you get a side-by-side comparison instead: key figures per scenario, difference vs the first, and the best. ${HINT} ${INPUT_DOC}`,
    inputSchema: obj(
      {
        ...LOC,
        scenario_id: { type: 'string', description: 'Scenario ID (from ghl_calc_scenarios_list)' },
        input: common.input,
        customers: common.customers,
        column: { type: 'integer', minimum: -1, maximum: 11 },
        sensitivity: { type: 'boolean' },
        metric: { type: 'string', enum: METRIC_KEYS },
        period: { type: 'string', enum: ['month', 'year'] },
        compare_with: { type: 'array', items: { type: 'string' }, description: 'IDs of further scenarios (at most 5) for comparison – then input/customers are ignored' },
      },
      ['location_id', 'scenario_id'],
    ),
    annotations: RO,
    run: async (call, a) => {
      if (Array.isArray(a.compare_with) && a.compare_with.length) {
        const r = await call.api('POST', '/api/calc/compare', { location: a.location_id, body: { ids: [a.scenario_id, ...a.compare_with] } });
        return { ...r, link: link('calc') };
      }
      const r = await call.api('POST', `/api/calc/scenarios/${encodeURIComponent(a.scenario_id)}/run`, { location: a.location_id, body: { input: a.input, customers: a.customers, column: a.column, sensitivity: a.sensitivity !== false, metric: a.metric, period: a.period, compact: true } });
      return { ...r, link: link(`calc/${a.scenario_id}`) };
    },
  },
  {
    name: 'ghl_calc_scenario_save',
    title: 'Profit calculator: save scenario',
    description: `Saves a scenario in the sub-account’s profit calculator (new) or updates an existing one (scenario_id: name, note and/or input = partial input over the saved state). Without a preset or input, new scenarios start with the default settings. ${PRESET_DOC} ${INPUT_DOC}`,
    inputSchema: obj({ ...LOC, scenario_id: { type: 'string', description: 'Update an existing scenario instead of creating one' }, name: { type: 'string', description: 'Name (up to 80 characters)' }, note: { type: 'string' }, preset: common.preset, input: common.input }, ['location_id']),
    annotations: W,
    run: async (call, a) => {
      const body = { name: a.name, note: a.note, preset: a.preset, input: a.input };
      const s = a.scenario_id
        ? await call.api('PATCH', `/api/calc/scenarios/${encodeURIComponent(a.scenario_id)}`, { location: a.location_id, body: { name: a.name, note: a.note, input: a.input } })
        : await call.api('POST', '/api/calc/scenarios', { location: a.location_id, body });
      return { id: s.id, name: s.name, note: s.note, key_figures: s.summary, link: link(`calc/${s.id}`) };
    },
  },
];

export const calcToolsModule: Module = {
  name: 'calc-tools',
  register(app) {
    const { router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...CALC_TOOLS];

    // --- native app (bearer ghm_…): the same answers, read-only ------------------------------------------------------
    const loc = (ctx: any) => bodyLocation(app, ctx, ctx.query.get('location') ?? ctx.body?.location_id);

    router.get('/api/mobile/calc/scenarios', 'user', async (ctx) => {
      const l = (await loc(ctx));
      // Same rights as the web app: the area "Invoices & Products" and the SaaS plan.
      await checkArea(app, ctx, l.id, 'payments');
      return {
        location_id: l.id,
        scenarios: ((await app.services.calc.scenarios(l.id)) as any[]).map((s) => ({
          id: s.id,
          name: s.name,
          note: s.note,
          updated_at: s.updated_at,
          customers: s.summary?.customers ?? null,
          revenue_net_month: s.summary?.revenue_net_month ?? null,
          ebit_month: s.summary?.ebit_month ?? null,
          net_profit_month: s.summary?.net_profit_month ?? null,
          margin_pct: s.summary?.margin_pct ?? null,
          breakeven_customers: s.summary?.breakeven_customers ?? null,
        })),
      };
    });
    router.post('/api/mobile/calc/scenarios/:id/run', 'user', async (ctx) => {
      // A calculation changes nothing: no audit entry.
      ctx.skipAfterWrite = true;
      const l = (await loc(ctx));
      await checkArea(app, ctx, l.id, 'payments');
      return (await app.services.calc.run(l.id, ctx.params.id, { customers: ctx.body?.customers, input: ctx.body?.input, sensitivity: ctx.body?.sensitivity !== false }));
    });
  },
};
