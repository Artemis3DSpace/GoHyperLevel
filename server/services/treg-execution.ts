/**
 * Artemis Fusion — the ONE place the product talks to Treg.
 *
 * Every metered Treg execution (prospecting, enrichment, email, SEO, web, social, ads, workflow
 * actions, assistant/MCP tools) goes through `executeTregCall`, so attribution, idempotency,
 * reservations, settlement and the financial ledger can never disagree between call sites.
 *
 * Money is integer **micro-USD** (1e-6 USD) end to end. Estimate, reservation, the actual provider
 * charge and the Artemis retail charge are separate columns. Uncertain or interrupted calls stay
 * `pending` for reconciliation — they are never assumed free.
 *
 * Treg is the authority for what a call cost (`X-Treg-Cost-Micro`, `GET /calls/<id>` →
 * `charged_micro`) and for the reconciled ledger (`GET /orgs/<id>/usage/by-tag`). Its per-customer
 * caps are advisory safeguards, not exact transactional limits; the prepaid balance is the hard limit.
 */
import type { App } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { id as newId, now } from '../core/util.js';
import type { ConnectorConfig } from './connectors.js';
import { tregCapability, tregExecutionEnabled } from './treg-capabilities.js';

export { tregExecutionEnabled };

export const tregBase = (cfg: ConnectorConfig): string => (cfg.base_url || '').replace(/\/$/, '');

export function tregHeaders(cfg: ConnectorConfig): Record<string, string> {
  const h: Record<string, string> = { accept: 'application/json' };
  if (cfg.token) {
    if (cfg.token.trimStart().startsWith('treg_session=')) h.cookie = cfg.token;
    else h['x-treg-token'] = cfg.token;
  }
  return h;
}

/** Per-call safety ceiling (connector `max_cost_usd`, default 1.00, capped at 100). */
export function tregMaxCost(cfg: ConnectorConfig): number {
  const n = Number(cfg.max_cost_usd || process.env.TREG_ROUTE_MAX_COST_USD || '1.00');
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(n, 100);
}

const MONTH = (d = new Date()): string => d.toISOString().slice(0, 7);

/** Safe tag value for `X-Treg-Meta` (letters, digits, `. _ - :`; ≤128; never e-mail-like). */
const tagValue = (v: unknown): string => String(v ?? '').replace(/[^A-Za-z0-9._:-]/g, '').slice(0, 128);

/** Build `X-Treg-Meta` from authenticated server context — never from a prompt. */
export function tregMeta(ctx: { locationId: string; workspace?: string }, feature: string): string {
  const parts = [`customer=${tagValue(ctx.locationId)}`];
  if (ctx.workspace) parts.push(`workspace=${tagValue(ctx.workspace)}`);
  if (feature) parts.push(`feature=${tagValue(feature)}`);
  return parts.join(', ');
}

export interface TregAttribution {
  endpoint_id: string;
  provider: string;
  served_by: string;
  tier: string | null;
  outcome: string | null;
  call_id: string | null;
  cost_micro: number | null;
  cost_usd: number | null;
  retail_micro: number;
  max_cost_usd: number;
}

/** Attribution parsed from a Treg answer (headers + `_treg`). */
export function tregAttribution(endpoint: string, headers: Record<string, any>, data: any, maxCost: number, retailMicro = 0): TregAttribution {
  const h = (name: string): string => {
    const v = headers?.[name.toLowerCase()] ?? headers?.[name];
    return Array.isArray(v) ? String(v[0]) : v === undefined ? '' : String(v);
  };
  const meta = data && typeof data === 'object' && data._treg && typeof data._treg === 'object' ? data._treg : {};
  const costRaw = meta.charged_micro ?? h('x-treg-cost-micro');
  const costNum = costRaw === '' || costRaw === null || costRaw === undefined ? NaN : Number(costRaw);
  const costMicro = Number.isFinite(costNum) ? Math.max(0, Math.round(costNum)) : null;
  const servedBy = h('x-treg-served-by') || (typeof meta.served_by === 'string' ? meta.served_by : '');
  return {
    endpoint_id: endpoint,
    provider: String(meta.provider ?? '') || servedBy.split('.')[0] || '',
    served_by: servedBy,
    tier: typeof meta.tier === 'string' ? meta.tier : null,
    outcome: typeof meta.outcome === 'string' ? meta.outcome : null,
    call_id: h('x-treg-call-id') || (typeof meta.call_id === 'string' ? meta.call_id : null),
    cost_micro: costMicro,
    cost_usd: costMicro === null ? null : Number((costMicro / 1e6).toFixed(6)),
    retail_micro: retailMicro,
    max_cost_usd: maxCost,
  };
}

// --- spend policy ---------------------------------------------------------------------------------

/**
 * Effective monthly cap for a sub-account (micro-USD), or `null` when no policy is configured.
 * Priority: the plan's monetary allowance (`limits.treg_micro`), then the connector's
 * `monthly_budget_usd` (dev/test configuration). An unconfigured policy is NOT unlimited.
 */
export async function tregMonthlyCapMicros(app: App, locationId: string, cfg: ConnectorConfig | null): Promise<number | null> {
  const plan = (await app.services.tregAllowanceMicros?.(locationId)) as number | null | undefined;
  if (typeof plan === 'number' && Number.isFinite(plan) && plan >= 0) return Math.round(plan);
  const n = Number(cfg?.monthly_budget_usd ?? '');
  if (Number.isFinite(n) && n > 0) return Math.round(n * 1_000_000);
  return null;
}

/** Artemis retail markup percent for this sub-account (0 when unconfigured). */
export async function tregMarkupPercent(app: App, locationId: string): Promise<number> {
  const v = (await app.services.tregMarkupPercent?.(locationId)) as number | null | undefined;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

const retailOf = (actualMicro: number, markupPercent: number): number =>
  markupPercent > 0 ? Math.round(actualMicro * (1 + markupPercent / 100)) : actualMicro;

/** Reserve `amountMicro` for a sub-account/month, transaction-safe. Throws when the cap is hit. */
export async function reserveTregSpend(app: App, locationId: string, month: string, amountMicro: number, capMicro: number | null): Promise<void> {
  await app.db.tx(async () => {
    await app.db.run(
      `INSERT INTO treg_spend (location_id, month, reserved_micro, settled_micro) VALUES (?, ?, 0, 0) ON CONFLICT DO NOTHING`,
      locationId, month,
    );
    const row = await app.db.get<{ reserved_micro: number; settled_micro: number }>(
      `SELECT reserved_micro, settled_micro FROM treg_spend WHERE location_id = ? AND month = ? FOR UPDATE`,
      locationId, month,
    );
    const reserved = Number(row?.reserved_micro ?? 0);
    const settled = Number(row?.settled_micro ?? 0);
    if (capMicro !== null && settled + reserved + amountMicro > capMicro)
      throw new HttpError(402, 'Monthly Treg allowance reached for this sub-account.', { code: 'treg_allowance_reached' });
    await app.db.run(`UPDATE treg_spend SET reserved_micro = reserved_micro + ? WHERE location_id = ? AND month = ?`, amountMicro, locationId, month);
  });
}

/** Release a reservation and add the settled actual to the month. */
export async function settleTregSpend(app: App, locationId: string, month: string, reservedMicro: number, actualMicro: number): Promise<void> {
  await app.db.tx(async () => {
    await app.db.run(
      `UPDATE treg_spend SET reserved_micro = GREATEST(0, reserved_micro - ?), settled_micro = settled_micro + ? WHERE location_id = ? AND month = ?`,
      reservedMicro, actualMicro, locationId, month,
    );
  });
}

/** Current month's reserved + settled micro-USD for a sub-account. */
export async function tregMonthSpend(app: App, locationId: string, month = MONTH()): Promise<{ reserved: number; settled: number }> {
  const row = await app.db.get<{ reserved_micro: number; settled_micro: number }>(
    `SELECT reserved_micro, settled_micro FROM treg_spend WHERE location_id = ? AND month = ?`,
    locationId, month,
  );
  return { reserved: Number(row?.reserved_micro ?? 0), settled: Number(row?.settled_micro ?? 0) };
}

// --- errors ---------------------------------------------------------------------------------------

/** Map a Treg error to (a) whether it is about OUR platform account or the customer's budget, and (b) a safe message. */
function mapTregError(status: number, body: any): HttpError {
  const err = String(body?.error ?? '');
  const dim = body?.dim ? ` (${String(body.dim)})` : '';
  // Safe to surface: the customer's own tag budget/block — carries nothing about our account.
  if (err === 'tag_blocked') return new HttpError(403, `Treg access for this customer is blocked${dim}.`, { code: 'treg_customer_blocked' });
  if (err === 'tag_spend_cap_reached') return new HttpError(429, `This customer's Treg spend cap is reached${dim}.`, { code: 'treg_customer_cap_reached' });
  if (err === 'route_max_cost') return new HttpError(402, 'The call would exceed the configured per-call ceiling.', { code: 'treg_route_max_cost' });
  // Platform-level: never proxy the body (it carries OUR balance / a top-up link).
  if (status === 402 || err === 'insufficient_balance') return new HttpError(503, 'Treg provider service is temporarily unavailable. Please try again later.', { code: 'treg_platform_balance' });
  if (status === 429 || err === 'platform_daily_cap_reached') return new HttpError(429, 'Treg provider service is rate-limited. Please try again shortly.', { code: 'treg_rate_limited' });
  if (status === 403 && err === 'funds_required') return new HttpError(503, 'Treg provider service is temporarily unavailable. Please try again later.', { code: 'treg_platform_balance' });
  if (status === 401 || status === 403) return new HttpError(502, 'Treg rejected the request.', { code: 'treg_denied' });
  return new HttpError(502, `Treg answered ${status}.`, { code: 'treg_upstream' });
}

// --- the one execution path -----------------------------------------------------------------------

export interface TregExecuteInput {
  capability: string;
  params?: Record<string, unknown>;
  /** Stable per operation; a retry with the same key cannot double-charge. */
  idempotencyKey?: string;
  feature?: string;
  workspace?: string;
  preferProvider?: string;
}

export interface TregExecuteResult {
  data: any;
  attribution: TregAttribution;
  ledgerId: string;
  idempotent: boolean;
  status: number;
}

interface LedgerRow {
  id: string; status: string; result_json: string | null; reserved_micro: number; actual_micro: number; retail_micro: number;
  provider: string; tier: string; call_id: string | null; created_at: string; max_cost_micro?: number;
}

/**
 * The single metered execution path. Reserves, calls, settles and ledgers exactly once.
 * `ctx` is authenticated server context — attribution is derived here, never passed in by a caller.
 */
export async function executeTregCall(
  app: App,
  ctx: { locationId: string; userId?: string | null; workspace?: string },
  input: TregExecuteInput,
): Promise<TregExecuteResult> {
  const cap = tregCapability(input.capability);
  if (!cap) throw new HttpError(400, `Unknown Treg capability: ${input.capability}`);
  if (!tregExecutionEnabled())
    throw new HttpError(503, 'Provider execution is disabled. Set ALLOW_PAID_PROVIDER_CALLS=true after approving provider spend.', { code: 'provider_execution_disabled' });
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(ctx.locationId, 'treg')) ?? null;
  if (!cfg?.base_url) throw new HttpError(400, 'Treg is not configured (Apps → Direct connections → Treg).');

  const feature = input.feature || `treg-${cap.area}`;
  const idem = input.idempotencyKey || newId();
  const month = MONTH();
  const maxCost = tregMaxCost(cfg);
  const reserveMicro = Math.round(maxCost * 1_000_000);

  // Idempotency: one ledger row per (location, key). A settled replay returns the stored answer.
  const existing = await app.db.get<LedgerRow>(`SELECT * FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, ctx.locationId, idem);
  let ledgerId: string;
  if (existing) {
    if (existing.status === 'settled' && existing.result_json) {
      const data = safeJson(existing.result_json);
      return {
        data,
        attribution: { endpoint_id: input.capability, provider: existing.provider, served_by: '', tier: existing.tier || null, outcome: null, call_id: existing.call_id, cost_micro: Number(existing.actual_micro), cost_usd: Number(existing.actual_micro) / 1e6, retail_micro: Number(existing.retail_micro), max_cost_usd: maxCost },
        ledgerId: existing.id,
        idempotent: true,
        status: 200,
      };
    }
    if (existing.status === 'pending' || existing.status === 'reserved')
      throw new HttpError(409, 'This request is already in progress.', { code: 'treg_in_progress' });
    ledgerId = existing.id; // failed/abandoned → reuse the row for a clean retry
    await app.db.run(`UPDATE treg_calls SET status = 'pending', error = '', created_at = ? WHERE id = ?`, now(), ledgerId);
  } else {
    ledgerId = newId();
    await app.db.run(
      `INSERT INTO treg_calls (id, location_id, customer, workspace, feature, capability, endpoint, status, idempotency_key, estimate_micro, reserved_micro, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, 0, ?)`,
      ledgerId, ctx.locationId, tagValue(ctx.locationId), tagValue(ctx.workspace ?? ''), feature, input.capability, input.capability, idem, reserveMicro, now(),
    );
  }

  // Policy: an unconfigured allowance is not unlimited.
  const capMicro = await tregMonthlyCapMicros(app, ctx.locationId, cfg);
  if (capMicro === null)
    throw new HttpError(402, 'No Treg billing policy is configured for this sub-account.', { code: 'treg_policy_unconfigured' });

  await reserveTregSpend(app, ctx.locationId, month, reserveMicro, capMicro);
  await app.db.run(`UPDATE treg_calls SET reserved_micro = ? WHERE id = ?`, reserveMicro, ledgerId);

  const url = `${tregBase(cfg)}/call/${encodeURIComponent(input.capability)}`;
  const headers: Record<string, string> = {
    ...tregHeaders(cfg),
    'content-type': 'application/json',
    'x-treg-route-max-cost': String(maxCost),
    'x-treg-meta': tregMeta(ctx, feature),
    'idempotency-key': idem,
  };
  if (input.preferProvider) headers['x-treg-route-prefer'] = tagValue(input.preferProvider);
  const body = JSON.stringify(input.params ?? {});

  let res: any;
  try {
    res = await (app.services.connectorFetch ?? fetch)(url, { method: 'POST', headers, body, timeoutMs: 45_000 });
  } catch (e) {
    // Uncertain: the provider may have run. Keep the reservation and stay pending for reconciliation.
    await app.db.run(`UPDATE treg_calls SET status = 'pending', error = ? WHERE id = ?`, `network: ${String((e as Error)?.message ?? e).slice(0, 200)}`, ledgerId);
    throw new HttpError(502, 'Treg request did not complete; it is pending reconciliation and was not billed twice.', { code: 'treg_pending' });
  }

  const raw = await res.text();
  const data = safeJson(raw);
  const headersOut = (res.headers ?? {}) as Record<string, any>;
  if (!res.ok) {
    // A provider 4xx/5xx costs nothing → settle at 0 and release the reservation.
    const safe = mapTregError(res.status, data);
    await settleTregSpend(app, ctx.locationId, month, reserveMicro, 0);
    await app.db.run(`UPDATE treg_calls SET status = 'failed', error = ?, settled_at = ? WHERE id = ?`, safe.message.slice(0, 200), now(), ledgerId);
    throw safe;
  }

  const markup = await tregMarkupPercent(app, ctx.locationId);
  const attr = tregAttribution(input.capability, headersOut, data, maxCost);
  const actualMicro = attr.cost_micro ?? 0;
  const retailMicro = retailOf(actualMicro, markup);
  attr.retail_micro = retailMicro;

  // Async/reserved answers settle later: X-Treg-Cost-Micro is the reservation, not the final charge.
  const pending = attr.cost_micro === null;
  await settleTregSpend(app, ctx.locationId, month, reserveMicro, actualMicro);
  await app.db.run(
    `UPDATE treg_calls SET status = ?, provider = ?, tier = ?, call_id = ?, actual_micro = ?, retail_micro = ?, result_json = ?, settled_at = ? WHERE id = ?`,
    pending ? 'pending' : 'settled', attr.provider, attr.tier ?? '', attr.call_id, actualMicro, retailMicro, capResult(data), pending ? null : now(), ledgerId,
  );

  return { data, attribution: attr, ledgerId, idempotent: false, status: res.status };
}

/** Reconcile pending/interrupted calls against Treg's authoritative call record. */
export async function reconcileTregCalls(app: App, locationId: string, limit = 50): Promise<number> {
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
  if (!cfg?.base_url) return 0;
  const rows = await app.db.all<LedgerRow & { location_id: string }>(
    `SELECT * FROM treg_calls WHERE location_id = ? AND status = 'pending' AND call_id IS NOT NULL ORDER BY created_at LIMIT ?`,
    locationId, limit,
  );
  let settled = 0;
  for (const row of rows) {
    try {
      const r = await (app.services.connectorFetch ?? fetch)(`${tregBase(cfg)}/calls/${encodeURIComponent(String(row.call_id))}`, { headers: tregHeaders(cfg), timeoutMs: 20_000 });
      if (!r.ok) continue;
      const j = safeJson(await r.text());
      const charged = Number(j?.charged_micro);
      if (!Number.isFinite(charged)) continue;
      const month = String(row.created_at).slice(0, 7);
      const markup = await tregMarkupPercent(app, locationId);
      await settleTregSpend(app, locationId, month, 0, charged);
      await app.db.run(
        `UPDATE treg_calls SET status = 'settled', actual_micro = ?, retail_micro = ?, settled_at = ? WHERE id = ?`,
        Math.max(0, Math.round(charged)), retailOf(Math.max(0, Math.round(charged)), markup), now(), row.id,
      );
      settled++;
    } catch {
      /* leave pending for the next pass */
    }
  }
  return settled;
}

/** Reconcile our local totals against Treg's authoritative `/usage/by-tag` ledger for a customer. */
export async function reconcileTregLedger(app: App, locationId: string, orgId: string, days = 30): Promise<{ localMicro: number; ledgerMicro: number | null; attributedMicro: number | null; unattributedMicro: number | null }> {
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
  const local = await app.db.get<{ m: number }>(`SELECT COALESCE(SUM(actual_micro), 0) AS m FROM treg_calls WHERE location_id = ? AND status = 'settled'`, locationId);
  let ledgerMicro: number | null = null, attributedMicro: number | null = null, unattributedMicro: number | null = null;
  if (cfg?.base_url && orgId) {
    try {
      const r = await (app.services.connectorFetch ?? fetch)(`${tregBase(cfg)}/orgs/${encodeURIComponent(orgId)}/usage/by-tag?key=customer&days=${days}`, { headers: tregHeaders(cfg), timeoutMs: 20_000 });
      if (r.ok) {
        const j = safeJson(await r.text());
        const row = (j?.rows ?? []).find((x: any) => String(x.value) === locationId);
        ledgerMicro = Number(row?.charged_micro ?? 0);
        attributedMicro = Number(j?.attributed_micro ?? 0);
        unattributedMicro = Number(j?.unattributed_micro ?? 0);
      }
    } catch {
      /* keep nulls */
    }
  }
  return { localMicro: Number(local?.m ?? 0), ledgerMicro, attributedMicro, unattributedMicro };
}

const safeJson = (text: string): any => {
  if (typeof text !== 'string') return text;
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
};

/** Store the answer for idempotent replay, capped so a huge page cannot bloat the ledger. */
const capResult = (data: any): string | null => {
  try {
    const s = JSON.stringify(data);
    return s && s.length <= 262_144 ? s : null;
  } catch {
    return null;
  }
};
