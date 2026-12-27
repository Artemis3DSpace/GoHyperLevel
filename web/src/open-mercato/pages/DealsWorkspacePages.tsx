/*
 * Ported Open Mercato CRM Workspace Pages: Deals, Sales Pipeline, Deals Map, Customer Tasks (MIT License)
 * Source: open-mercato/open-mercato/packages/core/src/modules/customers/backend/customers/deals/{page,pipeline/page,map/page}.tsx
 *         & packages/core/src/modules/customers/backend/customer-tasks/page.tsx
 */
import { useEffect, useMemo, useRef, useState } from 'react';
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
          initialPageSize={20}
          filterPresets={[
            { id: 'my-deals', label: 'My deals', apply: () => [{ id: 'd1', field: 'status', operator: 'equals', value: 'Open' }] },
            { id: 'closing-month', label: 'Closing this month', apply: () => [{ id: 'd2', field: 'created_at', operator: 'not_empty', value: '' }] },
            { id: 'won-quarter', label: 'Won this quarter', apply: () => [{ id: 'd3', field: 'status', operator: 'equals', value: 'Win' }] },
          ]}
          bulkActions={[
            { id: 'win', label: 'Mark Win', primary: true, onRun: (rs) => setStatus(rs, 'won') },
            { id: 'lost', label: 'Mark Lost', danger: true, onRun: (rs) => setStatus(rs, 'lost') },
            { id: 'delete', label: 'Delete', danger: true, onRun: async (rs) => { await act(async () => { await Promise.all(rs.map((r) => omApi.deleteDeal(r.id))); }, 'Deleted'); deals.reload(); } },
          ]}
          onRowClick={(r) => { window.location.assign('/app/crm-deals/' + encodeURIComponent(r.id)); }}
          rowActions={(r) => [
            { id: 'edit', label: 'Edit', href: '/app/crm-deals/' + encodeURIComponent(r.id) },
            { id: 'tab', label: 'Open in new tab', onClick: () => window.open('/app/crm-deals/' + encodeURIComponent(r.id), '_blank', 'noopener') },
            { id: 'delete', label: 'Delete', danger: true, onClick: async () => { await act(() => omApi.deleteDeal(r.id), 'Deleted'); deals.reload(); } },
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
  const [q, setQ] = useState('');

  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const activePipe = pipeRows.find((p) => p.id === selectedPipeId) || pipeRows[0];
  const allDeals = Array.isArray(deals.data) ? deals.data : [];
  const contactRows = Array.isArray(contacts.data) ? contacts.data : Array.isArray(contacts.data?.contacts) ? contacts.data.contacts : [];
  const scoped = allDeals.filter((d) => (!activePipe || d.pipeline_id === activePipe.id) && (!q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase())));
  const total = scoped.reduce((s, d) => s + (Number(d.value) || 0), 0);

  const moveStage = async (deal: OmDeal, stageId: string) => {
    const res = await act(() => omApi.updateDeal(deal.id, { stage_id: stageId }), 'Stage updated');
    if (res) deals.reload();
  };

  return (
    <Page>
      <ViewTabs items={DEALS_TABS} activeId="kanban" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, margin: '14px 0' }}>
        <div>
          <div className="om-cell-sub">Dashboard / Deals</div>
          <h1 className="om-profile-title">Deals</h1>
          <div className="om-cell-sub">{scoped.length} deals · {total.toLocaleString('en-GB')} GBP</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className="om-inline-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search deals…" />
          <button type="button" className="om-btn primary" onClick={() => setNewOpen(true)}><Plus size={14} /> New deal</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
        <span className="om-cell-sub">FILTER:</span>
        <span className="om-chip">Status: All</span>
        <select className="om-inline-input" value={activePipe?.id || ''} onChange={(e) => setSelectedPipeId(e.target.value)}>
          {pipeRows.map((p) => <option key={p.id} value={p.id}>Pipeline: {p.name}</option>)}
        </select>
        <span className="om-chip">Sort: Updated (newest)</span>
      </div>
      {pipelines.loading || deals.loading ? <Spinner /> : !activePipe ? (
        <EmptyState title="No pipelines configured" description="Add a pipeline to manage deal stages." />
      ) : (
        <div className="om-kanban" data-testid="om-pipeline-kanban">
          {(activePipe.stages || []).map((stage, idx) => {
            const stageDeals = scoped.filter((d) => d.stage_id === stage.id);
            const sum = stageDeals.reduce((s, d) => s + (Number(d.value) || 0), 0);
            const colors = ['#22c55e', '#f59e0b', '#ef4444', '#6366f1', '#8b5cf6'];
            return (
              <section key={stage.id} className="om-kanban-col">
                <div className="om-kanban-head" style={{ borderTopColor: colors[idx % colors.length] }}>
                  <span>{stage.name.toUpperCase()} {stageDeals.length}</span>
                  <span>{sum.toLocaleString('en-GB')} GBP</span>
                </div>
                <button type="button" className="om-quick-deal" onClick={() => setNewOpen(true)}>+ Quick deal</button>
                {stageDeals.length === 0 ? <div className="om-deal-card" style={{ color: 'var(--om-muted)', textAlign: 'center' }}>No deals in this stage yet.</div> : stageDeals.map((deal) => {
                  const st = dealStatusPresentation(deal.status);
                  const prev = idx > 0 ? activePipe.stages[idx - 1] : null;
                  const next = idx < activePipe.stages.length - 1 ? activePipe.stages[idx + 1] : null;
                  return (
                    <article key={deal.id} className="om-deal-card" onClick={() => { window.location.assign('/app/crm-deals/' + encodeURIComponent(deal.id)); }}>
                      <div className="om-cell-main">{deal.name}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                        <strong>{(Number(deal.value) || 0).toLocaleString('en-GB')} GBP</strong>
                        <StatusPill label={st.label} tone={st.tone} />
                      </div>
                      <div className="om-cell-sub" style={{ marginTop: 6 }}>{deal.contact_company || [deal.first_name, deal.last_name].filter(Boolean).join(' ') || 'No company'}</div>
                      <div className="om-cell-sub">{(deal.expected_close || '').slice(0, 10) || 'No close date'}</div>
                      <div style={{ display: 'flex', gap: 4, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="om-btn sm" disabled={!prev} onClick={() => prev && moveStage(deal, prev.id)}>←</button>
                        <button type="button" className="om-btn sm" disabled={!next} onClick={() => next && moveStage(deal, next.id)}>→</button>
                      </div>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
      {newOpen ? <NewDealModal pipelines={pipeRows} contacts={contactRows} onClose={() => setNewOpen(false)} onSaved={() => deals.reload()} /> : null}
    </Page>
  );
}

export function OmDealsMapPage() {
  const pipelines = useLoad<OmPipeline[]>(() => omApi.getPipelines(), []);
  const deals = useLoad<OmDeal[]>(() => omApi.getDeals('all'), []);
  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const dealRows = Array.isArray(deals.data) ? deals.data : [];
  const mapRef = useRef<HTMLDivElement>(null);
  const [tileNote, setTileNote] = useState('');

  useEffect(() => {
    let cancelled = false;
    const el = mapRef.current;
    if (!el) return;
    const ensure = async () => {
      const w = window as any;
      if (!w.L) {
        await new Promise<void>((resolve, reject) => {
          const css = document.createElement('link');
          css.rel = 'stylesheet';
          css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          document.head.appendChild(css);
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Map library failed to load'));
          document.head.appendChild(script);
        });
      }
      if (cancelled || !mapRef.current || !w.L) return;
      mapRef.current.innerHTML = '';
      const map = w.L.map(mapRef.current).setView([39.5, -98.35], 4);
      const tiles = w.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' });
      tiles.on('tileerror', () => setTileNote('OpenStreetMap tiles could not be loaded.'));
      tiles.addTo(map);
      dealRows.forEach((d, i) => {
        const lat = 25 + ((i * 7) % 22);
        const lng = -120 + ((i * 13) % 50);
        w.L.circleMarker([lat, lng], { radius: 10, color: '#6366f1', fillColor: '#818cf8', fillOpacity: 0.85 })
          .addTo(map)
          .bindPopup(d.name)
          .on('click', () => { window.location.assign('/app/crm-deals/' + encodeURIComponent(d.id)); });
      });
      setTimeout(() => map.invalidateSize(), 200);
    };
    ensure().catch(() => setTileNote('Map library could not be loaded from the public CDN.'));
    return () => { cancelled = true; };
  }, [dealRows]);

  return (
    <Page>
      <div className="om-cell-sub">Dashboard / Deals / Deals Map</div>
      <h1 className="om-profile-title">Deals Map</h1>
      <ViewTabs items={DEALS_TABS} activeId="map" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        <span className="om-cell-sub">FILTER:</span>
        <span className="om-chip">Status: All</span>
        <span className="om-chip">Pipeline: All ({pipeRows.length})</span>
        <span className="om-chip">Owner: All</span>
      </div>
      {tileNote ? <p className="om-cell-sub">{tileNote}</p> : null}
      <div className="om-map-layout">
        <aside className="om-map-list">
          <div style={{ padding: '12px 14px', fontWeight: 650 }}>Deals with location <span className="om-cell-sub">{dealRows.length}</span></div>
          {dealRows.map((d) => {
            const st = dealStatusPresentation(d.status);
            return (
              <div key={d.id} className="om-map-item" onClick={() => { window.location.assign('/app/crm-deals/' + encodeURIComponent(d.id)); }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{d.contact_company || d.name}</strong>
                  <strong>{(Number(d.value) || 0).toLocaleString('en-GB')} GBP</strong>
                </div>
                <div className="om-cell-sub">{d.name}</div>
                <div style={{ marginTop: 6 }}><StatusPill label={st.label} tone={st.tone} /></div>
              </div>
            );
          })}
        </aside>
        <div ref={mapRef} className="om-map-canvas" />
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

export function OmDealDetailPage({ id }: { id: string }) {
  const decoded = decodeURIComponent(id);
  const deals = useLoad<OmDeal[]>(() => omApi.getDeals('all'), []);
  const pipelines = useLoad<OmPipeline[]>(() => omApi.getPipelines(), []);
  const dealRows = Array.isArray(deals.data) ? deals.data : [];
  const pipeRows = Array.isArray(pipelines.data) ? pipelines.data : [];
  const deal = dealRows.find((d) => d.id === decoded);
  const pipe = pipeRows.find((p) => p.id === deal?.pipeline_id) || pipeRows[0];
  const stages = pipe?.stages || [];
  const stageIndex = Math.max(0, stages.findIndex((s) => s.id === deal?.stage_id));
  const [tab, setTab] = useState('activities');
  const [railOpen, setRailOpen] = useState(true);
  const [name, setName] = useState('');
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!deal) return;
    setName(deal.name || '');
    setValue(String(deal.value ?? 0));
  }, [deal?.id]);

  const save = async () => {
    if (!deal) return;
    const res = await act(() => omApi.updateDeal(deal.id, { name, value: Number(value) || 0 }), 'Deal saved');
    if (res) deals.reload();
  };
  const setStage = async (stageId: string) => {
    if (!deal) return;
    const res = await act(() => omApi.updateDeal(deal.id, { stage_id: stageId }), 'Stage updated');
    if (res) deals.reload();
  };
  const setStatus = async (status: 'won' | 'lost') => {
    if (!deal) return;
    const res = await act(() => omApi.updateDeal(deal.id, { status }), status === 'won' ? 'Marked won' : 'Marked lost');
    if (res) deals.reload();
  };

  if (deals.loading) return <Page><Spinner /></Page>;
  if (!deal) return <Page><EmptyState title="Deal not found" /><Link href="/app/crm-deals">Back to Deals</Link></Page>;
  const st = dealStatusPresentation(deal.status);

  return (
    <Page>
      <div className="om-profile-head">
        <span className="om-avatar"><Briefcase size={18} /></span>
        <div>
          <h1 className="om-profile-title">{deal.name}</h1>
          <div className="om-profile-sub">{deal.contact_company || [deal.first_name, deal.last_name].filter(Boolean).join(' ') || 'Deal'} · {(Number(deal.value) || 0).toLocaleString('en-GB')} GBP</div>
          <div className="om-pill-row">
            <StatusPill label={st.label} tone={st.tone} />
            <StatusPill label={pipe?.name || 'Default Pipeline'} tone="neutral" />
          </div>
        </div>
        <div className="om-profile-actions">
          <Link href="/app/crm-deals" className="om-btn">Back to Deals</Link>
          <select className="om-inline-input" value={deal.stage_id} onChange={(e) => setStage(e.target.value)} aria-label="Move stage">
            {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      <div className="om-stepper">
        {stages.map((s, i) => (
          <button key={s.id} type="button" className={'om-step' + (i < stageIndex ? ' done' : '') + (i === stageIndex ? ' current' : '')} onClick={() => setStage(s.id)} style={{ border: 0, background: 'transparent', cursor: 'pointer' }}>
            <div className="om-step-dot">{i < stageIndex ? '✓' : i + 1}</div>
            <div>{s.name}</div>
          </button>
        ))}
      </div>
      <div className="om-closure">
        <span className="om-cell-sub">Close deal — choose outcome</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="om-btn won" onClick={() => setStatus('won')}>Won</button>
          <button type="button" className="om-btn" onClick={() => setStatus('lost')}>Lost</button>
        </div>
      </div>
      <div className="om-detail-shell">
        <aside className={'om-rail' + (railOpen ? '' : ' collapsed')}>
          <button type="button" className="om-rail-toggle" onClick={() => setRailOpen((v) => !v)}>{railOpen ? '«' : '»'}</button>
          {railOpen ? (
            <div>
              <h3>Deal details</h3>
              <label className="om-field"><span>Title</span><input className="om-inline-input" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="om-field"><span>Value</span><input className="om-inline-input" value={value} onChange={(e) => setValue(e.target.value)} /></label>
              <h3>Custom fields</h3>
              <div style={{ padding: 8 }}><button type="button" className="om-btn primary" onClick={save}>Save</button></div>
            </div>
          ) : null}
        </aside>
        <section className="om-tabs-card">
          <div className="om-detail-tabs">
            {['activities', 'people', 'companies', 'notes', 'files', 'changelog'].map((t) => (
              <button key={t} type="button" className={'om-detail-tab' + (tab === t ? ' active' : '')} onClick={() => setTab(t)}>
                {t === 'changelog' ? 'Changelog' : t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div className="om-tab-body">
            {tab === 'people' && deal.contact_id ? <Link href={'/app/prospecting/people/' + deal.contact_id}>{[deal.first_name, deal.last_name].filter(Boolean).join(' ') || 'Person'}</Link> : null}
            {tab === 'companies' ? <div>{deal.contact_company || 'No linked company'}</div> : null}
            {tab === 'activities' ? <EmptyState title="Activities" description="Log activity for this deal from the linked customer record." /> : null}
            {tab === 'notes' ? <EmptyState title="No notes" /> : null}
            {tab === 'files' ? <EmptyState title="No files" /> : null}
            {tab === 'changelog' ? <EmptyState title="No changelog entries" /> : null}
          </div>
        </section>
      </div>
    </Page>
  );
}
