/*
 * Ported Open Mercato Companies, People, Detail Profiles, Lists & Enrichment pages (MIT License)
 * Source: open-mercato/open-mercato/packages/core/src/modules/customers/backend/customers/{companies,people}/
 * Wired directly to GoHyperLevel's real PostgreSQL + Treg GTM APIs (table-first above the fold).
 */
import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Building2, Sparkles, UserRound } from 'lucide-react';
import { Field, Input, Modal, Spinner, act, toast, toastError, useLoad } from '../../ui';
import {
  Attribution,
  CataloguePanel,
  GtmKind,
  RecordProfileFields,
  SaveToCrmButton,
  SaveToListModal,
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
import { DataTable, type OmColumnDef } from '../ui/DataTable';
import { DetailLayout, type OmDetailProperty } from '../ui/DetailLayout';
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

export function OmFindCompaniesPage() {
  const router = useRouter();
  const statusPill = useGtmStatusPill();
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('');
  const provider = '';
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [searched, setSearched] = useState(false);

  const runSearch = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const res = await omApi.gtmSearch({ kind: 'companies', query, domain, industry, limit: 25, provider: provider || undefined });
      const list: GtmRecord[] = Array.isArray(res.results) ? res.results : [];
      list.forEach((r) => storeRecord('companies', { ...r, _attribution: r._attribution || res.attribution }));
      setResults(list);
      setAttribution(res.attribution || null);
    } catch (e) {
      setResults([]);
      toastError(e);
    } finally {
      setLoading(false);
    }
  };

  const enrichOne = async (r: GtmRecord) => {
    try {
      const res = await omApi.gtmEnrich({ kind: 'companies', record: r, provider: provider || undefined });
      const merged: GtmRecord = { ...res.record, key: r.key || res.record.key, _attribution: res.attribution };
      storeRecord('companies', merged);
      setResults((prev) => prev.map((x) => (x.key === r.key ? merged : x)));
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
    } catch (e) {
      toastError(e);
    }
  };

  const bulkSave = async (rows: GtmRecord[]) => {
    const out = await act(() => omApi.gtmBulkSave({ kind: 'companies', records: rows, attribution }), 'Companies saved to CRM');
    if (out && out.failed_count > 0) toast(`Saved ${out.saved_count}, ${out.failed_count} failed`);
  };

  const columns: OmColumnDef<GtmRecord>[] = useMemo(
    () => [
      {
        id: 'name',
        header: 'Company',
        accessor: (r) => r.name || r.domain || 'Unnamed company',
        cell: (r) => (
          <div className="om-row-title-cell">
            <IconTile><Building2 size={15} /></IconTile>
            <div>
              <div className="om-cell-main">{r.name || r.domain || 'Unnamed company'}</div>
              {r.domain ? <div className="om-cell-sub">{r.domain}</div> : null}
            </div>
          </div>
        ),
      },
      { id: 'industry', header: 'Industry', accessor: (r) => r.industry || '' },
      { id: 'size', header: 'Employees', accessor: (r) => r.size || '' },
      { id: 'location', header: 'Location', accessor: (r) => r.location || [r.city, r.country].filter(Boolean).join(', ') || '' },
      {
        id: 'status',
        header: 'Source',
        accessor: (r) => attributionLabel(r._attribution || attribution),
        cell: (r) => <StatusPill label={attributionLabel(r._attribution || attribution)} tone="open" />,
      },
    ],
    [attribution],
  );

  return (
    <Page>
      <DataTable
        tableId="om-find-companies"
        title="Companies"
        titleMeta={statusPill}
        rows={results}
        columns={columns}
        rowKey={(r) => r.key || r.domain || r.name || Math.random().toString(36)}
        searchPlaceholder="Filter returned companies…"
        exportFilename="find-companies.csv"
        primaryAction={
          <button type="button" className="om-btn primary" disabled={loading} onClick={runSearch} data-testid="gtm-search-companies">
            {loading ? 'Searching…' : 'Search companies'}
          </button>
        }
        toolbarExtra={
          <>
            <input className="om-inline-input" style={{ width: 175 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Keyword (e.g. fintech)" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
            <input className="om-inline-input" style={{ width: 145 }} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
            <input className="om-inline-input" style={{ width: 135 }} value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
          </>
        }
        quickFilters={[
          { id: 'domain', label: 'Has domain', predicate: (r) => !!r.domain },
          { id: 'industry', label: 'Has industry', predicate: (r) => !!r.industry },
        ]}
        bulkActions={[
          { id: 'bulk-save', label: 'Save selected to CRM', primary: true, onRun: bulkSave },
        ]}
        onRowClick={(r) => {
          storeRecord('companies', { ...r, _attribution: r._attribution || attribution || undefined });
          router.push(`/app/prospecting/companies/${encodeURIComponent(r.key)}`);
        }}
        rowActions={(r) => [
          { id: 'profile', label: 'View company profile', href: `/app/prospecting/companies/${encodeURIComponent(r.key)}` },
          { id: 'enrich', label: 'Enrich record', onClick: () => enrichOne(r) },
          { id: 'save', label: 'Save to CRM', onClick: () => act(() => omApi.gtmSave({ kind: 'companies', record: r, attribution: r._attribution || attribution }), 'Company saved to CRM') },
        ]}
        emptyTitle={searched ? 'No companies returned' : 'Find companies'}
        emptyDescription={searched ? 'Try a broader keyword, domain, or industry filter.' : 'Enter a keyword, domain, or industry in the toolbar above and click Search companies.'}
      />
      {attribution ? <div style={{ marginTop: 12 }}><Attribution attr={attribution} compact /></div> : null}
    </Page>
  );
}

export function OmFindPeoplePage() {
  const router = useRouter();
  const statusPill = useGtmStatusPill();
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [companyDomain, setCompanyDomain] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [searched, setSearched] = useState(false);
  const [listRecord, setListRecord] = useState<GtmRecord | null>(null);

  const runSearch = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const res = await omApi.gtmSearch({ kind: 'people', query, title, company_domain: companyDomain, location, limit: 25 });
      const list: GtmRecord[] = Array.isArray(res.results) ? res.results : [];
      list.forEach((r) => storeRecord('people', { ...r, _attribution: r._attribution || res.attribution }));
      setResults(list);
      setAttribution(res.attribution || null);
    } catch (e) {
      setResults([]);
      toastError(e);
    } finally {
      setLoading(false);
    }
  };

  const enrichOne = async (r: GtmRecord) => {
    try {
      const res = await omApi.gtmEnrich({ kind: 'people', record: r });
      const merged: GtmRecord = { ...res.record, key: r.key || res.record.key, _attribution: res.attribution };
      storeRecord('people', merged);
      setResults((prev) => prev.map((x) => (x.key === r.key ? merged : x)));
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
    } catch (e) {
      toastError(e);
    }
  };

  const bulkSave = async (rows: GtmRecord[]) => {
    const out = await act(() => omApi.gtmBulkSave({ kind: 'people', records: rows, attribution }), 'People saved to CRM');
    if (out && out.failed_count > 0) toast(`Saved ${out.saved_count}, ${out.failed_count} failed`);
  };

  const columns: OmColumnDef<GtmRecord>[] = useMemo(
    () => [
      {
        id: 'name',
        header: 'Person',
        accessor: (r) => r.full_name || [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || 'Unnamed person',
        cell: (r) => (
          <div className="om-row-title-cell">
            <IconTile><UserRound size={15} /></IconTile>
            <div>
              <div className="om-cell-main">{r.full_name || [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || 'Unnamed person'}</div>
              {r.title ? <div className="om-cell-sub">{r.title}</div> : null}
            </div>
          </div>
        ),
      },
      { id: 'company', header: 'Company', accessor: (r) => r.company_name || r.company || r.domain || '' },
      { id: 'email', header: 'Email', accessor: (r) => r.email || '' },
      { id: 'location', header: 'Location', accessor: (r) => r.location || [r.city, r.country].filter(Boolean).join(', ') || '' },
      {
        id: 'source',
        header: 'Source',
        accessor: (r) => attributionLabel(r._attribution || attribution),
        cell: (r) => <StatusPill label={attributionLabel(r._attribution || attribution)} tone="open" />,
      },
    ],
    [attribution],
  );

  return (
    <Page>
      <DataTable
        tableId="om-find-people"
        title="People"
        titleMeta={statusPill}
        rows={results}
        columns={columns}
        rowKey={(r) => r.key || r.email || r.full_name || Math.random().toString(36)}
        searchPlaceholder="Filter returned people…"
        exportFilename="find-people.csv"
        primaryAction={
          <button type="button" className="om-btn primary" disabled={loading} onClick={runSearch} data-testid="gtm-search-people">
            {loading ? 'Searching…' : 'Search people'}
          </button>
        }
        toolbarExtra={
          <>
            <input className="om-inline-input" style={{ width: 165 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Role / audience" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
            <input className="om-inline-input" style={{ width: 140 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Job title" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
            <input className="om-inline-input" style={{ width: 135 }} value={companyDomain} onChange={(e) => setCompanyDomain(e.target.value)} placeholder="Domain" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
            <input className="om-inline-input" style={{ width: 135 }} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" onKeyDown={(e) => e.key === 'Enter' && runSearch()} />
          </>
        }
        quickFilters={[
          { id: 'email', label: 'Has email', predicate: (r) => !!r.email },
          { id: 'title', label: 'Has title', predicate: (r) => !!r.title },
        ]}
        bulkActions={[
          { id: 'bulk-save', label: 'Save selected to CRM', primary: true, onRun: bulkSave },
        ]}
        onRowClick={(r) => {
          storeRecord('people', { ...r, _attribution: r._attribution || attribution || undefined });
          router.push(`/app/prospecting/people/${encodeURIComponent(r.key)}`);
        }}
        rowActions={(r) => [
          { id: 'profile', label: 'View person profile', href: `/app/prospecting/people/${encodeURIComponent(r.key)}` },
          { id: 'enrich', label: 'Enrich record', onClick: () => enrichOne(r) },
          { id: 'save', label: 'Save to CRM', onClick: () => act(() => omApi.gtmSave({ kind: 'people', record: r, attribution: r._attribution || attribution }), 'Person saved to CRM') },
          { id: 'list', label: 'Save to list', onClick: () => setListRecord(r) },
        ]}
        emptyTitle={searched ? 'No people returned' : 'Find people'}
        emptyDescription={searched ? 'Try a broader role, title, domain, or location.' : 'Enter search criteria in the toolbar above and click Search people.'}
      />
      {attribution ? <div style={{ marginTop: 12 }}><Attribution attr={attribution} compact /></div> : null}
      {listRecord ? <SaveToListModal kind="people" record={listRecord} attribution={listRecord._attribution || attribution} onClose={() => setListRecord(null)} /> : null}
    </Page>
  );
}

function OmRecordProfile({ kind, id }: { kind: GtmKind; id: string }) {
  const decoded = decodeURIComponent(id);
  const [record, setRecord] = useState<GtmRecord | null>(() => loadRecord(kind, decoded));
  const [crm, setCrm] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [noteBody, setNoteBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  const deals = useLoad<any[]>(() => omApi.getDeals('all'), []);
  const tasks = useLoad<any[]>(() => omApi.getTasks('all'), []);

  useEffect(() => {
    let active = true;
    const cached = loadRecord(kind, decoded);
    if (cached) setRecord(cached);
    setLoading(true);
    const req = kind === 'companies' ? omApi.getCompany(decoded) : omApi.getContact(decoded);
    req
      .then((res) => {
        if (!active || !res) return;
        const entity = res.company || res.contact || res;
        setCrm(entity);
        setRecord((prev) => ({
          ...prev,
          key: decoded,
          name: entity.name || [entity.first_name, entity.last_name].filter(Boolean).join(' ') || prev?.name,
          full_name: [entity.first_name, entity.last_name].filter(Boolean).join(' ') || prev?.full_name,
          domain: entity.domain || entity.website || prev?.domain,
          email: entity.email || prev?.email,
          phone: entity.phone || prev?.phone,
          industry: entity.industry || prev?.industry,
          city: entity.city || prev?.city,
          country: entity.country || prev?.country,
          company: entity.company || prev?.company,
        }));
        const nReq = kind === 'companies' ? omApi.getCompanyNotes(decoded) : omApi.getContactNotes(decoded);
        nReq.then((ns) => { if (active && Array.isArray(ns)) setNotes(ns); }).catch(() => undefined);
      })
      .catch(() => undefined)
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [kind, decoded]);

  const relatedDeals = useMemo(() => {
    const all = Array.isArray(deals.data) ? deals.data : [];
    const nameKey = (record?.name || record?.company || '').toLowerCase();
    return all.filter((d) => d.contact_id === decoded || (nameKey && (d.contact_company || '').toLowerCase() === nameKey));
  }, [deals.data, decoded, record]);

  const relatedTasks = useMemo(() => (Array.isArray(tasks.data) ? tasks.data : []).filter((t) => t.contact_id === decoded), [tasks.data, decoded]);

  const doEnrich = async () => {
    if (!record) return;
    setEnriching(true);
    try {
      const res = await omApi.gtmEnrich({ kind, record });
      const merged: GtmRecord = { ...res.record, key: record.key || res.record.key, _attribution: res.attribution };
      storeRecord(kind, merged);
      setRecord(merged);
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
    } catch (e) {
      toastError(e);
    } finally {
      setEnriching(false);
    }
  };

  const addNote = async () => {
    if (!noteBody.trim() || !crm?.id) return;
    const req = kind === 'companies' ? omApi.addCompanyNote(crm.id, noteBody.trim()) : omApi.addContactNote(crm.id, noteBody.trim());
    const out = await act(() => req, 'Note added');
    if (out) { setNoteBody(''); setNotes((p) => [out, ...p]); }
  };

  if (!record && loading) return <Page><Spinner /></Page>;
  if (!record) {
    return (
      <Page>
        <div className="om-card">
          <EmptyState
            title="Record not found"
            description="This record is not in PostgreSQL CRM or recent search cache."
            action={<Link href={kind === 'companies' ? '/app/find-companies' : '/app/find-people'} className="om-btn primary">Back to search</Link>}
          />
        </div>
      </Page>
    );
  }

  const displayTitle =
    kind === 'companies'
      ? record.name || record.domain || 'Company'
      : record.full_name || [record.first_name, record.last_name].filter(Boolean).join(' ') || record.email || 'Person';

  const properties: OmDetailProperty[] =
    kind === 'companies'
      ? [
          { label: 'Domain', value: record.domain || '—' },
          { label: 'Industry', value: record.industry || '—' },
          { label: 'Employees', value: record.size || '—' },
          { label: 'Location', value: record.location || [record.city, record.country].filter(Boolean).join(', ') || '—' },
          { label: 'Website', value: record.website || '—' },
        ]
      : [
          { label: 'Title', value: record.title || '—' },
          { label: 'Company', value: record.company_name || record.company || record.domain || '—' },
          { label: 'Email', value: record.email || '—' },
          { label: 'Phone', value: record.phone || '—' },
          { label: 'Location', value: record.location || [record.city, record.country].filter(Boolean).join(', ') || '—' },
        ];

  return (
    <>
      <DetailLayout
        backHref={kind === 'companies' ? '/app/find-companies' : '/app/find-people'}
        backLabel={kind === 'companies' ? 'Companies' : 'People'}
        icon={kind === 'companies' ? <Building2 size={18} /> : <UserRound size={18} />}
        title={displayTitle}
        subtitle={kind === 'companies' ? [record.industry, record.location].filter(Boolean).join(' · ') : [record.title, record.company_name || record.company].filter(Boolean).join(' at ')}
        badges={<StatusPill label={crm?.id ? 'In CRM' : 'Prospect'} tone={crm?.id ? 'win' : 'open'} />}
        actions={
          <>
            <button type="button" className="om-btn" disabled={enriching} onClick={doEnrich}>{enriching ? 'Enriching…' : 'Enrich'}</button>
            {!crm?.id ? (
              <SaveToCrmButton kind={kind} record={record} attribution={record._attribution || null} onSaved={(res) => setCrm(res.record)} />
            ) : (
              <Link href={kind === 'companies' ? `/app/companies/${encodeURIComponent(crm.id)}` : `/app/contacts/${encodeURIComponent(crm.id)}`} className="om-btn">
                Open Classic CRM
              </Link>
            )}
            {kind === 'people' ? <button type="button" className="om-btn" onClick={() => setListOpen(true)}>Save to list</button> : null}
          </>
        }
        properties={properties}
        sidebarFooter={record._attribution ? <Attribution attr={record._attribution} compact /> : null}
        tabs={[
          { id: 'overview', label: 'Overview', content: <RecordProfileFields kind={kind} record={record} /> },
          {
            id: 'notes',
            label: 'Notes & Activity',
            count: notes.length,
            content: (
              <div>
                {crm?.id ? (
                  <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                    <input className="om-inline-input" style={{ flex: 1 }} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Write a note…" />
                    <button type="button" className="om-btn primary" disabled={!noteBody.trim()} onClick={addNote}>Add note</button>
                  </div>
                ) : (
                  <div className="om-cell-sub" style={{ marginBottom: 12 }}>Save this record to CRM first to persist notes.</div>
                )}
                {notes.length === 0 ? <EmptyState title="No notes yet" /> : notes.map((n, i) => (
                  <div key={n.id || i} className="om-kanban-card" style={{ marginBottom: 8 }}>
                    <div>{n.body}</div>
                    <div className="om-cell-sub">{String(n.created_at || '').slice(0, 16)}</div>
                  </div>
                ))}
              </div>
            ),
          },
          {
            id: 'deals',
            label: 'Deals',
            count: relatedDeals.length,
            content: relatedDeals.length === 0 ? <EmptyState title="No linked deals" /> : relatedDeals.map((d) => (
              <div key={d.id} className="om-kanban-card" style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{d.name}</strong>
                  <strong>{(Number(d.value) || 0).toLocaleString('en-GB')} GBP</strong>
                </div>
                <div className="om-cell-sub">{d.status}</div>
              </div>
            )),
          },
          {
            id: 'tasks',
            label: 'Tasks',
            count: relatedTasks.length,
            content: relatedTasks.length === 0 ? <EmptyState title="No linked tasks" /> : relatedTasks.map((t) => (
              <div key={t.id} className="om-kanban-card" style={{ marginBottom: 8 }}>
                <strong>{t.title}</strong>
                <div className="om-cell-sub">{t.done ? 'Completed' : 'Open'}{t.due_at ? ` · Due ${t.due_at.slice(0, 10)}` : ''}</div>
              </div>
            )),
          },
        ]}
      />
      {listOpen ? <SaveToListModal kind="people" record={record} attribution={record._attribution || null} onClose={() => setListOpen(false)} /> : null}
    </>
  );
}

export function OmCompanyProfilePage({ id }: { id: string }) {
  return <OmRecordProfile kind="companies" id={id} />;
}

export function OmPersonProfilePage({ id }: { id: string }) {
  return <OmRecordProfile kind="people" id={id} />;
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
            <Field label="List name"><Input value={name} onChange={setName} placeholder="UK Fintech Founders" /></Field>
            <Field label="Tag (optional)"><Input value={tag} onChange={setTag} placeholder="List: UK Fintech Founders" /></Field>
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
