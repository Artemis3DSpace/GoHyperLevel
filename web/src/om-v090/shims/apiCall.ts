/**
 * Thin API bridge for the verbatim Open Mercato v0.9.0 Deals page.
 *
 * The verbatim components call Open Mercato endpoints through the verbatim apiCall().
 * This module translates those requests onto GoHyperLevel's real PostgreSQL-backed
 * /api/opportunities and /api/pipelines endpoints and reshapes the responses into the
 * Open Mercato v0.9.0 contracts. Nothing is stored outside GoHyperLevel's database.
 */

type GhlStage = { id: string; name: string; probability?: number };
type GhlPipeline = { id: string; name: string; stages: GhlStage[] };
type GhlOpportunity = {
  id: string;
  pipeline_id: string;
  stage_id: string;
  contact_id: string;
  name: string;
  value: number;
  status: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  expected_close_date: string | null;
  currency: string;
  first_name?: string | null;
  last_name?: string | null;
  contact_company?: string | null;
};

const nativeFetch: typeof fetch = window.fetch.bind(window);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

let locationPromise: Promise<string> | null = null;
async function locationId(): Promise<string> {
  try {
    const stored = localStorage.getItem('pghl.location');
    if (stored) return stored;
  } catch {
    /* storage blocked */
  }
  locationPromise ??= nativeFetch('/api/me', { credentials: 'same-origin' })
    .then((r) => r.json())
    .then((me) => String(me?.locations?.[0]?.id ?? ''))
    .catch(() => '');
  return locationPromise;
}

async function ghl<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('x-pghl', '1');
  const loc = await locationId();
  if (loc) headers.set('x-location-id', loc);
  const res = await nativeFetch(path, { credentials: 'same-origin', ...init, headers });
  if (!res.ok) throw new Error('GoHyperLevel ' + path + ' returned ' + res.status);
  return (await res.json()) as T;
}

let pipelineCache: Promise<GhlPipeline[]> | null = null;
function pipelines(): Promise<GhlPipeline[]> {
  pipelineCache ??= ghl<GhlPipeline[]>('/api/pipelines').then((rows) =>
    (Array.isArray(rows) ? rows : []).map((p) => ({ ...p, stages: Array.isArray(p.stages) ? p.stages : [] })),
  );
  return pipelineCache;
}

async function opportunities(): Promise<GhlOpportunity[]> {
  const rows = await ghl<GhlOpportunity[]>('/api/opportunities?status=all&limit=2000');
  return Array.isArray(rows) ? rows : [];
}

/** Open Mercato deal status vocabulary derived from the GoHyperLevel status + stage. */
function omStatus(o: GhlOpportunity, stageName: string | null): string {
  const s = (o.status || '').toLowerCase();
  if (s === 'won') return 'win';
  if (s === 'lost' || s === 'abandoned') return 'lost';
  if (stageName && /negotiat|proposal|offering/i.test(stageName)) return 'in_progress';
  return 'open';
}

function stageOf(p: GhlPipeline | undefined, stageId: string): { stage: GhlStage | undefined; index: number } {
  const stages = p?.stages ?? [];
  const index = stages.findIndex((s) => s.id === stageId);
  return { stage: index >= 0 ? stages[index] : undefined, index };
}

function probabilityOf(o: GhlOpportunity, stage: GhlStage | undefined, index: number, count: number): number | null {
  if (o.status === 'won') return 100;
  if (o.status === 'lost' || o.status === 'abandoned') return 0;
  if (stage && typeof stage.probability === 'number') return stage.probability;
  if (index < 0 || count <= 0) return null;
  return Math.round(((index + 1) / (count + 1)) * 100);
}

async function mapDeals() {
  const [ps, os] = await Promise.all([pipelines(), opportunities()]);
  const byId = new Map(ps.map((p) => [p.id, p]));
  return os.map((o) => {
    const p = byId.get(o.pipeline_id);
    const { stage, index } = stageOf(p, o.stage_id);
    const stageName = stage?.name ?? null;
    const person = [o.first_name, o.last_name].filter(Boolean).join(' ').trim();
    return {
      id: o.id,
      title: o.name,
      status: omStatus(o, stageName),
      pipeline_stage: stageName,
      pipeline_stage_id: o.stage_id,
      pipeline_id: o.pipeline_id,
      value_amount: typeof o.value === 'number' ? o.value : Number(o.value) || 0,
      value_currency: o.currency || null,
      probability: probabilityOf(o, stage, index, p?.stages.length ?? 0),
      expected_close_at: o.expected_close_date || null,
      updated_at: o.updated_at,
      created_at: o.created_at,
      owner_user_id: o.assigned_to || null,
      people: o.contact_id && person ? [{ id: o.contact_id, label: person }] : [],
      companies: o.contact_company ? [{ id: 'company:' + o.contact_id, label: o.contact_company }] : [],
      _ghl_status: o.status,
    };
  });
}

type Deal = Awaited<ReturnType<typeof mapDeals>>[number];

function sortValue(d: Deal, key: string): string | number | null {
  switch (key) {
    case 'title': return d.title?.toLowerCase() ?? '';
    case 'status': return d.status;
    case 'pipelineStage':
    case 'pipeline_stage': return d.pipeline_stage ?? '';
    case 'pipelineId':
    case 'pipeline_id': return d.pipeline_id;
    case 'value':
    case 'valueAmount':
    case 'value_amount': return d.value_amount;
    case 'probability': return d.probability;
    case 'expectedCloseAt':
    case 'expected_close_at': return d.expected_close_at ?? '';
    case 'updatedAt':
    case 'updated_at': return d.updated_at ?? '';
    default: return d.updated_at ?? '';
  }
}

async function listDeals(url: URL): Promise<Response> {
  let items = await mapDeals();
  const search = (url.searchParams.get('search') || '').trim().toLowerCase();
  if (search) {
    items = items.filter((d) =>
      [d.title, d.pipeline_stage ?? '', ...d.people.map((p) => p.label), ...d.companies.map((c) => c.label)]
        .join(' ')
        .toLowerCase()
        .includes(search),
    );
  }
  items = filterDeals(items, url);
  const sort = url.searchParams.get('sort');
  const order = url.searchParams.get('order') === 'desc' ? -1 : 1;
  if (sort) {
    items = [...items].sort((a, b) => {
      const av = sortValue(a, sort);
      const bv = sortValue(b, sort);
      if (av === bv) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return (av < bv ? -1 : 1) * order;
    });
  }
  const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || '20') || 20);
  const page = Math.max(1, Number(url.searchParams.get('page') || '1') || 1);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const slice = items.slice((page - 1) * pageSize, page * pageSize);
  return json({ items: slice, total, page, pageSize, totalPages });
}

function quarterStart(d: Date, offset = 0): Date {
  const q = Math.floor(d.getMonth() / 3) + offset;
  return new Date(d.getFullYear(), q * 3, 1);
}

function delta(current: number, previous: number) {
  if (previous === 0) return { value: current === 0 ? 0 : 100, direction: current > 0 ? 'up' : 'unchanged' };
  const pct = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return { value: Math.abs(pct), direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'unchanged' };
}

async function summary(): Promise<Response> {
  const deals = await mapDeals();
  const now = new Date();
  const qStart = quarterStart(now).getTime();
  const prevQStart = quarterStart(now, -1).getTime();
  const open = deals.filter((d) => d._ghl_status === 'open');
  const currencies = [...new Set(deals.map((d) => d.value_currency).filter(Boolean))] as string[];
  const base = currencies.length === 1 ? currencies[0] : currencies[0] ?? null;
  const stageMap = new Map<string, { stage: string | null; count: number; value: number }>();
  for (const d of open) {
    const key = d.pipeline_stage ?? '';
    const entry = stageMap.get(key) ?? { stage: d.pipeline_stage, count: 0, value: 0 };
    entry.count += 1;
    entry.value += d.value_amount;
    stageMap.set(key, entry);
  }
  const owners = new Map<string, number>();
  for (const d of open) if (d.owner_user_id) owners.set(d.owner_user_id, (owners.get(d.owner_user_id) ?? 0) + 1);
  const ownerList = [...owners].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
  const inQuarter = (iso: string | null | undefined, start: number, end: number) => {
    const t = iso ? Date.parse(iso) : NaN;
    return Number.isFinite(t) && t >= start && t < end;
  };
  const nextQ = quarterStart(now, 1).getTime();
  const wonNow = deals.filter((d) => d._ghl_status === 'won' && inQuarter(d.updated_at, qStart, nextQ));
  const wonPrev = deals.filter((d) => d._ghl_status === 'won' && inQuarter(d.updated_at, prevQStart, qStart));
  const lostNow = deals.filter((d) => (d._ghl_status === 'lost' || d._ghl_status === 'abandoned') && inQuarter(d.updated_at, qStart, nextQ));
  const lostPrev = deals.filter((d) => (d._ghl_status === 'lost' || d._ghl_status === 'abandoned') && inQuarter(d.updated_at, prevQStart, qStart));
  const sum = (xs: Deal[]) => xs.reduce((a, d) => a + d.value_amount, 0);
  const rate = (w: number, l: number) => (w + l === 0 ? 0 : Math.round((w / (w + l)) * 100));
  const winNow = rate(wonNow.length, lostNow.length);
  const winPrev = rate(wonPrev.length, lostPrev.length);
  const series: { period: string; rate: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1).getTime();
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime();
    const w = deals.filter((d) => d._ghl_status === 'won' && inQuarter(d.updated_at, start, end)).length;
    const l = deals.filter((d) => (d._ghl_status === 'lost' || d._ghl_status === 'abandoned') && inQuarter(d.updated_at, start, end)).length;
    series.push({ period: new Date(start).toISOString().slice(0, 7), rate: rate(w, l) });
  }
  const pipelineValue = sum(open);
  return json({
    baseCurrencyCode: base,
    convertedAll: currencies.length <= 1,
    missingRateCurrencies: [],
    pipelineValue: {
      value: pipelineValue,
      delta: delta(pipelineValue, 0),
      stages: [...stageMap.values()],
    },
    activeDeals: {
      value: open.length,
      delta: delta(open.length, 0),
      ownersCount: owners.size,
      needAttention: 0,
      owners: ownerList.slice(0, 3),
      ownersOverflow: Math.max(0, ownerList.length - 3),
    },
    wonThisQuarter: {
      value: sum(wonNow),
      delta: delta(sum(wonNow), sum(wonPrev)),
      dealsClosed: wonNow.length,
      avgDeal: wonNow.length ? Math.round(sum(wonNow) / wonNow.length) : 0,
    },
    winRate: {
      value: winNow,
      deltaPp: winNow - winPrev,
      direction: winNow > winPrev ? 'up' : winNow < winPrev ? 'down' : 'unchanged',
      previousValue: winPrev,
      series,
    },
  });
}

async function dictionary(kind: string): Promise<Response> {
  const ps = await pipelines();
  if (kind === 'pipeline-stages') {
    const seen = new Set<string>();
    const items: { value: string; label: string }[] = [];
    for (const p of ps) for (const s of p.stages) {
      if (seen.has(s.name)) continue;
      seen.add(s.name);
      items.push({ id: s.id, value: s.name, label: s.name } as { value: string; label: string });
    }
    return json({ items });
  }
  if (kind === 'currency') {
    return json({
      id: 'currency',
      entries: [
        { id: 'currency-eur', value: 'EUR', label: 'EUR' },
        { id: 'currency-usd', value: 'USD', label: 'USD' },
        { id: 'currency-gbp', value: 'GBP', label: 'GBP' },
      ],
      items: [
        { id: 'currency-eur', value: 'EUR', label: 'EUR' },
        { id: 'currency-usd', value: 'USD', label: 'USD' },
        { id: 'currency-gbp', value: 'GBP', label: 'GBP' },
      ],
    });
  }
  if (kind === 'deal-statuses') {
    return json({
      items: [
        { id: 'status-open', value: 'open', label: 'Open', color: '#6366f1' },
        { id: 'status-in-progress', value: 'in_progress', label: 'In progress', color: '#f59e0b' },
        { id: 'status-win', value: 'win', label: 'Win', color: '#22c55e' },
        { id: 'status-lost', value: 'lost', label: 'Lost', color: '#ef4444' },
      ],
    });
  }
  return json({ items: [] });
}


async function ghlRaw(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('x-pghl', '1');
  const loc = await locationId();
  if (loc) headers.set('x-location-id', loc);
  return nativeFetch(path, { credentials: 'same-origin', ...init, headers });
}

async function readBody(init: RequestInit | undefined): Promise<Record<string, any>> {
  if (!init?.body) return {};
  try {
    const text = typeof init.body === 'string' ? init.body : await new Response(init.body).text();
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function filterDeals(items: Deal[], url: URL): Deal[] {
  const personIds = url.searchParams.getAll('personId').flatMap((v) => v.split(',')).filter(Boolean);
  if (personIds.length) items = items.filter((d) => d.people.some((p) => personIds.includes(p.id)));
  const pipelineId = url.searchParams.get('pipelineId');
  if (pipelineId) items = items.filter((d) => d.pipeline_id === pipelineId);
  const stageIds = url.searchParams.getAll('pipelineStageId').flatMap((v) => v.split(',')).filter(Boolean);
  if (stageIds.length) items = items.filter((d) => stageIds.includes(d.pipeline_stage_id));
  const statuses = url.searchParams.getAll('status').flatMap((v) => v.split(',')).filter(Boolean);
  if (statuses.length) items = items.filter((d) => statuses.includes(d.status));
  const owners = url.searchParams.getAll('ownerUserId').flatMap((v) => v.split(',')).filter(Boolean);
  if (owners.length) items = items.filter((d) => d.owner_user_id && owners.includes(d.owner_user_id));
  const currency = url.searchParams.get('valueCurrency');
  if (currency) items = items.filter((d) => d.value_currency === currency);
  return items;
}

type GhlContact = {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  source?: string | null;
  assigned_to?: string | null;
  created_at?: string;
  updated_at?: string;
  tags?: string[];
  notes?: Array<{ id: string; body?: string; created_at?: string; user_name?: string | null }>;
  tasks?: Array<{ id: string; title?: string; done?: number; due_at?: string | null }>;
  activities?: Array<{ id: string; type?: string; summary?: string; created_at?: string }>;
};

type GhlCompany = {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  country?: string;
  owner_id?: string | null;
  lifecycle_stage?: string;
  description?: string;
  source?: string;
  created_at?: string;
  updated_at?: string;
  notes?: Array<{ id: string; body?: string; created_at?: string; user_name?: string | null }>;
  tasks?: Array<{ id: string; title?: string; done?: number; due_at?: string | null }>;
  contacts?: Array<{ record_id?: string; id?: string; name?: string; label?: string }>;
  deals?: Array<{ record_id?: string; id?: string; name?: string; value?: number; status?: string }>;
  timeline?: Array<{ id: string; at?: string; type?: string; summary?: string }>;
};

function personName(c: GhlContact): string {
  return [c.first_name, c.last_name].filter(Boolean).join(' ').trim() || c.email || 'Person';
}

function personListItem(c: GhlContact) {
  return {
    id: c.id,
    display_name: personName(c),
    first_name: c.first_name ?? null,
    last_name: c.last_name ?? null,
    primary_email: c.email ?? null,
    primary_phone: c.phone ?? null,
    source: c.source ?? null,
    status: null,
    lifecycle_stage: null,
    owner_user_id: c.assigned_to ?? null,
    created_at: c.created_at ?? null,
    updated_at: c.updated_at ?? null,
    company_name: c.company ?? null,
  };
}

function companyListItem(c: GhlCompany) {
  return {
    id: c.id,
    display_name: c.name,
    description: c.description || null,
    primary_email: null,
    primary_phone: c.phone || null,
    legal_name: c.name,
    brand_name: c.name,
    domain: c.domain || null,
    website_url: c.website || null,
    industry: c.industry || null,
    size_bucket: c.size || null,
    annual_revenue: null,
    status: null,
    lifecycle_stage: c.lifecycle_stage || null,
    source: c.source || null,
    owner_user_id: c.owner_id ?? null,
    created_at: c.created_at ?? null,
    updated_at: c.updated_at ?? null,
  };
}

function pageSlice<T>(items: T[], url: URL) {
  const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || '20') || 20);
  const page = Math.max(1, Number(url.searchParams.get('page') || '1') || 1);
  const total = items.length;
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

async function listPeople(url: URL): Promise<Response> {
  const data = await ghl<{ contacts?: GhlContact[] } | GhlContact[]>('/api/contacts?limit=2000');
  let rows = Array.isArray(data) ? data : Array.isArray(data.contacts) ? data.contacts : [];
  const search = (url.searchParams.get('search') || '').trim().toLowerCase();
  if (search) rows = rows.filter((c) => [personName(c), c.email ?? '', c.phone ?? '', c.company ?? ''].join(' ').toLowerCase().includes(search));
  return json(pageSlice(rows.map(personListItem), url));
}

async function listCompanies(url: URL): Promise<Response> {
  const data = await ghl<{ companies?: GhlCompany[] } | GhlCompany[]>('/api/companies?limit=2000');
  let rows = Array.isArray(data) ? data : Array.isArray(data.companies) ? data.companies : [];
  const search = (url.searchParams.get('search') || '').trim().toLowerCase();
  if (search) rows = rows.filter((c) => [c.name, c.domain ?? '', c.industry ?? '', c.city ?? ''].join(' ').toLowerCase().includes(search));
  return json(pageSlice(rows.map(companyListItem), url));
}

function noteSummaries(notes: Array<{ id: string; body?: string; created_at?: string; user_name?: string | null }> | undefined) {
  return (notes ?? []).map((n) => ({
    id: n.id,
    body: n.body ?? '',
    createdAt: n.created_at ?? null,
    authorName: n.user_name ?? null,
  }));
}

async function personDetail(id: string): Promise<Response> {
  const res = await ghlRaw('/api/contacts/' + encodeURIComponent(id));
  if (res.status === 404) return json({ error: 'Person not found' }, 404);
  if (!res.ok) return json({ error: 'Failed to load person' }, res.status);
  const c = (await res.json()) as GhlContact;
  return json({
    person: {
      id: c.id,
      displayName: personName(c),
      description: null,
      ownerUserId: c.assigned_to ?? null,
      primaryEmail: c.email ?? null,
      primaryPhone: c.phone ?? null,
      status: null,
      lifecycleStage: null,
      source: c.source ?? null,
      temperature: null,
      renewalQuarter: null,
      nextInteractionAt: null,
      nextInteractionName: null,
      organizationId: null,
      updatedAt: c.updated_at ?? null,
      updated_at: c.updated_at ?? null,
    },
    profile: {
      id: c.id,
      firstName: c.first_name ?? null,
      lastName: c.last_name ?? null,
      preferredName: null,
      jobTitle: null,
      department: null,
      seniority: null,
      timezone: null,
      linkedInUrl: null,
      twitterUrl: null,
      companyEntityId: null,
    },
    customFields: {},
    tags: (c.tags ?? []).map((t) => ({ id: t, label: t, color: null })),
    comments: noteSummaries(c.notes),
    activities: (c.activities ?? []).map((a) => ({ id: a.id, activityType: a.type ?? 'activity', subject: a.summary ?? '', occurredAt: a.created_at ?? null })),
    interactions: [],
    deals: [],
    companies: c.company ? [{ id: 'company:' + c.id, displayName: c.company, label: c.company }] : [],
    addresses: [],
    todos: (c.tasks ?? []).map((t) => ({ id: t.id, title: t.title ?? '', isDone: !!t.done, dueAt: t.due_at ?? null })),
  });
}

async function companyDetail(id: string): Promise<Response> {
  const res = await ghlRaw('/api/companies/' + encodeURIComponent(id));
  if (res.status === 404) return json({ error: 'Company not found' }, 404);
  if (!res.ok) return json({ error: 'Failed to load company' }, res.status);
  const c = (await res.json()) as GhlCompany;
  return json({
    company: {
      id: c.id,
      displayName: c.name,
      description: c.description || null,
      ownerUserId: c.owner_id ?? null,
      primaryEmail: null,
      primaryPhone: c.phone || null,
      status: null,
      lifecycleStage: c.lifecycle_stage || null,
      source: c.source || null,
      nextInteractionAt: null,
      nextInteractionName: null,
      temperature: null,
      renewalQuarter: null,
      organizationId: null,
      updatedAt: c.updated_at ?? null,
      updated_at: c.updated_at ?? null,
    },
    profile: {
      id: c.id,
      legalName: c.name,
      brandName: c.name,
      domain: c.domain || null,
      websiteUrl: c.website || null,
      industry: c.industry || null,
      sizeBucket: c.size || null,
      annualRevenue: null,
    },
    customFields: {},
    tags: [],
    comments: noteSummaries(c.notes),
    activities: (c.timeline ?? []).map((a) => ({ id: a.id, activityType: a.type ?? 'activity', subject: a.summary ?? '', occurredAt: a.at ?? null })),
    interactions: [],
    deals: (c.deals ?? []).map((d) => ({ id: d.record_id ?? d.id ?? '', title: d.name ?? '', status: d.status ?? null, valueAmount: d.value ?? null })),
    todos: (c.tasks ?? []).map((t) => ({ id: t.id, title: t.title ?? '', isDone: !!t.done, dueAt: t.due_at ?? null })),
    people: (c.contacts ?? []).map((p) => ({ id: p.record_id ?? p.id ?? '', displayName: p.name ?? p.label ?? '', label: p.name ?? p.label ?? '' })),
    addresses: [],
    counts: { comments: (c.notes ?? []).length, activities: (c.timeline ?? []).length },
  });
}

async function handle(url: URL, init: RequestInit | undefined, method: string): Promise<Response | null> {
  const path = url.pathname;
  if (path === '/api/customers/deals/summary' && method === 'GET') return summary();
  if (path === '/api/customers/deals' && method === 'GET') return listDeals(url);
  if (path === '/api/customers/pipelines' && method === 'GET') {
    const ps = await pipelines();
    return json({ items: ps.map((p) => ({ id: p.id, name: p.name, stages: p.stages })) });
  }
  const dict = path.match(/^\/api\/customers\/dictionaries\/([^/]+)$/);
  if (dict && method === 'GET') return dictionary(decodeURIComponent(dict[1]));
  if (path === '/api/auth/feature-check') {
    return json({ granted: [], userId: null, features: [] });
  }
  if (path.startsWith('/api/perspectives')) return json({ items: [] });
  if (path.startsWith('/api/entities/definitions')) return json({ items: [] });
  if (path.startsWith('/api/staff/team-members') || path === '/api/auth/users') return json({ items: [] });
  if (path === '/api/auth/profile') return json({});
  // ---- Remaining CRM pages: people, companies, pipeline, map, detail ----
  if (path === '/api/customers/pipeline-stages' && method === 'GET') {
    const ps = await pipelines();
    const wanted = url.searchParams.get('pipelineId');
    const items = ps
      .filter((p) => !wanted || p.id === wanted)
      .flatMap((p) => p.stages.map((st, i) => ({ id: st.id, label: st.name, name: st.name, order: i, pipelineId: p.id, color: null })));
    return json({ items });
  }
  if (path === '/api/customers/deals/aggregate' && method === 'GET') {
    const ps = await pipelines();
    const wanted = url.searchParams.get('pipelineId');
    const deals = filterDeals(await mapDeals(), url);
    const stages = ps.filter((p) => !wanted || p.id === wanted).flatMap((p) => p.stages);
    const perStage = stages.map((st) => {
      const rows = deals.filter((d) => d.pipeline_stage_id === st.id);
      const byCurrency = new Map<string, { currency: string; total: number; count: number }>();
      for (const d of rows) {
        const c = d.value_currency || '';
        const e = byCurrency.get(c) ?? { currency: c, total: 0, count: 0 };
        e.total += d.value_amount;
        e.count += 1;
        byCurrency.set(c, e);
      }
      return {
        stageId: st.id,
        count: rows.length,
        openCount: rows.filter((d) => d._ghl_status === 'open').length,
        totalInBaseCurrency: rows.reduce((a, d) => a + d.value_amount, 0),
        byCurrency: [...byCurrency.values()],
        convertedAll: true,
        missingRateCurrencies: [],
      };
    });
    const currencies = [...new Set(deals.map((d) => d.value_currency).filter(Boolean))];
    return json({ baseCurrencyCode: currencies[0] ?? null, perStage });
  }
  if (path === '/api/customers/deals/map' && method === 'GET') {
    const deals = filterDeals(await mapDeals(), url);
    const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || '200') || 200);
    const page = Math.max(1, Number(url.searchParams.get('page') || '1') || 1);
    const slice = deals.slice((page - 1) * pageSize, page * pageSize);
    return json({
      items: slice.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.status,
        pipelineId: d.pipeline_id,
        pipelineStageId: d.pipeline_stage_id,
        pipelineStage: d.pipeline_stage,
        valueAmount: d.value_amount,
        valueCurrency: d.value_currency,
        probability: d.probability,
        expectedCloseAt: d.expected_close_at,
        ownerUserId: d.owner_user_id,
        updatedAt: d.updated_at,
        companies: d.companies,
        people: d.people,
        location: null,
      })),
      total: deals.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(deals.length / pageSize)),
    });
  }
  if ((path === '/api/customers/deals/bulk-update-stage' || path === '/api/customers/deals/bulk-update-owner') && method !== 'GET') {
    const body = await readBody(init);
    const ids: string[] = Array.isArray(body.ids) ? body.ids.map(String) : Array.isArray(body.dealIds) ? body.dealIds.map(String) : [];
    for (const id of ids) {
      const patch: Record<string, unknown> = {};
      if (typeof body.pipelineStageId === 'string') patch.stage_id = body.pipelineStageId;
      if (typeof body.ownerUserId === 'string') patch.assigned_to = body.ownerUserId;
      if (Object.keys(patch).length) await ghl('/api/opportunities/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
    }
    pipelineCache = null;
    return json({ ok: true, progressJobId: null });
  }
  if (path === '/api/customers/deals' && method === 'POST') {
    const body = await readBody(init);
    const ps = await pipelines();
    const pipeline = ps.find((p) => p.id === body.pipelineId) ?? ps[0];
    const stage = pipeline?.stages.find((st) => st.id === body.pipelineStageId) ?? pipeline?.stages[0];
    const people = Array.isArray(body.personIds) ? body.personIds.map(String) : [];
    const payload: Record<string, unknown> = {
      name: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'New deal',
      pipeline_id: pipeline?.id,
      stage_id: stage?.id,
      value: Number(body.valueAmount) || 0,
    };
    if (people[0]) payload.contact_id = people[0];
    else payload.contact = { name: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'New deal' };
    const created = await ghl<{ id: string }>('/api/opportunities', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    return json({ id: created.id, entityId: created.id }, 201);
  }
  const dealIdMatch = path.match(/^\/api\/customers\/deals\/([^/]+)$/);
  if (dealIdMatch && dealIdMatch[1] !== 'summary' && dealIdMatch[1] !== 'map' && dealIdMatch[1] !== 'aggregate') {
    const id = decodeURIComponent(dealIdMatch[1]);
    if (method === 'DELETE') {
      const res = await ghlRaw('/api/opportunities/' + encodeURIComponent(id), { method: 'DELETE' });
      return json({ ok: res.ok }, res.status);
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readBody(init);
      const patch: Record<string, unknown> = {};
      if (typeof body.title === 'string') patch.name = body.title;
      if (body.valueAmount !== undefined) patch.value = Number(body.valueAmount) || 0;
      if (typeof body.pipelineStageId === 'string') patch.stage_id = body.pipelineStageId;
      if (typeof body.pipelineId === 'string') patch.pipeline_id = body.pipelineId;
      if (typeof body.expectedCloseAt === 'string') patch.expected_close_date = body.expectedCloseAt;
      if (typeof body.status === 'string') patch.status = body.status === 'win' ? 'won' : body.status === 'lost' ? 'lost' : 'open';
      if (Object.keys(patch).length) await ghl('/api/opportunities/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
      return json({ ok: true, id });
    }
    if (method === 'GET') {
      const deals = await mapDeals();
      const d = deals.find((x) => x.id === id);
      if (!d) return json({ error: 'Deal not found' }, 404);
      const ps = await pipelines();
      const p = ps.find((x) => x.id === d.pipeline_id);
      return json({
        deal: {
          id: d.id,
          title: d.title,
          description: null,
          status: d.status,
          pipelineStage: d.pipeline_stage,
          pipelineId: d.pipeline_id,
          pipelineStageId: d.pipeline_stage_id,
          valueAmount: String(d.value_amount),
          valueCurrency: d.value_currency,
          probability: d.probability,
          expectedCloseAt: d.expected_close_at,
          ownerUserId: d.owner_user_id,
          source: null,
          closureOutcome: d._ghl_status === 'won' ? 'won' : d._ghl_status === 'lost' || d._ghl_status === 'abandoned' ? 'lost' : null,
          lossReasonId: null,
          lossNotes: null,
          organizationId: null,
          tenantId: null,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        },
        people: d.people.map((x) => ({ id: x.id, label: x.label, subtitle: null, kind: 'person', isPrimary: true })),
        companies: d.companies.map((x) => ({ id: x.id, label: x.label, subtitle: null, kind: 'company', isPrimary: true })),
        linkedPersonIds: d.people.map((x) => x.id),
        linkedCompanyIds: d.companies.map((x) => x.id),
        counts: { people: d.people.length, companies: d.companies.length },
        customFields: {},
        viewer: null,
        pipelineStages: (p?.stages ?? []).map((st, i) => ({ id: st.id, label: st.name, order: i })),
        pipelineName: p?.name ?? null,
        stageTransitions: [],
        owner: null,
      });
    }
  }
  if (path === '/api/customers/people' || path === '/api/customers/companies') {
    const kind = path.endsWith('people') ? 'people' : 'companies';
    if (method === 'GET') return kind === 'people' ? listPeople(url) : listCompanies(url);
    if (method === 'POST') {
      const body = await readBody(init);
      if (kind === 'people') {
        const display = String(body.displayName ?? body.display_name ?? '').trim();
        const parts = display.split(/s+/).filter(Boolean);
        const created = await ghl<{ id: string }>('/api/contacts', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            first_name: String(body.firstName ?? body.first_name ?? parts[0] ?? display),
            last_name: String(body.lastName ?? body.last_name ?? parts.slice(1).join(' ')),
            email: body.primaryEmail ?? body.primary_email ?? undefined,
            phone: body.primaryPhone ?? body.primary_phone ?? undefined,
            source: body.source ?? undefined,
          }),
        });
        return json({ id: created.id, entityId: created.id }, 201);
      }
      const created = await ghl<{ id: string }>('/api/companies', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: String(body.displayName ?? body.display_name ?? body.name ?? '').trim() || 'New company',
          domain: body.domain ?? undefined,
          website: body.websiteUrl ?? body.website_url ?? undefined,
          industry: body.industry ?? undefined,
          phone: body.primaryPhone ?? body.primary_phone ?? undefined,
          description: body.description ?? undefined,
        }),
      });
      return json({ id: created.id, entityId: created.id }, 201);
    }
  }
  const personMatch = path.match(/^\/api\/customers\/people\/([^/]+)$/);
  if (personMatch) {
    const id = decodeURIComponent(personMatch[1]);
    if (method === 'GET') return personDetail(id);
    if (method === 'DELETE') {
      const res = await ghlRaw('/api/contacts/' + encodeURIComponent(id), { method: 'DELETE' });
      return json({ ok: res.ok }, res.status);
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readBody(init);
      const patch: Record<string, unknown> = {};
      if (typeof body.firstName === 'string') patch.first_name = body.firstName;
      if (typeof body.lastName === 'string') patch.last_name = body.lastName;
      if (typeof body.primaryEmail === 'string') patch.email = body.primaryEmail;
      if (typeof body.primaryPhone === 'string') patch.phone = body.primaryPhone;
      if (Object.keys(patch).length) await ghl('/api/contacts/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
      const c = await ghl<GhlContact>('/api/contacts/' + encodeURIComponent(id));
      return json({ ok: true, id, updatedAt: c.updated_at });
    }
  }
  const companyMatch = path.match(/^\/api\/customers\/companies\/([^/]+)$/);
  if (companyMatch && !['duplicates', 'settings', 'export.csv'].includes(companyMatch[1])) {
    const id = decodeURIComponent(companyMatch[1]);
    if (method === 'GET') return companyDetail(id);
    if (method === 'DELETE') {
      const res = await ghlRaw('/api/companies/' + encodeURIComponent(id), { method: 'DELETE' });
      return json({ ok: res.ok }, res.status);
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readBody(init);
      const patch: Record<string, unknown> = {};
      if (typeof body.displayName === 'string') patch.name = body.displayName;
      if (typeof body.domain === 'string') patch.domain = body.domain;
      if (typeof body.websiteUrl === 'string') patch.website = body.websiteUrl;
      if (typeof body.industry === 'string') patch.industry = body.industry;
      if (typeof body.primaryPhone === 'string') patch.phone = body.primaryPhone;
      if (typeof body.description === 'string') patch.description = body.description;
      if (Object.keys(patch).length) await ghl('/api/companies/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
      return json({ ok: true, id });
    }
  }
  if (path === '/api/customers/comments' || path.startsWith('/api/customers/comments/')) {
    if (method === 'GET') return json({ items: [], total: 0 });
    return json({ items: [], ok: true });
  }
  if (
    path.startsWith('/api/customers/activities') ||
    path.startsWith('/api/customers/interactions') ||
    path.startsWith('/api/customers/addresses') ||
    path.startsWith('/api/customers/tags') ||
    path.startsWith('/api/customers/labels') ||
    path.startsWith('/api/customers/todos') ||
    path.startsWith('/api/customers/settings/') ||
    path.startsWith('/api/customers/dictionaries/') ||
    /^\/api\/customers\/(people|companies)\/[^/]+\//.test(path)
  ) {
    if (method === 'GET') return json({ items: [], total: 0, counts: {}, comments: [], activities: [], interactions: [], addresses: [], tags: [] });
    return json({ ok: true, items: [] });
  }
  if (path.startsWith('/api/attachments') || path.startsWith('/api/messages') || path.startsWith('/api/audit_logs/') || path.startsWith('/api/currencies/') || path.startsWith('/api/events') || path.startsWith('/api/sales/') || path.startsWith('/api/communication_channels/')) {
    if (method === 'GET') return json({ items: [], total: 0, count: 0, unreadCount: 0 });
    return json({ ok: true, items: [] });
  }

  if (path.startsWith('/api/customers/') || path.startsWith('/api/auth/') || path.startsWith('/api/dictionaries/')) {
    // Unmapped Open Mercato endpoint: answer empty rather than hitting GoHyperLevel routes.
    if (method === 'GET') return json({ items: [] });
    return json({ error: 'Not available in this preview' }, 501);
  }
  void init;
  return null;
}

let installed = false;
export function installOmApiBridge() {
  if (installed) return;
  installed = true;
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const url = new URL(raw, window.location.origin);
    const method = (init?.method || (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET')).toUpperCase();
    if (url.origin === window.location.origin) {
      try {
        const handled = await handle(url, init, method);
        if (handled) return handled;
      } catch (err) {
        return json({ error: err instanceof Error ? err.message : 'Request failed' }, 502);
      }
    }
    return nativeFetch(input as RequestInfo, init);
  };
}
