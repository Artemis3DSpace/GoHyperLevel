/**
 * Gewinnrechner: the input of the calculation engine – one declarative spec that produces the defaults, the
 * JSON Schema, the validation (German messages) and the defaults table of docs/gewinnrechner.md. Pure, no imports
 * from the app (calc-tax.ts only), so the engine can be packaged as a plugin later.
 *
 * Every field has a documented default; nothing is hidden in code. Amounts are euros, "pro Monat" unless noted,
 * percentages are 0–100.
 */
import { EST_YEARS, LATEST_EST_YEAR, SOLI_FREIGRENZE, type EstParams } from './calc-tax.js';

// --- typed input ---------------------------------------------------------------------------------------------------

export interface CalcPlan {
  /** Plan or band name ("Solo", "Team", "Agentur Pro"). */
  name: string;
  /** Share of all customers on this plan in percent (the plans' shares are scaled to 100 %). */
  mix: number;
  /** Flat price per customer and month (the band price, not per seat). */
  base_price: number;
  /** Units (locations, seats, client accounts) included in the base price. */
  included_units: number;
  /** Price for each unit beyond the included ones ("Stufenpreis"). */
  unit_price: number;
  /** Upper limit of the monthly price (0 = no cap). */
  cap: number;
  /** One-time fee per new customer. */
  setup_fee: number;
  /** Average users per customer on this plan (drives the per-user costs). */
  users: number;
  /** Average units per customer on this plan; 0 = use the customer settings (unit mix or average). */
  avg_units: number;
  /** Extra variable cost per customer and month of this plan (e.g. white-label app). */
  extra_cost: number;
  /** Free text shown next to the plan ("2–99 Nutzer", "bis 5 Clients"). */
  note: string;
}
export interface CalcAddon {
  name: string;
  /** Price per month. */
  price: number;
  /** Share of the customers that book it in percent. */
  take_rate: number;
  /** true = the price is per unit (location/seat), false = per customer. */
  per_unit: boolean;
}
export interface CalcUnitShare {
  units: number;
  share: number;
}
export interface CalcPayMethod {
  label: string;
  /** Share of the payments in percent. */
  share: number;
  /** Percent of the charged (gross) amount. */
  pct: number;
  /** Fixed fee per charge. */
  fixed: number;
  /** Upper limit of the fee per charge (0 = none). */
  cap: number;
}
export interface CostLine {
  per_customer: number;
  per_user: number;
  per_unit: number;
}
export interface CalcInput {
  pricing: {
    price_basis: 'net' | 'gross';
    plans: CalcPlan[];
    annual: { share: number; discount: number };
    addons: CalcAddon[];
  };
  customers: {
    count: number;
    avg_units: number;
    unit_mix: CalcUnitShare[];
    b2b_share: number;
    eu_share: number;
    churn: number;
    max_lifetime_months: number;
    growth: { start: number; monthly_new: number; monthly_new_growth: number; months: number };
  };
  vat: { rate: number; kleinunternehmer: boolean; eu_b2c_rate: number; input_rate: number };
  costs: {
    variable: {
      payment: { methods: CalcPayMethod[] };
      hosting: CostLine;
      ai: CostLine;
      messaging: CostLine;
      support: { minutes_per_customer: number; hourly_rate: number };
      other: { per_customer: number; pct_of_revenue: number };
      referral: { commission_pct: number; share: number };
      app_store: { fee_pct: number; share: number };
    };
    fixed: { servers_tools: number; salaries: number; insurance: number; marketing: number; other: number; one_time: number };
    cac: number;
  };
  tax: {
    legal_form: 'einzelunternehmen' | 'kapitalgesellschaft' | 'keine';
    est: EstParams;
    soli: { rate: number; freigrenze: number; milderung: number };
    church: { enabled: boolean; rate: number };
    joint: boolean;
    other_income: number;
    deductions: number;
    vorsorge_monat: number;
    gewerbesteuer: { enabled: boolean; hebesatz: number; messzahl: number; freibetrag: number; hinzurechnung: number; s35_factor: number };
    kst: { rate: number; soli_rate: number; distribution_pct: number; dividend_rate: number };
  };
  matrix: {
    customers: number[];
    columns: 'price' | 'factor' | 'plan';
    prices: number[];
    factors: number[];
    plan_index: number;
    sensitivity_pct: number;
  };
}

// --- spec -----------------------------------------------------------------------------------------------------------

type Leaf = { kind: 'number' | 'integer' | 'boolean' | 'string' | 'enum'; def: unknown; desc: string; unit?: string; min?: number; max?: number; values?: string[]; maxLen?: number };
type ObjNode = { kind: 'object'; desc: string; props: Record<string, Node> };
type ArrNode = { kind: 'array'; desc: string; item: Node; def: unknown[]; max: number; min: number };
type Node = Leaf | ObjNode | ArrNode;

const num = (def: number, desc: string, o: { unit?: string; min?: number; max?: number } = {}): Leaf => ({ kind: 'number', def, desc, min: 0, ...o });
const int = (def: number, desc: string, o: { unit?: string; min?: number; max?: number } = {}): Leaf => ({ kind: 'integer', def, desc, min: 0, ...o });
const bool = (def: boolean, desc: string): Leaf => ({ kind: 'boolean', def, desc });
const text = (def: string, desc: string, maxLen = 80): Leaf => ({ kind: 'string', def, desc, maxLen });
const pick = (def: string, values: string[], desc: string): Leaf => ({ kind: 'enum', def, values, desc });
const obj = (desc: string, props: Record<string, Node>): ObjNode => ({ kind: 'object', desc, props });
const arr = (desc: string, item: Node, def: unknown[], max: number, min = 0): ArrNode => ({ kind: 'array', desc, item, def, max, min });

const EUR = '€';
const EURM = '€/month';
const PCT = '%';

const PLAN: ObjNode = obj('Plan / tier', {
  name: text('Standard', 'Plan name (e.g. Solo, Team, Agency Pro)', 60),
  mix: num(100, 'Share of customers on this plan; all plan shares are scaled to 100 %', { unit: PCT, max: 100 }),
  base_price: num(49, 'Flat price per customer and month (band price, not per seat)', { unit: EURM, max: 1_000_000 }),
  included_units: num(0, 'Units included in the base price (locations, seats or customer accounts)', { max: 1_000_000 }),
  unit_price: num(0, 'Price per extra unit beyond the included amount (step price)', { unit: EURM, max: 1_000_000 }),
  cap: num(0, 'Cap: highest monthly price (0 = no cap)', { unit: EURM, max: 10_000_000 }),
  setup_fee: num(0, 'One-off setup fee per new customer', { unit: EUR, max: 1_000_000 }),
  users: num(1, 'Average users per customer on this plan (for per-user costs)', { max: 1_000_000 }),
  avg_units: num(0, 'Average units per customer on this plan; 0 = use customer settings (distribution or average)', { max: 1_000_000 }),
  extra_cost: num(0, 'Extra variable cost per customer of this plan (e.g. white-label app)', { unit: EURM, max: 1_000_000 }),
  note: text('', 'Note for the plan (e.g. “2–99 users”, “up to 5 clients”)', 120),
});
const DEFAULT_PLAN = { name: 'Standard', mix: 100, base_price: 49, included_units: 0, unit_price: 0, cap: 0, setup_fee: 0, users: 1, avg_units: 0, extra_cost: 0, note: '' };

const costLine = (what: string, c: number, u: number, n: number): ObjNode =>
  obj(what, {
    per_customer: num(c, `${what}: per customer and month`, { unit: EURM, max: 1_000_000 }),
    per_user: num(u, `${what}: per user and month`, { unit: EURM, max: 1_000_000 }),
    per_unit: num(n, `${what}: per unit (location/account) and month`, { unit: EURM, max: 1_000_000 }),
  });

export const SPEC: ObjNode = obj('Profit calculator inputs', {
  pricing: obj('Pricing model', {
    price_basis: pick('net', ['net', 'gross'], 'Prices are net (ex VAT) or gross (incl. German VAT, as end customers see them)'),
    plans: arr('Plans with customer mix (team-size tiers, agency stages, location model …)', PLAN, [DEFAULT_PLAN], 12, 1),
    annual: obj('Annual billing', {
      share: num(0, 'Share of customers who pay yearly in advance', { unit: PCT, max: 100 }),
      discount: num(16.7, 'Discount for annual billing (16.7 % = two months free)', { unit: PCT, max: 100 }),
    }),
    addons: arr(
      'Add-ons (optional extras)',
      obj('Add-on', {
        name: text('Add-on', 'Name', 60),
        price: num(0, 'Price per month', { unit: EURM, max: 1_000_000 }),
        take_rate: num(0, 'Share of customers who book it', { unit: PCT, max: 100 }),
        per_unit: bool(false, 'Price is per unit (location/seat) instead of per customer'),
      }),
      [],
      12,
    ),
  }),
  customers: obj('Customers', {
    count: int(100, 'Paying customers for the single calculation (“What do I earn at … customers?”)', { max: 100_000_000 }),
    avg_units: num(1, 'Average units (locations/seats/accounts) per customer when no distribution is given', { max: 1_000_000 }),
    unit_mix: arr(
      'Distribution of units per customer, e.g. 40 % with 1 location, 10 % with 30 (more precise than an average because caps and included units are not linear)',
      obj('Unit share', { units: num(1, 'Units', { max: 1_000_000 }), share: num(0, 'Share of customers', { unit: PCT, max: 100 }) }),
      [],
      12,
    ),
    b2b_share: num(80, 'Share of business customers (B2B); matters for VAT on customers elsewhere in the EU', { unit: PCT, max: 100 }),
    eu_share: num(0, 'Share of customers in other EU countries (B2B: reverse charge without German VAT, B2C: that country’s VAT)', { unit: PCT, max: 100 }),
    churn: num(3, 'Churn rate per month', { unit: '% per month', max: 100 }),
    max_lifetime_months: num(60, 'Cap on customer lifetime for LTV, e.g. when churn is 0', { unit: 'months', min: 1, max: 600 }),
    growth: obj('Growth curve (for the 12/24/36-month forecast)', {
      start: int(0, 'Customers at the start', { max: 100_000_000 }),
      monthly_new: num(10, 'New customers per month', { max: 100_000_000 }),
      monthly_new_growth: num(0, 'Growth of new customers per month (e.g. 2 = 2 % more new customers each month)', { unit: '% per month', min: -50, max: 100 }),
      months: int(36, 'Forecast length', { unit: 'months', min: 1, max: 120 }),
    }),
  }),
  vat: obj('VAT', {
    rate: num(19, 'Domestic VAT rate (19, 7 or 0)', { unit: PCT, max: 30 }),
    kleinunternehmer: bool(false, 'Small-business scheme (§ 19 UStG): no VAT on sales and no input VAT — purchases cost gross'),
    eu_b2c_rate: num(21, 'VAT rate for private customers elsewhere in the EU (One-Stop-Shop, average)', { unit: PCT, max: 30 }),
    input_rate: num(19, 'Input VAT rate on purchases (relevant for the small-business scheme)', { unit: PCT, max: 30 }),
  }),
  costs: obj('Costs', {
    variable: obj('Variable costs (rise with customer count)', {
      payment: obj('Payment providers', {
        methods: arr(
          'Payment methods with share and fee (indicative — check with the provider); the fee applies to the gross amount per charge',
          obj('Payment method', {
            label: text('Card (EU)', 'Name', 60),
            share: num(100, 'Share of payments', { unit: PCT, max: 100 }),
            pct: num(1.5, 'Percent of the gross amount (Stripe, EU cards: 1.5 %)', { unit: PCT, max: 100 }),
            fixed: num(0.25, 'Fixed amount per charge (Stripe: €0.25)', { unit: EUR, max: 1000 }),
            cap: num(0, 'Fee cap per charge (0 = none)', { unit: EUR, max: 100_000 }),
          }),
          [{ label: 'Card (EU)', share: 100, pct: 1.5, fixed: 0.25, cap: 0 }],
          8,
        ),
      }),
      hosting: costLine('Hosting', 1, 0, 0),
      ai: costLine('AI tokens', 1.5, 0, 0),
      messaging: costLine('Email/SMS', 0.5, 0, 0),
      support: obj('Support', {
        minutes_per_customer: num(5, 'Support minutes per customer and month', { unit: 'min', max: 100_000 }),
        hourly_rate: num(45, 'Hourly rate for support (fully loaded)', { unit: '€/h', max: 10_000 }),
      }),
      other: obj('Other', {
        per_customer: num(0, 'Other variable costs per customer and month', { unit: EURM, max: 1_000_000 }),
        pct_of_revenue: num(0, 'Other variable costs as a percent of net revenue', { unit: PCT, max: 100 }),
      }),
      referral: obj('Partner / referral commission', {
        commission_pct: num(20, 'Commission as a percent of net revenue from referred customers (ongoing)', { unit: PCT, max: 100 }),
        share: num(0, 'Share of customers who come via partners', { unit: PCT, max: 100 }),
      }),
      app_store: obj('App Store', {
        fee_pct: num(15, 'Store fee as a percent of net revenue (Apple/Google: 15–30 %)', { unit: PCT, max: 100 }),
        share: num(0, 'Share of customers who pay via an app store (then no payment fees apply)', { unit: PCT, max: 100 }),
      }),
    }),
    fixed: obj('Fixed costs per month (net)', {
      servers_tools: num(150, 'Servers and software tools', { unit: EURM, max: 100_000_000 }),
      salaries: num(0, 'Salaries incl. on-costs (excluding owner’s draw)', { unit: EURM, max: 100_000_000 }),
      insurance: num(50, 'Insurance', { unit: EURM, max: 100_000_000 }),
      marketing: num(500, 'Marketing (ongoing)', { unit: EURM, max: 100_000_000 }),
      other: num(100, 'Other fixed costs (bookkeeping, office …)', { unit: EURM, max: 100_000_000 }),
      one_time: num(0, 'One-off start-up investment (forecast only; deducted in the first month)', { unit: EUR, max: 1_000_000_000 }),
    }),
    cac: num(150, 'Cost per new customer (CAC: ads, sales, onboarding)', { unit: EUR, max: 10_000_000 }),
  }),
  tax: obj('Tax (estimate, not tax advice)', {
    legal_form: pick('einzelunternehmen', ['einzelunternehmen', 'kapitalgesellschaft', 'keine'], 'Legal form: sole trader (income tax), GmbH/UG (corporation tax), or no tax (result before tax)'),
    est: obj('Income-tax tariff § 32a EStG (basic tariff)', {
      year: int(LATEST_EST_YEAR, 'Assessment year for tariff values (label only; 2024–2026 are built in; “year” alone loads the values)', { min: 2000, max: 2100 }),
      grundfreibetrag: num(EST_YEARS[LATEST_EST_YEAR].grundfreibetrag, 'Basic allowance: no tax up to this amount', { unit: EUR, max: 10_000_000 }),
      zone2_end: num(EST_YEARS[LATEST_EST_YEAR].zone2_end, 'End of the first progression zone', { unit: EUR, max: 10_000_000 }),
      zone3_end: num(EST_YEARS[LATEST_EST_YEAR].zone3_end, 'End of the second progression zone (top rate applies after this)', { unit: EUR, max: 10_000_000 }),
      zone4_end: num(EST_YEARS[LATEST_EST_YEAR].zone4_end, 'From here the wealth tax rate applies', { unit: EUR, max: 100_000_000 }),
      y_a: num(EST_YEARS[LATEST_EST_YEAR].y_a, 'Zone 2: coefficient of y² ((a·y + b)·y)', { max: 100_000 }),
      y_b: num(EST_YEARS[LATEST_EST_YEAR].y_b, 'Zone 2: coefficient of y', { max: 100_000 }),
      z_a: num(EST_YEARS[LATEST_EST_YEAR].z_a, 'Zone 3: coefficient of z² ((a·z + b)·z + c)', { max: 100_000 }),
      z_b: num(EST_YEARS[LATEST_EST_YEAR].z_b, 'Zone 3: coefficient of z', { max: 100_000 }),
      z_c: num(EST_YEARS[LATEST_EST_YEAR].z_c, 'Zone 3: constant amount', { max: 100_000 }),
      rate4: num(EST_YEARS[LATEST_EST_YEAR].rate4, 'Top rate as a factor (0.42)', { max: 1 }),
      sub4: num(EST_YEARS[LATEST_EST_YEAR].sub4, 'Top rate: amount to subtract', { unit: EUR, max: 10_000_000 }),
      rate5: num(EST_YEARS[LATEST_EST_YEAR].rate5, 'Wealth tax rate as a factor (0.45)', { max: 1 }),
      sub5: num(EST_YEARS[LATEST_EST_YEAR].sub5, 'Wealth tax rate: amount to subtract', { unit: EUR, max: 10_000_000 }),
    }),
    soli: obj('Solidarity surcharge', {
      rate: num(5.5, 'Percent of income tax', { unit: PCT, max: 100 }),
      freigrenze: num(SOLI_FREIGRENZE[LATEST_EST_YEAR], 'Income-tax exemption threshold (single assessment; doubled for joint assessment)', { unit: EUR, max: 10_000_000 }),
      milderung: num(11.9, 'Relief zone: at most this percent of the amount above the exemption threshold', { unit: PCT, max: 100 }),
    }),
    church: obj('Church tax', {
      enabled: bool(false, 'Calculate church tax'),
      rate: num(9, 'Percent of income tax (8 in Bavaria and Baden-Württemberg, otherwise 9)', { unit: PCT, max: 20 }),
    }),
    joint: bool(false, 'Joint assessment (splitting tariff) instead of single assessment'),
    other_income: num(0, 'Other taxable income per year (e.g. salary, partner); profit is added on top', { unit: '€/year', max: 100_000_000 }),
    deductions: num(0, 'Other deductions per year (special expenses, allowances) beside provisions', { unit: '€/year', max: 100_000_000 }),
    vorsorge_monat: num(0, 'Health, care and pension insurance as a fixed monthly amount (sole traders only; reduces tax and profit)', { unit: EURM, max: 1_000_000 }),
    gewerbesteuer: obj('Trade tax (Gewerbesteuer)', {
      enabled: bool(true, 'Calculate trade tax (freelancers pay none: turn off)'),
      hebesatz: num(400, 'Municipal multiplier (Hebesatz)', { unit: PCT, max: 1000 }),
      messzahl: num(3.5, 'Base rate (Messzahl)', { unit: PCT, max: 100 }),
      freibetrag: num(24500, 'Allowance for sole traders (corporations have none)', { unit: '€/year', max: 10_000_000 }),
      hinzurechnung: num(0, 'Add-backs to trade income per year', { unit: '€/year', max: 100_000_000 }),
      s35_factor: num(4, 'Credit against income tax under § 35 EStG: multiple of the measurement amount (sole traders)', { max: 10 }),
    }),
    kst: obj('Corporation (GmbH/UG)', {
      rate: num(15, 'Corporation tax', { unit: PCT, max: 100 }),
      soli_rate: num(5.5, 'Solidarity surcharge on corporation tax', { unit: PCT, max: 100 }),
      distribution_pct: num(0, 'Share of after-tax profit distributed to the owner', { unit: PCT, max: 100 }),
      dividend_rate: num(25, 'Withholding tax on distributions (plus soli on that)', { unit: PCT, max: 100 }),
    }),
  }),
  matrix: obj('Matrix', {
    customers: arr('Rows: customer counts', num(100, 'Customers', { max: 100_000_000 }), [10, 25, 50, 100, 250, 500, 1000, 5000], 16, 1),
    columns: pick('price', ['price', 'factor', 'plan'], 'Columns: price = base price of plan “plan_index”, factor = all prices scaled by a factor, plan = one plan per column'),
    prices: arr('Columns when columns=price: base prices per month', num(49, 'Price', { unit: EURM, max: 1_000_000 }), [29, 49, 79, 99, 149], 12, 1),
    factors: arr('Columns when columns=factor: price factors (1 = current prices)', num(1, 'Factor', { max: 100 }), [0.6, 0.8, 1, 1.25, 1.5], 12, 1),
    plan_index: int(0, 'Plan (0 = first) whose base price is replaced when columns=price', { max: 11 }),
    sensitivity_pct: num(20, 'Swing for the sensitivity analysis (tornado)', { unit: PCT, min: 1, max: 90 }),
  }),
});
// --- defaults, schema -----------------------------------------------------------------------------------------------

function defaultsOf(n: Node): any {
  if (n.kind === 'object') return Object.fromEntries(Object.entries(n.props).map(([k, v]) => [k, defaultsOf(v)]));
  if (n.kind === 'array') return JSON.parse(JSON.stringify(n.def));
  return n.def;
}
/** The defaults of every field (a fresh copy per call). */
export const defaultInput = (): CalcInput => defaultsOf(SPEC) as CalcInput;

function schemaOf(n: Node): any {
  if (n.kind === 'object') return { type: 'object', description: n.desc, properties: Object.fromEntries(Object.entries(n.props).map(([k, v]) => [k, schemaOf(v)])), additionalProperties: false };
  if (n.kind === 'array') return { type: 'array', description: n.desc, items: schemaOf(n.item), minItems: n.min, maxItems: n.max, default: n.def };
  const s: any = { type: n.kind === 'enum' ? 'string' : n.kind, description: n.unit ? `${n.desc} [${n.unit}]` : n.desc, default: n.def };
  if (n.kind === 'enum') s.enum = n.values;
  if (n.min !== undefined) s.minimum = n.min;
  if (n.max !== undefined) s.maximum = n.max;
  if (n.maxLen) s.maxLength = n.maxLen;
  return s;
}
/** JSON Schema (draft 2020-12) of the input; every field carries `description` and `default`. All fields are optional. */
export const inputSchema = () => ({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: 'HyperLevel profit calculator', ...schemaOf(SPEC) });

/** Leaf fields as `path` rows with default and description (the docs table is generated from this). */
export function specRows(): { path: string; type: string; unit: string; def: string; desc: string }[] {
  const rows: { path: string; type: string; unit: string; def: string; desc: string }[] = [];
  const show = (v: unknown) => (Array.isArray(v) ? (v.length ? JSON.stringify(v).replace(/"/g, '').slice(0, 90) : '[]') : String(v));
  const walk = (n: Node, path: string) => {
    if (n.kind === 'object') {
      for (const [k, v] of Object.entries(n.props)) walk(v, path ? `${path}.${k}` : k);
    } else if (n.kind === 'array') {
      if (n.item.kind === 'object') {
        rows.push({ path: `${path}[]`, type: 'list', unit: '', def: show(n.def.map((d: any) => d?.name ?? d?.label ?? d)), desc: n.desc });
        for (const [k, v] of Object.entries(n.item.props)) walk(v, `${path}[].${k}`);
      } else rows.push({ path, type: 'list', unit: n.item.kind === 'number' && (n.item as Leaf).unit ? String((n.item as Leaf).unit) : '', def: show(n.def), desc: n.desc });
    } else rows.push({ path, type: n.kind === 'enum' ? n.values!.join(' \\| ') : n.kind === 'integer' ? 'integer' : n.kind === 'number' ? 'number' : n.kind === 'boolean' ? 'yes/no' : 'text', unit: n.unit ?? '', def: show(n.def), desc: n.desc });
  };
  walk(SPEC, '');
  return rows;
}

/** The markdown table of all fields and defaults (docs/gewinnrechner.md contains exactly this between two markers). */
export function specMarkdown(): string {
  const lines = ['| Field | Type | Unit | Default | Meaning |', '| --- | --- | --- | --- | --- |'];
  for (const r of specRows()) lines.push(`| \`${r.path}\` | ${r.type} | ${r.unit} | ${r.def === '' ? '–' : `\`${r.def.replace(/\|/g, '\\|')}\``} | ${r.desc.replace(/\|/g, '\\|')} |`);
  return lines.join('\n');
}

// --- validation -----------------------------------------------------------------------------------------------------

export class CalcInputError extends Error {
  constructor(public problems: string[]) {
    super(problems.slice(0, 6).join('; ') + (problems.length > 6 ? ` (+${problems.length - 6} more)` : ''));
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function norm(n: Node, raw: unknown, base: unknown, path: string, problems: string[]): any {
  const given = raw !== undefined && raw !== null;
  if (n.kind === 'object') {
    if (given && !isObj(raw)) {
      problems.push(`${path || 'input'}: object expected`);
      return defaultsOf(n);
    }
    const src = (given ? raw : {}) as Record<string, unknown>;
    const b = isObj(base) ? base : {};
    for (const k of Object.keys(src)) if (!(k in n.props)) problems.push(`${path ? `${path}.` : ''}${k}: unknown field (valid: ${Object.keys(n.props).join(', ')})`);
    return Object.fromEntries(Object.entries(n.props).map(([k, v]) => [k, norm(v, src[k], b[k], path ? `${path}.${k}` : k, problems)]));
  }
  if (n.kind === 'array') {
    if (!given) return Array.isArray(base) ? JSON.parse(JSON.stringify(base)) : JSON.parse(JSON.stringify(n.def));
    if (!Array.isArray(raw)) {
      problems.push(`${path}: list expected`);
      return JSON.parse(JSON.stringify(n.def));
    }
    if (raw.length > n.max) problems.push(`${path}: at most ${n.max} entries`);
    if (raw.length < n.min) problems.push(`${path}: at least ${n.min} entr${n.min === 1 ? 'y' : 'ies'}`);
    return raw.slice(0, n.max).map((x, i) => norm(n.item, x, undefined, `${path}[${i}]`, problems));
  }
  const fallback = base !== undefined && base !== null ? base : n.def;
  if (!given) return fallback;
  switch (n.kind) {
    case 'boolean':
      if (typeof raw === 'boolean') return raw;
      if (raw === 'true' || raw === 1) return true;
      if (raw === 'false' || raw === 0) return false;
      problems.push(`${path}: yes/no expected`);
      return fallback;
    case 'string': {
      if (typeof raw !== 'string' && typeof raw !== 'number') {
        problems.push(`${path}: text expected`);
        return fallback;
      }
      const s = String(raw).trim();
      if (n.maxLen && s.length > n.maxLen) problems.push(`${path}: at most ${n.maxLen} characters`);
      return s.slice(0, n.maxLen ?? 200);
    }
    case 'enum':
      if (typeof raw === 'string' && n.values!.includes(raw)) return raw;
      problems.push(`${path}: one of ${n.values!.join(', ')} expected`);
      return fallback;
    default: {
      const v = typeof raw === 'string' && raw.trim() !== '' ? Number(raw.replace(',', '.')) : raw;
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        problems.push(`${path}: number expected`);
        return fallback;
      }
      if (n.kind === 'integer' && !Number.isInteger(v)) {
        problems.push(`${path}: integer expected`);
        return Math.round(v);
      }
      if ((n.min !== undefined && v < n.min) || (n.max !== undefined && v > n.max)) {
        problems.push(`${path}: must be between ${n.min ?? '−∞'} and ${n.max ?? '∞'}`);
        return Math.min(n.max ?? v, Math.max(n.min ?? v, v));
      }
      return v;
    }
  }
}

/** Deep merge: objects key by key, everything else (numbers, lists …) replaced. */
export function mergeInput(base: unknown, patch: unknown): any {
  if (!isObj(patch)) return patch === undefined ? base : patch;
  if (!isObj(base)) return patch;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) out[k] = isObj(v) && isObj(base[k]) ? mergeInput(base[k], v) : v;
  return out;
}

/** `tax.est: { year: 2025 }` without coefficients means "the built-in tariff of that year" (with that year's Soli Freigrenze). */
export function expandTaxYear(patch: unknown): unknown {
  if (!isObj(patch) || !isObj(patch.tax)) return patch;
  const tax = patch.tax as Record<string, unknown>;
  const est = isObj(tax.est) ? (tax.est as Record<string, unknown>) : null;
  if (!est || Object.keys(est).length !== 1 || typeof est.year !== 'number' || !EST_YEARS[est.year]) return patch;
  const y = est.year;
  const soli = isObj(tax.soli) ? (tax.soli as Record<string, unknown>) : {};
  return { ...patch, tax: { ...tax, est: { ...EST_YEARS[y] }, soli: { freigrenze: SOLI_FREIGRENZE[y], ...soli } } };
}

/**
 * Validates and completes a (partial) input: missing fields take the defaults (or those of `base`, e.g. a preset),
 * unknown fields and wrong types are errors with a German message – an agent typing `custmers` must not get a
 * silently wrong answer. `tax.est.year` alone loads the built-in tariff of that year (2024–2026).
 */
export function normalizeInput(raw: unknown, base?: CalcInput): CalcInput {
  const problems: string[] = [];
  const patch: any = expandTaxYear(raw ?? {});
  if (!isObj(patch)) throw new CalcInputError(['input: object expected']);
  const out = norm(SPEC, patch, base, '', problems) as CalcInput;
  const plans = out.pricing.plans;
  if (out.matrix.plan_index >= plans.length) problems.push(`matrix.plan_index: there ${plans.length === 1 ? 'is only 1 plan' : `are only ${plans.length} plans`}`);
  if (out.tax.est.zone2_end < out.tax.est.grundfreibetrag || out.tax.est.zone3_end < out.tax.est.zone2_end || out.tax.est.zone4_end < out.tax.est.zone3_end) problems.push('tax.est: zones must be ascending');
  if (problems.length) throw new CalcInputError(problems);
  return out;
}

export const DISCLAIMER = 'Estimate, not tax advice';
