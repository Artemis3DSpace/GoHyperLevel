import { createHash } from 'node:crypto';
import type { App, Module } from '../core/app.js';
import { HttpError, bad, type Ctx } from '../core/http.js';
import { grants } from '../core/permissions.js';
import { now } from '../core/util.js';
import { connectorFetch, type ConnectorConfig } from '../services/connectors.js';
import { callRoute } from '../services/route-call.js';
import { recordTregUsage, tregBase, tregHeaders } from './connector-treg.js';

/**
 * Artemis Fusion GTM workspace: provider catalogue, company/person discovery, enrichment and
 * saving enriched records into the existing GoHyperLevel CRM and lists.
 *
 * Product-specific layer only. Treg remains the provider gateway (real provider calls through
 * POST /call/<endpoint-id> with Treg's X-Treg-* attribution headers). CRM writes go through the
 * existing REST contracts via callRoute (async, location-scoped), so the same product code can
 * bind to the shared-core PostgreSQL contracts when they are adopted.
 *
 * Paid provider execution stays off unless ALLOW_PAID_PROVIDER_CALLS=true is set explicitly.
 * Each call carries X-Treg-Route-Max-Cost (connector max_cost_usd, default 0.50 USD).
 */

type Kind = 'companies' | 'people';
type Capability = 'companies.search' | 'companies.enrich' | 'people.search' | 'people.enrich';
type Json = Record<string, any>;

const CAPABILITIES: Capability[] = ['companies.search', 'companies.enrich', 'people.search', 'people.enrich'];
const PROVIDER_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

const isObject = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v);
const clean = (v: unknown, max = 500): string =>
  v === null || v === undefined || typeof v === 'object' ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max);
const firstValue = (obj: unknown, paths: string[]): unknown => {
  if (!isObject(obj)) return undefined;
  for (const path of paths) {
    let cur: unknown = obj;
    for (const part of path.split('.')) {
      if (!isObject(cur)) {
        cur = undefined;
        break;
      }
      cur = cur[part];
    }
    if (cur !== undefined && cur !== null && cur !== '') return cur;
  }
  return undefined;
};
const textOf = (obj: unknown, paths: string[], max = 1000): string => {
  const v = firstValue(obj, paths);
  if (Array.isArray(v)) return v.map((x) => clean(x, 200)).filter(Boolean).join(', ').slice(0, max);
  return clean(v, max);
};
const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => clean(x, 120)).filter(Boolean) : []);
const hashKey = (kind: Kind, provider: string, parts: unknown[]): string =>
  createHash('sha256').update(`${kind}:${provider}:${parts.map((p) => clean(p, 300)).join('|')}`).digest('hex').slice(0, 16);

function domainFromUrl(v: unknown): string {
  const s = clean(v, 500);
  if (!s) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
    return u.hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

function cleanDomain(v: unknown): string {
  const s = clean(v, 300).toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split(/[/?#]/)[0].replace(/^www\./, '');
  if (!s) return '';
  if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(s)) return '';
  return s;
}

function looksLikeDomain(s: string): boolean {
  return /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(s.trim());
}

function cleanUrl(v: unknown): string {
  const s = clean(v, 1000);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/.*)?$/i.test(s)) return `https://${s}`;
  return s;
}

function isValidHttpUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function providerPreference(v: unknown): string {
  const s = clean(v, 80).toLowerCase();
  if (!s) return '';
  if (!PROVIDER_RE.test(s)) throw bad('Invalid provider preference.');
  return s;
}

/** Provider execution is explicitly opt-in (Artemis Fusion default: false). */
export function providerExecutionEnabled(): boolean {
  return /^(1|true|yes)$/i.test(String(process.env.ALLOW_PAID_PROVIDER_CALLS ?? '').trim());
}

function maxCostUsd(cfg: ConnectorConfig | null): number {
  const raw = cfg?.max_cost_usd || process.env.TREG_ROUTE_MAX_COST_USD || '0.50';
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0.5;
  return Math.min(n, 100);
}

function executionState(cfg: ConnectorConfig | null) {
  const enabled = providerExecutionEnabled();
  return {
    enabled,
    max_cost_usd: maxCostUsd(cfg),
    reason: enabled ? '' : 'Provider execution is disabled. Set ALLOW_PAID_PROVIDER_CALLS=true after approving provider spend.',
  };
}

function requireContactsArea(ctx: Ctx): void {
  if (ctx.user && ctx.user.role !== 'admin' && Array.isArray(ctx.user.permissions) && !grants(ctx.user.permissions, 'contacts')) {
    throw new HttpError(403, 'No access to contacts and prospecting.');
  }
}

async function cfgOrThrow(app: App, locationId: string): Promise<ConnectorConfig> {
  const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
  if (!cfg?.base_url) throw bad('Treg is not configured (Apps → Direct connections → Treg).');
  return cfg;
}

function headerValue(headers: Record<string, any> | undefined, name: string): string {
  if (!headers) return '';
  const v = headers[name.toLowerCase()] ?? headers[name];
  if (Array.isArray(v)) return clean(v[0], 300);
  return clean(v, 300);
}

function errorDetail(data: any, raw: string): string {
  const detail = data?.detail ?? data?.error?.message ?? data?.error ?? data?.message ?? raw;
  if (typeof detail === 'string') return clean(detail, 300);
  if (detail !== undefined && detail !== null) {
    try {
      return clean(JSON.stringify(detail), 300);
    } catch {
      /* ignore */
    }
  }
  return '';
}

async function tregRequest(
  app: App,
  cfg: ConnectorConfig,
  path: string,
  opts: { method?: 'GET' | 'POST'; body?: unknown; headers?: Record<string, string>; timeoutMs?: number; maxBytes?: number } = {},
): Promise<{ data: any; headers: Record<string, any>; status: number }> {
  if (!tregBase(cfg)) throw bad('Treg is not configured (Apps → Direct connections → Treg).');
  const url = `${tregBase(cfg)}${path.startsWith('/') ? path : `/${path}`}`;
  let res;
  try {
    res = await connectorFetch(app)(url, {
      method: opts.method ?? 'GET',
      headers: {
        ...tregHeaders(cfg),
        ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(opts.headers ?? {}),
      },
      ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
      timeoutMs: opts.timeoutMs ?? 20_000,
      maxBytes: opts.maxBytes ?? 4 * 1024 * 1024,
    });
  } catch (e) {
    throw new HttpError(502, `Treg request failed: ${clean((e as Error)?.message ?? e, 240)}`);
  }
  const raw = await res.text();
  let data: any = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const detail = errorDetail(data, raw);
    const suffix = detail ? ` – ${detail}` : '';
    if (res.status === 401 || res.status === 403) throw new HttpError(502, `Treg: access denied (${res.status})${suffix}`);
    if (res.status === 402) throw new HttpError(402, `Treg: spend ceiling refused the provider call (402)${suffix}`);
    if (res.status === 404) throw new HttpError(502, `Treg: endpoint or method not available (404)${suffix}`);
    if (res.status === 429) throw new HttpError(429, `Treg: too many requests – try again later${suffix}`);
    throw new HttpError(502, `Treg answered ${res.status}${suffix}`);
  }
  return { data, headers: (res.headers ?? {}) as Record<string, any>, status: res.status };
}

function capabilityOfEndpoint(id: string): Capability | '' {
  const hit = CAPABILITIES.find((c) => id === `treg.${c}` || id.endsWith(`.${c}`));
  return hit ?? '';
}

function attributionFrom(
  endpointId: string,
  res: { data: any; headers: Record<string, any> },
  requestBody: unknown,
  maxCost: number,
): Json {
  const data = res.data;
  const meta = isObject(data?._treg) ? data._treg : {};
  const servedBy = clean(meta.served_by, 160) || headerValue(res.headers, 'x-treg-served-by') || endpointId;
  const provider = clean(meta.provider, 80) || servedBy.split('.')[0] || '';
  const costRaw = meta.charged_micro ?? headerValue(res.headers, 'x-treg-cost-micro');
  const costNum = costRaw === '' || costRaw === null || costRaw === undefined ? NaN : Number(costRaw);
  const costMicro = Number.isFinite(costNum) ? Math.max(0, Math.round(costNum)) : null;
  const tried = Array.isArray(meta.tried)
    ? meta.tried.slice(0, 8).map((t: any) => ({
        endpoint_id: clean(t?.endpoint_id, 160),
        provider: clean(t?.provider, 80),
        outcome: clean(t?.outcome, 40),
        charged_micro: Number.isFinite(Number(t?.charged_micro)) ? Number(t.charged_micro) : null,
      }))
    : undefined;
  return {
    endpoint_id: endpointId,
    capability: capabilityOfEndpoint(endpointId),
    served_by: servedBy,
    provider,
    call_id: headerValue(res.headers, 'x-treg-call-id') || clean(meta.call_id, 120) || null,
    cost_micro: costMicro,
    cost_usd: costMicro === null ? null : Number((costMicro / 1_000_000).toFixed(6)),
    outcome: clean(meta.outcome, 40) || null,
    tier: clean(meta.tier, 40) || null,
    served_via: headerValue(res.headers, 'x-treg-served-via') || null,
    executed_at: now(),
    max_cost_usd: maxCost,
    advice: clean(meta.advice, 500) || null,
    ...(tried?.length ? { tried } : {}),
    request: requestBody,
  };
}

function normalizePerson(rawRow: unknown, index: number, provider: string): Json {
  const raw = isObject(rawRow) ? rawRow : {};
  let name = textOf(raw, ['name', 'full_name', 'display_name'], 200);
  let first = textOf(raw, ['first_name', 'firstName', 'given_name'], 120);
  let last = textOf(raw, ['last_name', 'last_name_obfuscated', 'lastName', 'family_name', 'surname'], 120);
  if (!name) name = [first, last].filter(Boolean).join(' ');
  if ((!first || !last) && name) {
    const parts = name.split(/\s+/);
    if (!first) first = parts.shift() ?? '';
    if (!last) last = parts.join(' ');
  }
  const linkedin = textOf(raw, ['linkedin_url', 'linkedin', 'person_linkedin_url'], 500);
  const profile = textOf(raw, ['profile_url', 'url', 'person_url', 'social_url'], 500) || linkedin;
  const email = textOf(raw, ['email', 'work_email', 'email_address', 'contact_email'], 300);
  const companyDomain =
    cleanDomain(firstValue(raw, ['company_domain', 'organization_domain', 'organization.primary_domain', 'organization.domain', 'org_domain'])) ||
    domainFromUrl(firstValue(raw, ['organization.website_url', 'organization.website', 'company_website', 'website']));
  const sourceId = textOf(raw, ['id', 'person_id', 'profile_id', 'linkedin_uid'], 160);
  return {
    key: hashKey('people', provider, [sourceId || linkedin || email || name || `row-${index}`, companyDomain]),
    source_id: sourceId || null,
    name,
    first_name: first,
    last_name: last,
    title: textOf(raw, ['title', 'headline', 'job_title', 'position', 'current_title'], 240),
    company: textOf(raw, ['company', 'company_name', 'organization_name', 'organization.name', 'employer', 'current_company'], 240),
    company_domain: companyDomain,
    location: textOf(raw, ['location', 'city', 'region', 'state', 'country'], 240),
    country: textOf(raw, ['country', 'country_code', 'organization.country'], 100),
    profile_url: profile,
    linkedin_url: linkedin || (/linkedin\.com/i.test(profile) ? profile : ''),
    email,
    email_status: textOf(raw, ['email_status', 'email_verification', 'verification_status'], 80),
    phone: textOf(raw, ['phone', 'mobile_phone', 'phone_number', 'work_phone', 'direct_phone'], 100),
    summary: textOf(raw, ['summary', 'headline', 'bio', 'about', 'description', 'snippet'], 1200),
  };
}

function normalizeCompany(rawRow: unknown, index: number, provider: string): Json {
  const raw = isObject(rawRow) ? rawRow : {};
  let name = textOf(raw, ['name', 'company_name', 'organization_name', 'organization.name', 'legal_name'], 240);
  let domain =
    cleanDomain(firstValue(raw, ['domain', 'primary_domain', 'company_domain', 'root_domain', 'organization.primary_domain', 'organization.domain'])) ||
    domainFromUrl(firstValue(raw, ['website_url', 'website', 'url', 'homepage_url', 'organization.website_url']));
  if (!domain) {
    const email = textOf(raw, ['email', 'work_email'], 300);
    if (email.includes('@')) domain = cleanDomain(email.split('@')[1]);
  }
  const website = textOf(raw, ['website', 'website_url', 'homepage_url', 'url', 'organization.website_url'], 500) || (domain ? `https://${domain}` : '');
  if (!name && domain) name = domain.replace(/\.[a-z]{2,}$/i, '').replace(/[.-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const sizeRaw = firstValue(raw, ['employees', 'estimated_num_employees', 'employee_count', 'number_of_employees', 'staff_count', 'employee_range', 'size', 'company_size']);
  const size = Array.isArray(sizeRaw) ? sizeRaw.map((x) => clean(x, 80)).filter(Boolean).join(', ') : clean(sizeRaw, 80);
  const address = textOf(raw, ['address', 'street_address', 'raw_address', 'line1'], 300);
  const city = textOf(raw, ['city', 'locality', 'location.city'], 160);
  const country = textOf(raw, ['country', 'country_code', 'location.country', 'country_name'], 160);
  const location = textOf(raw, ['location', 'hq_location', 'headquarters', 'place'], 240) || [address, city, country].filter(Boolean).join(', ').replace(/^, /, '');
  const sourceId = textOf(raw, ['id', 'company_id', 'organization_id', 'linkedin_uid'], 160);
  const linkedin = textOf(raw, ['linkedin_url', 'linkedin', 'organization.linkedin_url'], 500);
  return {
    key: hashKey('companies', provider, [sourceId || domain || name || `row-${index}`]),
    source_id: sourceId || null,
    name,
    domain,
    website,
    industry: textOf(raw, ['industry', 'industries', 'sector', 'category', 'organization.industry'], 200),
    size,
    location,
    city,
    country,
    address,
    description: textOf(raw, ['description', 'short_description', 'about', 'overview', 'seo_description', 'tagline'], 2000),
    linkedin_url: linkedin,
    phone: textOf(raw, ['phone', 'primary_phone.number', 'primary_phone', 'sanitized_phone', 'contact_phone', 'phone_number'], 100),
    revenue: textOf(raw, ['revenue', 'annual_revenue', 'estimated_annual_revenue', 'revenue_range'], 100),
    founded: textOf(raw, ['founded', 'founded_year', 'founding_year', 'year_founded'], 40),
    funding_total: textOf(raw, ['funding_total', 'total_funding', 'total_funding_raised'], 80),
    company_type: textOf(raw, ['company_type', 'type', 'ownership_type'], 80),
    naics: textOf(raw, ['naics', 'naics_code'], 80),
  };
}

function outputOf(data: any): any {
  return isObject(data?.output) ? data.output : data;
}

function extractSearchRows(kind: Kind, data: any): unknown[] {
  const out = outputOf(data);
  const keys = kind === 'people'
    ? ['people', 'results', 'items', 'contacts', 'persons', 'data', 'records']
    : ['companies', 'organizations', 'accounts', 'results', 'items', 'data', 'records'];
  for (const src of [out, data]) {
    if (!isObject(src)) continue;
    for (const k of keys) if (Array.isArray(src[k])) return src[k];
  }
  return [];
}

function extractCatalogRows(data: any): Json[] {
  if (Array.isArray(data)) return data.filter(isObject);
  if (!isObject(data)) return [];
  for (const k of ['results', 'rows', 'items', 'tools', 'endpoints', 'data']) {
    if (Array.isArray(data[k])) return data[k].filter(isObject);
  }
  return [];
}

function shapeProviderRow(row: Json): Json {
  const cost = row.cost ?? row.cost_view ?? row.price ?? null;
  return {
    id: clean(row.id ?? row.endpoint_id, 200),
    provider: clean(row.provider ?? row.service ?? (String(row.id ?? '').split('.')[0]), 100),
    name: clean(row.name ?? row.title ?? row.id, 240),
    summary: clean(row.summary ?? row.description ?? '', 500),
    capability: clean(row.capability ?? '', 100),
    platform: clean(row.platform ?? row.provider ?? '', 100),
    kind: clean(row.kind ?? 'endpoint', 40),
    verified: row.verified === null || row.verified === undefined ? null : !!row.verified,
    cost,
  };
}

function searchEndpoint(kind: Kind): string {
  return kind === 'companies' ? 'treg.companies.search' : 'treg.people.search';
}

function enrichEndpoint(kind: Kind): string {
  return kind === 'companies' ? 'treg.companies.enrich' : 'treg.people.enrich';
}

function normalizeKind(v: unknown): Kind {
  const s = clean(v, 30).toLowerCase();
  if (s === 'company' || s === 'companies') return 'companies';
  if (s === 'person' || s === 'people' || s === 'contact' || s === 'contacts') return 'people';
  throw bad('Kind must be companies or people.');
}

function buildSearchBody(kind: Kind, b: Json): Json {
  const rawLimit = Number(b.limit ?? 10);
  const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 10, 1), kind === 'companies' ? 25 : 50);
  if (kind === 'companies') {
    const domain = cleanDomain(b.domain) || (looksLikeDomain(clean(b.query, 300)) ? cleanDomain(b.query) : '');
    const qText = clean(b.query, 300);
    const industry = clean(b.industry, 120);
    if (!domain && !qText && !industry) throw bad('Enter a company name, keyword, domain or industry.');
    const body: Json = { limit };
    if (domain) body.domain = domain;
    else {
      if (qText) body.q = qText;
      if (industry) body.industry = industry;
    }
    const country = clean(b.country, 60);
    if (country) body.country = country;
    return body;
  }
  const body: Json = { limit };
  const qText = clean(b.query ?? b.q, 500);
  const fullName = clean(b.full_name, 160);
  const title = clean(b.title, 160);
  const domain = cleanDomain(b.company_domain ?? b.domain);
  const location = clean(b.location, 160);
  const country = clean(b.country, 60);
  if (qText) body.q = qText;
  else if (fullName && !title && !domain) body.full_name = fullName;
  if (title) body.title = title;
  if (domain) body.company_domain = domain;
  if (location) body.location = location;
  if (country) body.country = country;
  const keywords = Array.isArray(b.keywords) ? listOf(b.keywords) : clean(b.keywords, 300).split(',').map((s) => s.trim()).filter(Boolean);
  if (keywords.length) body.keywords = keywords.slice(0, 10);
  if (!qText && !fullName && !title && !domain && !location) throw bad('Enter a name, title, company domain or keyword to search for people.');
  if (!qText && fullName && (title || domain)) body.full_name = fullName;
  return body;
}

function buildEnrichBody(kind: Kind, record: Json): Json {
  if (kind === 'companies') {
    const domain = cleanDomain(record.domain) || domainFromUrl(record.website);
    if (domain) return { domain };
    const website = cleanUrl(record.website);
    if (website && isValidHttpUrl(website)) return { website };
    const name = clean(record.name, 240);
    if (name) return { name };
    const linkedin = cleanUrl(record.linkedin_url);
    if (linkedin && isValidHttpUrl(linkedin)) return { linkedin_url: linkedin };
    const email = clean(record.email, 300);
    if (email.includes('@')) return { email };
    throw bad('Enter a company domain, website, name, LinkedIn URL or work email to enrich.');
  }
  const email = clean(record.email, 300);
  if (email.includes('@')) return { email };
  const linkedin = cleanUrl(record.linkedin_url || record.profile_url);
  if (linkedin && /linkedin\.com/i.test(linkedin) && isValidHttpUrl(linkedin)) return { linkedin_url: linkedin };
  if (linkedin && isValidHttpUrl(linkedin) && clean(record.linkedin_url, 200)) return { linkedin_url: linkedin };
  const domain = cleanDomain(record.company_domain ?? record.domain) || domainFromUrl(record.company_website ?? record.website);
  const fullName = clean(record.full_name ?? record.name, 160);
  const first = clean(record.first_name, 120);
  const last = clean(record.last_name, 120);
  if (first && last && domain) return { first_name: first, last_name: last, domain };
  if (fullName && domain) return { full_name: fullName, domain };
  throw bad('Enter an email, LinkedIn URL or full name with a company domain to enrich.');
}

function normalizeSearchResponse(kind: Kind, data: any, attribution: Json): Json[] {
  const provider = clean(attribution.provider, 80) || 'treg';
  const rows = extractSearchRows(kind, data);
  return rows.map((row, i) => (kind === 'people' ? normalizePerson(row, i, provider) : normalizeCompany(row, i, provider)));
}

function unwrapEnrichEntity(kind: Kind, data: any): Json {
  const out = outputOf(data);
  const rawBody = isObject(data?.raw) ? data.raw : null;
  let rawEnt: unknown = null;
  if (rawBody) {
    if (kind === 'people') rawEnt = isObject(rawBody.person) ? rawBody.person : Array.isArray(rawBody.people) ? rawBody.people[0] : rawBody;
    else rawEnt = isObject(rawBody.organization) ? rawBody.organization : isObject(rawBody.company) ? rawBody.company : Array.isArray(rawBody.organizations) ? rawBody.organizations[0] : rawBody;
  }
  let outEnt: unknown;
  if (kind === 'people') outEnt = Array.isArray(out?.people) ? out.people[0] : isObject(out?.person) ? out.person : out;
  else outEnt = Array.isArray(out?.companies) ? out.companies[0] : isObject(out?.organization) ? out.organization : isObject(out?.company) ? out.company : out;
  const merged: Json = { ...(isObject(rawEnt) ? rawEnt : {}), ...(isObject(outEnt) ? outEnt : {}) };
  const rawSummary = rawEnt && typeof rawEnt === 'object' ? rawEnt : undefined;
  return { row: merged, raw: rawSummary };
}

function normalizeEnrichResponse(kind: Kind, data: any, attribution: Json): Json {
  const provider = clean(attribution.provider, 80) || 'treg';
  const { row, raw } = unwrapEnrichEntity(kind, data);
  const normalized = kind === 'people' ? normalizePerson(row, 0, provider) : normalizeCompany(row, 0, provider);
  return { ...normalized, raw: raw ?? undefined };
}

function safeAttribution(raw: unknown): Json {
  const a = isObject(raw) ? raw : {};
  const numOrNull = (v: unknown) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  return {
    endpoint_id: clean(a.endpoint_id, 160),
    capability: clean(a.capability, 80),
    served_by: clean(a.served_by, 160),
    provider: clean(a.provider, 80),
    call_id: clean(a.call_id, 120) || null,
    cost_micro: numOrNull(a.cost_micro),
    cost_usd: numOrNull(a.cost_usd),
    outcome: clean(a.outcome, 40) || null,
    served_via: clean(a.served_via, 80) || null,
    executed_at: clean(a.executed_at, 60) || null,
    max_cost_usd: numOrNull(a.max_cost_usd),
  };
}

function crmSource(attr: Json): string {
  const provider = clean(attr.provider, 40);
  const endpoint = clean(attr.endpoint_id, 80);
  const s = provider || endpoint ? `Treg${provider ? ` · ${provider}` : ''}${endpoint ? ` (${endpoint})` : ''}` : 'Treg';
  return s.slice(0, 80);
}

function attributionNote(kind: Kind, record: Json, attr: Json): string {
  if (!attr.endpoint_id && !attr.provider && !attr.call_id) return '';
  const kindLabel = kind === 'companies' ? 'company' : 'person';
  const label = clean(kind === 'companies' ? record.name || record.domain : record.name || record.email, 160) || 'record';
  const lines = [
    `Enriched via Treg (${kindLabel}: ${label}).`,
    `Provider: ${clean(attr.provider, 80) || 'unknown'}`,
    `Served by: ${clean(attr.served_by || attr.endpoint_id, 160) || 'unknown'}`,
    `Endpoint: ${clean(attr.endpoint_id, 160) || 'unknown'}`,
    `Call ID: ${clean(attr.call_id, 120) || 'not returned'}`,
    `Cost: ${attr.cost_usd !== null && attr.cost_usd !== undefined ? `$${Number(attr.cost_usd).toFixed(6)} (${attr.cost_micro ?? 0} micro-USD)` : 'not metered'}`,
    `Max cost: ${attr.max_cost_usd !== null && attr.max_cost_usd !== undefined ? `$${Number(attr.max_cost_usd).toFixed(2)}` : 'not recorded'}`,
    `Executed: ${clean(attr.executed_at, 60) || now()}`,
  ];
  return lines.join('\n').slice(0, 4000);
}

function companyCrmInput(record: Json, attr: Json): Json {
  const input: Json = {};
  const name = clean(record.name, 200);
  const domain = cleanDomain(record.domain) || domainFromUrl(record.website);
  const website = cleanUrl(record.website);
  if (name) input.name = name;
  if (domain) input.domain = domain;
  if (website) input.website = website;
  for (const k of ['industry', 'phone', 'address', 'postal_code', 'city', 'country', 'description'] as const) {
    const v = clean(record[k], k === 'description' ? 20000 : 500);
    if (v) input[k] = v;
  }
  const rawSize = clean(record.size, 80);
  if (/^(1-10|11-50|51-200|201-500|501-1000|1000\+)$/.test(rawSize)) input.size = rawSize;
  else {
    const digits = rawSize.replace(/[^0-9]/g, '');
    if (digits) input.size = digits.slice(0, 12);
  }
  if (!input.name && !input.domain && !input.website) throw bad('The company needs a name or domain before it can be saved to CRM.');
  input.source = crmSource(attr);
  return input;
}

function personCrmInput(record: Json, attr: Json): Json {
  const input: Json = {};
  let first = clean(record.first_name, 120);
  let last = clean(record.last_name, 120);
  const fullName = clean(record.name, 200);
  if ((!first || !last) && fullName) {
    const parts = fullName.split(/\s+/);
    if (!first) first = parts.shift() ?? '';
    if (!last) last = parts.join(' ');
  }
  if (first) input.first_name = first;
  if (last) input.last_name = last;
  for (const k of ['email', 'phone', 'company', 'address', 'city', 'postal_code', 'country', 'website'] as const) {
    const v = clean(record[k], k === 'website' ? 500 : 300);
    if (v) input[k] = v;
  }
  if (!record.website && record.company_domain) input.website = `https://${clean(record.company_domain, 300)}`;
  if (!input.first_name && !input.last_name && !input.email && !input.phone) throw bad('The person needs a name, email or phone before it can be saved to CRM.');
  input.source = crmSource(attr);
  return input;
}

async function addContactToSmartList(app: App, ctx: Ctx, listId: string, contactId: string): Promise<Json> {
  const lid = clean(listId, 80);
  if (!lid) throw bad('List missing.');
  let list: Json;
  try {
    list = await callRoute(app, ctx, 'GET', `/api/smart-lists/${encodeURIComponent(lid)}`, {}, { quiet: true });
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) throw new HttpError(404, 'List not found in this sub-account.');
    throw e;
  }
  if (!list?.can_edit) throw new HttpError(403, 'This list cannot be changed by your login. Choose a list you can edit or create your own.');
  const filter = isObject(list.filter) ? { ...list.filter } : {};
  const tagFilter = Array.isArray(filter.tags) ? filter.tags.map((t: unknown) => clean(t, 80)).filter(Boolean) : [];
  const simpleTagList = tagFilter.length > 0 && !clean(filter.q, 200) && !(Array.isArray(filter.anyTags) && filter.anyTags.length) && !(Array.isArray(filter.excludeTags) && filter.excludeTags.length);
  if (simpleTagList) {
    await callRoute(app, ctx, 'POST', `/api/contacts/${encodeURIComponent(contactId)}/tags`, { add: tagFilter });
    return { id: list.id, name: list.name, mode: 'tag_filter', added: true };
  }
  // Existing list without a plain tag filter: keep current members by tagging them, then switch the
  // list to a membership tag so existing and newly saved contacts both stay in the list.
  const membershipTag = `List: ${clean(list.name, 70) || list.id}`.slice(0, 90);
  const existingIds = new Set<string>();
  let offset = 0;
  for (let page = 0; page < 5; page++) {
    const res = await callRoute(app, ctx, 'GET', `/api/smart-lists/${encodeURIComponent(lid)}/contacts?limit=200&offset=${offset}`, {}, { quiet: true });
    const rows = Array.isArray(res?.contacts) ? res.contacts : [];
    for (const r of rows) if (r?.id) existingIds.add(String(r.id));
    offset += rows.length;
    if (!rows.length || offset >= Math.min(Number(res?.total ?? 0), 1000)) break;
  }
  existingIds.delete(contactId);
  const ids = [...existingIds];
  for (let i = 0; i < ids.length; i += 500) {
    await callRoute(app, ctx, 'POST', '/api/contacts/bulk', { ids: ids.slice(i, i + 500), action: 'add_tag', tag: membershipTag });
  }
  await callRoute(app, ctx, 'POST', `/api/contacts/${encodeURIComponent(contactId)}/tags`, { add: [membershipTag] });
  await callRoute(app, ctx, 'PATCH', `/api/smart-lists/${encodeURIComponent(lid)}`, { filter: { tags: [membershipTag] } });
  return { id: list.id, name: list.name, mode: 'membership_tag', added: true, converted: true };
}

export const fusionGtmModule: Module = {
  name: 'fusion-gtm',
  register(app) {
    // Async, location-scoped product service surface (used by routes/tests and future shared-core adapters).
    app.services.fusionGtm = {
      status: async (locationId: string) => {
        const cfg: ConnectorConfig | null = (await app.services.connectorConfig?.(locationId, 'treg')) ?? null;
        const execution = executionState(cfg);
        if (!cfg?.base_url) {
          return {
            configured: false,
            status: 'config_required',
            detail: 'Treg is not configured (Apps → Direct connections → Treg).',
            base_url: '',
            token_configured: false,
            execution,
          };
        }
        try {
          const res = await tregRequest(app, cfg, '/meta', { timeoutMs: 10_000 });
          if (cfg.token) await tregRequest(app, cfg, '/auth/me', { timeoutMs: 10_000 });
          const label = isObject(res.data) && res.data.name ? clean(res.data.name, 80) : 'Treg';
          return {
            configured: true,
            status: 'connected',
            detail: `Connected with ${label}${cfg.token ? ' · identity verified' : ' · public catalogue only; credentials not verified'}`,
            base_url: tregBase(cfg),
            token_configured: !!cfg.token,
            execution,
          };
        } catch (e) {
          return {
            configured: true,
            status: 'degraded',
            detail: clean((e as Error)?.message ?? e, 300),
            base_url: tregBase(cfg),
            token_configured: !!cfg.token,
            execution,
          };
        }
      },
    };

    app.router.get('/api/gtm/status', 'location', async (ctx) => {
      requireContactsArea(ctx);
      return app.services.fusionGtm.status(ctx.locationId);
    });

    app.router.get('/api/gtm/providers', 'location', async (ctx) => {
      requireContactsArea(ctx);
      const cfg = await cfgOrThrow(app, ctx.locationId);
      const capability = clean(ctx.query.get('capability'), 80);
      if (capability && !(CAPABILITIES as string[]).includes(capability)) throw bad(`Unknown capability. Use one of: ${CAPABILITIES.join(', ')}.`);
      const q = clean(ctx.query.get('q'), 160) || capability || 'enrich';
      const res = await tregRequest(app, cfg, `/catalog/search?q=${encodeURIComponent(q)}&limit=100`, { timeoutMs: 15_000, maxBytes: 4 * 1024 * 1024 });
      const rows = extractCatalogRows(res.data);
      const filtered = capability ? rows.filter((r) => clean(r.capability, 100) === capability) : rows;
      return {
        capability: capability || null,
        search: q,
        routed_endpoint: capability ? `treg.${capability}` : null,
        total: filtered.length,
        providers: filtered.map(shapeProviderRow),
        source: 'treg-catalog',
      };
    });

    app.router.post('/api/gtm/search', 'location', async (ctx) => {
      requireContactsArea(ctx);
      const cfg = await cfgOrThrow(app, ctx.locationId);
      const execution = executionState(cfg);
      if (!execution.enabled) {
        throw new HttpError(503, execution.reason, { code: 'provider_execution_disabled' });
      }
      const kind = normalizeKind(ctx.body?.kind);
      const endpointId = searchEndpoint(kind);
      const requestBody = buildSearchBody(kind, isObject(ctx.body) ? ctx.body : {});
      const provider = providerPreference(ctx.body?.provider);
      const maxCost = maxCostUsd(cfg);
      const headers: Record<string, string> = {
        'X-Treg-Route-Max-Cost': String(maxCost),
        'X-Treg-Meta': `customer=${clean(ctx.locationId, 80).replace(/[^A-Za-z0-9._:-]/g, '')}, feature=gtm-${kind}-search`,
      };
      if (provider) headers['X-Treg-Route-Prefer'] = provider;
      const res = await tregRequest(app, cfg, `/call/${encodeURIComponent(endpointId)}`, {
        method: 'POST',
        body: requestBody,
        headers,
        timeoutMs: 45_000,
        maxBytes: 5 * 1024 * 1024,
      });
      const attribution = attributionFrom(endpointId, res, requestBody, maxCost);
      await recordTregUsage(app, ctx.locationId, attribution.cost_micro ?? 0);
      const results = normalizeSearchResponse(kind, res.data, attribution);
      return {
        kind,
        results,
        count: results.length,
        attribution,
        execution: { enabled: true, max_cost_usd: maxCost },
      };
    });

    app.router.post('/api/gtm/enrich', 'location', async (ctx) => {
      requireContactsArea(ctx);
      const cfg = await cfgOrThrow(app, ctx.locationId);
      const execution = executionState(cfg);
      if (!execution.enabled) {
        throw new HttpError(503, execution.reason, { code: 'provider_execution_disabled' });
      }
      const kind = normalizeKind(ctx.body?.kind);
      const record = isObject(ctx.body?.record) ? ctx.body.record : {};
      const endpointId = enrichEndpoint(kind);
      const requestBody = buildEnrichBody(kind, record);
      const provider = providerPreference(ctx.body?.provider);
      const maxCost = maxCostUsd(cfg);
      const headers: Record<string, string> = {
        'X-Treg-Route-Max-Cost': String(maxCost),
        'X-Treg-Meta': `customer=${clean(ctx.locationId, 80).replace(/[^A-Za-z0-9._:-]/g, '')}, feature=gtm-${kind}-enrich`,
      };
      if (provider) headers['X-Treg-Route-Prefer'] = provider;
      const res = await tregRequest(app, cfg, `/call/${encodeURIComponent(endpointId)}`, {
        method: 'POST',
        body: requestBody,
        headers,
        timeoutMs: 45_000,
        maxBytes: 5 * 1024 * 1024,
      });
      const attribution = attributionFrom(endpointId, res, requestBody, maxCost);
      await recordTregUsage(app, ctx.locationId, attribution.cost_micro ?? 0);
      const enriched = normalizeEnrichResponse(kind, res.data, attribution);
      return {
        kind,
        record: enriched,
        attribution,
        execution: { enabled: true, max_cost_usd: maxCost },
      };
    });

    app.router.post('/api/gtm/save', 'location', async (ctx) => {
      requireContactsArea(ctx);
      const kind = normalizeKind(ctx.body?.kind);
      const record = isObject(ctx.body?.record) ? ctx.body.record : {};
      const attr = safeAttribution(ctx.body?.attribution);
      const listId = ctx.body?.list_id ? clean(ctx.body.list_id, 80) : '';
      const note = attributionNote(kind, record, attr);
      if (kind === 'companies') {
        if (listId) throw bad('GoHyperLevel lists hold contacts. Save the company to CRM or save its people to a list.');
        const input = companyCrmInput(record, attr);
        const saved = await callRoute(app, ctx, 'POST', '/api/companies', input);
        const companyId = String(saved?.id ?? '');
        if (!companyId) throw new HttpError(502, 'Could not save company to CRM.');
        if (note) await callRoute(app, ctx, 'POST', `/api/companies/${encodeURIComponent(companyId)}/notes`, { body: note }).catch(() => undefined);
        return {
          kind,
          created: !!saved.created,
          record: saved,
          crm_url: `/app/companies/${encodeURIComponent(companyId)}`,
          attribution: { ...attr, saved_source: crmSource(attr) },
        };
      }
      const input = personCrmInput(record, attr);
      const saved = await callRoute(app, ctx, 'POST', '/api/contacts', input);
      const contactId = String(saved?.id ?? '');
      if (!contactId) throw new HttpError(502, 'Could not save person to CRM.');
      if (note) await callRoute(app, ctx, 'POST', `/api/contacts/${encodeURIComponent(contactId)}/notes`, { body: note }).catch(() => undefined);
      const list = listId ? await addContactToSmartList(app, ctx, listId, contactId) : null;
      const fresh = await callRoute(app, ctx, 'GET', `/api/contacts/${encodeURIComponent(contactId)}`, {}, { quiet: true }).catch(() => saved);
      return {
        kind,
        created: !!saved.created,
        record: fresh,
        crm_url: `/app/contacts/${encodeURIComponent(contactId)}`,
        list,
        attribution: { ...attr, saved_source: crmSource(attr) },
      };
    });
  },
};
