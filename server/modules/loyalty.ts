import type { App, Module } from '../core/app.js';
import { HttpError, bad, notFound, num, str } from '../core/http.js';
import { id, now } from '../core/util.js';
import { getContact, logActivity } from '../services/contacts.js';
import { registerActions, registerTriggers, text, type ActionDef, type TriggerMeta } from '../services/wfx-kit.js';
import { issueCodes } from './coupon-codes.js';
import type { Tool } from './mcp.js';

/**
 * Loyalty points – customer loyalty for buyers (HighLevel "Loyalty", docs/store.md#loyalty-points): every paid invoice (store order,
 * buy link, booking, normal invoice) earns points per euro, lifetime points decide the tier, and points are exchanged for rewards –
 * a single-use discount code (modules/coupon-codes.ts) or a gift card (modules/giftcards.ts). A ledger per contact, workflow triggers
 * (points earned, tier reached) and a step to give or take points, MCP tools for the agent. Off until switched on.
 */

type Tier = { name: string; min_points: number };
type Reward = { id: string; name: string; points: number; kind: 'coupon' | 'gift_card'; product_id?: string; coupon_kind?: 'percent' | 'amount'; value: number };
type Settings = { enabled: boolean; points_per_euro: number; tiers: Tier[]; rewards: Reward[]; notify: boolean };

const DEFAULTS: Settings = {
  enabled: false,
  points_per_euro: 1,
  tiers: [
    { name: 'Bronze', min_points: 0 },
    { name: 'Silver', min_points: 500 },
    { name: 'Gold', min_points: 2000 },
  ],
  rewards: [],
  notify: false,
};

const TRIGGERS: TriggerMeta[] = [
  {
    type: 'loyalty.points_earned',
    label: 'Loyalty points credited',
    category: 'payments',
    summary: 'A contact received loyalty points – from a paid invoice, by hand or via a workflow.',
    doc: '{{event.points}} (this credit), {{event.balance}} (balance), {{event.lifetime}} (lifetime total), {{event.tier}} and {{event.reason}} are on the event.',
    fields: [],
    sample: { points: 120, balance: 620, lifetime: 820, tier: 'Silver', reason: 'Invoice RE-2026-0042' },
    keywords: 'loyalty points customer retention bonus',
  },
  {
    type: 'loyalty.tier_reached',
    label: 'Loyalty tier reached',
    category: 'payments',
    summary: 'A contact reached a new tier with their lifetime points (e.g. Silver or Gold).',
    doc: '{{event.tier}} (new tier), {{event.previous}} (before) and {{event.lifetime}} are on the event – e.g. for a thank-you email with a one-off discount code.',
    fields: [{ key: 'tier', label: 'Only this tier', type: 'text', help: 'Tier name, empty = any' }],
    sample: { tier: 'Gold', previous: 'Silver', lifetime: 2010 },
    keywords: 'loyalty tier level gold silver vip',
  },
];

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });

export const LOYALTY_TOOLS: Tool[] = [
  {
    name: 'ghl_loyalty_contact',
    title: 'Loyalty points for a contact',
    description: 'Balance, lifetime points, tier, next tier, redeemable rewards and recent ledger entries for a contact in the loyalty programme.',
    inputSchema: obj({ ...LOC, contact_id: { type: 'string' } }, ['location_id', 'contact_id']),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/loyalty/contacts/${encodeURIComponent(a.contact_id)}`, { location: a.location_id }),
  },
  {
    name: 'ghl_loyalty_adjust',
    title: 'Credit or deduct loyalty points, redeem a reward',
    description: 'Credits a contact with points (positive) or deducts them (negative, never below 0) – with a reason. With reward_id instead of points you redeem a reward (points are deducted; a one-off discount code or gift card is created; you pass the code on).',
    inputSchema: obj({ ...LOC, contact_id: { type: 'string' }, points: { type: 'integer', minimum: -100000, maximum: 100000 }, reason: { type: 'string' }, reward_id: { type: 'string', description: 'Redeem reward (from ghl_loyalty_contact)' } }, ['location_id', 'contact_id']),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    run: (call, a) =>
      a.reward_id
        ? call.api('POST', `/api/loyalty/contacts/${encodeURIComponent(a.contact_id)}/redeem`, { location: a.location_id, body: { reward_id: a.reward_id } })
        : call.api('POST', `/api/loyalty/contacts/${encodeURIComponent(a.contact_id)}/adjust`, { location: a.location_id, body: { points: a.points, reason: a.reason } }),
  },
];

export const loyaltyModule: Module = {
  name: 'loyalty',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE loyalty_settings (location_id TEXT PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE, data TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL);
      CREATE TABLE loyalty_ledger (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE, points INTEGER NOT NULL, reason TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL, ref TEXT, created_by TEXT, created_at TEXT NOT NULL
      );
      CREATE INDEX loyalty_ledger_contact ON loyalty_ledger(contact_id, created_at);
      CREATE UNIQUE INDEX loyalty_ledger_ref ON loyalty_ledger(location_id, source, ref) WHERE ref IS NOT NULL;
      `,
    ],
  ],
  register(app: App) {
    const { db, router } = app;
    registerTriggers(app, TRIGGERS);
    app.services.workflowTriggerFilters = { ...(app.services.workflowTriggerFilters ?? {}), 'loyalty.tier_reached': (c: Record<string, any>, d: Record<string, any>) => !c.tier || String(c.tier).toLowerCase() === String(d.tier ?? '').toLowerCase() };
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...LOYALTY_TOOLS];

    const settingsOf = async (loc: string): Promise<Settings> => {
      const row = (await db.get<{ data: string }>('SELECT data FROM loyalty_settings WHERE location_id = ?', loc));
      try {
        return { ...DEFAULTS, ...(row ? JSON.parse(row.data) : {}) };
      } catch {
        return { ...DEFAULTS };
      }
    };
    const sums = async (contactId: string) => (await db.get<{ balance: number; lifetime: number }>('SELECT COALESCE(SUM(points), 0) AS balance, COALESCE(SUM(CASE WHEN points > 0 AND source != ? THEN points ELSE 0 END), 0) AS lifetime FROM loyalty_ledger WHERE contact_id = ?', 'refund', contactId))!;
    const tierOf = (s: Settings, lifetime: number) => [...s.tiers].sort((a, b) => b.min_points - a.min_points).find((t) => lifetime >= t.min_points) ?? null;

    /** One ledger line; fires the triggers. `ref` makes it idempotent (one line per invoice). */
    async function book(loc: string, contactId: string, points: number, o: { reason: string; source: string; ref?: string; by?: string | null }) {
      const s = (await settingsOf(loc));
      const before = (await sums(contactId));
      if (points < 0 && before.balance + points < 0) throw bad(`Not enough points (balance ${before.balance})`);
      try {
        await db.insert('loyalty_ledger', { id: id(), location_id: loc, contact_id: contactId, points, reason: o.reason.slice(0, 200), source: o.source, ref: o.ref ?? null, created_by: o.by ?? null, created_at: now() });
      } catch (e) {
        if (o.ref && ((e as any)?.code === '23505' || /unique/i.test((e as Error).message))) return null;
        throw e;
      }
      const after = (await sums(contactId));
      const tier = tierOf(s, after.lifetime);
      const prev = tierOf(s, before.lifetime);
      await logActivity(app, loc, contactId, 'loyalty.points', `${points > 0 ? '+' : ''}${points} loyalty points – ${o.reason}`);
      if (points > 0) app.events.emit(loc, 'loyalty.points_earned', { contactId, points, balance: after.balance, lifetime: after.lifetime, tier: tier?.name ?? '', reason: o.reason });
      if (tier && tier.name !== prev?.name && (prev?.min_points ?? -1) < tier.min_points) app.events.emit(loc, 'loyalty.tier_reached', { contactId, tier: tier.name, previous: prev?.name ?? '', lifetime: after.lifetime });
      return after;
    }

    // --- earning: every paid invoice of a contact --------------------------------------------------------------------------
    app.events.on('invoice.paid', async (e) => {
      const inv = e.data.invoice;
      const contactId = e.data.contactId;
      if (!inv?.id || !contactId) return;
      const s = (await settingsOf(e.locationId));
      if (!s.enabled || inv.kind === 'quote' || inv.kind === 'credit_note') return;
      const points = Math.floor((Number(inv.total_cents) || 0) / 100 * s.points_per_euro);
      if (points <= 0) return;
      try {
        await book(e.locationId, contactId, points, { reason: `Rechnung ${inv.number || inv.id}`, source: 'invoice', ref: inv.id });
      } catch (err) {
        console.error('[loyalty]', (err as Error).message);
      }
    });

    // --- routes --------------------------------------------------------------------------------------------------------------
    async function cleanSettings(loc: string, b: any): Promise<Settings> {
      const cur = (await settingsOf(loc));
      const s: Settings = { ...cur };
      if (b.enabled !== undefined) s.enabled = !!b.enabled;
      if (b.notify !== undefined) s.notify = !!b.notify;
      if (b.points_per_euro !== undefined) {
        const v = num(b.points_per_euro, 1);
        if (!(v > 0) || v > 100) throw bad('Points per euro: more than 0 and at most 100');
        s.points_per_euro = Math.round(v * 100) / 100;
      }
      if (b.tiers !== undefined) {
        if (!Array.isArray(b.tiers) || b.tiers.length > 10) throw bad('Stufen: höchstens 10');
        s.tiers = b.tiers.map((t: any, i: number) => ({ name: str(t?.name, `Stufe ${i + 1}: Name`, { required: true, max: 40 }), min_points: Math.max(0, Math.round(num(t?.min_points, 0))) })).sort((a: Tier, z: Tier) => a.min_points - z.min_points);
      }
      if (b.rewards !== undefined) {
        if (!Array.isArray(b.rewards) || b.rewards.length > 20) throw bad('Rewards: at most 20');
        s.rewards = await Promise.all(b.rewards.map(async (r: any, i: number) => {
          const kind = r?.kind === 'gift_card' ? 'gift_card' : 'coupon';
          const points = Math.round(num(r?.points, 0));
          if (points < 1) throw bad(`Reward ${i + 1}: points missing`);
          const value = Math.round(num(r?.value, 0));
          const out: Reward = { id: typeof r?.id === 'string' && /^[\w-]{1,40}$/.test(r.id) ? r.id : id(8), name: str(r?.name, `Reward ${i + 1}: name`, { required: true, max: 80 }), points, kind, value };
          if (kind === 'coupon') {
            out.product_id = str(r?.product_id, `Reward ${i + 1}: product`, { required: true, max: 64 });
            const p = (await db.get<{ recurring: string | null }>('SELECT recurring FROM products WHERE id = ? AND location_id = ?', out.product_id, loc));
            if (!p || p.recurring) throw bad(`Reward ${i + 1}: one-off product not found`);
            out.coupon_kind = r?.coupon_kind === 'amount' ? 'amount' : 'percent';
            if (out.coupon_kind === 'percent' && (value < 1 || value > 100)) throw bad(`Reward ${i + 1}: discount 1 to 100%`);
          }
          if ((kind === 'gift_card' || out.coupon_kind === 'amount') && value < 100) throw bad(`Reward ${i + 1}: value at least 100 cents`);
          return out;
        }));
      }
      return s;
    }
    router.get('/api/loyalty/settings', 'location', async (ctx) => (await settingsOf(ctx.locationId)));
    router.put('/api/loyalty/settings', 'location', async (ctx) => {
      const s = await cleanSettings(ctx.locationId, ctx.body ?? {});
      await db.run('INSERT INTO loyalty_settings (location_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(location_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at', ctx.locationId, JSON.stringify(s), now());
      return s;
    });
    const contactOr404 = async (loc: string, cid: string) => {
      const c = (await getContact(app, loc, cid));
      if (!c) throw notFound('Kontakt nicht gefunden');
      return c;
    };
    async function contactOut(loc: string, cid: string) {
      const s = (await settingsOf(loc));
      const { balance, lifetime } = (await sums(cid));
      const tier = tierOf(s, lifetime);
      const next = [...s.tiers].sort((a, b) => a.min_points - b.min_points).find((t) => t.min_points > lifetime) ?? null;
      return {
        enabled: s.enabled,
        balance,
        lifetime,
        tier: tier?.name ?? null,
        next_tier: next ? { name: next.name, missing: next.min_points - lifetime } : null,
        rewards: s.rewards.map((r) => ({ id: r.id, name: r.name, points: r.points, kind: r.kind, available: balance >= r.points })),
        ledger: (await db.all('SELECT id, points, reason, source, created_at FROM loyalty_ledger WHERE contact_id = ? AND location_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 50', cid, loc)),
      };
    }
    router.get('/api/loyalty/contacts/:id', 'location', async (ctx) => {
      await contactOr404(ctx.locationId, ctx.params.id);
      return contactOut(ctx.locationId, ctx.params.id);
    });
    router.post('/api/loyalty/contacts/:id/adjust', 'location', async (ctx) => {
      await contactOr404(ctx.locationId, ctx.params.id);
      const points = Math.round(num(ctx.body?.points, 0));
      if (!points || Math.abs(points) > 100_000) throw bad('Points: a whole number other than 0 (at most ±100000)');
      await book(ctx.locationId, ctx.params.id, points, { reason: str(ctx.body?.reason, 'Grund', { max: 200 }) || 'Korrektur', source: 'manual', by: ctx.user?.id ?? null });
      return contactOut(ctx.locationId, ctx.params.id);
    });
    router.post('/api/loyalty/contacts/:id/redeem', 'location', async (ctx) => {
      const c = (await contactOr404(ctx.locationId, ctx.params.id));
      const s = (await settingsOf(ctx.locationId));
      if (!s.enabled) throw bad('The loyalty programme is switched off');
      const r = s.rewards.find((x) => x.id === String(ctx.body?.reward_id ?? ''));
      if (!r) throw notFound('Reward not found');
      if ((await sums(c.id)).balance < r.points) throw new HttpError(409, `Not enough points – ${r.name} needs ${r.points}`);
      let code = '';
      await db.tx(async () => {
        if (r.kind === 'coupon') code = (await issueCodes(app, ctx.locationId, { productId: r.product_id!, kind: r.coupon_kind ?? 'percent', value: r.value, validDays: 90, prefix: 'TREUE', contactId: c.id, source: 'api' })).codes[0];
        else {
          const svc = app.services.giftCards;
          if (!svc?.issue) throw bad('Gift cards are not available');
          code = (await svc.issue(ctx.locationId, { amount_cents: r.value, contact_id: c.id, source: 'loyalty', note: `Loyalty reward: ${r.name}`, by: ctx.user?.id ?? null })).code;
        }
        await book(ctx.locationId, c.id, -r.points, { reason: `Reward: ${r.name}`, source: 'reward', by: ctx.user?.id ?? null });
      });
      return { ...(await contactOut(ctx.locationId, c.id)), redeemed: { reward: r.name, kind: r.kind, code } };
    });
    router.get('/api/loyalty/members', 'location', async (ctx) => {
      const s = (await settingsOf(ctx.locationId));
      const rows = (await db.all<any>(
        `SELECT l.contact_id, SUM(l.points) AS balance, SUM(CASE WHEN l.points > 0 AND l.source != 'refund' THEN l.points ELSE 0 END) AS lifetime, MAX(l.created_at) AS last_at,
                c.first_name, c.last_name, c.email
         FROM loyalty_ledger l JOIN contacts c ON c.id = l.contact_id WHERE l.location_id = ? GROUP BY l.contact_id, c.first_name, c.last_name, c.email ORDER BY lifetime DESC LIMIT 200`,
        ctx.locationId,
      ));
      return rows.map((r) => ({ ...r, tier: tierOf(s, r.lifetime)?.name ?? null }));
    });

    // --- workflow step ---------------------------------------------------------------------------------------------------------
    const step: ActionDef = {
      meta: {
        type: 'loyalty_points',
        label: 'Credit loyalty points',
        category: 'payments',
        icon: 'gift',
        summary: 'Credits the contact with loyalty points (or deducts some) – e.g. for a review, a referral or a birthday.',
        doc: 'A negative number deducts (never below 0). The loyalty programme must be on under Revenue → Gift cards → Loyalty points. {{var.loyalty_balance}} is the new balance afterwards.',
        fields: [
          { key: 'points', label: 'Points', type: 'number', required: true, default: 50 },
          { key: 'reason', label: 'Reason', type: 'text', placeholder: 'Thanks for your review' },
        ],
        provides: ['var.loyalty_balance'],
        keywords: 'loyalty points bonus reward retention',
        sample: { points: 50, reason: 'Review submitted' },
      },
      run: async (run, s, vars) => {
        if (!run.contact_id) throw new Error('No contact in this run');
        if (!(await settingsOf(run.location_id)).enabled) throw new Error('The loyalty programme is switched off');
        const points = Math.round(Number(text(s.points, vars)));
        if (!Number.isFinite(points) || !points || Math.abs(points) > 100_000) throw new Error('Points: a whole number other than 0');
        const after = (await book(run.location_id, run.contact_id, points, { reason: text(s.reason, vars).trim() || 'Workflow', source: 'workflow' }));
        return { result: `${points > 0 ? '+' : ''}${points} loyalty points (balance ${after?.balance ?? '?'})`, vars: { loyalty_balance: after?.balance ?? 0 } };
      },
    };
    registerActions(app, [step]);
  },
};
