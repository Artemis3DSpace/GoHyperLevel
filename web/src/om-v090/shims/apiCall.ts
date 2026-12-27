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
  const personIds = url.searchParams.getAll('personId').flatMap((v) => v.split(',')).filter(Boolean);
  if (personIds.length) items = items.filter((d) => d.people.some((p) => personIds.includes(p.id)));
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
  if (path.startsWith('/api/customers/') || path.startsWith('/api/auth/') || path.startsWith('/api/dictionaries/')) {
    // Unmapped Open Mercato endpoint: answer empty rather than hitting GoHyperLevel routes.
    if (method === 'GET') return json({ items: [] });
    return json({ error: 'Not available in this preview' }, 501);
  }
  if (path.startsWith('/api/customers/deals/') && method === 'DELETE') {
    const id = decodeURIComponent(path.split('/').pop() || '');
    const res = await nativeFetch('/api/opportunities/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin' });
    return json({ ok: res.ok }, res.status);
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
