/*
 * Original Open Mercato 0.9.0 People, Companies, and profile layouts (MIT License)
 * Source: open-mercato/open-mercato v0.9.0 customers people/companies pages.
 * Wired to GoHyperLevel PostgreSQL APIs. Customer-facing copy has no internal product branding.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Bookmark, Building2, Hash, Sparkles, StickyNote, UserRound, Users, BarChart3 } from 'lucide-react';
import { Field as UiField, Input, Modal, Spinner, act, toast, toastError, useLoad } from '../../ui';
import {
  CataloguePanel,
  GtmKind,
  attributionLabel,
  errorText,
  formatCost,
  loadRecord,
  storeRecord,
  type GtmAttribution,
  type GtmRecord,
} from '../../pages/GtmKit';
import { Link, useRouter } from '../compat/next-shim';
import { omApi } from '../compat/api-adapter';
import { DataTable, type OmColumnDef, type OmFilterRule } from '../ui/DataTable';
import { EmptyState, IconTile, Page, StatusPill } from '../ui/Primitives';


function useGtmStatusPill() {
  const st = useLoad<any>(() => omApi.gtmStatus(), []);
  const enabled = !!st.data?.execution?.enabled;
  return (
    <StatusPill
      label={st.loading ? 'Checking providers…' : enabled ? 'Live search ready' : 'Search paused (spend ceiling)'}
      tone={enabled ? 'win' : 'neutral'}
    />
  );
}

function asList(data: any, key: string): any[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data[key])) return data[key];
  return [];
}

function personName(c: any): string {
  return [c?.first_name, c?.last_name].filter(Boolean).join(' ').trim() || c?.name || c?.email || 'Unnamed person';
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '•';
}

function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="om-modal-backdrop" onClick={onClose}>
      <div className="om-modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

function ExternalDrawer({ kind, onClose, onSaved }: { kind: 'people' | 'companies'; onClose: () => void; onSaved: () => void }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [message, setMessage] = useState('');

  const run = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await omApi.gtmSearch({ kind, query, limit: 25 });
      const list: GtmRecord[] = Array.isArray(res.results) ? res.results : [];
      list.forEach((r) => storeRecord(kind, { ...r, _attribution: r._attribution || res.attribution }));
      setResults(list);
      setAttribution(res.attribution || null);
      if (!list.length) setMessage('No external records returned.');
    } catch (e: any) {
      setResults([]);
      setMessage(e?.message || 'External search is paused.');
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (!results.length) return;
    const out = await act(() => omApi.gtmBulkSave({ kind, records: results, attribution }), 'Saved to CRM');
    if (out) {
      onSaved();
      onClose();
    }
  };

  return (
    <aside className="om-drawer" role="dialog" aria-label={kind === 'people' ? 'Find external people' : 'Find external companies'}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <strong>{kind === 'people' ? 'Find external people' : 'Find external companies'}</strong>
        <button type="button" className="om-btn sm" onClick={onClose}>Close</button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input className="om-inline-input" style={{ flex: 1 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={kind === 'people' ? 'Name, role, or domain' : 'Keyword, domain, or industry'} onKeyDown={(e) => e.key === 'Enter' && run()} />
        <button type="button" className="om-btn primary" disabled={loading} onClick={run}>{loading ? 'Searching…' : 'Search'}</button>
      </div>
      {message ? <p style={{ color: 'var(--om-muted)' }}>{message}</p> : null}
      <div style={{ display: 'grid', gap: 8 }}>
        {results.map((r, i) => (
          <div key={r.key || i} style={{ border: '1px solid var(--om-border)', borderRadius: 10, padding: 10 }}>
            <div className="om-cell-main">{kind === 'people' ? (r.full_name || r.name || [r.first_name, r.last_name].filter(Boolean).join(' ')) : (r.name || r.domain)}</div>
            <div className="om-cell-sub">{r.email || r.domain || r.company_name || ''}</div>
          </div>
        ))}
      </div>
      {results.length ? (
        <button type="button" className="om-btn primary" style={{ marginTop: 12 }} onClick={save}>Save results to CRM</button>
      ) : null}
    </aside>
  );
}

export function OmFindPeoplePage() {
  const router = useRouter();
  const list = useLoad<any>(() => omApi.getContacts(500), []);
  const rows = asList(list.data, 'contacts');
  const [createOpen, setCreateOpen] = useState(false);
  const [externalOpen, setExternalOpen] = useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', company: '' });

  const create = async () => {
    const out = await act(() => omApi.createContact(form), 'Person created');
    if (out) {
      setCreateOpen(false);
      setForm({ first_name: '', last_name: '', email: '', phone: '', company: '' });
      list.reload();
    }
  };

  const remove = async (targets: any[]) => {
    await act(async () => { await Promise.all(targets.map((r) => omApi.deleteContact(r.id))); }, 'Deleted');
    list.reload();
  };

  const columns: OmColumnDef<any>[] = useMemo(() => [
    { id: 'name', header: 'Name', accessor: (r) => personName(r), cell: (r) => <span className="om-cell-main">{personName(r)}</span> },
    { id: 'email', header: 'Email', accessor: (r) => r.email || '' },
    {
      id: 'status',
      header: 'Status',
      accessor: (r) => (r.dnd ? 'Inactive' : 'Active'),
      cell: (r) => <StatusPill label={r.dnd ? 'Inactive' : 'Active'} tone={r.dnd ? 'neutral' : 'win'} />,
    },
    { id: 'lifecycle', header: 'Lifecycle stage', accessor: (r) => r.lifecycle_stage || r.custom?.lifecycle_stage || 'Customer', cell: (r) => <StatusPill label={r.lifecycle_stage || r.custom?.lifecycle_stage || 'Customer'} tone="open" /> },
    { id: 'next', header: 'Next interaction', accessor: (r) => r.next_activity_at || r.last_activity_at || '', cell: (r) => <span>{r.next_activity_at ? String(r.next_activity_at).slice(0, 10) : 'Not set'}</span> },
    { id: 'source', header: 'Source', accessor: (r) => r.source || '', cell: (r) => r.source ? <StatusPill label={r.source} tone="neutral" /> : <span>Not set</span> },
    { id: 'job', header: 'Job title', accessor: (r) => r.custom?.job_title || r.job_title || '', defaultVisible: false },
    { id: 'department', header: 'Department', accessor: (r) => r.custom?.department || '', defaultVisible: false },
    { id: 'owner', header: 'Owner', accessor: (r) => r.assigned_to || '', defaultVisible: false },
    { id: 'linkedin', header: 'LinkedIn', accessor: (r) => r.custom?.linkedin || r.website || '', defaultVisible: false },
    { id: 'phone', header: 'Phone', accessor: (r) => r.phone || '', defaultVisible: false },
    { id: 'company', header: 'Company', accessor: (r) => r.company || '', defaultVisible: false },
  ], []);

  return (
    <Page>
      <DataTable
        tableId="om-people-crm-v090"
        title="People"
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by name, email, phone…"
        exportFilename="people.csv"
        onRefresh={() => list.reload()}
        initialPageSize={20}
        headerExtra={<button type="button" className="om-btn" onClick={() => setExternalOpen(true)}>Find external people</button>}
        primaryAction={<button type="button" className="om-btn primary" onClick={() => setCreateOpen(true)}>New Person</button>}
        filterPresets={[
          { id: 'recently-active', label: 'Recently active', apply: (): OmFilterRule[] => [{ id: 'p1', field: 'next', operator: 'not_empty', value: '' }] },
          { id: 'my-contacts', label: 'My contacts', apply: (): OmFilterRule[] => [{ id: 'p2', field: 'owner', operator: 'not_empty', value: '' }] },
          { id: 'hot-leads', label: 'Hot leads', apply: (): OmFilterRule[] => [{ id: 'p3', field: 'lifecycle', operator: 'contains', value: 'lead' }] },
          { id: 'stale-30', label: 'Stale > 30 days', apply: (): OmFilterRule[] => [{ id: 'p4', field: 'next', operator: 'is_empty', value: '' }] },
        ]}
        bulkActions={[{ id: 'delete', label: 'Delete selected', danger: true, onRun: remove }]}
        onRowClick={(r) => router.push('/app/prospecting/people/' + encodeURIComponent(r.id))}
        rowActions={(r) => [
          { id: 'view', label: 'View details', href: '/app/prospecting/people/' + encodeURIComponent(r.id) },
          { id: 'tab', label: 'Open in new tab', onClick: () => window.open('/app/prospecting/people/' + encodeURIComponent(r.id), '_blank', 'noopener') },
          { id: 'delete', label: 'Delete', danger: true, onClick: () => remove([r]) },
        ]}
        emptyTitle="No people yet"
        emptyDescription="Create a person or find external people to populate this table."
      />
      {createOpen ? (
        <ModalShell title="New Person" onClose={() => setCreateOpen(false)}>
          <div className="om-form-grid">
            <label>First name<input className="om-inline-input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></label>
            <label>Last name<input className="om-inline-input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></label>
            <label>Email<input className="om-inline-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label>Phone<input className="om-inline-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label>Company<input className="om-inline-input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="om-btn" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button type="button" className="om-btn primary" onClick={create}>Create</button>
            </div>
          </div>
        </ModalShell>
      ) : null}
      {externalOpen ? <ExternalDrawer kind="people" onClose={() => setExternalOpen(false)} onSaved={() => list.reload()} /> : null}
    </Page>
  );
}

export function OmFindCompaniesPage() {
  const router = useRouter();
  const list = useLoad<any>(() => omApi.getCompanies(500), []);
  const rows = asList(list.data, 'companies');
  const [createOpen, setCreateOpen] = useState(false);
  const [externalOpen, setExternalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', domain: '', phone: '', website: '', industry: '' });

  const create = async () => {
    const out = await act(() => omApi.createCompany(form), 'Company created');
    if (out) {
      setCreateOpen(false);
      setForm({ name: '', domain: '', phone: '', website: '', industry: '' });
      list.reload();
    }
  };
  const remove = async (targets: any[]) => {
    await act(async () => { await Promise.all(targets.map((r) => omApi.deleteCompany(r.id))); }, 'Deleted');
    list.reload();
  };

  const columns: OmColumnDef<any>[] = useMemo(() => [
    { id: 'name', header: 'Name', accessor: (r) => r.name || '', cell: (r) => <span className="om-cell-main">{r.name}</span> },
    { id: 'email', header: 'Email', accessor: (r) => r.email || r.custom?.email || '' },
    { id: 'status', header: 'Status', accessor: () => 'Active', cell: () => <StatusPill label="Active" tone="win" /> },
    { id: 'lifecycle', header: 'Lifecycle stage', accessor: (r) => r.lifecycle_stage || 'Customer', cell: (r) => <StatusPill label={r.lifecycle_stage || 'Customer'} tone="open" /> },
    { id: 'next', header: 'Next interaction', accessor: (r) => r.updated_at || '', cell: () => <span>Not set</span> },
    { id: 'source', header: 'Source', accessor: (r) => r.source || '', cell: (r) => r.source ? <StatusPill label={r.source} tone="neutral" /> : <span>Not set</span> },
    { id: 'domain', header: 'Domain', accessor: (r) => r.domain || '', defaultVisible: false },
    { id: 'website', header: 'Website', accessor: (r) => r.website || '', defaultVisible: false },
    { id: 'industry', header: 'Industry', accessor: (r) => r.industry || '', defaultVisible: false },
    { id: 'size', header: 'Company size', accessor: (r) => r.size || '', defaultVisible: false },
    { id: 'revenue', header: 'Annual revenue', accessor: (r) => r.custom?.annual_revenue || '', defaultVisible: false },
    { id: 'phone', header: 'Primary phone', accessor: (r) => r.phone || '', defaultVisible: false },
    { id: 'owner', header: 'Owner', accessor: (r) => r.owner_name || r.owner_id || '', defaultVisible: false },
  ], []);

  return (
    <Page>
      <DataTable
        tableId="om-companies-crm-v090"
        title="Companies"
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by name, email, phone…"
        exportFilename="companies.csv"
        onRefresh={() => list.reload()}
        initialPageSize={20}
        headerExtra={<button type="button" className="om-btn" onClick={() => setExternalOpen(true)}>Find external companies</button>}
        primaryAction={<button type="button" className="om-btn primary" onClick={() => setCreateOpen(true)}>New Company</button>}
        filterPresets={[
          { id: 'my-accounts', label: 'My accounts', apply: (): OmFilterRule[] => [{ id: 'c1', field: 'owner', operator: 'not_empty', value: '' }] },
          { id: 'recently-created', label: 'Recently created', apply: (): OmFilterRule[] => [{ id: 'c2', field: 'name', operator: 'not_empty', value: '' }] },
          { id: 'inactive-60', label: 'Inactive > 60 days', apply: (): OmFilterRule[] => [{ id: 'c3', field: 'next', operator: 'is_empty', value: '' }] },
        ]}
        bulkActions={[{ id: 'delete', label: 'Delete selected', danger: true, onRun: remove }]}
        onRowClick={(r) => router.push('/app/prospecting/companies/' + encodeURIComponent(r.id))}
        rowActions={(r) => [
          { id: 'view', label: 'View details', href: '/app/prospecting/companies/' + encodeURIComponent(r.id) },
          { id: 'tab', label: 'Open in new tab', onClick: () => window.open('/app/prospecting/companies/' + encodeURIComponent(r.id), '_blank', 'noopener') },
          { id: 'delete', label: 'Delete', danger: true, onClick: () => remove([r]) },
        ]}
        emptyTitle="No companies yet"
        emptyDescription="Create a company or find external companies to populate this table."
      />
      {createOpen ? (
        <ModalShell title="New Company" onClose={() => setCreateOpen(false)}>
          <div className="om-form-grid">
            <label>Name<input className="om-inline-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Domain<input className="om-inline-input" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} /></label>
            <label>Phone<input className="om-inline-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label>Website<input className="om-inline-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label>
            <label>Industry<input className="om-inline-input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="om-btn" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button type="button" className="om-btn primary" onClick={create}>Create</button>
            </div>
          </div>
        </ModalShell>
      ) : null}
      {externalOpen ? <ExternalDrawer kind="companies" onClose={() => setExternalOpen(false)} onSaved={() => list.reload()} /> : null}
    </Page>
  );
}

function DetailTabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="om-detail-tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={active === t.id} className={'om-detail-tab' + (active === t.id ? ' active' : '')} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="om-field">
      <span>{label}</span>
      <input className="om-inline-input" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function OmPersonProfilePage({ id }: { id: string }) {
  const decoded = decodeURIComponent(id);
  const [crm, setCrm] = useState<any>(null);
  const [external, setExternal] = useState<GtmRecord | null>(() => loadRecord('people', decoded));
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('activities');
  const [railOpen, setRailOpen] = useState(true);
  const [section, setSection] = useState('personal');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  const deals = useLoad<any[]>(() => omApi.getDeals('all'), []);
  const companies = useLoad<any>(() => omApi.getCompanies(200), []);

  const reload = () => {
    setLoading(true);
    omApi.getContact(decoded).then((res) => {
      const entity = res?.contact || res;
      setCrm(entity);
      setDraft({
        first_name: entity.first_name || '',
        last_name: entity.last_name || '',
        email: entity.email || '',
        phone: entity.phone || '',
        company: entity.company || '',
        source: entity.source || '',
        address: entity.address || '',
        city: entity.city || '',
        country: entity.country || '',
        job_title: entity.custom?.job_title || '',
      });
    }).catch(() => setCrm(null)).finally(() => setLoading(false));
  };
  useEffect(() => { reload(); }, [decoded]);

  const name = crm ? personName(crm) : (external?.full_name || external?.name || 'Person');
  const notes = Array.isArray(crm?.notes) ? crm.notes : [];
  const activities = Array.isArray(crm?.activities) ? crm.activities : [];
  const tasks = Array.isArray(crm?.tasks) ? crm.tasks : [];
  const relatedDeals = (Array.isArray(deals.data) ? deals.data : []).filter((d) => d.contact_id === decoded);
  const relatedCompanies = asList(companies.data, 'companies').filter((c) => crm?.company && String(c.name).toLowerCase() === String(crm.company).toLowerCase());

  const save = async () => {
    if (!crm?.id) return;
    const out = await act(() => omApi.updateContact(crm.id, {
      first_name: draft.first_name,
      last_name: draft.last_name,
      email: draft.email,
      phone: draft.phone,
      company: draft.company,
      source: draft.source,
      address: draft.address,
      city: draft.city,
      country: draft.country,
      custom: { ...(crm.custom || {}), job_title: draft.job_title },
    }), 'Person saved');
    if (out) reload();
  };

  const enrich = async () => {
    try {
      const res = await omApi.gtmEnrich({ kind: 'people', record: crm || external || { key: decoded } });
      if (res?.record) {
        storeRecord('people', { ...res.record, key: decoded });
        setExternal(res.record);
      }
      toast('Enrichment finished');
      reload();
    } catch (e) { toastError(e); }
  };

  const addNote = async () => {
    if (!note.trim() || !crm?.id) return;
    const out = await act(() => omApi.addContactNote(crm.id, note.trim()), 'Note added');
    if (out) { setNote(''); reload(); }
  };

  if (loading && !crm) return <Page><Spinner /></Page>;

  const tabs = [
    { id: 'activities', label: 'Activities' },
    { id: 'emails', label: 'Emails' },
    { id: 'deals', label: 'Deals' + (relatedDeals.length ? ' ' + relatedDeals.length : '') },
    { id: 'companies', label: 'Companies' + (relatedCompanies.length ? ' ' + relatedCompanies.length : '') },
    { id: 'addresses', label: 'Addresses' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'changelog', label: 'Change log' },
    { id: 'files', label: 'Files' },
  ];

  return (
    <Page>
      <div className="om-profile-head">
        <span className="om-avatar">{initials(name)}</span>
        <div>
          <h1 className="om-profile-title">{name}</h1>
          <div className="om-profile-sub">{[draft.job_title, draft.company].filter(Boolean).join(' at ') || draft.email || 'Person profile'}</div>
          <div className="om-pill-row">
            <StatusPill label={crm?.dnd ? 'Inactive' : 'Active'} tone="win" />
            {draft.source ? <StatusPill label={draft.source} tone="neutral" /> : null}
          </div>
        </div>
        <div className="om-profile-actions">
          <Link href="/app/find-people" className="om-btn">Back to People</Link>
          <button type="button" className="om-btn" onClick={save} disabled={!crm}>Save</button>
          <button type="button" className="om-btn" onClick={enrich}>Enrich</button>
        </div>
      </div>

      <div className="om-detail-shell">
        <aside className={'om-rail' + (railOpen ? '' : ' collapsed')}>
          <button type="button" className="om-rail-toggle" aria-label={railOpen ? 'Collapse form' : 'Expand form'} onClick={() => setRailOpen((v) => !v)}>{railOpen ? '«' : '»'}</button>
          <button type="button" className={'om-rail-icon' + (section === 'personal' ? ' active' : '')} title="Personal data" onClick={() => { setSection('personal'); setRailOpen(true); }}><UserRound size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'company' ? ' active' : '')} title="Company & role" onClick={() => { setSection('company'); setRailOpen(true); }}><Building2 size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'custom' ? ' active' : '')} title="Custom attributes" onClick={() => { setSection('custom'); setRailOpen(true); }}><Hash size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'roles' ? ' active' : '')} title="My roles" onClick={() => { setSection('roles'); setRailOpen(true); }}><Users size={16} /></button>
          {railOpen ? (
            <div>
              {section === 'personal' ? (
                <>
                  <h3>Personal data</h3>
                  <Field label="First name" value={draft.first_name || ''} onChange={(v) => setDraft({ ...draft, first_name: v })} />
                  <Field label="Last name" value={draft.last_name || ''} onChange={(v) => setDraft({ ...draft, last_name: v })} />
                  <Field label="Email" value={draft.email || ''} onChange={(v) => setDraft({ ...draft, email: v })} />
                  <Field label="Phone" value={draft.phone || ''} onChange={(v) => setDraft({ ...draft, phone: v })} />
                </>
              ) : null}
              {section === 'company' ? (
                <>
                  <h3>Company & role</h3>
                  <Field label="Company" value={draft.company || ''} onChange={(v) => setDraft({ ...draft, company: v })} />
                  <Field label="Job title" value={draft.job_title || ''} onChange={(v) => setDraft({ ...draft, job_title: v })} />
                  <Field label="Source" value={draft.source || ''} onChange={(v) => setDraft({ ...draft, source: v })} />
                </>
              ) : null}
              {section === 'custom' ? <><h3>Custom attributes</h3><p style={{ padding: '0 8px', color: 'var(--om-muted)' }}>Custom fields saved with the person record.</p></> : null}
              {section === 'roles' ? <><h3>My roles</h3><p style={{ padding: '0 8px', color: 'var(--om-muted)' }}>No roles assigned.</p></> : null}
              <div style={{ padding: 8 }}><button type="button" className="om-btn primary" onClick={save} disabled={!crm}>Save</button></div>
            </div>
          ) : null}
        </aside>
        <section className="om-tabs-card">
          <DetailTabs tabs={tabs} active={tab} onChange={setTab} />
          <div className="om-tab-body">
            {tab === 'activities' ? (
              activities.length ? activities.map((a: any) => <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--om-border)' }}><strong>{a.type}</strong> {a.summary}<div className="om-cell-sub">{a.created_at}</div></div>) : <EmptyState title="No activities yet" description="Activities linked to this person appear here." />
            ) : null}
            {tab === 'emails' ? <EmptyState title="No email threads" description="Email threads linked to this person appear here." /> : null}
            {tab === 'deals' ? (relatedDeals.length ? relatedDeals.map((d) => <div key={d.id} style={{ padding: '8px 0' }}><Link href={'/app/crm-deals/' + d.id}>{d.name}</Link></div>) : <EmptyState title="No deals" />) : null}
            {tab === 'companies' ? (relatedCompanies.length ? relatedCompanies.map((c) => <div key={c.id} style={{ padding: '8px 0' }}><Link href={'/app/prospecting/companies/' + c.id}>{c.name}</Link></div>) : <EmptyState title="No linked companies" />) : null}
            {tab === 'addresses' ? <div>{[draft.address, draft.city, draft.country].filter(Boolean).join(', ') || 'No address on file.'}</div> : null}
            {tab === 'tasks' ? (tasks.length ? tasks.map((t: any) => <div key={t.id} style={{ padding: '8px 0' }}>{t.title}</div>) : <EmptyState title="No tasks" />) : null}
            {tab === 'changelog' ? <EmptyState title="No change log entries" description="Record history appears here when available." /> : null}
            {tab === 'files' ? <EmptyState title="No files" /> : null}
            {tab === 'activities' ? (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 650, marginBottom: 8 }}>Notes</div>
                {notes.map((n: any) => <div key={n.id} style={{ padding: '6px 0' }}>{n.body}</div>)}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input className="om-inline-input" style={{ flex: 1 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
                  <button type="button" className="om-btn" onClick={addNote}>Add note</button>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </Page>
  );
}

export function OmCompanyProfilePage({ id }: { id: string }) {
  const decoded = decodeURIComponent(id);
  const [crm, setCrm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('people');
  const [railOpen, setRailOpen] = useState(true);
  const [section, setSection] = useState('identity');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');

  const reload = () => {
    setLoading(true);
    omApi.getCompany(decoded).then((res) => {
      const entity = res?.company || res;
      setCrm(entity);
      setDraft({
        name: entity.name || '',
        domain: entity.domain || '',
        phone: entity.phone || '',
        website: entity.website || '',
        industry: entity.industry || '',
        size: entity.size || '',
        lifecycle_stage: entity.lifecycle_stage || '',
        description: entity.description || '',
        address: entity.address || '',
        city: entity.city || '',
        country: entity.country || '',
        source: entity.source || '',
      });
    }).catch(() => setCrm(null)).finally(() => setLoading(false));
  };
  useEffect(() => { reload(); }, [decoded]);

  const people = Array.isArray(crm?.contacts) ? crm.contacts : [];
  const deals = Array.isArray(crm?.deals) ? crm.deals : [];
  const notes = Array.isArray(crm?.notes) ? crm.notes : [];
  const timeline = Array.isArray(crm?.timeline) ? crm.timeline : [];
  const activeDeals = deals.filter((d: any) => d.status !== 'lost' && d.status !== 'won');
  const activeValue = Number(crm?.deals_value ?? activeDeals.reduce((n: number, d: any) => n + (Number(d.value) || 0), 0));

  const save = async () => {
    if (!crm?.id) return;
    const out = await act(() => omApi.updateCompany(crm.id, { ...draft }), 'Company saved');
    if (out) reload();
  };
  const enrich = async () => {
    try {
      await omApi.gtmEnrich({ kind: 'companies', record: crm || { key: decoded, domain: draft.domain } });
      toast('Enrichment finished');
      reload();
    } catch (e) { toastError(e); }
  };
  const addNote = async () => {
    if (!note.trim() || !crm?.id) return;
    const out = await act(() => omApi.addCompanyNote(crm.id, note.trim()), 'Note added');
    if (out) { setNote(''); reload(); }
  };

  if (loading && !crm) return <Page><Spinner /></Page>;
  if (!crm) return <Page><EmptyState title="Company not found" /><Link href="/app/find-companies">Back to Companies</Link></Page>;

  const tabs = [
    { id: 'people', label: 'People' + (people.length ? ' ' + people.length : '') },
    { id: 'deals', label: 'Deals' + (deals.length ? ' ' + deals.length : '') },
    { id: 'activity', label: 'Activity log' },
    { id: 'changelog', label: 'Change log' },
    { id: 'files', label: 'Files' },
  ];

  return (
    <Page>
      <div className="om-profile-head">
        <span className="om-avatar"><Building2 size={20} /></span>
        <div>
          <h1 className="om-profile-title">{draft.name || 'Company'}</h1>
          <div className="om-profile-sub">{[draft.industry, draft.size].filter(Boolean).join(' · ') || draft.domain}</div>
          <div className="om-profile-sub">{[draft.phone, draft.domain, draft.website].filter(Boolean).join('  ')}</div>
          <div className="om-pill-row">
            <StatusPill label="Active" tone="win" />
            {draft.lifecycle_stage ? <StatusPill label={draft.lifecycle_stage} tone="open" /> : null}
            {draft.source ? <StatusPill label={draft.source} tone="neutral" /> : null}
          </div>
        </div>
        <div className="om-profile-actions">
          <Link href="/app/find-companies" className="om-btn">Back to Companies</Link>
          <button type="button" className="om-btn" onClick={save}>Save</button>
          <button type="button" className="om-btn" onClick={enrich}>Enrich</button>
        </div>
      </div>
      <div className="om-kpi-bar">
        <div className="om-kpi-mini"><div className="k">ACTIVE DEALS</div><div className="v">{activeValue ? activeValue.toLocaleString() : '$0'}</div></div>
        <div className="om-kpi-mini"><div className="k">ACTIVITIES</div><div className="v">{timeline.length}</div></div>
        <div className="om-kpi-mini"><div className="k">CUSTOMER VALUE (LTV)</div><div className="v">--</div></div>
        <div className="om-kpi-mini"><div className="k">CLIENT SINCE</div><div className="v">{crm.created_at ? String(crm.created_at).slice(0, 10) : '--'}</div></div>
      </div>
      <div className="om-detail-shell">
        <aside className={'om-rail' + (railOpen ? '' : ' collapsed')}>
          <button type="button" className="om-rail-toggle" onClick={() => setRailOpen((v) => !v)}>{railOpen ? '«' : '»'}</button>
          <button type="button" className={'om-rail-icon' + (section === 'identity' ? ' active' : '')} title="Identity" onClick={() => { setSection('identity'); setRailOpen(true); }}><Building2 size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'contact' ? ' active' : '')} title="Contact" onClick={() => { setSection('contact'); setRailOpen(true); }}><Hash size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'classification' ? ' active' : '')} title="Classification" onClick={() => { setSection('classification'); setRailOpen(true); }}><Users size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'business' ? ' active' : '')} title="Business profile" onClick={() => { setSection('business'); setRailOpen(true); }}><BarChart3 size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'notes' ? ' active' : '')} title="Notes" onClick={() => { setSection('notes'); setRailOpen(true); }}><StickyNote size={16} /></button>
          <button type="button" className={'om-rail-icon' + (section === 'custom' ? ' active' : '')} title="Custom attributes" onClick={() => { setSection('custom'); setRailOpen(true); }}><Hash size={16} /></button>
          {railOpen ? (
            <div>
              {section === 'identity' ? (<><h3>Identity</h3><Field label="Name" value={draft.name || ''} onChange={(v) => setDraft({ ...draft, name: v })} /><Field label="Domain" value={draft.domain || ''} onChange={(v) => setDraft({ ...draft, domain: v })} /></>) : null}
              {section === 'contact' ? (<><h3>Contact</h3><Field label="Phone" value={draft.phone || ''} onChange={(v) => setDraft({ ...draft, phone: v })} /><Field label="Website" value={draft.website || ''} onChange={(v) => setDraft({ ...draft, website: v })} /><Field label="Address" value={draft.address || ''} onChange={(v) => setDraft({ ...draft, address: v })} /></>) : null}
              {section === 'classification' ? (<><h3>Classification</h3><Field label="Lifecycle stage" value={draft.lifecycle_stage || ''} onChange={(v) => setDraft({ ...draft, lifecycle_stage: v })} /><Field label="Industry" value={draft.industry || ''} onChange={(v) => setDraft({ ...draft, industry: v })} /></>) : null}
              {section === 'business' ? (<><h3>Business profile</h3><Field label="Company size" value={draft.size || ''} onChange={(v) => setDraft({ ...draft, size: v })} /><Field label="City" value={draft.city || ''} onChange={(v) => setDraft({ ...draft, city: v })} /><Field label="Country" value={draft.country || ''} onChange={(v) => setDraft({ ...draft, country: v })} /></>) : null}
              {section === 'notes' ? (<><h3>Notes</h3><Field label="Description" value={draft.description || ''} onChange={(v) => setDraft({ ...draft, description: v })} /></>) : null}
              {section === 'custom' ? <><h3>Custom attributes</h3><p style={{ padding: '0 8px', color: 'var(--om-muted)' }}>Custom fields are stored on the company record.</p></> : null}
              <div style={{ padding: 8 }}><button type="button" className="om-btn primary" onClick={save}>Save</button></div>
            </div>
          ) : null}
        </aside>
        <section className="om-tabs-card">
          <DetailTabs tabs={tabs} active={tab} onChange={setTab} />
          <div className="om-tab-body">
            {tab === 'people' ? (
              people.length ? people.map((p: any) => (
                <div key={p.record_id || p.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--om-border)' }}>
                  <Link href={'/app/prospecting/people/' + encodeURIComponent(p.record_id || p.id)}>{p.label || p.name || 'Person'}</Link>
                </div>
              )) : <EmptyState title="No people linked" description="People linked to this company appear here." />
            ) : null}
            {tab === 'deals' ? (deals.length ? deals.map((d: any) => <div key={d.record_id || d.id} style={{ padding: '8px 0' }}><Link href={'/app/crm-deals/' + (d.record_id || d.id)}>{d.label || d.name || 'Deal'}</Link></div>) : <EmptyState title="No deals" />) : null}
            {tab === 'activity' ? (timeline.length ? timeline.map((a: any) => <div key={a.id} style={{ padding: '8px 0' }}>{a.summary}<div className="om-cell-sub">{a.at}</div></div>) : <EmptyState title="No activity yet" />) : null}
            {tab === 'changelog' ? <EmptyState title="No change log entries" /> : null}
            {tab === 'files' ? <EmptyState title="No files" /> : null}
            {tab === 'activity' ? (
              <div style={{ marginTop: 12 }}>
                {notes.map((n: any) => <div key={n.id}>{n.body}</div>)}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input className="om-inline-input" style={{ flex: 1 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
                  <button type="button" className="om-btn" onClick={addNote}>Add note</button>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </Page>
  );
}

export function OmListsPage() {
  const lists = useLoad<any[]>(() => omApi.getSmartLists(), []);
  const [selected, setSelected] = useState<any | null>(null);
  const [members, setMembers] = useState<{ total: number; contacts: any[] } | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');

  const rows = Array.isArray(lists.data) ? lists.data : [];

  const openList = async (row: any) => {
    setSelected(row);
    setMembers(null);
    try {
      const res = await omApi.getSmartListContacts(row.id, 50);
      setMembers({ total: Number(res?.total ?? 0), contacts: Array.isArray(res?.contacts) ? res.contacts : [] });
    } catch (e) {
      toastError(e);
    }
  };

  const create = async () => {
    if (!name.trim()) return;
    const t = tag.trim() || `List: ${name.trim()}`.slice(0, 90);
    const out = await act(() => omApi.createSmartList({ name: name.trim(), filter: { tags: [t] }, visibility: 'shared' }), 'List created');
    if (out) { setName(''); setTag(''); setNewOpen(false); lists.reload(); openList(out); }
  };

  const del = async (targets: any[]) => {
    await act(async () => { await Promise.all(targets.map((r) => omApi.deleteSmartList(r.id))); }, `Deleted ${targets.length} list(s)`);
    if (selected && targets.some((t) => t.id === selected.id)) { setSelected(null); setMembers(null); }
    lists.reload();
  };

  const cols: OmColumnDef<any>[] = useMemo(() => [
    {
      id: 'name',
      header: 'List name',
      accessor: (r) => r.name,
      cell: (r) => (
        <div className="om-row-title-cell">
          <IconTile><Bookmark size={15} /></IconTile>
          <div className="om-cell-main">{r.name}</div>
        </div>
      ),
    },
    {
      id: 'visibility',
      header: 'Visibility',
      accessor: (r) => r.visibility || 'shared',
      cell: (r) => <StatusPill label={r.visibility || 'shared'} tone={r.visibility === 'private' ? 'neutral' : 'win'} />,
    },
    { id: 'filter', header: 'Membership filter', accessor: (r) => (Array.isArray(r.filter?.tags) ? r.filter.tags.join(', ') : JSON.stringify(r.filter || {})) },
  ], []);

  return (
    <Page>
      {lists.loading ? <Spinner /> : (
        <DataTable
          tableId="om-lists"
          title="Lists"
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          searchPlaceholder="Search lists…"
          exportFilename="lists.csv"
          onRefresh={() => lists.reload()}
          onRowClick={openList}
          primaryAction={<button type="button" className="om-btn primary" onClick={() => setNewOpen(true)}>New list</button>}
          bulkActions={[{ id: 'del', label: 'Delete lists', danger: true, onRun: del }]}
          rowActions={(r) => [
            { id: 'open', label: 'View members', onClick: () => openList(r) },
            { id: 'del', label: 'Delete', danger: true, onClick: () => del([r]) },
          ]}
        />
      )}
      {selected && members ? (
        <div style={{ marginTop: 16 }}>
          <DataTable
            tableId="om-list-members"
            title={`${selected.name} — Members (${members.total})`}
            rows={members.contacts}
            rowKey={(c) => c.id || c.email || Math.random().toString(36)}
            columns={[
              { id: 'name', header: 'Contact', accessor: (c) => [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || 'Contact' },
              { id: 'email', header: 'Email', accessor: (c) => c.email || '' },
              { id: 'company', header: 'Company', accessor: (c) => c.company || '' },
            ]}
            primaryAction={<button type="button" className="om-btn" onClick={() => setSelected(null)}>Close</button>}
          />
        </div>
      ) : null}
      {newOpen ? (
        <Modal title="New smart list" onClose={() => setNewOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <UiField label="List name"><Input value={name} onChange={setName} placeholder="UK Fintech Founders" /></UiField>
            <UiField label="Tag (optional)"><Input value={tag} onChange={setTag} placeholder="List: UK Fintech Founders" /></UiField>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn secondary" onClick={() => setNewOpen(false)}>Cancel</button>
              <button type="button" className="btn" disabled={!name.trim()} onClick={create}>Create list</button>
            </div>
          </div>
        </Modal>
      ) : null}
    </Page>
  );
}

export function OmEnrichmentPage() {
  const statusPill = useGtmStatusPill();
  const [kind, setKind] = useState<GtmKind>('companies');
  const [target, setTarget] = useState('');
  const provider = '';
  const [loading, setLoading] = useState(false);
  const [runs, setRuns] = useState<Array<{ id: string; kind: GtmKind; label: string; status: 'Enriched' | 'Blocked' | 'Failed'; provider: string; cost: string; record?: GtmRecord }>>([]);

  const runEnrich = async () => {
    if (!target.trim()) return;
    setLoading(true);
    const rec = kind === 'companies' ? { domain: target.trim(), name: target.trim() } : { email: target.trim(), full_name: target.trim() };
    try {
      const res = await omApi.gtmEnrich({ kind, record: rec, provider: provider || undefined });
      const enriched: GtmRecord = { ...res.record, _attribution: res.attribution };
      storeRecord(kind, enriched);
      setRuns((prev) => [{ id: `e-${Date.now()}`, kind, label: enriched.name || enriched.full_name || target, status: 'Enriched', provider: attributionLabel(res.attribution), cost: formatCost(res.attribution), record: enriched }, ...prev]);
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
    } catch (e) {
      const msg = errorText(e);
      toastError(e);
      setRuns((prev) => [{ id: `e-${Date.now()}`, kind, label: target, status: msg.toLowerCase().includes('disabled') || msg.toLowerCase().includes('ceiling') ? 'Blocked' : 'Failed', provider: provider || 'Auto', cost: '£0' }, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <DataTable
        tableId="om-enrichment"
        title="Data enrichment"
        titleMeta={statusPill}
        rows={runs}
        rowKey={(r) => r.id}
        searchPlaceholder="Filter enrichment runs…"
        exportFilename="enrichment-runs.csv"
        primaryAction={
          <button type="button" className="om-btn primary" disabled={loading || !target.trim()} onClick={runEnrich} data-testid="gtm-run-enrich">
            {loading ? 'Enriching…' : 'Enrich record'}
          </button>
        }
        toolbarExtra={
          <>
            <select className="om-inline-input" value={kind} onChange={(e) => setKind(e.target.value as GtmKind)}>
              <option value="companies">Company</option>
              <option value="people">Person</option>
            </select>
            <input
              className="om-inline-input"
              style={{ width: 220 }}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={kind === 'companies' ? 'Domain (e.g. stripe.com)' : 'Email or full name'}
              onKeyDown={(e) => e.key === 'Enter' && runEnrich()}
            />
          </>
        }
        columns={[
          {
            id: 'label',
            header: 'Target',
            accessor: (r) => r.label,
            cell: (r) => (
              <div className="om-row-title-cell">
                <IconTile><Sparkles size={15} /></IconTile>
                <div className="om-cell-main">{r.label}</div>
              </div>
            ),
          },
          { id: 'kind', header: 'Type', accessor: (r) => r.kind },
          {
            id: 'status',
            header: 'Status',
            accessor: (r) => r.status,
            cell: (r) => <StatusPill label={r.status} tone={r.status === 'Enriched' ? 'win' : r.status === 'Blocked' ? 'progress' : 'lost'} />,
          },
          { id: 'provider', header: 'Provider', accessor: (r) => r.provider },
          { id: 'cost', header: 'Cost', accessor: (r) => r.cost },
        ]}
        rowActions={(r) =>
          r.record
            ? [{ id: 'open', label: 'View profile', href: r.kind === 'companies' ? `/app/prospecting/companies/${encodeURIComponent(r.record.key)}` : `/app/prospecting/people/${encodeURIComponent(r.record.key)}` }]
            : []
        }
        emptyTitle="No enrichment runs yet"
        emptyDescription="Enter a company domain or person email above to run live enrichment within your approved spend ceiling."
      />
      <div style={{ marginTop: 18 }}>
        <CataloguePanel initialQuery={kind === 'companies' ? 'companies enrich' : 'people enrich'} />
      </div>
    </Page>
  );
}
