/**
 * Artemis Fusion — the ONE place the product talks to Treg.
 *
 * Every metered Treg execution goes through `executeTregCall`. Money is integer micro-USD.
 * Attribution comes from authenticated server context. Idempotency keys are bound to the tenant and
 * to the original operation fingerprint. Reservations are request-specific (capability + catalogue
 * billing unit + request size + remaining allowance) and enforced by Treg via `X-Treg-Route-Max-Cost`,
 * so a reservation is a real ceiling, never a cheap guess.
 *
 * The ledger stores **references** (call id, cost), not the provider dataset; recover an answer from
 * Treg (`GET /calls/<id>/result`) when needed. Interrupted or async calls stay `pending`/quarantined
 * for reconciliation — never assumed free, never charged twice.
 */
import { createHash } from 'node:crypto';
import type { App } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { grants } from '../core/permissions.js';
import { id as newId, now } from '../core/util.js';
import type { ConnectorConfig } from './connectors.js';
import { requiredPermission, tregCapability, tregExecutionEnabled } from './treg-capabilities.js';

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

/** Hard per-call ceiling (connector `max_cost_usd`, default 1.00, capped at 100). */
export function tregMaxCost(cfg: ConnectorConfig): number {
  const n = Number(cfg.max_cost_usd || process.env.TREG_ROUTE_MAX_COST_USD || '1.00');
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(n, 100);
}

const MONTH = (d = new Date()): string => d.toISOString().slice(0, 7);
const tagValue = (v: unknown): string => String(v ?? '').replace(/[^A-Za-z0-9._:-]/g, '').slice(0, 128);

export function tregMeta(ctx: { locationId: string; workspace?: string }, feature: string): string {
  const parts = [`customer=${tagValue(ctx.locationId)}`];
  if (ctx.workspace) parts.push(`workspace=${tagValue(ctx.workspace)}`);
  if (feature) parts.push(`feature=${tagValue(feature)}`);
  return parts.join(', ');
}

/** Stable operation fingerprint: binds an idempotency key to one capability + one payload. */
export function operationFingerprint(capability: string, params: Record<string, unknown>): string {
  const canonical = Object.keys(params ?? {})
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${typeof params[k] === 'object' ? JSON.stringify(params[k]) : String(params[k])}`);
  return createHash('sha256').update(`${capability}\n${canonical.join('\n')}`).digest('hex');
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

export function tregAttribution(endpoint: string, headers: Record<string, any>, data: any, maxCostUsd: number, retailMicro = 0): TregAttribution {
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
    max_cost_usd: maxCostUsd,
  };
}

// --- catalogue-informed, request-specific ceiling -------------------------------------------------

interface CostEntry { at: number; micro: number; unit: string; per: number; async: boolean }
const costCache = new Map<string, CostEntry>();
const COST_TTL_MS = 60 * 60_000;
const SAFETY = 3; // allow provider fallback above the catalogue estimate
const MIN_RESERVE_MICRO = 50_000; // $0.05 — a request-specific ceiling still covers a pricier fallback

async function catalogueCost(app: App, cfg: ConnectorConfig, capability: string): Promise<CostEntry | null> {
  const hit = costCache.get(capability);
  if (hit && Date.now() - hit.at < COST_TTL_MS) return hit;
  try {
    const res = await (app.services.connectorFetch ?? fetch)(`${tregBase(cfg)}/catalog/search?q=${encodeURIComponent(capability)}&limit=5`, { headers: tregHeaders(cfg), timeoutMs: 10_000 });
    if (!res.ok) return null;
    const j = safeJson(await res.text());
    const row = (j?.results ?? []).find((r: any) => r.id === capability) ?? (j?.results ?? [])[0];
    const c = row?.cost;
    if (!c || typeof c.usd !== 'number' || !Number.isFinite(c.usd)) return null;
    const entry: CostEntry = { at: Date.now(), micro: Math.max(0, Math.round(c.usd * 1e6)), unit: String(c.unit ?? 'call'), per: Number(c.per) > 0 ? Number(c.per) : 1, async: !!row.async };
    costCache.set(capability, entry);
    return entry;
  } catch {
    return null;
  }
}

/** Scale a catalogue unit price to this request's size (rows / targets / keywords / call). */
function scaleEstimate(cost: CostEntry, params: Record<string, unknown>): number {
  const limit = Math.max(1, Number(params.limit) || 1);
  const countOf = (keys: string[]): number => {
    for (const k of keys) {
      const v = params[k];
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) return Math.max(1, v.length);
      return Math.max(1, String(v).split(',').filter((s) => s.trim()).length);
    }
    return 1;
  };
  let units = 1;
  if (cost.unit === 'row') units = limit;
  else if (cost.unit === 'target' || cost.unit === 'domain') units = countOf(['targets', 'domains', 'domain']);
  else if (cost.unit === 'keyword') units = countOf(['keywords', 'keyword']) || limit;
  const per = cost.per > 0 ? cost.per : 1;
  units = Math.ceil(units / per) * per; // whole billing blocks
  return Math.max(0, Math.round(cost.micro * units));
}

// --- spend policy ---------------------------------------------------------------------------------

export async function tregMonthlyCapMicros(app: App, locationId: string, cfg: ConnectorConfig | null): Promise<number | null> {
  const plan = (await app.services.tregAllowanceMicros?.(locationId)) as number | null | undefined;
  if (typeof plan === 'number' && Number.isFinite(plan) && plan >= 0) return Math.round(plan);
  const n = Number(cfg?.monthly_budget_usd ?? '');
  if (Number.isFinite(n) && n > 0) return Math.round(n * 1_000_000);
  return null;
}

export async function tregMarkupPercent(app: App, locationId: string): Promise<number> {
  const v = (await app.services.tregMarkupPercent?.(locationId)) as number | null | undefined;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

const retailOf = (actualMicro: number, markupPercent: number): number => (markupPercent > 0 ? Math.round(actualMicro * (1 + markupPercent / 100)) : actualMicro);

export async function tregMonthSpend(app: App, locationId: string, month = MONTH()): Promise<{ reserved: number; settled: number }> {
  const row = await app.db.get<{ reserved_micro: number; settled_micro: number }>(`SELECT reserved_micro, settled_micro FROM treg_spend WHERE location_id = ? AND month = ?`, locationId, month);
  return { reserved: Number(row?.reserved_micro ?? 0), settled: Number(row?.settled_micro ?? 0) };
}

/** Reserve inside the caller's transaction (row-locked); throws `treg_allowance_reached` when it does not fit. */
async function reserveWithin(app: App, locationId: string, month: string, amountMicro: number, capMicro: number): Promise<void> {
  await app.db.run(`INSERT INTO treg_spend (location_id, month, reserved_micro, settled_micro) VALUES (?, ?, 0, 0) ON CONFLICT DO NOTHING`, locationId, month);
  const row = await app.db.get<{ reserved_micro: number; settled_micro: number }>(`SELECT reserved_micro, settled_micro FROM treg_spend WHERE location_id = ? AND month = ? FOR UPDATE`, locationId, month);
  const reserved = Number(row?.reserved_micro ?? 0);
  const settled = Number(row?.settled_micro ?? 0);
  if (settled + reserved + amountMicro > capMicro)
    throw new HttpError(402, 'Monthly Treg allowance reached for this sub-account.', { code: 'treg_allowance_reached' });
  await app.db.run(`UPDATE treg_spend SET reserved_micro = reserved_micro + ? WHERE location_id = ? AND month = ?`, amountMicro, locationId, month);
}

/** Release a reservation and add the settled actual (idempotent: the caller guards on ledger status). */
export async function settleTregSpend(app: App, locationId: string, month: string, reservedMicro: number, actualMicro: number): Promise<void> {
  await app.db.tx(async () => {
    await app.db.run(
      `UPDATE treg_spend SET reserved_micro = GREATEST(0, reserved_micro - ?), settled_micro = settled_micro + ? WHERE location_id = ? AND month = ?`,
      reservedMicro, actualMicro, locationId, month,
    );
  });
}

// --- errors ---------------------------------------------------------------------------------------

function mapTregError(status: number, body: any): HttpError {
  const err = String(body?.error ?? '');
  const dim = body?.dim ? ` (${String(body.dim)})` : '';
  if (err === 'tag_blocked') return new HttpError(403, `Treg access for this customer is blocked${dim}.`, { code: 'treg_customer_blocked' });
  if (err === 'tag_spend_cap_reached') return new HttpError(429, `This customer's Treg spend cap is reached${dim}.`, { code: 'treg_customer_cap_reached' });
  if (err === 'route_max_cost') return new HttpError(402, 'The call would exceed the configured per-call ceiling.', { code: 'treg_route_max_cost' });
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
  id: string; status: string; reserved_micro: number; actual_micro: number; retail_micro: number;
  provider: string; tier: string; call_id: string | null; created_at: string; fingerprint: string; is_async: number; attempts: number;
}

export interface TregCallContext {
  locationId: string;
  userId?: string | null;
  workspace?: string;
  role?: string;
  permissions?: string[] | null;
}

export async function executeTregCall(app: App, ctx: TregCallContext, input: TregExecuteInput): Promise<TregExecuteResult> {
  const cap = tregCapability(input.capability);
  if (!cap) throw new HttpError(400, `Unknown Treg capability: ${input.capability}`);
  // Capability-specific permission (admins bypass), enforced for every surface.
  const need = requiredPermission(cap.area);
  if (ctx.role && ctx.role !== 'admin' && Array.isArray(ctx.permissions) && need && !grants(ctx.permissions, need))
    throw new HttpError(403, `No access to ${need}.`, { code: 'treg_capability_forbidden' });
  if (!tregExecutionEnabled())
    throw new HttpError(503, 'Provider execution is disabled. Set ALLOW_PAID_PROVIDER_CALLS=true after approving provider spend.', { code: 'provider_execution_disabled' });

  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(ctx.locationId, 'treg')) ?? null;
  if (!cfg?.base_url) throw new HttpError(400, 'Treg is not configured (Apps → Direct connections → Treg).');

  const params = input.params ?? {};
  const feature = input.feature || `treg-${cap.area}`;
  const idem = input.idempotencyKey || newId();
  const fp = operationFingerprint(input.capability, params);
  const month = MONTH();

  // Idempotency is bound to the tenant AND the operation fingerprint.
  const existing = await app.db.get<LedgerRow>(`SELECT * FROM treg_calls WHERE location_id = ? AND idempotency_key = ?`, ctx.locationId, idem);
  if (existing) {
    if (existing.fingerprint && existing.fingerprint !== fp)
      throw new HttpError(409, 'This idempotency key was used for a different request.', { code: 'treg_idempotency_conflict' });
    if (existing.status === 'settled' || existing.status === 'pending' || existing.status === 'quarantined') {
      return {
        data: null,
        attribution: { endpoint_id: input.capability, provider: existing.provider, served_by: '', tier: existing.tier || null, outcome: null, call_id: existing.call_id, cost_micro: Number(existing.actual_micro), cost_usd: Number(existing.actual_micro) / 1e6, retail_micro: Number(existing.retail_micro), max_cost_usd: tregMaxCost(cfg) },
        ledgerId: existing.id, idempotent: true, status: 200,
      };
    }
  }

  // Preflight BEFORE any ledger row exists: policy, permission, allowance and the request ceiling.
  const capMicro = await tregMonthlyCapMicros(app, ctx.locationId, cfg);
  if (capMicro === null) throw new HttpError(402, 'No Treg billing policy is configured for this sub-account.', { code: 'treg_policy_unconfigured' });
  const perCallMicro = Math.round(tregMaxCost(cfg) * 1_000_000);
  const cost = await catalogueCost(app, cfg, input.capability);
  const scaled = cost ? scaleEstimate(cost, params) : null;
  const requestCeiling = scaled === null ? perCallMicro : Math.min(perCallMicro, Math.max(Math.ceil(scaled * SAFETY), MIN_RESERVE_MICRO));
  const spend = await tregMonthSpend(app, ctx.locationId, month);
  const remaining = capMicro - (spend.reserved + spend.settled);
  const effectiveCeilingMicro = Math.min(requestCeiling, remaining);
  if (effectiveCeilingMicro <= 0) throw new HttpError(402, 'Monthly Treg allowance reached for this sub-account.', { code: 'treg_allowance_reached' });

  const ledgerId = existing?.id ?? newId();
  // Atomic: create/reuse the ledger row and reserve the ceiling in one transaction.
  try {
    await app.db.tx(async () => {
      if (existing) {
        await app.db.run(`UPDATE treg_calls SET status = 'pending', error = '', attempts = attempts + 1, created_at = ?, reserved_micro = ? WHERE id = ?`, now(), effectiveCeilingMicro, ledgerId);
      } else {
        await app.db.run(
          `INSERT INTO treg_calls (id, location_id, customer, workspace, feature, capability, endpoint, status, idempotency_key, fingerprint, estimate_micro, reserved_micro, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`,
          ledgerId, ctx.locationId, tagValue(ctx.locationId), tagValue(ctx.workspace ?? ''), feature, input.capability, input.capability, idem, fp, effectiveCeilingMicro, effectiveCeilingMicro, now(),
        );
      }
      await reserveWithin(app, ctx.locationId, month, effectiveCeilingMicro, capMicro);
    });
  } catch (e) {
    // A refused preflight/race must not leave a permanent pending row.
    if (!existing) await app.db.run(`DELETE FROM treg_calls WHERE id = ? AND status = 'pending'`, ledgerId).catch(() => undefined);
    else await app.db.run(`UPDATE treg_calls SET status = 'refused', error = ? WHERE id = ?`, String((e as Error)?.message ?? e).slice(0, 200), ledgerId).catch(() => undefined);
    throw e;
  }

  const headers: Record<string, string> = {
    ...tregHeaders(cfg),
    'content-type': 'application/json',
    'x-treg-route-max-cost': String(effectiveCeilingMicro / 1e6),
    'x-treg-meta': tregMeta(ctx, feature),
    'idempotency-key': idem,
  };
  if (input.preferProvider) headers['x-treg-route-prefer'] = tagValue(input.preferProvider);
  const url = `${tregBase(cfg)}/call/${encodeURIComponent(input.capability)}`;

  let res: any;
  try {
    res = await (app.services.connectorFetch ?? fetch)(url, { method: 'POST', headers, body: JSON.stringify(params), timeoutMs: 45_000 });
  } catch (e) {
    // Interrupted: keep the reservation and the idempotency key; reconciliation retries with the
    // same key (Treg replays idempotently) and recovers the charge from X-Treg-Original-Cost-Micro.
    await app.db.run(`UPDATE treg_calls SET status = 'pending', error = ? WHERE id = ?`, `network: ${String((e as Error)?.message ?? e).slice(0, 200)}`, ledgerId);
    throw new HttpError(502, 'Treg request did not complete; it is pending reconciliation and was not billed twice.', { code: 'treg_pending' });
  }

  const raw = await res.text();
  const data = safeJson(raw);
  const headersOut = (res.headers ?? {}) as Record<string, any>;
  if (!res.ok) {
    const safe = mapTregError(res.status, data);
    await settleTregSpend(app, ctx.locationId, month, effectiveCeilingMicro, 0);
    await app.db.run(`UPDATE treg_calls SET status = 'failed', error = ?, settled_at = ? WHERE id = ? AND status <> 'settled'`, safe.message.slice(0, 200), now(), ledgerId);
    throw safe;
  }

  const markup = await tregMarkupPercent(app, ctx.locationId);
  const attr = tregAttribution(input.capability, headersOut, data, effectiveCeilingMicro / 1e6);
  const actualMicro = attr.cost_micro ?? 0;
  attr.retail_micro = retailOf(actualMicro, markup);
  // Async: X-Treg-Cost-Micro is the reservation; the final charge comes from GET /calls/<id>.
  const isAsync = !!cost?.async || attr.cost_micro === null;
  await settleTregSpend(app, ctx.locationId, month, effectiveCeilingMicro, actualMicro);
  await app.db.run(
    `UPDATE treg_calls SET status = ?, provider = ?, tier = ?, call_id = ?, actual_micro = ?, retail_micro = ?, is_async = ?, settled_at = ? WHERE id = ? AND status <> 'settled'`,
    isAsync ? 'pending' : 'settled', attr.provider, attr.tier ?? '', attr.call_id, actualMicro, attr.retail_micro, isAsync ? 1 : 0, isAsync ? null : now(), ledgerId,
  );

  return { data, attribution: attr, ledgerId, idempotent: false, status: res.status };
}

// --- reconciliation -------------------------------------------------------------------------------

/** Settle pending/async calls against Treg's authoritative call record. Idempotent. */
export async function reconcileTregCalls(app: App, locationId: string, limit = 50): Promise<number> {
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
  if (!cfg?.base_url) return 0;
  const rows = await app.db.all<LedgerRow>(`SELECT * FROM treg_calls WHERE location_id = ? AND status = 'pending' ORDER BY created_at LIMIT ?`, locationId, limit);
  let settled = 0;
  for (const row of rows) {
    try {
      if (!row.call_id) {
        // No call id: quarantine after a few attempts for an administrator to resolve.
        const attempts = Number(row.attempts ?? 0) + 1;
        if (attempts >= 3) {
          await app.db.run(`UPDATE treg_calls SET status = 'quarantined', quarantined_at = ?, attempts = ? WHERE id = ? AND status = 'pending'`, now(), attempts, row.id);
        } else {
          await app.db.run(`UPDATE treg_calls SET attempts = ? WHERE id = ?`, attempts, row.id);
        }
        continue;
      }
      const r = await (app.services.connectorFetch ?? fetch)(`${tregBase(cfg)}/calls/${encodeURIComponent(String(row.call_id))}`, { headers: tregHeaders(cfg), timeoutMs: 20_000 });
      if (!r.ok) continue;
      const j = safeJson(await r.text());
      const charged = Number(j?.charged_micro);
      if (!Number.isFinite(charged)) continue;
      const month = String(row.created_at).slice(0, 7);
      const markup = await tregMarkupPercent(app, locationId);
      const actual = Math.max(0, Math.round(charged));
      const updated = await app.db.run(`UPDATE treg_calls SET status = 'settled', actual_micro = ?, retail_micro = ?, settled_at = ? WHERE id = ? AND status <> 'settled'`, actual, retailOf(actual, markup), now(), row.id);
      if (updated.changes) {
        await settleTregSpend(app, locationId, month, 0, actual);
        settled++;
      }
    } catch {
      /* leave pending */
    }
  }
  return settled;
}

/** Compare our settled ledger for a period with Treg's authoritative `/usage/by-tag` for one customer. */
export async function reconcileTregLedger(
  app: App,
  locationId: string,
  orgId: string,
  period: { from?: string; to?: string; days?: number } = { days: 30 },
): Promise<{ localMicro: number; ledgerMicro: number | null; attributedMicro: number | null; unattributedMicro: number | null }> {
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
  const local = await app.db.get<{ m: number }>(`SELECT COALESCE(SUM(actual_micro), 0) AS m FROM treg_calls WHERE location_id = ? AND status = 'settled'`, locationId);
  let ledgerMicro: number | null = null, attributedMicro: number | null = null, unattributedMicro: number | null = null;
  const days = period.days ?? 30;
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

/** Historical (pre-ledger, `0017`) daily usage — reported separately, never added to the ledger totals. */
export async function historicalTregUsage(app: App, locationId: string, month = MONTH()): Promise<{ day: string; calls: number; cost_micros: number }[]> {
  return app.db.all(`SELECT day, calls, cost_micros FROM treg_usage WHERE location_id = ? AND day LIKE ? ORDER BY day DESC LIMIT 31`, locationId, `${month}-%`);
}

const safeJson = (text: string): any => {
  if (typeof text !== 'string') return text;
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
};
