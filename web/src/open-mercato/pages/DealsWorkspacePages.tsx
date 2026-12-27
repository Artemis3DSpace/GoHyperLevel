/*
 * Ported Open Mercato CRM Workspace Pages: Deals, Sales Pipeline, Deals Map, Customer Tasks (MIT License)
 * Source: open-mercato/open-mercato/packages/core/src/modules/customers/backend/customers/deals/{page,pipeline/page,map/page}.tsx
 *         & packages/core/src/modules/customers/backend/customer-tasks/page.tsx
 */
import { useMemo, useState } from 'react';
import { Briefcase, CheckSquare, Plus } from 'lucide-react';
import { Field, Input, Modal, Spinner, act, useLoad } from '../../ui';
import { Link } from '../compat/next-shim';
import { omApi, type OmDeal, type OmPipeline, type OmTask } from '../compat/api-adapter';
import { DataTable, type OmColumnDef } from '../ui/DataTable';
import { DealsKpiStrip, stageColor } from '../ui/DealsKpiStrip';
import { EmptyState, IconTile, Page, StatusPill, ViewTabs, type StatusTone } from '../ui/Primitives';

const DEALS_TABS = [
  { id: 'kanban', label: 'Kanban', href: '/app/crm-pipeline' },
  { id: 'list', label: 'List', href: '/app/crm-deals' },
  { id: 'map', label: 'Map', href: '/app/crm-deals-map' },
];

function dealStatusPresentation(status: string): { label: string; tone: StatusTone } {
  const s = (status || '').toLowerCase();
  if (s === 'won' || s === 'win') return { label: 'Win', tone: 'win' };
  if (s === 'lost' || s === 'abandoned') return { label: 'Lost', tone: 'lost' };
  if (s === 'in_progress' || s === 'in progress') return { label: 'In progress', tone: 'progress' };
  return { label: 'Open', tone: 'open' };
}

function stageName(pipes: OmPipeline[], pid: string, sid: string): string {
  return pipes.find((p) => p.id === pid)?.stages?.find((s) => s.id === sid)?.name || sid || 'Unassigned';
}

function pipeName(pipes: OmPipeline[], pid: string): string {
  return pipes.find((p) => p.id === pid)?.name || 'Default Pipeline';
}

function computeKpis(deals: OmDeal[], pipes: OmPipeline[]) {
  const active = deals.filter((d) => d.status === 'open');
  const won = deals.filter((d) => d.status === 'won');
  const closed = deals.filter((d) => d.status === 'won' || d.status === 'lost');
  const pipelineValue = active.reduce((s, d) => s + (Number(d.value) || 0), 0);
  const wonValue = won.reduce((s, d) => s + (Number(d.value) || 0), 0);
  const winRatePct = closed.length ? Math.round((won.length / closed.length) * 100) : 0;

  const byStage = new Map<string, { label: string; count: number; value: number }>();
  for (const d of active) {
    const lbl = stageName(pipes, d.pipeline_id, d.stage_id);
    const cur = byStage.get(lbl) || { label: lbl, count: 0, value: 0 };
    cur.count += 1;
    cur.value += Number(d.value) || 0;
    byStage.set(lbl, cur);
  }
  const stages = Array.from(byStage.values()).map((s, idx) => ({ ...s, color: stageColor(idx) }));

  return {
    pipelineValue,
    activeDealsCount: active.length,
    pipelineCount: Math.max(1, pipes.length),
    stages,
    ownersCount: new Set(active.map((d) => d.contact_id).filter(Boolean)).size,
    needAttentionCount: active.filter((d) => !d.value).length,
    wonValue,
    wonCount: won.length,
    avgWonDeal: won.length ? Math.round(wonValue / won.length) : 0,
    winRatePct,
    winRateDeltaPp: winRatePct > 0 ? winRatePct : undefined,
  };
}

function NewDealModal({
  pipelines,
  contacts,
  onClose,
  onSaved,
}: {
  pipelines: OmPipeline[];
  contacts: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [pipelineId, setPipelineId] = useState(pipelines[0]?.id || '');
  const activePipe = pipelines.find((p) => p.id === pipelineId) || pipelines[0];
  const [stageId, setStageId] = useState(activePipe?.stages?.[0]?.id || '');
  const [value, setValue] = useState('0');
  const [contactId, setContactId] = useState(contacts[0]?.id || '');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const body: Record<string, any> = {
        name: name.trim(),
        pipeline_id: pipelineId || activePipe?.id,
        stage_id: stageId || activePipe?.stages?.[0]?.id,
        value: Number(value) || 0,
      };
      if (contactId) body.contact_id = contactId;
      else {
        const parts = (contactName.trim() || 'New Contact').split(/\s+/);
        body.contact = { first_name: parts[0], last_name: parts.slice(1).join(' '), email: contactEmail.trim() || undefined };
      }
      const res = await act(() => omApi.createDeal(body), 'Deal created');
      if (res) {
        onSaved();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="New deal" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Title">
          <Input value={name} onChange={setName} placeholder="e.g. Acme Enterprise Expansion" />
        </Field>
        <div className="row" style={{ gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label="Pipeline">
              <select
                value={pipelineId}
                onChange={(e) => {
                  const id = e.target.value;
                  setPipelineId(id);
                  setStageId(pipelines.find((p) => p.id === id)?.stages?.[0]?.id || '');
                }}
              >
                {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label="Stage">
              <select value={stageId} onChange={(e) => setStageId(e.target.value)}>
                {(activePipe?.stages || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </div>
        </div>
        <Field label="Value (GBP)">
          <Input value={value} onChange={setValue} type="number" min={0} />
        </Field>
        {contacts.length > 0 ? (
          <Field label="Contact">
            <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
              <option value="">Create new contact…</option>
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
            <div style={{ flex: 1 }}><Field label="Contact name"><Input value={contactName} onChange={setContactName} placeholder="Alex Rivera" /></Field></div>
            <div style={{ flex: 1 }}><Field label="Contact email"><Input value={contactEmail} onChange={setContactEmail} placeholder="alex@acme.com" /></Field></div>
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

export function OmDealsPage() {
  const pipelines = useLoad<OmPipeline[]>(() => omApi.getPipelines(), []);
  const deals = useLoad<OmDeal[]>(() => omApi.getDeals('all'), []);
  const contacts = useLoad<any>(() => omApi.getContacts(100), []);
  const [newOpen, setNewOpen] = useState(false);

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const dealRows = Array.isArray(deals.data) ? deals.data : [];
  const contactRows = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];
  const kpi = useMemo(() => computeKpis(dealRows, pipeRows), [dealRows, pipeRows]);

  const setStatus = async (rows: OmDeal[], status: 'open' | 'won' | 'lost') => {
    await act(async () => {
      await Promise.all(rows.map((r) => omApi.updateDeal(r.id, { status })));
    }, `Updated ${rows.length} deal(s)`);
    deals.reload();
  };

  const columns: OmColumnDef<OmDeal>[] = useMemo(
    () => [
      {
        id: 'title',
        header: 'Title',
        accessor: (r) => r.name,
        cell: (r) => (
          <div className="om-row-title-cell">
            <IconTile><Briefcase size={15} /></IconTile>
            <div>
              <div className="om-cell-main">{r.name}</div>
              {r.contact_company ? <div className="om-cell-sub">{r.contact_company}</div> : null}
            </div>
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessor: (r) => dealStatusPresentation(r.status).label,
        cell: (r) => {
          const st = dealStatusPresentation(r.status);
          return <StatusPill label={st.label} tone={st.tone} />;
        },
      },
      {
        id: 'stage',
        header: 'Pipeline stage',
        accessor: (r) => stageName(pipeRows, r.pipeline_id, r.stage_id),
      },
      {
        id: 'pipeline',
        header: 'Pipeline',
        accessor: (r) => pipeName(pipeRows, r.pipeline_id),
      },
      {
        id: 'value',
        header: 'Value',
        accessor: (r) => Number(r.value) || 0,
        cell: (r) => (
          <div>
            <div className="om-cell-main">{(Number(r.value) || 0).toLocaleString('en-GB')}</div>
            <div className="om-cell-sub">GBP</div>
          </div>
        ),
      },
      {
        id: 'probability',
        header: 'Probability',
        accessor: (r) => (r.status === 'won' ? 100 : r.status === 'lost' ? 0 : r.probability ?? 50),
        cell: (r) => `${r.status === 'won' ? 100 : r.status === 'lost' ? 0 : r.probability ?? 50}%`,
      },
      {
        id: 'created_at',
        header: 'Expected close',
        accessor: (r) => (r.expected_close || r.created_at || '').slice(0, 10),
        cell: (r) => {
          const d = (r.expected_close || r.created_at || '').slice(0, 10);
          return (
            <div>
              <div className="om-cell-main">{d || '—'}</div>
              <div className="om-cell-sub">{r.status === 'won' ? 'Won' : r.status === 'lost' ? 'Lost' : 'Active'}</div>
            </div>
          );
        },
      },
    ],
    [pipeRows],
  );

  return (
    <Page>
      <ViewTabs items={DEALS_TABS} activeId="list" />
      <DealsKpiStrip {...kpi} />
      {deals.loading ? (
        <Spinner />
      ) : (
        <DataTable
          tableId="om-deals"
          title="Deals"
          rows={dealRows}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search by title, description…"
          exportFilename="deals.csv"
          onRefresh={() => deals.reload()}
          primaryAction={
            <button type="button" className="om-btn primary" onClick={() => setNewOpen(true)}>
              New deal
            </button>
          }
          quickFilters={[
            { id: 'open', label: 'Open', predicate: (r) => r.status === 'open' },
            { id: 'won', label: 'Win', predicate: (r) => r.status === 'won' },
            { id: 'lost', label: 'Lost', predicate: (r) => r.status === 'lost' },
          ]}
          bulkActions={[
            { id: 'win', label: 'Mark Win', primary: true, onRun: (rs) => setStatus(rs, 'won') },
            { id: 'open', label: 'Reopen', onRun: (rs) => setStatus(rs, 'open') },
            { id: 'lost', label: 'Mark Lost', danger: true, onRun: (rs) => setStatus(rs, 'lost') },
          ]}
          rowActions={(r) => [
            ...(r.contact_id ? [{ id: 'profile', label: 'View contact profile', href: `/app/prospecting/people/${encodeURIComponent(r.contact_id)}` }] : []),
            { id: 'win', label: 'Mark Win', onClick: () => setStatus([r], 'won') },
            { id: 'lost', label: 'Mark Lost', onClick: () => setStatus([r], 'lost') },
            { id: 'classic', label: 'Open in Classic Opportunities', href: '/app/opportunities' },
          ]}
          emptyTitle="No deals yet"
          emptyDescription="Create your first deal to populate the pipeline metrics and deals table."
        />
      )}
      {newOpen ? <NewDealModal pipelines={pipeRows} contacts={contactRows} onClose={() => setNewOpen(false)} onSaved={() => deals.reload()} /> : null}
    </Page>
  );
}

export function OmPipelinePage() {
  const pipelines = useLoad<OmPipeline[]>(() => omApi.getPipelines(), []);
  const deals = useLoad<OmDeal[]>(() => omApi.getDeals('all'), []);
  const contacts = useLoad<any>(() => omApi.getContacts(100), []);
  const [selectedPipeId, setSelectedPipeId] = useState('');
  const [newOpen, setNewOpen] = useState(false);

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const activePipe = pipeRows.find((p) => p.id === selectedPipeId) || pipeRows[0];
  const allDeals = Array.isArray(deals.data) ? deals.data : [];
  const openDeals = allDeals.filter((d) => d.status === 'open' && (!activePipe || d.pipeline_id === activePipe.id));
  const contactRows = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];
  const kpi = useMemo(() => computeKpis(allDeals, pipeRows), [allDeals, pipeRows]);

  const moveStage = async (deal: OmDeal, stageId: string) => {
    const res = await act(() => omApi.updateDeal(deal.id, { stage_id: stageId }), 'Stage updated');
    if (res) deals.reload();
  };

  return (
    <Page>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <ViewTabs items={DEALS_TABS} activeId="kanban" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          {pipeRows.length > 1 ? (
            <select className="om-inline-input" value={activePipe?.id || ''} onChange={(e) => setSelectedPipeId(e.target.value)}>
              {pipeRows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          ) : null}
          <button type="button" className="om-btn primary" onClick={() => setNewOpen(true)}>
            <Plus size={14} />
            New deal
          </button>
        </div>
      </div>

      <DealsKpiStrip {...kpi} />

      {pipelines.loading || deals.loading ? (
        <Spinner />
      ) : !activePipe ? (
        <EmptyState title="No pipelines configured" description="Add a pipeline to manage deal stages." />
      ) : (
        <div className="om-kanban-board" data-testid="om-pipeline-kanban">
          {(activePipe.stages || []).map((stage, idx) => {
            const stageDeals = openDeals.filter((d) => d.stage_id === stage.id);
            const sum = stageDeals.reduce((s, d) => s + (Number(d.value) || 0), 0);
            const prev = idx > 0 ? activePipe.stages[idx - 1] : null;
            const next = idx < activePipe.stages.length - 1 ? activePipe.stages[idx + 1] : null;
            return (
              <section key={stage.id} className="om-kanban-col">
                <div className="om-kanban-head">
                  <div>
                    <div className="om-cell-main">{stage.name}</div>
                    <div className="om-cell-sub">{sum.toLocaleString('en-GB')} GBP</div>
                  </div>
                  <StatusPill label={String(stageDeals.length)} tone="open" />
                </div>
                <div className="om-kanban-cards">
                  {stageDeals.length === 0 ? (
                    <div className="om-cell-sub" style={{ padding: 10 }}>No deals in this stage</div>
                  ) : (
                    stageDeals.map((deal) => (
                      <article key={deal.id} className="om-kanban-card">
                        <div className="om-row-title-cell">
                          <IconTile><Briefcase size={14} /></IconTile>
                          <div style={{ minWidth: 0 }}>
                            <div className="om-cell-main">{deal.name}</div>
                            <div className="om-cell-sub">
                              {[deal.first_name, deal.last_name].filter(Boolean).join(' ') || deal.contact_company || deal.email || 'Unassigned'}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                          <strong style={{ fontSize: 13 }}>{(Number(deal.value) || 0).toLocaleString('en-GB')} GBP</strong>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button type="button" className="om-btn sm" disabled={!prev} onClick={() => prev && moveStage(deal, prev.id)}>←</button>
                            <button type="button" className="om-btn sm" disabled={!next} onClick={() => next && moveStage(deal, next.id)}>→</button>
                          </div>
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
      {newOpen ? <NewDealModal pipelines={pipeRows} contacts={contactRows} onClose={() => setNewOpen(false)} onSaved={() => deals.reload()} /> : null}
    </Page>
  );
}

const REGIONS = [
  { id: 'na', label: 'North America', x: 185, y: 125, kw: ['usa', 'united states', 'us', 'canada', 'new york', 'san francisco'] },
  { id: 'uk', label: 'United Kingdom', x: 438, y: 105, kw: ['uk', 'united kingdom', 'london', 'manchester', 'england', 'britain'] },
  { id: 'eu', label: 'Europe', x: 488, y: 120, kw: ['germany', 'france', 'berlin', 'paris', 'spain', 'netherlands', 'ireland', 'europe'] },
  { id: 'mea', label: 'Middle East & Africa', x: 530, y: 185, kw: ['uae', 'dubai', 'saudi', 'israel', 'south africa', 'kenya'] },
  { id: 'apac', label: 'Asia-Pacific', x: 710, y: 165, kw: ['singapore', 'japan', 'australia', 'sydney', 'india', 'hong kong'] },
  { id: 'latam', label: 'Latin America', x: 270, y: 245, kw: ['brazil', 'argentina', 'mexico', 'chile', 'colombia'] },
];

function regionFor(text: string): string {
  const low = text.toLowerCase();
  return REGIONS.find((r) => r.kw.some((k) => low.includes(k)))?.id || 'uk';
}

export function OmDealsMapPage() {
  const pipelines = useLoad<OmPipeline[]>(() => omApi.getPipelines(), []);
  const deals = useLoad<OmDeal[]>(() => omApi.getDeals('all'), []);
  const companies = useLoad<any>(() => omApi.getCompanies(200), []);
  const [status, setStatus] = useState('all');
  const [region, setRegion] = useState('all');

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const dealRows = Array.isArray(deals.data) ? deals.data : [];
  const compRows: any[] = Array.isArray(companies.data) ? companies.data : Array.isArray(companies.data?.companies) ? companies.data.companies : [];

  const plotted = useMemo(() => {
    const byName = new Map<string, any>();
    compRows.forEach((c) => { if (c.name) byName.set(String(c.name).toLowerCase(), c); });
    return dealRows
      .filter((d) => status === 'all' || d.status === status)
      .map((d) => {
        const comp = d.contact_company ? byName.get(d.contact_company.toLowerCase()) : undefined;
        const loc = [comp?.city, comp?.country].filter(Boolean).join(', ');
        return { ...d, companyId: comp?.id, loc: loc || 'United Kingdom', regionId: regionFor(`${loc} ${d.contact_company || ''} ${d.name}`) };
      });
  }, [dealRows, compRows, status]);

  const counts = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    REGIONS.forEach((r) => map.set(r.id, { count: 0, value: 0 }));
    plotted.forEach((d) => {
      const c = map.get(d.regionId)!;
      c.count += 1;
      c.value += Number(d.value) || 0;
    });
    return map;
  }, [plotted]);

  const list = region === 'all' ? plotted : plotted.filter((d) => d.regionId === region);

  return (
    <Page>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <ViewTabs items={DEALS_TABS} activeId="map" />
        <select className="om-inline-input" style={{ marginBottom: 14 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="won">Win</option>
          <option value="lost">Lost</option>
        </select>
      </div>

      <div className="om-map-layout">
        <section className="om-card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="om-dt-title">Deals Map</h2>
            {region !== 'all' ? <button type="button" className="om-btn sm" onClick={() => setRegion('all')}>All regions</button> : null}
          </div>
          <svg viewBox="0 0 900 360" style={{ width: '100%', height: 'auto', background: 'var(--om-bg)', borderRadius: 10, border: '1px solid var(--om-border)' }} role="img" aria-label="Deals regional map">
            <path d="M70,80 L280,65 L260,185 L130,175 Z" fill="var(--om-card)" stroke="var(--om-border)" />
            <path d="M210,195 L320,210 L295,330 L225,315 Z" fill="var(--om-card)" stroke="var(--om-border)" />
            <path d="M405,65 L560,65 L550,150 L415,145 Z" fill="var(--om-card)" stroke="var(--om-border)" />
            <path d="M430,155 L585,155 L565,305 L455,295 Z" fill="var(--om-card)" stroke="var(--om-border)" />
            <path d="M590,75 L825,85 L810,255 L615,235 Z" fill="var(--om-card)" stroke="var(--om-border)" />
            {REGIONS.map((pin) => {
              const st = counts.get(pin.id) || { count: 0, value: 0 };
              const active = region === pin.id;
              const r = Math.min(34, Math.max(15, 15 + st.count * 3));
              return (
                <g key={pin.id} style={{ cursor: 'pointer' }} onClick={() => setRegion(active ? 'all' : pin.id)}>
                  <circle cx={pin.x} cy={pin.y} r={r} fill={active ? 'var(--om-primary)' : 'var(--om-indigo-soft)'} stroke="var(--om-indigo)" strokeWidth={active ? 2.5 : 1.5} />
                  <text x={pin.x} y={pin.y + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill={active ? 'var(--om-primary-fg)' : 'var(--om-fg)'}>{st.count}</text>
                  <text x={pin.x} y={pin.y + r + 14} textAnchor="middle" fontSize="11" fill="var(--om-muted)">{pin.label}</text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="om-card" style={{ padding: 18 }}>
          <h2 className="om-dt-title" style={{ marginBottom: 12 }}>
            {region === 'all' ? 'All regions' : REGIONS.find((r) => r.id === region)?.label} ({list.length})
          </h2>
          {deals.loading ? (
            <Spinner />
          ) : list.length === 0 ? (
            <EmptyState title="No deals in this region" description="Select another region or create a deal." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
              {list.map((d) => {
                const st = dealStatusPresentation(d.status);
                return (
                  <div key={d.id} className="om-kanban-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong style={{ fontSize: 13 }}>{d.name}</strong>
                      <strong style={{ fontSize: 13 }}>{(Number(d.value) || 0).toLocaleString('en-GB')} GBP</strong>
                    </div>
                    <div className="om-cell-sub">{stageName(pipeRows, d.pipeline_id, d.stage_id)} · {d.loc}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <StatusPill label={st.label} tone={st.tone} />
                      {d.companyId ? (
                        <Link href={`/app/prospecting/companies/${encodeURIComponent(d.companyId)}`} className="om-cell-sub">Company profile</Link>
                      ) : d.contact_id ? (
                        <Link href={`/app/prospecting/people/${encodeURIComponent(d.contact_id)}`} className="om-cell-sub">Person profile</Link>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}

export function OmCustomerTasksPage() {
  const tasks = useLoad<OmTask[]>(() => omApi.getTasks('all'), []);
  const contacts = useLoad<any>(() => omApi.getContacts(100), []);
  const [newOpen, setNewOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [contactId, setContactId] = useState('');
  const [saving, setSaving] = useState(false);

  const taskRows = Array.isArray(tasks.data) ? tasks.data : [];
  const contactRows = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];
  const today = new Date().toISOString().slice(0, 10);

  const toggle = async (rows: OmTask[], done: boolean) => {
    await act(async () => {
      await Promise.all(rows.map((t) => omApi.updateTask(t.id, { done })));
    }, `Updated ${rows.length} task(s)`);
    tasks.reload();
  };

  const create = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await act(
        () => omApi.createTask({ title: title.trim(), description: description.trim() || undefined, due_at: dueAt || null, contact_id: contactId || null }),
        'Task created',
      );
      if (res) {
        setTitle(''); setDescription(''); setDueAt(''); setContactId('');
        setNewOpen(false);
        tasks.reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const columns: OmColumnDef<OmTask>[] = useMemo(
    () => [
      {
        id: 'title',
        header: 'Task',
        accessor: (t) => t.title,
        cell: (t) => (
          <div className="om-row-title-cell">
            <IconTile><CheckSquare size={15} /></IconTile>
            <div>
              <div className="om-cell-main" style={t.done ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>{t.title}</div>
              {t.description ? <div className="om-cell-sub">{t.description.slice(0, 80)}</div> : null}
            </div>
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessor: (t) => (t.done ? 'Completed' : t.due_at && t.due_at.slice(0, 10) < today ? 'Overdue' : 'Open'),
        cell: (t) => {
          const overdue = !t.done && !!t.due_at && t.due_at.slice(0, 10) < today;
          return <StatusPill label={t.done ? 'Completed' : overdue ? 'Overdue' : 'Open'} tone={t.done ? 'win' : overdue ? 'lost' : 'open'} />;
        },
      },
      {
        id: 'customer',
        header: 'Customer',
        accessor: (t) => [t.first_name, t.last_name].filter(Boolean).join(' ') || t.email || '',
        cell: (t) =>
          t.contact_id ? (
            <Link href={`/app/prospecting/people/${encodeURIComponent(t.contact_id)}`}>
              {[t.first_name, t.last_name].filter(Boolean).join(' ') || t.email || 'View contact'}
            </Link>
          ) : (
            <span className="om-cell-sub">Unlinked</span>
          ),
      },
      {
        id: 'due_at',
        header: 'Due date',
        accessor: (t) => (t.due_at ? t.due_at.slice(0, 10) : ''),
        cell: (t) => (t.due_at ? t.due_at.slice(0, 10) : '—'),
      },
    ],
    [today],
  );

  return (
    <Page>
      {tasks.loading ? (
        <Spinner />
      ) : (
        <DataTable
          tableId="om-customer-tasks"
          title="Customer related tasks"
          rows={taskRows}
          columns={columns}
          rowKey={(t) => t.id}
          searchPlaceholder="Search tasks or customers…"
          exportFilename="customer-tasks.csv"
          onRefresh={() => tasks.reload()}
          primaryAction={
            <button type="button" className="om-btn primary" onClick={() => setNewOpen(true)}>
              New task
            </button>
          }
          quickFilters={[
            { id: 'open', label: 'Open', predicate: (t) => !t.done },
            { id: 'overdue', label: 'Overdue', predicate: (t) => !t.done && !!t.due_at && t.due_at.slice(0, 10) < today },
            { id: 'done', label: 'Completed', predicate: (t) => !!t.done },
          ]}
          bulkActions={[
            { id: 'done', label: 'Mark completed', primary: true, onRun: (rs) => toggle(rs, true) },
            { id: 'open', label: 'Reopen', onRun: (rs) => toggle(rs, false) },
          ]}
          rowActions={(t) => [
            { id: 'toggle', label: t.done ? 'Reopen task' : 'Mark complete', onClick: () => toggle([t], !t.done) },
            ...(t.contact_id ? [{ id: 'contact', label: 'View contact', href: `/app/prospecting/people/${encodeURIComponent(t.contact_id)}` }] : []),
          ]}
          emptyTitle="No customer tasks yet"
          emptyDescription="Create a task linked to a customer or contact to track follow-ups."
        />
      )}
      {newOpen ? (
        <Modal title="New customer task" onClose={() => setNewOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="Title"><Input value={title} onChange={setTitle} placeholder="Follow up on proposal" /></Field>
            <Field label="Description"><Input value={description} onChange={setDescription} placeholder="Optional notes…" /></Field>
            <div className="row" style={{ gap: 10 }}>
              <div style={{ flex: 1 }}><Field label="Due date"><Input value={dueAt} onChange={setDueAt} type="date" /></Field></div>
              <div style={{ flex: 1 }}>
                <Field label="Contact">
                  <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
                    <option value="">None</option>
                    {contactRows.map((c: any) => (
                      <option key={c.id} value={c.id}>{[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || c.id}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" className="btn secondary" onClick={() => setNewOpen(false)}>Cancel</button>
              <button type="button" className="btn" disabled={saving || !title.trim()} onClick={create}>{saving ? 'Saving…' : 'Create task'}</button>
            </div>
          </div>
        </Modal>
      ) : null}
    </Page>
  );
}
