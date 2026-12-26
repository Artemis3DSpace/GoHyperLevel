import { useMemo, useState } from 'react';
import { api } from '../api';
import { Empty, Field, Input, Link, Modal, PageHead, Spinner, act, useLoad } from '../ui';
import { CrmDataTable, CrmKpiStrip, type CrmColumn, type CrmKpiCard } from '../components/crm-templates/CrmDataTable';
import '../components/crm-templates/crm-templates.css';

interface PipelineStage {
  id: string;
  name: string;
}

interface PipelineRow {
  id: string;
  name: string;
  stages: PipelineStage[];
  open_count?: number;
}

interface OpportunityRow {
  id: string;
  name: string;
  pipeline_id: string;
  stage_id: string;
  contact_id: string;
  value: number;
  status: 'open' | 'won' | 'lost' | 'abandoned' | string;
  created_at?: string;
  updated_at?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  contact_company?: string;
  props?: Record<string, any>;
}

interface TaskRow {
  id: string;
  contact_id?: string | null;
  title: string;
  description?: string | null;
  due_at?: string | null;
  done: number | boolean;
  created_at?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

interface ContactLite {
  id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  company?: string;
  city?: string;
  country?: string;
}

interface CompanyLite {
  id: string;
  name?: string;
  domain?: string;
  city?: string;
  country?: string;
  industry?: string;
}

function fmtMoney(val: number): string {
  const n = Number(val) || 0;
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n);
}

function statusTone(status: string): string {
  const s = (status || '').toLowerCase();
  if (s === 'won') return 'green';
  if (s === 'lost' || s === 'abandoned') return 'red';
  return 'brand';
}

function stageNameOf(pipelines: PipelineRow[], pipelineId: string, stageId: string): string {
  const p = pipelines.find((x) => x.id === pipelineId);
  const st = p?.stages?.find((s) => s.id === stageId);
  return st?.name || stageId || '—';
}

function pipelineNameOf(pipelines: PipelineRow[], pipelineId: string): string {
  return pipelines.find((x) => x.id === pipelineId)?.name || 'Default pipeline';
}

function QuickDealModal({
  pipelines,
  contacts,
  onClose,
  onCreated,
}: {
  pipelines: PipelineRow[];
  contacts: ContactLite[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [pipelineId, setPipelineId] = useState(pipelines[0]?.id || '');
  const activePipeline = pipelines.find((p) => p.id === pipelineId) || pipelines[0];
  const [stageId, setStageId] = useState(activePipeline?.stages?.[0]?.id || '');
  const [value, setValue] = useState('0');
  const [contactId, setContactId] = useState(contacts[0]?.id || '');
  const [contactEmail, setContactEmail] = useState('');
  const [contactName, setContactName] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const body: Record<string, any> = {
        name: name.trim(),
        pipeline_id: pipelineId || activePipeline?.id,
        stage_id: stageId || activePipeline?.stages?.[0]?.id,
        value: Number(value) || 0,
      };
      if (contactId) {
        body.contact_id = contactId;
      } else if (contactEmail.trim() || contactName.trim()) {
        const parts = contactName.trim().split(/\s+/);
        body.contact = {
          first_name: parts[0] || 'Prospect',
          last_name: parts.slice(1).join(' '),
          email: contactEmail.trim() || undefined,
        };
      }
      const out = await act(() => api.post('/api/opportunities', body), 'Deal created');
      if (out) {
        onCreated();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="New deal" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Deal title">
          <Input value={name} onChange={setName} placeholder="e.g. Acme Enterprise Rollout" />
        </Field>
        <div className="row" style={{ gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label="Pipeline">
              <select
                value={pipelineId}
                onChange={(e) => {
                  const next = e.target.value;
                  setPipelineId(next);
                  const p = pipelines.find((x) => x.id === next);
                  setStageId(p?.stages?.[0]?.id || '');
                }}
              >
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label="Stage">
              <select value={stageId} onChange={(e) => setStageId(e.target.value)}>
                {(activePipeline?.stages || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <Field label="Deal value (GBP)">
          <Input value={value} onChange={setValue} type="number" min={0} />
        </Field>
        {contacts.length > 0 ? (
          <Field label="Contact">
            <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
              <option value="">Create new contact below…</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || c.id}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        {!contactId ? (
          <div className="row" style={{ gap: 10 }}>
            <div style={{ flex: 1 }}>
              <Field label="Contact name">
                <Input value={contactName} onChange={setContactName} placeholder="Jane Doe" />
              </Field>
            </div>
            <div style={{ flex: 1 }}>
              <Field label="Contact email">
                <Input value={contactEmail} onChange={setContactEmail} placeholder="jane@acme.com" />
              </Field>
            </div>
          </div>
        ) : null}
        <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn" disabled={saving || !name.trim()} onClick={submit}>
            {saving ? 'Creating…' : 'Create deal'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function CrmDealsPage() {
  const pipelines = useLoad<PipelineRow[]>(() => api.get('/api/pipelines'), []);
  const deals = useLoad<OpportunityRow[]>(() => api.get('/api/opportunities?status=all'), []);
  const contacts = useLoad<any>(() => api.get('/api/contacts?limit=100'), []);
  const [createOpen, setCreateOpen] = useState(false);

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const dealRows = Array.isArray(deals.data) ? deals.data : [];
  const contactRows: ContactLite[] = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];

  const kpis: CrmKpiCard[] = useMemo(() => {
    const active = dealRows.filter((d) => d.status === 'open');
    const won = dealRows.filter((d) => d.status === 'won');
    const closed = dealRows.filter((d) => d.status === 'won' || d.status === 'lost');
    const pipelineVal = active.reduce((s, d) => s + (Number(d.value) || 0), 0);
    const wonVal = won.reduce((s, d) => s + (Number(d.value) || 0), 0);
    const winRate = closed.length ? Math.round((won.length / closed.length) * 100) : 0;
    return [
      { label: 'Pipeline value', value: fmtMoney(pipelineVal), subtitle: `${active.length} active deals across ${pipeRows.length || 1} pipeline(s)` },
      { label: 'Active deals', value: active.length, subtitle: `${dealRows.length} total deals in PostgreSQL` },
      { label: 'Won revenue', value: fmtMoney(wonVal), subtitle: `${won.length} deal(s) closed won` },
      { label: 'Win rate', value: `${winRate}%`, subtitle: `${closed.length} closed deals evaluated` },
    ];
  }, [dealRows, pipeRows.length]);

  const bulkSetStatus = async (rows: OpportunityRow[], status: 'open' | 'won' | 'lost') => {
    await act(async () => {
      await Promise.all(rows.map((r) => api.patch(`/api/opportunities/${encodeURIComponent(r.id)}`, { status })));
    }, `Updated ${rows.length} deal(s) to ${status}`);
    deals.reload();
  };

  const columns: CrmColumn<OpportunityRow>[] = useMemo(
    () => [
      {
        id: 'name',
        label: 'Title',
        accessor: (r) => r.name,
        render: (r) => (
          <div>
            <strong>{r.name}</strong>
            {r.contact_company ? <div className="muted small">{r.contact_company}</div> : null}
          </div>
        ),
      },
      {
        id: 'status',
        label: 'Status',
        accessor: (r) => r.status,
        render: (r) => (
          <span className={`crm-status-pill ${statusTone(r.status)}`}>
            <span className="crm-dot" />
            {r.status}
          </span>
        ),
      },
      {
        id: 'stage',
        label: 'Pipeline stage',
        accessor: (r) => stageNameOf(pipeRows, r.pipeline_id, r.stage_id),
      },
      {
        id: 'pipeline',
        label: 'Pipeline',
        accessor: (r) => pipelineNameOf(pipeRows, r.pipeline_id),
      },
      {
        id: 'contact',
        label: 'Contact',
        accessor: (r) => [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || '',
        render: (r) =>
          r.contact_id ? (
            <Link to={`prospecting/people/${encodeURIComponent(r.contact_id)}`}>
              {[r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || 'View contact'}
            </Link>
          ) : (
            '—'
          ),
      },
      {
        id: 'value',
        label: 'Value',
        align: 'right',
        accessor: (r) => Number(r.value) || 0,
        render: (r) => <strong>{fmtMoney(r.value)}</strong>,
      },
      {
        id: 'created_at',
        label: 'Created',
        defaultVisible: false,
        accessor: (r) => (r.created_at ? r.created_at.slice(0, 10) : ''),
      },
    ],
    [pipeRows],
  );

  return (
    <div className="page crm-tpl-page">
      <PageHead title="CRM Deals" sub="Open Mercato Deals template backed by live PostgreSQL opportunities and pipelines.">
        <div className="row" style={{ gap: 8 }}>
            <Link to="crm-pipeline" className="btn secondary small">Sales Pipeline</Link>
            <Link to="crm-deals-map" className="btn secondary small">Deals Map</Link>
            <button type="button" className="btn small" onClick={() => setCreateOpen(true)}>New deal</button>
          </div>
      </PageHead>

      <CrmKpiStrip cards={kpis} />

      {deals.loading ? (
        <Spinner />
      ) : (
        <CrmDataTable
          tableId="crm-deals"
          title="Deals"
          rows={dealRows}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search by title, company, contact…"
          exportFilename="artemis-crm-deals.csv"
          onRefresh={() => deals.reload()}
          quickFilters={[
            { id: 'open', label: 'Open', predicate: (r) => r.status === 'open' },
            { id: 'won', label: 'Won', predicate: (r) => r.status === 'won' },
            { id: 'lost', label: 'Lost', predicate: (r) => r.status === 'lost' },
          ]}
          bulkActions={[
            { id: 'mark-won', label: 'Mark Won', tone: 'primary', onRun: (rs) => bulkSetStatus(rs, 'won') },
            { id: 'mark-open', label: 'Reopen', onRun: (rs) => bulkSetStatus(rs, 'open') },
            { id: 'mark-lost', label: 'Mark Lost', tone: 'danger', onRun: (rs) => bulkSetStatus(rs, 'lost') },
          ]}
          rowActions={(r) => (
            <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
              {r.status !== 'won' ? (
                <button type="button" className="btn secondary small" onClick={() => bulkSetStatus([r], 'won')}>
                  Win
                </button>
              ) : null}
              <Link to="opportunities" className="btn ghost small">Classic view</Link>
            </div>
          )}
        />
      )}

      {createOpen ? (
        <QuickDealModal
          pipelines={pipeRows}
          contacts={contactRows}
          onClose={() => setCreateOpen(false)}
          onCreated={() => deals.reload()}
        />
      ) : null}
    </div>
  );
}

export function CrmPipelinePage() {
  const pipelines = useLoad<PipelineRow[]>(() => api.get('/api/pipelines'), []);
  const deals = useLoad<OpportunityRow[]>(() => api.get('/api/opportunities?status=open'), []);
  const contacts = useLoad<any>(() => api.get('/api/contacts?limit=100'), []);
  const [selectedPipeId, setSelectedPipeId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const activePipe = pipeRows.find((p) => p.id === selectedPipeId) || pipeRows[0];
  const dealRows = (Array.isArray(deals.data) ? deals.data : []).filter((d) => !activePipe || d.pipeline_id === activePipe.id);
  const contactRows: ContactLite[] = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];

  const moveStage = async (deal: OpportunityRow, nextStageId: string) => {
    const out = await act(
      () => api.patch(`/api/opportunities/${encodeURIComponent(deal.id)}`, { stage_id: nextStageId }),
      'Deal stage updated',
    );
    if (out) deals.reload();
  };

  const totalValue = dealRows.reduce((s, d) => s + (Number(d.value) || 0), 0);

  return (
    <div className="page crm-tpl-page">
      <PageHead title="Sales Pipeline" sub="Kanban pipeline board connected directly to GoHyperLevel PostgreSQL pipelines and deals.">
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            {pipeRows.length > 1 ? (
              <select value={activePipe?.id || ''} onChange={(e) => setSelectedPipeId(e.target.value)}>
                {pipeRows.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            ) : null}
            <Link to="crm-deals" className="btn secondary small">Deals Table</Link>
            <button type="button" className="btn small" onClick={() => setCreateOpen(true)}>New deal</button>
          </div>
      </PageHead>

      <CrmKpiStrip
        cards={[
          { label: 'Active pipeline', value: activePipe?.name || 'Default', subtitle: `${activePipe?.stages?.length || 0} stages` },
          { label: 'Open deals', value: dealRows.length, subtitle: 'Across all stages' },
          { label: 'Open value', value: fmtMoney(totalValue), subtitle: 'Weighted sum of open opportunities' },
        ]}
      />

      {pipelines.loading || deals.loading ? (
        <Spinner />
      ) : !activePipe ? (
        <Empty>No pipelines found in this workspace.</Empty>
      ) : (
        <div className="crm-kanban" data-testid="crm-pipeline-board">
          {(activePipe.stages || []).map((stage, idx) => {
            const stageDeals = dealRows.filter((d) => d.stage_id === stage.id);
            const stageTotal = stageDeals.reduce((s, d) => s + (Number(d.value) || 0), 0);
            const prevStage = idx > 0 ? activePipe.stages[idx - 1] : null;
            const nextStage = idx < activePipe.stages.length - 1 ? activePipe.stages[idx + 1] : null;
            return (
              <section key={stage.id} className="crm-kanban-col">
                <div className="crm-kanban-col-head">
                  <div>
                    <div style={{ fontWeight: 600 }}>{stage.name}</div>
                    <div className="muted small">{fmtMoney(stageTotal)}</div>
                  </div>
                  <span className="crm-status-pill brand">{stageDeals.length}</span>
                </div>
                <div className="crm-kanban-body">
                  {stageDeals.length === 0 ? (
                    <div className="muted small" style={{ padding: 8 }}>No deals in this stage.</div>
                  ) : (
                    stageDeals.map((deal) => (
                      <article key={deal.id} className="crm-deal-card">
                        <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                          <strong style={{ fontSize: 13 }}>{deal.name}</strong>
                          <span className="small" style={{ fontWeight: 600 }}>{fmtMoney(deal.value)}</span>
                        </div>
                        <div className="muted small">
                          {[deal.first_name, deal.last_name].filter(Boolean).join(' ') || deal.email || deal.contact_company || 'Unassigned contact'}
                        </div>
                        <div className="row" style={{ justifyContent: 'space-between', gap: 6, marginTop: 4 }}>
                          <button
                            type="button"
                            className="btn secondary small"
                            disabled={!prevStage}
                            onClick={() => prevStage && moveStage(deal, prevStage.id)}
                          >
                            ← Prev
                          </button>
                          <button
                            type="button"
                            className="btn secondary small"
                            disabled={!nextStage}
                            onClick={() => nextStage && moveStage(deal, nextStage.id)}
                          >
                            Next →
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {createOpen ? (
        <QuickDealModal
          pipelines={pipeRows}
          contacts={contactRows}
          onClose={() => setCreateOpen(false)}
          onCreated={() => deals.reload()}
        />
      ) : null}
    </div>
  );
}

const REGION_PINS: Array<{ id: string; label: string; x: number; y: number; keywords: string[] }> = [
  { id: 'na', label: 'North America', x: 185, y: 125, keywords: ['usa', 'united states', 'us', 'canada', 'mexico', 'new york', 'san francisco', 'austin', 'toronto'] },
  { id: 'uk', label: 'United Kingdom', x: 438, y: 105, keywords: ['uk', 'united kingdom', 'london', 'manchester', 'edinburgh', 'britain', 'england'] },
  { id: 'eu', label: 'Europe', x: 485, y: 118, keywords: ['germany', 'france', 'berlin', 'paris', 'spain', 'italy', 'netherlands', 'ireland', 'switzerland', 'poland', 'europe', 'eu'] },
  { id: 'mea', label: 'Middle East & Africa', x: 530, y: 185, keywords: ['uae', 'dubai', 'saudi', 'israel', 'south africa', 'egypt', 'kenya', 'nigeria'] },
  { id: 'apac', label: 'Asia-Pacific', x: 710, y: 165, keywords: ['singapore', 'japan', 'tokyo', 'australia', 'sydney', 'india', 'china', 'hong kong', 'korea'] },
  { id: 'latam', label: 'Latin America', x: 270, y: 245, keywords: ['brazil', 'argentina', 'chile', 'colombia', 'latam'] },
];

function classifyRegion(text: string): string {
  const lower = text.toLowerCase();
  for (const r of REGION_PINS) {
    if (r.keywords.some((kw) => lower.includes(kw))) return r.id;
  }
  return 'uk';
}

export function CrmDealsMapPage() {
  const pipelines = useLoad<PipelineRow[]>(() => api.get('/api/pipelines'), []);
  const deals = useLoad<OpportunityRow[]>(() => api.get('/api/opportunities?status=all'), []);
  const companies = useLoad<any>(() => api.get('/api/companies?limit=200'), []);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const dealRows = Array.isArray(deals.data) ? deals.data : [];
  const compRows: CompanyLite[] = Array.isArray(companies.data) ? companies.data : Array.isArray(companies.data?.companies) ? companies.data.companies : [];

  const enriched = useMemo(() => {
    const byName = new Map<string, CompanyLite>();
    compRows.forEach((c) => {
      if (c.name) byName.set(c.name.toLowerCase(), c);
    });
    return dealRows
      .filter((d) => statusFilter === 'all' || d.status === statusFilter)
      .map((d) => {
        const comp = d.contact_company ? byName.get(d.contact_company.toLowerCase()) : undefined;
        const locText = [comp?.city, comp?.country, d.contact_company, d.name].filter(Boolean).join(' ');
        const regionId = classifyRegion(locText);
        return { ...d, companyRecord: comp, regionId, locationLabel: [comp?.city, comp?.country].filter(Boolean).join(', ') || 'Unassigned region' };
      });
  }, [dealRows, compRows, statusFilter]);

  const byRegion = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    for (const r of REGION_PINS) map.set(r.id, { count: 0, value: 0 });
    for (const d of enriched) {
      const cur = map.get(d.regionId) || { count: 0, value: 0 };
      cur.count += 1;
      cur.value += Number(d.value) || 0;
      map.set(d.regionId, cur);
    }
    return map;
  }, [enriched]);

  const visibleDeals = selectedRegion === 'all' ? enriched : enriched.filter((d) => d.regionId === selectedRegion);

  return (
    <div className="page crm-tpl-page">
      <PageHead title="Deals Map" sub="Geographic distribution of live PostgreSQL deals and companies (no external paid map keys required).">
        <div className="row" style={{ gap: 8 }}>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="open">Open deals</option>
              <option value="won">Won deals</option>
              <option value="lost">Lost deals</option>
            </select>
            <Link to="crm-deals" className="btn secondary small">Deals Table</Link>
            <Link to="crm-pipeline" className="btn secondary small">Sales Pipeline</Link>
          </div>
      </PageHead>

      <div className="crm-map-grid">
        <section className="card" style={{ padding: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>Regional Pipeline Distribution</strong>
            {selectedRegion !== 'all' ? (
              <button type="button" className="btn ghost small" onClick={() => setSelectedRegion('all')}>
                Show all regions
              </button>
            ) : null}
          </div>
          <svg viewBox="0 0 900 360" style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--line)' }} role="img" aria-label="Deals regional map">
            <path d="M70,80 L280,65 L260,185 L130,175 Z" fill="var(--panel)" stroke="var(--line)" />
            <path d="M210,195 L320,210 L295,330 L225,315 Z" fill="var(--panel)" stroke="var(--line)" />
            <path d="M405,65 L560,65 L550,150 L415,145 Z" fill="var(--panel)" stroke="var(--line)" />
            <path d="M430,155 L585,155 L565,305 L455,295 Z" fill="var(--panel)" stroke="var(--line)" />
            <path d="M590,75 L825,85 L810,255 L615,235 Z" fill="var(--panel)" stroke="var(--line)" />
            {REGION_PINS.map((pin) => {
              const stat = byRegion.get(pin.id) || { count: 0, value: 0 };
              const active = selectedRegion === pin.id;
              const radius = Math.min(34, Math.max(14, 14 + stat.count * 3));
              return (
                <g
                  key={pin.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedRegion(active ? 'all' : pin.id)}
                >
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r={radius}
                    fill={active ? 'var(--brand)' : 'var(--brand-soft)'}
                    stroke="var(--brand)"
                    strokeWidth={active ? 3 : 1.5}
                  />
                  <text x={pin.x} y={pin.y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={active ? 'var(--on-brand, #fff)' : 'var(--text)'}>
                    {stat.count}
                  </text>
                  <text x={pin.x} y={pin.y + radius + 14} textAnchor="middle" fontSize="11" fill="var(--muted)">
                    {pin.label}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="crm-kpi-grid" style={{ marginTop: 12, marginBottom: 0 }}>
            {REGION_PINS.map((r) => {
              const stat = byRegion.get(r.id) || { count: 0, value: 0 };
              return (
                <button
                  key={r.id}
                  type="button"
                  className="crm-kpi-card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: selectedRegion === r.id ? 'var(--brand)' : 'var(--line)',
                  }}
                  onClick={() => setSelectedRegion(selectedRegion === r.id ? 'all' : r.id)}
                >
                  <span className="crm-kpi-label">{r.label}</span>
                  <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>{fmtMoney(stat.value)}</span>
                  <span className="crm-kpi-sub">{stat.count} deal(s)</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card" style={{ padding: 16 }}>
          <h3 style={{ marginTop: 0 }}>
            Deals in {selectedRegion === 'all' ? 'All regions' : REGION_PINS.find((r) => r.id === selectedRegion)?.label} ({visibleDeals.length})
          </h3>
          {deals.loading ? (
            <Spinner />
          ) : visibleDeals.length === 0 ? (
            <Empty>No deals matched this region/status filter.</Empty>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
              {visibleDeals.map((d) => (
                <div key={d.id} className="crm-deal-card">
                  <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                    <strong>{d.name}</strong>
                    <strong>{fmtMoney(d.value)}</strong>
                  </div>
                  <div className="muted small">
                    {stageNameOf(pipeRows, d.pipeline_id, d.stage_id)} · {d.locationLabel}
                  </div>
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <span className={`crm-status-pill ${statusTone(d.status)}`}>
                      <span className="crm-dot" />
                      {d.status}
                    </span>
                    {d.companyRecord?.id ? (
                      <Link to={`prospecting/companies/${encodeURIComponent(d.companyRecord.id)}`} className="small">
                        Company profile
                      </Link>
                    ) : d.contact_id ? (
                      <Link to={`prospecting/people/${encodeURIComponent(d.contact_id)}`} className="small">
                        Person profile
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function CrmTasksPage() {
  const tasks = useLoad<TaskRow[]>(() => api.get('/api/tasks?status=all'), []);
  const contacts = useLoad<any>(() => api.get('/api/contacts?limit=100'), []);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [contactId, setContactId] = useState('');
  const [saving, setSaving] = useState(false);

  const taskRows = Array.isArray(tasks.data) ? tasks.data : [];
  const contactRows: ContactLite[] = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];
  const todayIso = new Date().toISOString().slice(0, 10);

  const kpis: CrmKpiCard[] = useMemo(() => {
    const open = taskRows.filter((t) => !t.done);
    const done = taskRows.filter((t) => !!t.done);
    const overdue = open.filter((t) => t.due_at && t.due_at.slice(0, 10) < todayIso);
    const dueToday = open.filter((t) => t.due_at && t.due_at.slice(0, 10) === todayIso);
    return [
      { label: 'Open tasks', value: open.length, subtitle: `${taskRows.length} total customer tasks` },
      { label: 'Overdue', value: overdue.length, subtitle: 'Past due date' },
      { label: 'Due today', value: dueToday.length, subtitle: todayIso },
      { label: 'Completed', value: done.length, subtitle: 'Marked complete' },
    ];
  }, [taskRows, todayIso]);

  const toggleDone = async (task: TaskRow, nextDone: boolean) => {
    const out = await act(
      () => api.patch(`/api/tasks/${encodeURIComponent(task.id)}`, { done: nextDone }),
      nextDone ? 'Task completed' : 'Task reopened',
    );
    if (out) tasks.reload();
  };

  const bulkComplete = async (rows: TaskRow[], nextDone: boolean) => {
    await act(async () => {
      await Promise.all(rows.map((t) => api.patch(`/api/tasks/${encodeURIComponent(t.id)}`, { done: nextDone })));
    }, `Updated ${rows.length} task(s)`);
    tasks.reload();
  };

  const createTask = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const out = await act(
        () =>
          api.post('/api/tasks', {
            title: title.trim(),
            description: description.trim() || undefined,
            due_at: dueAt || null,
            contact_id: contactId || null,
          }),
        'Task created',
      );
      if (out) {
        setTitle('');
        setDescription('');
        setDueAt('');
        setContactId('');
        setCreateOpen(false);
        tasks.reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const columns: CrmColumn<TaskRow>[] = useMemo(
    () => [
      {
        id: 'title',
        label: 'Task',
        accessor: (t) => t.title,
        render: (t) => (
          <div>
            <strong style={{ textDecoration: t.done ? 'line-through' : undefined, opacity: t.done ? 0.65 : 1 }}>
              {t.title}
            </strong>
            {t.description ? <div className="muted small">{t.description.slice(0, 90)}</div> : null}
          </div>
        ),
      },
      {
        id: 'status',
        label: 'Status',
        accessor: (t) => (t.done ? 'Completed' : t.due_at && t.due_at.slice(0, 10) < todayIso ? 'Overdue' : 'Open'),
        render: (t) => {
          const isOverdue = !t.done && !!t.due_at && t.due_at.slice(0, 10) < todayIso;
          return (
            <span className={`crm-status-pill ${t.done ? 'green' : isOverdue ? 'red' : 'brand'}`}>
              <span className="crm-dot" />
              {t.done ? 'Completed' : isOverdue ? 'Overdue' : 'Open'}
            </span>
          );
        },
      },
      {
        id: 'contact',
        label: 'Customer / Contact',
        accessor: (t) => [t.first_name, t.last_name].filter(Boolean).join(' ') || t.email || '',
        render: (t) =>
          t.contact_id ? (
            <Link to={`prospecting/people/${encodeURIComponent(t.contact_id)}`}>
              {[t.first_name, t.last_name].filter(Boolean).join(' ') || t.email || 'View contact'}
            </Link>
          ) : (
            <span className="muted">Unlinked</span>
          ),
      },
      {
        id: 'due_at',
        label: 'Due date',
        accessor: (t) => (t.due_at ? t.due_at.slice(0, 10) : ''),
        render: (t) => (t.due_at ? t.due_at.slice(0, 10) : '—'),
      },
    ],
    [todayIso],
  );

  return (
    <div className="page crm-tpl-page">
      <PageHead title="Customer Tasks" sub="Open Mercato Customer Tasks view backed by live PostgreSQL tasks and contacts.">
        <button type="button" className="btn small" onClick={() => setCreateOpen(true)}>
            New task
          </button>
      </PageHead>

      <CrmKpiStrip cards={kpis} />

      {tasks.loading ? (
        <Spinner />
      ) : (
        <CrmDataTable
          tableId="crm-tasks"
          title="Customer tasks"
          rows={taskRows}
          columns={columns}
          rowKey={(t) => t.id}
          searchPlaceholder="Search tasks or contacts…"
          exportFilename="artemis-customer-tasks.csv"
          onRefresh={() => tasks.reload()}
          quickFilters={[
            { id: 'open', label: 'Open', predicate: (t) => !t.done },
            { id: 'overdue', label: 'Overdue', predicate: (t) => !t.done && !!t.due_at && t.due_at.slice(0, 10) < todayIso },
            { id: 'done', label: 'Completed', predicate: (t) => !!t.done },
          ]}
          bulkActions={[
            { id: 'complete', label: 'Mark complete', tone: 'primary', onRun: (rs) => bulkComplete(rs, true) },
            { id: 'reopen', label: 'Reopen', onRun: (rs) => bulkComplete(rs, false) },
          ]}
          rowActions={(t) => (
            <button
              type="button"
              className="btn secondary small"
              onClick={() => toggleDone(t, !t.done)}
            >
              {t.done ? 'Reopen' : 'Complete'}
            </button>
          )}
        />
      )}

      {createOpen ? (
        <Modal title="New customer task" onClose={() => setCreateOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="Title">
              <Input value={title} onChange={setTitle} placeholder="e.g. Follow up on proposal" />
            </Field>
            <Field label="Description">
              <Input value={description} onChange={setDescription} placeholder="Optional notes…" />
            </Field>
            <div className="row" style={{ gap: 10 }}>
              <div style={{ flex: 1 }}>
                <Field label="Due date">
                  <Input value={dueAt} onChange={setDueAt} type="date" />
                </Field>
              </div>
              <div style={{ flex: 1 }}>
                <Field label="Linked contact">
                  <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
                    <option value="">None</option>
                    {contactRows.map((c) => (
                      <option key={c.id} value={c.id}>
                        {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || c.id}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" className="btn secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button type="button" className="btn" disabled={saving || !title.trim()} onClick={createTask}>
                {saving ? 'Saving…' : 'Create task'}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
