import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../api';
import { serverText } from '../i18n';
import { Badge, Empty, Field, Input, Link, Modal, Select, Spinner, act, toast, toastError, useLoad } from '../ui';

export type GtmKind = 'companies' | 'people';

export interface GtmAttribution {
  endpoint_id?: string;
  capability?: string;
  served_by?: string;
  provider?: string;
  call_id?: string | null;
  cost_micro?: number | null;
  cost_usd?: number | null;
  outcome?: string | null;
  tier?: string | null;
  served_via?: string | null;
  executed_at?: string | null;
  max_cost_usd?: number | null;
  advice?: string | null;
  saved_source?: string;
}

export interface GtmRecord {
  key: string;
  [k: string]: any;
}

export interface GtmStatus {
  configured?: boolean;
  status?: string;
  detail?: string;
  base_url?: string;
  token_configured?: boolean;
  execution?: { enabled?: boolean; max_cost_usd?: number; reason?: string };
}

const RECORD_PREFIX = 'pghl.gtm.record.';

export function storeRecord(kind: GtmKind, record: GtmRecord | null | undefined): void {
  if (!record?.key) return;
  try {
    sessionStorage.setItem(`${RECORD_PREFIX}${kind}.${record.key}`, JSON.stringify(record));
  } catch {
    /* private mode / storage full: the profile falls back to the empty state */
  }
}

export function loadRecord(kind: GtmKind, key: string): GtmRecord | null {
  try {
    const raw = sessionStorage.getItem(`${RECORD_PREFIX}${kind}.${key}`);
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? (value as GtmRecord) : null;
  } catch {
    return null;
  }
}

export function profileTarget(kind: GtmKind, key: string): string {
  return `${kind === 'companies' ? 'find-companies' : 'find-people'}/${encodeURIComponent(key)}`;
}

export function errorText(e: unknown): string {
  const message = e instanceof Error ? e.message : String(e);
  return serverText(message);
}

export function formatCost(attr?: GtmAttribution | null): string {
  if (!attr) return '—';
  if (attr.cost_usd !== null && attr.cost_usd !== undefined) return `$${Number(attr.cost_usd).toFixed(4)}`;
  if (attr.cost_micro !== null && attr.cost_micro !== undefined) return `${attr.cost_micro} micro-USD`;
  return 'not metered';
}

export function attributionLabel(attr?: GtmAttribution | null): string {
  if (!attr) return 'Unknown source';
  return `Treg · ${attr.provider || 'routed'}${attr.served_by ? ` (${attr.served_by})` : ''}`;
}

export function Attribution({ attr, compact }: { attr?: GtmAttribution | null; compact?: boolean }) {
  if (!attr || (!attr.provider && !attr.endpoint_id && !attr.served_by && !attr.call_id)) return null;
  if (compact) {
    return (
      <span className="muted small" data-testid="gtm-attribution">
        Source: <strong>{attr.provider || 'Treg'}</strong> · {attr.served_by || attr.endpoint_id} · {formatCost(attr)}
        {attr.call_id ? ` · call ${attr.call_id}` : ''}
      </span>
    );
  }
  return (
    <div className="card" style={{ padding: 12, marginBottom: 12 }} data-testid="gtm-attribution">
      <div className="row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Badge tone="blue">Source: {attr.provider || 'Treg'}</Badge>
        {attr.outcome ? <Badge tone={attr.outcome === 'hit' ? 'green' : attr.outcome === 'miss' ? 'yellow' : 'gray'}>{attr.outcome}</Badge> : null}
        {attr.served_via ? <Badge tone="gray">{attr.served_via}</Badge> : null}
      </div>
      <div className="muted small" style={{ marginTop: 8 }}>
        Provider response: <strong>{attr.served_by || attr.endpoint_id || '—'}</strong>
        {attr.endpoint_id ? <> · requested endpoint <code>{attr.endpoint_id}</code></> : null}
      </div>
      <div className="muted small">
        Treg call ID: <code>{attr.call_id || 'not returned'}</code> · cost {formatCost(attr)}
        {attr.max_cost_usd !== null && attr.max_cost_usd !== undefined ? ` · ceiling $${Number(attr.max_cost_usd).toFixed(2)}` : ''}
        {attr.executed_at ? ` · ${attr.executed_at}` : ''}
      </div>
      {attr.advice ? <p className="small" style={{ marginTop: 8 }}>{attr.advice}</p> : null}
    </div>
  );
}

export function GtmStatusCard({ compact }: { compact?: boolean }) {
  const st = useLoad<GtmStatus>(() => api.get('/api/gtm/status'), []);
  if (st.loading && !st.data) {
    return (
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <Spinner />
        <span className="muted"> Checking Treg connection…</span>
      </div>
    );
  }
  if (st.error && !st.data) {
    return (
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
          <strong>Treg connection</strong>
          <button className="btn secondary small" type="button" onClick={() => void st.reload()}>Retry</button>
        </div>
        <p role="alert" style={{ marginTop: 8 }}>{st.error}</p>
      </div>
    );
  }
  const data = st.data;
  const status = data?.status || 'unknown';
  const tone = status === 'connected' ? 'green' : status === 'degraded' ? 'red' : 'yellow';
  const execution = data?.execution;
  return (
    <div className="card" style={{ padding: 16, marginBottom: 16 }} data-testid="gtm-status">
      <div className="row" style={{ justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <div className="row" style={{ alignItems: 'center', gap: 8 }}>
            <strong>Treg connection</strong>
            <Badge tone={tone}>{status}</Badge>
            <Badge tone={execution?.enabled ? 'green' : 'yellow'}>
              {execution?.enabled ? `provider calls enabled · ceiling $${Number(execution.max_cost_usd ?? 0.5).toFixed(2)}` : 'provider calls disabled'}
            </Badge>
          </div>
          {data?.detail ? <div className="muted small" style={{ marginTop: 4 }}>{data.detail}</div> : null}
          {data?.base_url ? <div className="muted small">Treg base URL: <code>{data.base_url}</code></div> : null}
          {!compact && execution?.enabled === false && execution.reason ? <div className="muted small" style={{ marginTop: 4 }}>{execution.reason}</div> : null}
          {!compact && data?.token_configured === false ? <div className="muted small">No Treg token saved: only public catalogue endpoints are available until a token is configured.</div> : null}
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <Link to="apps/direct" className="btn secondary small">Open Apps → Direct connections</Link>
          <button className="btn secondary small" type="button" onClick={() => void st.reload()}>Refresh</button>
        </div>
      </div>
    </div>
  );
}

export function ProviderSelect({
  capability,
  value,
  onChange,
}: {
  capability: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const res = useLoad<any>(() => api.get(`/api/gtm/providers?capability=${encodeURIComponent(capability)}`), [capability]);
  const options = useMemo<(string | [string, string])[]>(() => {
    const rows = Array.isArray(res.data?.providers) ? res.data.providers : [];
    const seen = new Map<string, string>();
    for (const row of rows) {
      const provider = String(row.provider || '').trim();
      if (!provider || seen.has(provider)) continue;
      const label = String(row.name || row.id || provider).slice(0, 80);
      seen.set(provider, `${provider} — ${label}`);
    }
    const list: [string, string][] = [['', 'Best available (Treg routing)']];
    for (const [k, v] of seen.entries()) list.push([k, v]);
    return list;
  }, [res.data]);
  return (
    <Field
      label="Provider preference"
      hint={res.error ? res.error : 'Treg routes to the best available provider, or tries your preferred provider first.'}
    >
      <Select value={value} onChange={onChange} options={options} aria="Provider preference" />
      {res.loading ? <small className="muted">Loading providers…</small> : null}
    </Field>
  );
}

export function SaveToCrmButton({
  kind,
  record,
  attribution,
  onSaved,
  className = 'btn secondary small',
  children,
}: {
  kind: GtmKind;
  record: GtmRecord;
  attribution?: GtmAttribution | null;
  onSaved?: (result: any) => void;
  className?: string;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const result = await api.post('/api/gtm/save', { kind, record, attribution });
      toast(result.created ? 'Saved to CRM (new record)' : 'Saved to CRM (existing record updated)');
      onSaved?.(result);
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className={className} disabled={busy} onClick={() => void save()}>
      {busy ? 'Saving…' : (children ?? 'Save to CRM')}
    </button>
  );
}

export function SaveToListModal({
  kind,
  record,
  attribution,
  onClose,
  onSaved,
}: {
  kind: GtmKind;
  record: GtmRecord;
  attribution?: GtmAttribution | null;
  onClose: () => void;
  onSaved?: (result: any) => void;
}) {
  const lists = useLoad<any[]>(() => api.get('/api/smart-lists'), []);
  const [listId, setListId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rows = Array.isArray(lists.data) ? lists.data : [];
  const editable = rows.filter((l) => l.can_edit);
  useEffect(() => {
    if (!listId && editable.length) setListId(editable[0].id);
  }, [editable.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (kind !== 'people') {
    return (
      <Modal title="Save to list" onClose={onClose} footer={<button type="button" className="btn secondary" onClick={onClose}>Close</button>}>
        <p>GoHyperLevel lists hold contacts. Save this company to CRM, or add its people to a list.</p>
      </Modal>
    );
  }
  const save = async () => {
    if (!listId) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.post('/api/gtm/save', { kind, record, attribution, list_id: listId });
      toast(`Saved to list “${result.list?.name || 'List'}”`);
      onSaved?.(result);
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title="Save to list"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn" disabled={!listId || busy} onClick={() => void save()}>
            {busy ? 'Saving…' : 'Save to CRM and add to list'}
          </button>
        </>
      }
    >
      {lists.loading && !lists.data ? <Spinner /> : null}
      {lists.error ? <p role="alert">{lists.error}</p> : null}
      {!lists.loading && !lists.error && !editable.length ? (
        <Empty action={<Link to="lists" className="btn secondary small">Open Lists</Link>}>
          No editable lists yet. Create a list first, then save enriched people to it.
        </Empty>
      ) : null}
      {editable.length ? (
        <>
          <Field label="Existing list" hint="The saved contact is added to this list using its existing GoHyperLevel smart-list entry.">
            <Select
              value={listId}
              onChange={setListId}
              options={editable.map((l) => [l.id, `${l.name}${l.visibility === 'private' ? ' (private)' : ''}`])}
              aria="Existing list"
            />
          </Field>
          {error ? <p role="alert" style={{ marginTop: 8 }}>{error}</p> : null}
        </>
      ) : null}
    </Modal>
  );
}

export function CataloguePanel({ initialQuery = 'enrich' }: { initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [rows, setRows] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const search = async (query = q) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get<any>(`/api/treg/catalog/search?q=${encodeURIComponent(query)}&limit=50`);
      const list = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : Array.isArray(data?.rows) ? data.rows : [];
      setRows(list);
    } catch (e) {
      setRows(null);
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void search(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);
  const cost = (row: any): string => {
    const c = row?.cost ?? row?.cost_view;
    if (!c) return '—';
    if (typeof c === 'number' || typeof c === 'string') return String(c);
    if (typeof c === 'object') {
      const value = c.usd ?? c.value ?? c.amount;
      const currency = c.currency || c.unit || '';
      if (value !== undefined && value !== null) return `${value}${currency === 'USD' || currency === '$' ? ' USD' : currency ? ` ${currency}` : ''}`;
    }
    return '—';
  };
  return (
    <section className="card" style={{ padding: 16, marginBottom: 16 }}>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 240px' }}>
          <Field label="Search Treg provider catalogue">
            <Input value={q} onChange={setQ} placeholder="e.g. companies enrich, people search, email enrichment" />
          </Field>
        </div>
        <button type="button" className="btn" disabled={loading || !q.trim()} onClick={() => void search()}>
          {loading ? 'Searching…' : 'Search catalogue'}
        </button>
      </div>
      {error ? <p role="alert" style={{ marginTop: 12 }}>{error}</p> : null}
      {loading && !rows ? <div style={{ marginTop: 12 }}><Spinner /></div> : null}
      {rows && rows.length === 0 && !loading ? (
        <Empty>No catalogue entries matched “{q}”. Try a capability such as companies.enrich or people.search.</Empty>
      ) : null}
      {rows && rows.length > 0 ? (
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Provider</th>
                <th>Capability</th>
                <th>Type</th>
                <th>Cost</th>
                <th>Summary</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id || i}>
                  <td><code>{row.id || row.endpoint_id || '—'}</code></td>
                  <td>{row.provider || row.service || '—'}</td>
                  <td>{row.capability || '—'}</td>
                  <td>{row.kind || 'endpoint'}</td>
                  <td>{cost(row)}</td>
                  <td className="muted small">{row.summary || row.description || row.name || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {rows && rows.length > 0 ? <p className="muted small" style={{ marginTop: 8 }}>{rows.length} catalogue result(s) from the connected Treg instance.</p> : null}
    </section>
  );
}

export function RecordProfileFields({ kind, record }: { kind: GtmKind; record: GtmRecord }) {
  const fields: [string, any][] = kind === 'companies'
    ? [
        ['Name', record.name],
        ['Domain', record.domain],
        ['Website', record.website],
        ['Industry', record.industry],
        ['Size', record.size],
        ['Location', record.location],
        ['City', record.city],
        ['Country', record.country],
        ['Phone', record.phone],
        ['Revenue', record.revenue],
        ['Founded', record.founded],
        ['Funding', record.funding_total],
        ['Company type', record.company_type],
        ['LinkedIn', record.linkedin_url],
        ['Description', record.description],
      ]
    : [
        ['Name', record.name],
        ['Title', record.title],
        ['Company', record.company],
        ['Company domain', record.company_domain],
        ['Location', record.location],
        ['Country', record.country],
        ['Email', record.email],
        ['Email status', record.email_status],
        ['Phone', record.phone],
        ['LinkedIn', record.linkedin_url],
        ['Profile URL', record.profile_url],
        ['Summary', record.summary],
      ];
  const value = (v: any) => {
    if (v === undefined || v === null || v === '') return <span className="muted">—</span>;
    if (/^https?:\/\//i.test(String(v))) return <a href={String(v)} target="_blank" rel="noreferrer">{String(v)}</a>;
    return String(v);
  };
  return (
    <div className="grid2" style={{ gap: 12 }}>
      {fields.map(([label, v]) => (
        <div key={label} style={{ minWidth: 0 }}>
          <div className="muted small">{label}</div>
          <div style={{ overflowWrap: 'anywhere' }}>{value(v)}</div>
        </div>
      ))}
    </div>
  );
}

export function LinkButton({ to, children, className = 'btn secondary small' }: { to: string; children: ReactNode; className?: string }) {
  return <Link to={to} className={className}>{children}</Link>;
}

export function useBusyAction() {
  const [busy, setBusy] = useState(false);
  const run = async <T,>(fn: () => Promise<T>, okMessage?: string): Promise<T | undefined> => {
    setBusy(true);
    try {
      const result = await act(fn, okMessage);
      return result;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}
