import { asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import { HttpError, bad, clampLimit, notFound, type Ctx } from '../core/http.js';
import { escapeHtml } from '../core/template.js';
import { id, now } from '../core/util.js';
import { logActivity } from '../services/contacts.js';
import { MAX_INSTALLMENTS, cancelAtFor, cleanPlan, intervalLabel, lumpLabel, planLabel, recurringOf, totalCents } from '../services/creator-plans.js';
import { auditLog, clip, money, netForGross, purchaseTag, setPurchaseAccess, stripeCall, subscriptionOfInvoice } from '../services/creator-kit.js';
import { MIN_AMOUNT_CENTS, stripeRequest } from '../services/stripe.js';
import { registerTriggers } from '../services/wfx-kit.js';
import type { Tool } from './mcp.js';
import { createInvoice, markInvoicePaid } from './payments.js';

/**
 * Ratenzahlung (payment plans) on products: "3 × 99 € monatlich" next to "297 € einmalig" on the buy page, run as a Stripe
 * subscription that ends by itself after the last payment (the app counts the paid invoices and ends the subscription right
 * after the last one; `cancel_at` is the safety net). Access comes with the first payment (the usual purchase tag); on a
 * default it is paused (comes back with the next payment), revoked or kept – per plan. Workflow triggers
 * `payment_plan.completed` and `payment_plan.defaulted`. Plugs into stripe.ts through its hooks (buyPageHtml, buyCheckout,
 * buyInvoiceItems, stripeTaps) – nothing of it lives in the Stripe module. Docs: docs/payment-plans.md.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const obj = (props: Record<string, any>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });

const TOOLS: Tool[] = [
  {
    name: 'ghl_payment_plan_list',
    title: 'Instalment payment plans',
    description: 'Instalment payment plans for the products (optional: for just one product): number of instalments, interval between instalments, amount per instalment (gross, in cents), different first instalment, action taken in the event of non-payment, and number of ongoing/completed/cancelled purchases.',
    inputSchema: obj({ ...LOC, product_id: { type: 'string' } }, ['location_id']),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/payment-plans${a.product_id ? `?product_id=${encodeURIComponent(a.product_id)}` : ''}`, { location: a.location_id }),
  },
  {
    name: 'ghl_payment_plan_save',
    title: 'Save instalment payment plan',
    description:
      'Creates an instalment payment plan for a one-off product (without a plan_id) or updates it (with a plan_id). installments 2–60, interval week|month, interval_count (interval), amount_cents = gross amount per instalment in cents, first_amount_cents = different first instalment (optional), on_default pause|revoke|keep (access in the event of non-payment), active. Existing purchases retain the terms on which they were purchased.',
    inputSchema: obj(
      {
        ...LOC,
        plan_id: { type: 'string' },
        product_id: { type: 'string' },
        name: { type: 'string' },
        installments: { type: 'integer', minimum: 2, maximum: MAX_INSTALLMENTS },
        interval: { type: 'string', enum: ['week', 'month'] },
        interval_count: { type: 'integer', minimum: 1 },
        amount_cents: { type: 'integer', minimum: MIN_AMOUNT_CENTS },
        first_amount_cents: { type: 'integer' },
        on_default: { type: 'string', enum: ['pause', 'revoke', 'keep'] },
        active: { type: 'boolean' },
      },
      ['location_id'],
    ),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    run: (call, a) => {
      const { location_id, plan_id, ...body } = a;
      return plan_id ? call.api('PATCH', `/api/payment-plans/${encodeURIComponent(plan_id)}`, { body, location: location_id }) : call.api('POST', '/api/payment-plans', { body, location: location_id });
    },
  },
  {
    name: 'ghl_payment_plan_purchases',
    title: 'Hire purchase',
    description: 'Purchases with instalment payments: contact, plan, instalments paid/outstanding, status (active|completed|defaulted|cancelled) and access (active|paused|revoked). Filter by status, contact_id.',
    inputSchema: obj({ ...LOC, status: { type: 'string', enum: ['active', 'completed', 'defaulted', 'canceled'] }, contact_id: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 200 } }, ['location_id']),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => {
      const q = new URLSearchParams();
      for (const k of ['status', 'contact_id', 'limit']) if (a[k]) q.set(k, String(a[k]));
      return call.api('GET', `/api/payment-plans/subscriptions?${q}`, { location: a.location_id });
    },
  },
];

interface PlanSub {
  id: string;
  location_id: string;
  plan_id: string | null;
  product_id: string;
  contact_id: string | null;
  checkout_id: string;
  stripe_subscription: string;
  stripe_customer: string;
  plan_name: string;
  installments: number;
  amount_cents: number;
  first_amount_cents: number | null;
  currency: string;
  interval: 'week' | 'month';
  interval_count: number;
  on_default: 'pause' | 'revoke' | 'keep';
  tag: string;
  tax_rate: number;
  status: 'active' | 'completed' | 'defaulted' | 'canceled';
  access: 'active' | 'paused' | 'revoked';
  paid_count: number;
  paid_cents: number;
  failed_count: number;
  last_failed_at: string | null;
  cancel_at: string | null;
  started_at: string;
  completed_at: string | null;
  defaulted_at: string | null;
  default_reason: string;
}

export const creatorPlansModule: Module = {
  name: 'creator-plans',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE payment_plans (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name TEXT NOT NULL DEFAULT '', installments INTEGER NOT NULL, interval TEXT NOT NULL DEFAULT 'month', interval_count INTEGER NOT NULL DEFAULT 1,
        amount_cents INTEGER NOT NULL, first_amount_cents INTEGER, on_default TEXT NOT NULL DEFAULT 'pause',
        active INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX payment_plans_product ON payment_plans(product_id, active);
      CREATE INDEX payment_plans_loc ON payment_plans(location_id);
      CREATE TABLE plan_subscriptions (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        plan_id TEXT, product_id TEXT NOT NULL, contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
        checkout_id TEXT NOT NULL DEFAULT '', stripe_subscription TEXT NOT NULL, stripe_customer TEXT NOT NULL DEFAULT '',
        plan_name TEXT NOT NULL DEFAULT '', installments INTEGER NOT NULL, amount_cents INTEGER NOT NULL, first_amount_cents INTEGER,
        currency TEXT NOT NULL DEFAULT 'EUR', interval TEXT NOT NULL, interval_count INTEGER NOT NULL DEFAULT 1,
        on_default TEXT NOT NULL DEFAULT 'pause', tag TEXT NOT NULL DEFAULT '', tax_rate REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active', access TEXT NOT NULL DEFAULT 'active',
        paid_count INTEGER NOT NULL DEFAULT 0, paid_cents INTEGER NOT NULL DEFAULT 0, failed_count INTEGER NOT NULL DEFAULT 0, last_failed_at TEXT,
        cancel_at TEXT, started_at TEXT NOT NULL, completed_at TEXT, defaulted_at TEXT, default_reason TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(stripe_subscription)
      );
      CREATE INDEX plan_subscriptions_loc ON plan_subscriptions(location_id, status);
      CREATE INDEX plan_subscriptions_contact ON plan_subscriptions(contact_id);
      CREATE TABLE plan_payments (
        id TEXT PRIMARY KEY, plan_subscription_id TEXT NOT NULL REFERENCES plan_subscriptions(id) ON DELETE CASCADE, location_id TEXT NOT NULL,
        number INTEGER NOT NULL, amount_cents INTEGER NOT NULL, needs_invoice INTEGER NOT NULL DEFAULT 0, invoice_id TEXT, paid_at TEXT NOT NULL
      );
      CREATE INDEX plan_payments_sub ON plan_payments(plan_subscription_id);
      CREATE TABLE plan_jobs (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL, plan_subscription_id TEXT NOT NULL REFERENCES plan_subscriptions(id) ON DELETE CASCADE,
        kind TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
        error TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, done_at TEXT
      );
      CREATE INDEX plan_jobs_due ON plan_jobs(status, next_at);
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];

    registerTriggers(app, [
      {
        type: 'payment_plan.completed',
        label: 'Instalment payments completed',
        category: 'payments',
        summary: 'The final instalment of an instalment plan has been paid.',
        doc: 'Runs once per purchase, as soon as all instalments have been paid. {{event.plan.name}}, {{event.paid_cents}}, {{event.installments}} and {{event.product.name}} are available. Access remains permanent – a good time to send a thank-you email or make an upsell.',
        fields: [{ key: 'product_id', label: 'For this product only', type: 'product' }],
        sample: { planSubscriptionId: 'ps1', productId: 'p1', product: { id: 'p1', name: 'Online-Kurs' }, plan: { name: '3 × 99,00 € monatlich', installments: 3, amount_cents: 9900 }, paid_count: 3, installments: 3, paid_cents: 29700, open_cents: 0, currency: 'EUR' },
        keywords: 'instalments, payment by instalments, payment plan, paid off, complete',
      },
      {
        type: 'payment_plan.defaulted',
        label: 'Instalment payment missed',
        category: 'payments',
        summary: 'A payment could not be collected and the plan has been cancelled or terminated.',
        doc: 'Triggers when Stripe has been unable to collect the instalment after all attempts (or the customer cancels the plan). {{event.reason}} specifies the reason (payment_failed, unpaid, cancelled), {{event.access}} indicates what happened to the access (paused, revoked, active), and {{event.open_cents}} shows the outstanding balance.',
        fields: [{ key: 'product_id', label: 'For this product only', type: 'product' }],
        sample: { planSubscriptionId: 'ps1', productId: 'p1', product: { id: 'p1', name: 'Online-Kurs' }, plan: { name: '3 × 99,00 € monatlich', installments: 3, amount_cents: 9900 }, paid_count: 1, installments: 3, paid_cents: 9900, open_cents: 19800, reason: 'payment_failed', access: 'paused', currency: 'EUR' },
        keywords: 'raten ratenzahlung zahlungsausfall mahnung offen',
      },
    ]);
    app.services.workflowTriggerFilters = {
      ...(app.services.workflowTriggerFilters ?? {}),
      'payment_plan.completed': (c: any, d: any) => !c.product_id || c.product_id === d.productId,
      'payment_plan.defaulted': (c: any, d: any) => !c.product_id || c.product_id === d.productId,
    };

    const sb = () => app.services.stripeBuy as { grossOf(p: any): Promise<{ tax: number; gross: number }>; secretKey(l: string): Promise<string> } | undefined;
    const taxOf = async (p: any) => (await sb()!.grossOf(p)).tax;
    const planOut = async (r: any, currency = 'EUR') => {
      const stats = (await db.get<any>(
        `SELECT COUNT(*) AS purchases, SUM(status = 'active') AS active, SUM(status = 'completed') AS completed, SUM(status IN ('defaulted','canceled')) AS defaulted FROM plan_subscriptions WHERE plan_id = ?`,
        r.id,
      ))!;
      return {
        ...r,
        active: !!r.active,
        label: planLabel(r, currency),
        every: intervalLabel(r),
        total_cents: totalCents(r),
        currency,
        purchases: Number(stats.purchases) || 0,
        running: Number(stats.active) || 0,
        completed: Number(stats.completed) || 0,
        defaulted: Number(stats.defaulted) || 0,
      };
    };
    const mustProduct = async (loc: string, pid: unknown) => {
      const p = (await db.get<any>('SELECT * FROM products WHERE id = ? AND location_id = ?', String(pid ?? ''), loc));
      if (!p) throw notFound('Product not found');
      return p;
    };

    // --- admin API ------------------------------------------------------------------------------------
    router.get('/api/payment-plans', 'location', async (ctx) => {
      const pid = ctx.query.get('product_id');
      const rows = (await db.all<any>(`SELECT pl.*, p.currency FROM payment_plans pl JOIN products p ON p.id = pl.product_id WHERE pl.location_id = ? ${pid ? 'AND pl.product_id = ?' : ''} ORDER BY pl.product_id, pl.position, pl.created_at`, ctx.locationId, ...(pid ? [pid] : [])));
      return (await asyncMap(rows, async (r) => (await planOut(r, r.currency))));
    });
    router.post('/api/payment-plans', 'location', async (ctx) => {
      const p = (await mustProduct(ctx.locationId, ctx.body?.product_id));
      if (p.recurring) throw bad('Payment by instalments is only available for one-off purchases (not for subscriptions)');
      const f = cleanPlan(ctx.body);
      if ((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM payment_plans WHERE product_id = ?', p.id))!.n >= 6) throw bad('A maximum of 6 plans per product');
      const row = { id: id(), location_id: ctx.locationId, product_id: p.id, ...f, active: ctx.body?.active === false ? 0 : 1, position: (await db.get<{ n: number }>('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM payment_plans WHERE product_id = ?', p.id))!.n, created_at: now(), updated_at: now() };
      await db.insert('payment_plans', row);
      return (await planOut(row, p.currency));
    });
    router.patch('/api/payment-plans/:id', 'location', async (ctx) => {
      const cur = (await db.get<any>('SELECT * FROM payment_plans WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId));
      if (!cur) throw notFound('Plan not found');
      const f = cleanPlan(ctx.body, cur);
      await db.update('payment_plans', cur.id, { ...f, active: ctx.body?.active === undefined ? cur.active : ctx.body.active ? 1 : 0, updated_at: now() }, ctx.locationId);
      const p = (await db.get<any>('SELECT currency FROM products WHERE id = ?', cur.product_id));
      return (await planOut((await db.get('SELECT * FROM payment_plans WHERE id = ?', cur.id))!, p?.currency));
    });
    router.delete('/api/payment-plans/:id', 'location', async (ctx) => {
      // Purchases keep the terms they were bought with (a snapshot in plan_subscriptions).
      if (!(await db.run('DELETE FROM payment_plans WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId)).changes) throw notFound('Plan not found');
      return { ok: true };
    });

    const subOut = async (s: PlanSub, names?: Map<string, string>) => ({
      ...s,
      label: planLabel(s, s.currency),
      total_cents: totalCents(s),
      open_cents: Math.max(0, totalCents(s) - s.paid_cents),
      product_name: names?.get(s.product_id) ?? (await db.get<any>('SELECT name FROM products WHERE id = ?', s.product_id))?.name ?? '',
    });
    router.get('/api/payment-plans/subscriptions', 'location', async (ctx) => {
      const where = ['s.location_id = ?'];
      const args: any[] = [ctx.locationId];
      const st = ctx.query.get('status');
      if (st) (where.push('s.status = ?'), args.push(st));
      const cid = ctx.query.get('contact_id');
      if (cid) (where.push('s.contact_id = ?'), args.push(cid));
      const rows = (await db.all<any>(
        `SELECT s.*, c.first_name, c.last_name, c.email, p.name AS product_name FROM plan_subscriptions s LEFT JOIN contacts c ON c.id = s.contact_id LEFT JOIN products p ON p.id = s.product_id
         WHERE ${where.join(' AND ')} ORDER BY s.started_at DESC LIMIT ?`,
        ...args,
        clampLimit(ctx.query.get('limit'), 100, 500),
      ));
      return await asyncMap(rows, async (r) => ({ ...(await subOut(r)), contact: { id: r.contact_id, name: [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || '', email: r.email ?? '' } }));
    });
    const mustSub = async (ctx: Ctx) => {
      const s = (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId));
      if (!s) throw notFound('Purchase not found');
      return s;
    };
    router.get('/api/payment-plans/subscriptions/:id', 'location', async (ctx) => {
      const s = (await mustSub(ctx));
      const c = s.contact_id ? (await db.get<any>('SELECT first_name, last_name, email FROM contacts WHERE id = ? AND location_id = ?', s.contact_id, s.location_id)) : undefined;
      return { ...(await subOut(s)), contact: { id: s.contact_id, name: [c?.first_name, c?.last_name].filter(Boolean).join(' ') || c?.email || '', email: c?.email ?? '' }, payments: (await db.all('SELECT id, number, amount_cents, invoice_id, paid_at FROM plan_payments WHERE plan_subscription_id = ? ORDER BY number', s.id)), jobs: (await db.all('SELECT child, status, attempts, error, next_at FROM plan_jobs WHERE plan_subscription_id = ? ORDER BY created_at', s.id)) };
    });
    router.post('/api/payment-plans/subscriptions/:id/access', 'location', async (ctx) => {
      const s = (await mustSub(ctx));
      if (!s.contact_id) throw bad('No contact has yet been assigned to this purchase');
      const on = ctx.body?.on !== false;
      await setAccess(s, on, on ? 'manuell fortgesetzt' : 'manuell pausiert');
      await auditLog(app, ctx, s.location_id, 'payment_plan.access', `Zugang ${on ? 'fortgesetzt' : 'pausiert'} (${s.plan_name})`, s.id);
      return await subOut((await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', s.id))!);
    });
    router.post('/api/payment-plans/subscriptions/:id/cancel', 'location', async (ctx) => {
      const s = (await mustSub(ctx));
      if (s.status === 'completed' || s.status === 'canceled') throw bad('This plan has already been completed');
      await db.run(`UPDATE plan_subscriptions SET status = 'canceled', default_reason = 'by_admin', defaulted_at = ?, updated_at = ? WHERE id = ?`, now(), now(), s.id);
      await stripeCall(app, s.location_id, 'DELETE', `/v1/subscriptions/${encodeURIComponent(s.stripe_subscription)}`).catch((e) => {
        // Stripe no longer knows it (already ended): the plan is canceled here all the same.
        if (!/No such subscription|resource_missing/i.test((e as Error).message)) throw e;
      });
      await auditLog(app, ctx, s.location_id, 'payment_plan.cancel', `Ratenplan beendet (${s.plan_name}, ${s.paid_count}/${s.installments} bezahlt)`, s.id);
      return await subOut((await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', s.id))!);
    });

    // --- buy page: the choice between lump sum and plan ---------------------------------------------------------
    const plansOf = async (p: any) => (p.recurring || !sb() ? [] : (await db.all<any>('SELECT * FROM payment_plans WHERE product_id = ? AND location_id = ? AND active = 1 ORDER BY position, created_at', p.id, p.location_id)));
    app.services.buyPageHtml = [
      ...(app.services.buyPageHtml ?? []),
      async (ctx: Ctx, p: any) => {
        const plans = (await plansOf(p));
        if (!plans.length) return '';
        const want = clip(ctx.query.get('plan'), 40);
        const gross = (await sb()!.grossOf(p)).gross;
        const radio = (value: string, title: string, sub: string, checked: boolean) =>
          `<label class="check plan-opt" style="border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:0 0 8px;align-items:center"><input type="radio" name="plan" value="${escapeHtml(value)}"${checked ? ' checked' : ''}> <span><strong>${escapeHtml(title)}</strong>${sub ? `<br><span class="muted" style="font-size:13px;font-weight:400">${escapeHtml(sub)}</span>` : ''}</span></label>`;
        const hit = plans.find((x) => x.id === want);
        return `<fieldset style="border:0;padding:0;margin:16px 0 0" data-plan-choice><legend style="font-weight:600;font-size:14px;margin:0 0 8px">Zahlungsweise</legend>
${radio('', lumpLabel(gross, p.currency), '', !hit)}
${plans.map((x) => radio(x.id, x.name || planLabel(x, p.currency), `${x.name ? `${planLabel(x, p.currency)} · ` : ''}insgesamt ${money(totalCents(x), p.currency)}`, hit?.id === x.id)).join('\n')}
</fieldset>`;
      },
    ];

    // --- Checkout: lump sum becomes a subscription that ends by itself ---------------------------------------------
    app.services.buyCheckout = [
      ...(app.services.buyCheckout ?? []),
      async (ctx: Ctx, { product: p, params, meta }: { product: any; params: Record<string, any>; meta: Record<string, any> }) => {
        const planId = clip(ctx.body?.plan, 40);
        if (!planId) return;
        const plan = (await db.get<any>('SELECT * FROM payment_plans WHERE id = ? AND product_id = ? AND location_id = ? AND active = 1', planId, p.id, p.location_id));
        if (!plan || !sb()) throw bad('This payment plan is no longer available');
        if (p.recurring) throw bad('Payment by instalments is only available for one-off products');
        if (meta.coupon_code) throw bad('Discount codes do not apply to payment by instalments – please select ‘one-off’ or omit the code');
        const currency = String(p.currency).toLowerCase();
        const tax = await taxOf(p);
        const label = planLabel(plan, p.currency);
        const first = plan.first_amount_cents as number | null;
        const lines: any[] = [
          {
            quantity: 1,
            price_data: { currency, unit_amount: plan.amount_cents, recurring: recurringOf(plan), product_data: { name: String(p.name).slice(0, 250), description: `Ratenzahlung: ${label}${tax ? ` · inkl. ${String(tax).replace('.', ',')} % USt.` : ''}`.slice(0, 500) } },
          },
        ];
        // More lines other hooks added (order bump): one-time items go on the first invoice of a subscription.
        const extra = params.line_items.slice(1);
        if (first && first > plan.amount_cents) {
          extra.unshift({ quantity: 1, price_data: { currency, unit_amount: first - plan.amount_cents, product_data: { name: `${String(p.name).slice(0, 200)} – Surcharge on the first instalment`.slice(0, 250) } } });
        }
        params.line_items = [...lines, ...extra];
        params.mode = 'subscription';
        // Valid only for one-time payments: the saved card for an upsell, the PaymentIntent settings.
        delete params.payment_intent_data;
        delete params.customer_creation;
        delete meta.upsell;
        if (first && first < plan.amount_cents) {
          const key = await sb()!.secretKey(p.location_id);
          const c = await stripeRequest(key, 'POST', '/v1/coupons', { amount_off: plan.amount_cents - first, currency, duration: 'once', max_redemptions: 1, name: `First instalment ${money(first, p.currency)}`.slice(0, 40) }, { idempotencyKey: `plan-first-${plan.id}-${Math.round(Date.now() / 60_000)}-${ctx.ip}` }).catch((e) => {
            throw new HttpError(502, `Stripe: ${(e as Error).message}`);
          });
          params.discounts = [{ coupon: c.id }];
          delete params.allow_promotion_codes;
        }
        Object.assign(meta, {
          plan_id: plan.id,
          plan_name: String(plan.name || label).slice(0, 120),
          plan_n: plan.installments,
          plan_amount: plan.amount_cents,
          plan_first: first ?? '',
          plan_interval: plan.interval,
          plan_interval_count: plan.interval_count,
          price_cents: netForGross(plan.amount_cents, tax),
          tax_rate: tax,
        });
        params.subscription_data = { ...(params.subscription_data ?? {}), metadata: meta, description: `${String(p.name).slice(0, 100)} – ${label}`.slice(0, 500) };
      },
    ];

    // The first invoice shows the first payment and which instalment it is.
    app.services.buyInvoiceItems = [
      ...(app.services.buyInvoiceItems ?? []),
      (_loc: string, session: any, items: any[]) => {
        const md = session.metadata ?? {};
        if (!md.plan_id) return items;
        const n = Number(md.plan_n) || 0;
        const tax = Number(md.tax_rate) || 0;
        const firstGross = Number(md.plan_first) || Number(md.plan_amount) || 0;
        // The discount Stripe took off the first invoice is already in the first-payment amount.
        const out = items.filter((it) => it.name !== 'Gutschein (Stripe)');
        out[0] = { ...out[0], name: `${out[0].name} – Instalment 1/${n}`, description: `Ratenzahlung: ${md.plan_name ?? ''}`.trim(), price_cents: netForGross(firstGross, tax), tax_rate: tax };
        return out;
      },
    ];

    // --- purchases ------------------------------------------------------------------------------------------------------
    const subOf = async (loc: string, subId: string) => (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE location_id = ? AND stripe_subscription = ?', loc, subId));
    const enqueue = async (s: PlanSub, kind: 'set_cancel_at' | 'end_after_period') => {
      if ((await db.get('SELECT 1 FROM plan_jobs WHERE plan_subscription_id = ? AND type = ? AND status = ?', s.id, kind, 'open'))) return;
      await db.insert('plan_jobs', { id: id(), location_id: s.location_id, plan_subscription_id: s.id, kind, attempts: 0, next_at: now(), status: 'open', error: '', created_at: now() });
    };

    /** The plan purchase behind a Stripe subscription – created by whichever event arrives first (checkout, invoice). */
    async function ensureSub(locationId: string, subId: string, md: Record<string, any>, extra: { checkoutId?: string; customer?: string; currency?: string } = {}): Promise<PlanSub | undefined> {
      if (!subId || !md.plan_id || md.location_id !== locationId) return undefined;
      let s = (await subOf(locationId, subId));
      if (!s) {
        const plan = (await db.get<any>('SELECT * FROM payment_plans WHERE id = ? AND location_id = ?', md.plan_id, locationId));
        const product = (await db.get<any>('SELECT currency FROM products WHERE id = ? AND location_id = ?', md.product_id, locationId));
        const n = Math.round(Number(md.plan_n) || plan?.installments || 0);
        if (!n || n < 2) return undefined;
        await db.run(
          `INSERT OR IGNORE INTO plan_subscriptions (id, location_id, plan_id, product_id, checkout_id, stripe_subscription, stripe_customer, plan_name, installments, amount_cents, first_amount_cents, currency, interval, interval_count, on_default, tag, tax_rate, status, access, started_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 'active', ?, ?, ?)`,
          id(), locationId, plan?.id ?? String(md.plan_id), String(md.product_id), extra.checkoutId ?? '', subId, extra.customer ?? '', String(md.plan_name ?? plan?.name ?? ''), n,
          Math.round(Number(md.plan_amount) || plan?.amount_cents || 0), md.plan_first ? Math.round(Number(md.plan_first)) : null, String(extra.currency ?? product?.currency ?? 'EUR').toUpperCase(),
          md.plan_interval === 'week' ? 'week' : 'month', Math.round(Number(md.plan_interval_count) || 1), plan?.on_default ?? 'pause', String(md.tag ?? ''), Number(md.tax_rate) || 0, now(), now(), now(),
        );
        s = (await subOf(locationId, subId));
        if (s) await enqueue(s, 'set_cancel_at');
      }
      if (s) {
        const patch: Record<string, any> = {};
        if (extra.checkoutId && !s.checkout_id) patch.checkout_id = extra.checkoutId;
        if (extra.customer && !s.stripe_customer) patch.stripe_customer = extra.customer;
        if (!s.tag && md.tag) patch.tag = String(md.tag);
        if (Object.keys(patch).length) {
          await db.update('plan_subscriptions', s.id, { ...patch, updated_at: now() });
          s = (await subOf(locationId, subId))!;
        }
      }
      return s;
    }

    /** The buyer exists once the purchase is processed: link the contact, then create invoices that were waiting. */
    app.events.on('product.purchased', async (e) => {
      const md = e.data.metadata ?? {};
      if (!md.plan_id || e.data.via) return;
      const checkout = (await db.get<any>('SELECT subscription, contact_id FROM stripe_checkouts WHERE id = ? AND location_id = ?', e.data.sessionId, e.locationId));
      if (!checkout?.subscription) return;
      const s = (await ensureSub(e.locationId, checkout.subscription, { ...md, location_id: e.locationId, product_id: e.data.productId, tag: md.tag ?? e.data.tag }, { checkoutId: e.data.sessionId }));
      if (!s) return;
      const contactId = e.data.contactId ?? checkout.contact_id;
      if (contactId && !s.contact_id) await db.update('plan_subscriptions', s.id, { contact_id: contactId, updated_at: now() });
      await reconcile(s.id);
    });

    // --- Stripe events ------------------------------------------------------------------------------------------------------
    app.services.stripeTaps = [
      ...(app.services.stripeTaps ?? []),
      async (locationId: string, event: any) => {
        const o = event.data?.object ?? {};
        switch (event.type) {
          case 'checkout.session.completed': {
            if (o.mode !== 'subscription' || !o.metadata?.plan_id || o.metadata.location_id !== locationId) return undefined;
            await ensureSub(locationId, String(o.subscription ?? ''), o.metadata, { checkoutId: o.id, customer: String(o.customer ?? ''), currency: String(o.currency ?? '').toUpperCase() || undefined });
            return undefined; // the purchase itself (contact, invoice, tag) is the Stripe module's
          }
          case 'invoice.paid':
          case 'invoice.payment_succeeded':
            return onInvoicePaid(locationId, o);
          case 'invoice.payment_failed': {
            const s = (await planOfInvoice(locationId, o));
            if (s && s.status === 'active') await db.run('UPDATE plan_subscriptions SET failed_count = failed_count + 1, last_failed_at = ?, updated_at = ? WHERE id = ?', now(), now(), s.id);
            return undefined; // payment.failed and the dunning module carry on
          }
          case 'customer.subscription.deleted':
            return onSubscriptionEnded(locationId, o);
          case 'customer.subscription.updated':
            return onSubscriptionUpdated(locationId, o);
          default:
            return undefined;
        }
      },
    ];

    const planOfInvoice = async (locationId: string, inv: any): Promise<PlanSub | undefined> => {
      const details = inv?.parent?.subscription_details ?? inv?.subscription_details ?? {};
      const subId = subscriptionOfInvoice(inv);
      if (!subId) return undefined;
      return (await subOf(locationId, subId)) ?? (await ensureSub(locationId, subId, details.metadata ?? {}, { customer: String(inv.customer ?? ''), currency: String(inv.currency ?? '').toUpperCase() || undefined }));
    };

    async function onInvoicePaid(locationId: string, inv: any) {
      const s = (await planOfInvoice(locationId, inv));
      if (!s) return undefined;
      const amount = Number(inv.amount_paid ?? 0);
      const first = inv.billing_reason === 'subscription_create';
      // An instalment is capped by what the plan still asks for: at most the agreed instalment, and nothing once every instalment
      // is paid (Stripe charged once more than agreed – the end of the subscription did not get through). What is above that is
      // not booked as an instalment (no invoice "Rating 4 out of 3"); it is noted for a refund and the subscription is told to end.
      // The first payment counts as charged: it also carries the order bump and the first-instalment surcharge or discount.
      const beyond = !first && s.paid_count >= s.installments;
      const counted = first ? amount : beyond ? 0 : Math.min(amount, s.amount_cents);
      const surplus = amount - counted;
      const fresh = (await db.run('INSERT OR IGNORE INTO plan_payments (id, plan_subscription_id, location_id, number, amount_cents, needs_invoice, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?)', String(inv.id), s.id, locationId, s.paid_count + 1, counted, first || !counted ? 0 : 1, now())).changes;
      if (!fresh) return { handled: 'duplicate' };
      if (surplus > 0) {
        const name = s.plan_name || planLabel(s, s.currency);
        const text = `Ratenzahlung ${name}: Stripe hat ${money(amount, s.currency)} eingezogen, ${beyond ? `obwohl alle ${s.installments} Raten bezahlt sind` : `die Rate beträgt ${money(s.amount_cents, s.currency)}`} – ${money(surplus, s.currency)} not booked as an instalment; please refund`;
        if (s.contact_id) await logActivity(app, locationId, s.contact_id, 'payment_plan.overpaid', text);
        await auditLog(app, undefined, locationId, 'payment_plan.overpaid', text, s.id);
        if (beyond) {
          await enqueue(s, 'end_after_period');
          await runJobs(5);
          return { handled: 'plan_overpaid', planSubscriptionId: s.id, surplus_cents: surplus };
        }
      }
      await db.run('UPDATE plan_subscriptions SET paid_count = paid_count + 1, paid_cents = paid_cents + ?, updated_at = ? WHERE id = ?', counted, now(), s.id);
      const cur = (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', s.id))!;
      await reconcile(s.id);
      // A payment after a default brings the access back (and the plan with it).
      if (cur.status === 'defaulted' && cur.access !== 'revoked') {
        await db.run(`UPDATE plan_subscriptions SET status = 'active', defaulted_at = NULL, default_reason = '' WHERE id = ?`, s.id);
        if (cur.contact_id) await setAccess(cur, true, 'Rate bezahlt');
      }
      if (cur.paid_count >= cur.installments && cur.status !== 'completed' && cur.status !== 'canceled') await complete(cur);
      return { handled: 'plan_payment', planSubscriptionId: s.id, paid: cur.paid_count, of: cur.installments };
    }

    async function complete(s: PlanSub) {
      if (!(await db.run(`UPDATE plan_subscriptions SET status = 'completed', completed_at = ?, access = 'active', updated_at = ? WHERE id = ? AND status NOT IN ('completed', 'canceled')`, now(), now(), s.id)).changes) return;
      if (s.access !== 'active' && s.contact_id) await setAccess(s, true, 'Plan abgeschlossen');
      await enqueue(s, 'end_after_period');
      if (s.contact_id) await logActivity(app, s.location_id, s.contact_id, 'payment_plan.completed', `Ratenzahlung abgeschlossen: ${s.plan_name || planLabel(s, s.currency)} (${money(totalCents(s), s.currency)})`);
      await auditLog(app, undefined, s.location_id, 'payment_plan.completed', `Ratenplan abgeschlossen (${s.paid_count}/${s.installments})`, s.id);
      app.events.emit(s.location_id, 'payment_plan.completed', (await eventData((await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', s.id))!)));
      await runJobs(5);
    }

    const eventData = async (s: PlanSub, extra: Record<string, unknown> = {}) => ({
      contactId: s.contact_id,
      planSubscriptionId: s.id,
      productId: s.product_id,
      product: { id: s.product_id, name: (await db.get<any>('SELECT name FROM products WHERE id = ?', s.product_id))?.name ?? '' },
      plan: { id: s.plan_id, name: s.plan_name || planLabel(s, s.currency), installments: s.installments, amount_cents: s.amount_cents, first_amount_cents: s.first_amount_cents, interval: s.interval, interval_count: s.interval_count },
      paid_count: s.paid_count,
      installments: s.installments,
      paid_cents: s.paid_cents,
      total_cents: totalCents(s),
      open_cents: Math.max(0, totalCents(s) - s.paid_cents),
      currency: s.currency,
      access: s.access,
      ...extra,
    });

    /** Access on/off for a purchase, remembered on the row. */
    async function setAccess(s: PlanSub, on: boolean, why: string) {
      if (!s.contact_id) return;
      const tag = s.tag || (await purchaseTag(app, s.location_id, s.product_id));
      const done = (await setPurchaseAccess(app, s.location_id, s.contact_id, s.product_id, tag, on, why));
      const state = on ? 'active' : s.on_default === 'revoke' ? 'revoked' : 'paused';
      await db.run('UPDATE plan_subscriptions SET access = ?, updated_at = ? WHERE id = ?', state, now(), s.id);
      await logActivity(app, s.location_id, s.contact_id, on ? 'payment_plan.access_on' : 'payment_plan.access_off', `Zugang ${on ? 'fortgesetzt' : state === 'revoked' ? 'entzogen' : 'pausiert'} (${why})${done.length ? `: ${done.join(', ')}` : ''}`);
    }

    /** A plan that Stripe gave up on (or the buyer ended): the setting decides what happens to the access. */
    async function declareDefault(s: PlanSub, reason: string) {
      if (['completed', 'defaulted', 'canceled'].includes(s.status)) return false;
      const status = reason === 'canceled' ? 'canceled' : 'defaulted';
      await db.run('UPDATE plan_subscriptions SET status = ?, defaulted_at = ?, default_reason = ?, updated_at = ? WHERE id = ?', status, now(), reason, now(), s.id);
      const cur = (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', s.id))!;
      if (cur.on_default !== 'keep' && cur.contact_id) await setAccess(cur, false, `Ratenplan ${reason === 'canceled' ? 'beendet' : 'ausgefallen'}`);
      const after = (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', s.id))!;
      if (after.contact_id) await logActivity(app, s.location_id, after.contact_id, 'payment_plan.defaulted', `Ratenzahlung ${reason === 'canceled' ? 'beendet' : 'ausgefallen'}: ${after.paid_count}/${after.installments} Raten bezahlt, ${money(Math.max(0, totalCents(after) - after.paid_cents), after.currency)} offen`);
      await auditLog(app, undefined, s.location_id, 'payment_plan.defaulted', `Payment plan ${status} (${reason}, ${after.paid_count}/${after.installments}, receipt ${after.access})`, s.id);
      app.events.emit(s.location_id, 'payment_plan.defaulted', (await eventData(after, { reason })));
      return true;
    }

    async function onSubscriptionEnded(locationId: string, sub: any) {
      const s = (await subOf(locationId, String(sub.id ?? '')));
      if (!s) return undefined;
      if (s.status === 'completed' || s.status === 'canceled' || s.status === 'defaulted') return { handled: 'plan_subscription_ended' };
      if (s.paid_count >= s.installments) {
        await complete(s);
        return { handled: 'plan_subscription_ended' };
      }
      const why = String(sub.cancellation_details?.reason ?? '');
      await declareDefault(s, why === 'payment_failed' || why === 'payment_disputed' ? 'payment_failed' : 'canceled');
      return { handled: 'plan_defaulted' };
    }

    async function onSubscriptionUpdated(locationId: string, sub: any) {
      const s = (await subOf(locationId, String(sub.id ?? '')));
      if (!s) return undefined;
      const patch: Record<string, any> = {};
      if (sub.cancel_at && !s.cancel_at) patch.cancel_at = new Date(Number(sub.cancel_at) * 1000).toISOString();
      if (Object.keys(patch).length) await db.update('plan_subscriptions', s.id, patch);
      if (sub.status === 'unpaid' && s.status === 'active') await declareDefault(s, 'unpaid');
      else if (sub.status === 'active' && s.status === 'defaulted' && s.access !== 'revoked' && s.contact_id) {
        await db.run(`UPDATE plan_subscriptions SET status = 'active', defaulted_at = NULL, default_reason = '' WHERE id = ?`, s.id);
        await setAccess(s, true, 'Subscription reactivated');
      }
      return undefined;
    }

    // --- invoices for the instalments after the first (the first one comes with the purchase) ----------------------------------
    async function reconcile(subscriptionRowId: string) {
      const s = (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', subscriptionRowId));
      if (!s?.contact_id) return;
      for (const p of (await db.all<any>('SELECT * FROM plan_payments WHERE plan_subscription_id = ? AND needs_invoice = 1 AND invoice_id IS NULL ORDER BY number', s.id))) {
        try {
          const tax = s.tax_rate;
          const created = (await createInvoice(app, s.location_id, {
            kind: 'invoice',
            contact_id: s.contact_id,
            title: `${(await db.get<any>('SELECT name FROM products WHERE id = ?', s.product_id))?.name ?? s.plan_name} – Rate ${p.number}/${s.installments}`,
            items: [{ name: `Rate ${p.number} out of ${s.installments}`, description: `Ratenzahlung: ${s.plan_name || planLabel(s, s.currency)}`, qty: 1, price_cents: netForGross(p.amount_cents, tax), tax_rate: tax }],
            currency: s.currency,
            notes: 'Payment in instalments, paid online via Stripe.',
          }));
          await db.run('UPDATE plan_payments SET invoice_id = ?, needs_invoice = 0 WHERE id = ?', created.id, p.id);
          await db.run(
            `INSERT OR IGNORE INTO stripe_checkouts (id, location_id, kind, product_id, contact_id, invoice_id, mode, amount_cents, currency, status, subscription, created_at, paid_at) VALUES (?, ?, 'renewal', ?, ?, ?, 'subscription', ?, ?, 'paid', ?, ?, ?)`,
            p.id, s.location_id, s.product_id, s.contact_id, created.id, p.amount_cents, s.currency, s.stripe_subscription, now(), now(),
          );
          await markInvoicePaid(app, s.location_id, created.id, 'Stripe-Ratenzahlung');
        } catch (e) {
          console.error('[payment-plans] Invoice', (e as Error).message);
        }
      }
    }

    // --- Stripe jobs with retries ---------------------------------------------------------------------------------------------------
    async function doJob(job: any) {
      const s = (await db.get<PlanSub>('SELECT * FROM plan_subscriptions WHERE id = ?', job.plan_subscription_id));
      if (!s) return;
      const path = `/v1/subscriptions/${encodeURIComponent(s.stripe_subscription)}`;
      if (job.kind === 'set_cancel_at') {
        const sub = await stripeCall<any>(app, s.location_id, 'GET', path);
        if (sub.status === 'canceled') return;
        const start = Number(sub.start_date ?? sub.created ?? Math.floor(Date.now() / 1000));
        const at = cancelAtFor(s, start);
        await stripeCall(app, s.location_id, 'POST', path, { cancel_at: at, proration_behavior: 'none' }, { idempotencyKey: `plan-cancel-at-${s.id}` });
        await db.run('UPDATE plan_subscriptions SET cancel_at = ?, stripe_customer = COALESCE(NULLIF(stripe_customer, \'\'), ?), updated_at = ? WHERE id = ?', new Date(at * 1000).toISOString(), String(sub.customer ?? ''), now(), s.id);
      } else if (job.kind === 'end_after_period') {
        const sub = await stripeCall<any>(app, s.location_id, 'GET', path).catch((e) => {
          if (/No such subscription/i.test((e as Error).message)) return { status: 'canceled' };
          throw e;
        });
        if (sub.status === 'canceled') return;
        await stripeCall(app, s.location_id, 'POST', path, { cancel_at_period_end: true }, { idempotencyKey: `plan-end-${s.id}` });
      }
    }
    async function runJobs(limit = 20) {
      for (const job of (await db.all<any>(`SELECT * FROM plan_jobs WHERE status = 'open' AND next_at <= ? ORDER BY next_at LIMIT ?`, now(), limit))) {
        if (!(await db.run(`UPDATE plan_jobs SET next_at = ? WHERE id = ? AND status = 'open' AND next_at = ?`, new Date(Date.now() + 60_000).toISOString(), job.id, job.next_at)).changes) continue;
        try {
          await doJob(job);
          await db.run(`UPDATE plan_jobs SET status = 'done', done_at = ?, error = '' WHERE id = ?`, now(), job.id);
        } catch (e) {
          const attempts = job.attempts + 1;
          const msg = (e as Error).message.slice(0, 300);
          if (attempts >= 8) {
            await db.run(`UPDATE plan_jobs SET status = 'failed', attempts = ?, error = ?, done_at = ? WHERE id = ?`, attempts, msg, now(), job.id);
            await auditLog(app, undefined, job.location_id, 'payment_plan.job_failed', `${job.kind} fehlgeschlagen: ${msg}`, job.plan_subscription_id);
          } else await db.run('UPDATE plan_jobs SET attempts = ?, error = ?, next_at = ? WHERE id = ?', attempts, msg, new Date(Date.now() + 2 ** attempts * 60_000).toISOString(), job.id);
        }
      }
    }
    let lastCleanup = 0;
    app.onTick(async () => {
      await runJobs();
      // Invoices that waited for the contact, and old finished jobs.
      for (const r of (await db.all<{ plan_subscription_id: string }>(`SELECT DISTINCT plan_subscription_id FROM plan_payments WHERE needs_invoice = 1 AND invoice_id IS NULL LIMIT 20`))) await reconcile(r.plan_subscription_id);
      if (Date.now() - lastCleanup > 6 * 3600_000) {
        lastCleanup = Date.now();
        await db.run(`DELETE FROM plan_jobs WHERE status != 'open' AND done_at < ?`, new Date(Date.now() - 30 * 864e5).toISOString());
      }
    });

    /** For the dunning module and tests. */
    app.services.creatorPlans = {
      runJobs,
      subscriptionOf: (loc: string, subId: string) => subOf(loc, subId),
      /** Stripe gave up on the subscription (dunning's last step): the plan's own setting decides about the access. */
      markDefaulted: async (loc: string, subId: string, reason = 'payment_failed') => {
        const s = (await subOf(loc, subId));
        return s ? declareDefault(s, reason) : false;
      },
      /** The buyer paid again: access and status come back. */
      recovered: async (loc: string, subId: string) => {
        const s = (await subOf(loc, subId));
        if (!s || s.status !== 'defaulted' || s.access === 'revoked') return false;
        await db.run(`UPDATE plan_subscriptions SET status = 'active', defaulted_at = NULL, default_reason = '' WHERE id = ?`, s.id);
        if (s.contact_id) await setAccess(s, true, 'Zahlung eingegangen');
        return true;
      },
      reconcile,
    };
  },
};
