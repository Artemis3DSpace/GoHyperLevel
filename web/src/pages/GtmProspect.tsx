import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { Badge, Empty, Field, Input, Link, PageHead, Spinner, act, navigate, toast, toastError, useLoad } from '../ui';
import { CrmDataTable, CrmKpiStrip, type CrmColumn, type CrmKpiCard } from '../components/crm-templates/CrmDataTable';
import { CrmDetailLayout, type CrmDetailProperty } from '../components/crm-templates/CrmDetailLayout';
import {
  Attribution,
  GtmKind,
  GtmStatusCard,
  ProviderSelect,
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
} from './GtmKit';

interface SearchResponse {
  kind: GtmKind;
  results: GtmRecord[];
  count: number;
  attribution: GtmAttribution;
}

interface EnrichResponse {
  kind: GtmKind;
  record: GtmRecord;
  attribution: GtmAttribution;
}

interface BulkSaveResponse {
  kind: GtmKind;
  total: number;
  saved_count: number;
  failed_count: number;
  items: Array<{ ok: boolean; key: string; id?: string; crm_url?: string; error?: string }>;
}

function useEnrich(kind: GtmKind) {
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');
  const enrich = async (record: GtmRecord, provider: string): Promise<{ record: GtmRecord; attribution: GtmAttribution } | null> => {
    setBusyKey(record.key || '');
    setError('');
    try {
      const res = await api.post<EnrichResponse>('/api/gtm/enrich', { kind, record, provider: provider || undefined });
      const merged: GtmRecord = { ...res.record, key: record.key || res.record.key, _attribution: res.attribution };
      storeRecord(kind, merged);
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
      return { record: merged, attribution: res.attribution };
    } catch (e) {
      const message = errorText(e);
      setError(message);
      toastError(e);
      return null;
    } finally {
      setBusyKey('');
    }
  };
  return { enrich, busyKey, error };
}

function prospectingProfileRoute(kind: GtmKind, key: string): string {
  return kind === 'companies'
    ? `prospecting/companies/${encodeURIComponent(key)}`
    : `prospecting/people/${encodeURIComponent(key)}`;
}

export function FindCompanies() {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('');
  const [limit, setLimit] = useState('10');
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [searched, setSearched] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const { enrich, busyKey } = useEnrich('companies');

  const runSearch = async () => {
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const res = await api.post<SearchResponse>('/api/gtm/search', {
        kind: 'companies',
        query,
        domain,
        industry,
        limit: Number(limit) || 10,
        provider: provider || undefined,
      });
      const list = Array.isArray(res.results) ? res.results : [];
      list.forEach((r) => storeRecord('companies', { ...r, _attribution: r._attribution || res.attribution }));
      setResults(list);
      setAttribution(res.attribution || null);
    } catch (e) {
      setResults([]);
      setAttribution(null);
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  const bulkSave = async (rows: GtmRecord[]) => {
    const out = await act(
      () => api.post<BulkSaveResponse>('/api/gtm/bulk-save', { kind: 'companies', records: rows, attribution }),
      'Companies saved to CRM',
    );
    if (out) {
      setSavedCount((c) => c + out.saved_count);
      if (out.failed_count > 0) toast(`Saved ${out.saved_count}, ${out.failed_count} failed`);
    }
  };

  const columns: CrmColumn<GtmRecord>[] = useMemo(
    () => [
      {
        id: 'name',
        label: 'Company',
        accessor: (r) => r.name || r.domain || 'Unnamed company',
        render: (r) => (
          <div>
            <strong>{r.name || r.domain || 'Unnamed company'}</strong>
            {r.domain ? <div className="muted small">{r.domain}</div> : null}
          </div>
        ),
      },
      { id: 'industry', label: 'Industry', accessor: (r) => r.industry || '' },
      { id: 'size', label: 'Employees', accessor: (r) => r.size || '' },
      {
        id: 'location',
        label: 'Location',
        accessor: (r) => r.location || [r.city, r.country].filter(Boolean).join(', ') || '',
      },
      {
        id: 'website',
        label: 'Website',
        defaultVisible: false,
        accessor: (r) => r.website || r.domain || '',
      },
      {
        id: 'source',
        label: 'Provider',
        accessor: (r) => attributionLabel(r._attribution || attribution),
        render: (r) => <Badge tone="gray">{attributionLabel(r._attribution || attribution)}</Badge>,
      },
    ],
    [attribution],
  );

  const kpis: CrmKpiCard[] = useMemo(
    () => [
      { label: 'Returned companies', value: results.length, subtitle: searched ? 'From Treg provider search' : 'Run a search to populate' },
      { label: 'Saved to CRM', value: savedCount, subtitle: 'Persisted into PostgreSQL companies' },
      { label: 'Provider & cost', value: attribution ? formatCost(attribution) : '£0', subtitle: attribution ? attributionLabel(attribution) : 'Spend ceiling enforced' },
    ],
    [results.length, searched, savedCount, attribution],
  );

  return (
    <div className="page crm-tpl-page">
      <PageHead
        title="Find companies"
        sub="Open Mercato Companies template wired to live Treg discovery, enrichment, and bulk CRM save."
      />
      <GtmStatusCard compact />
      <CrmKpiStrip cards={kpis} />

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          <Field label="Company name or keyword">
            <Input value={query} onChange={setQuery} placeholder="e.g. fintech London" />
          </Field>
          <Field label="Domain">
            <Input value={domain} onChange={setDomain} placeholder="stripe.com" />
          </Field>
          <Field label="Industry">
            <Input value={industry} onChange={setIndustry} placeholder="software, retail" />
          </Field>
          <Field label="Max results">
            <Input value={limit} onChange={setLimit} type="number" min={1} max={25} />
          </Field>
          <ProviderSelect capability="companies:search" value={provider} onChange={setProvider} />
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
          <button type="button" className="btn" disabled={loading} onClick={runSearch} data-testid="gtm-search-companies">
            {loading ? 'Searching…' : 'Search companies'}
          </button>
          <Link to="companies" className="btn secondary small">Open Classic CRM Companies</Link>
        </div>
      </section>

      {error ? (
        <div className="card" style={{ padding: 14, marginBottom: 12 }} role="alert">
          <strong>Search unavailable</strong>
          <p className="small" style={{ margin: '4px 0 0' }}>{error}</p>
        </div>
      ) : null}

      {attribution ? <Attribution attr={attribution} compact /> : null}

      {loading ? (
        <Spinner />
      ) : (
        <CrmDataTable
          tableId="find-companies"
          title="Company results"
          rows={results}
          columns={columns}
          rowKey={(r) => r.key || r.domain || r.name || Math.random().toString(36)}
          searchPlaceholder="Filter returned companies…"
          exportFilename="artemis-find-companies.csv"
          emptyMessage={
            searched
              ? 'No companies were returned. Try a broader keyword, a domain, or another provider preference.'
              : 'Search for a company above to populate real Treg results. Provider calls require an approved spend ceiling and Treg token.'
          }
          quickFilters={[
            { id: 'with-domain', label: 'Has domain', predicate: (r) => !!r.domain },
            { id: 'with-industry', label: 'Has industry', predicate: (r) => !!r.industry },
          ]}
          bulkActions={[
            { id: 'bulk-save-crm', label: 'Bulk save to CRM', tone: 'primary', onRun: bulkSave },
          ]}
          onRowClick={(r) => {
            storeRecord('companies', { ...r, _attribution: r._attribution || attribution || undefined });
            navigate(prospectingProfileRoute('companies', r.key));
          }}
          rowActions={(r) => (
            <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
              <Link to={prospectingProfileRoute('companies', r.key)} className="btn secondary small">Profile</Link>
              <button
                type="button"
                className="btn secondary small"
                disabled={busyKey === r.key}
                data-testid="gtm-enrich-companies"
                onClick={async () => {
                  const res = await enrich(r, provider);
                  if (res) {
                    setResults((prev) => prev.map((x) => (x.key === r.key ? res.record : x)));
                  }
                }}
              >
                {busyKey === r.key ? 'Enriching…' : 'Enrich'}
              </button>
              <SaveToCrmButton
                kind="companies"
                record={r}
                attribution={r._attribution || attribution}
                onSaved={() => setSavedCount((c) => c + 1)}
              />
            </div>
          )}
        />
      )}
    </div>
  );
}

export function FindPeople() {
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [companyDomain, setCompanyDomain] = useState('');
  const [location, setLocation] = useState('');
  const [limit, setLimit] = useState('10');
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [searched, setSearched] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [listRecord, setListRecord] = useState<GtmRecord | null>(null);
  const { enrich, busyKey } = useEnrich('people');

  const runSearch = async () => {
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const res = await api.post<SearchResponse>('/api/gtm/search', {
        kind: 'people',
        query,
        title,
        company_domain: companyDomain,
        location,
        limit: Number(limit) || 10,
        provider: provider || undefined,
      });
      const list = Array.isArray(res.results) ? res.results : [];
      list.forEach((r) => storeRecord('people', { ...r, _attribution: r._attribution || res.attribution }));
      setResults(list);
      setAttribution(res.attribution || null);
    } catch (e) {
      setResults([]);
      setAttribution(null);
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  const bulkSave = async (rows: GtmRecord[]) => {
    const out = await act(
      () => api.post<BulkSaveResponse>('/api/gtm/bulk-save', { kind: 'people', records: rows, attribution }),
      'People saved to CRM',
    );
    if (out) {
      setSavedCount((c) => c + out.saved_count);
      if (out.failed_count > 0) toast(`Saved ${out.saved_count}, ${out.failed_count} failed`);
    }
  };

  const columns: CrmColumn<GtmRecord>[] = useMemo(
    () => [
      {
        id: 'name',
        label: 'Person',
        accessor: (r) => r.full_name || [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || 'Unnamed person',
        render: (r) => (
          <div>
            <strong>{r.full_name || [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || 'Unnamed person'}</strong>
            {r.title ? <div className="muted small">{r.title}</div> : null}
          </div>
        ),
      },
      { id: 'company', label: 'Company', accessor: (r) => r.company_name || r.company || r.domain || '' },
      { id: 'email', label: 'Email', accessor: (r) => r.email || '' },
      { id: 'location', label: 'Location', accessor: (r) => r.location || [r.city, r.country].filter(Boolean).join(', ') || '' },
      {
        id: 'source',
        label: 'Provider',
        accessor: (r) => attributionLabel(r._attribution || attribution),
        render: (r) => <Badge tone="gray">{attributionLabel(r._attribution || attribution)}</Badge>,
      },
    ],
    [attribution],
  );

  const kpis: CrmKpiCard[] = useMemo(
    () => [
      { label: 'Returned people', value: results.length, subtitle: searched ? 'From Treg people search' : 'Run a search to populate' },
      { label: 'With email', value: results.filter((r) => !!r.email).length, subtitle: 'Direct email returned' },
      { label: 'Saved to CRM', value: savedCount, subtitle: 'Persisted into PostgreSQL contacts' },
    ],
    [results, searched, savedCount],
  );

  return (
    <div className="page crm-tpl-page">
      <PageHead
        title="Find people"
        sub="Open Mercato People template wired to live Treg discovery, enrichment, bulk CRM save, and Smart Lists."
      />
      <GtmStatusCard compact />
      <CrmKpiStrip cards={kpis} />

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          <Field label="Describe the people you want">
            <Input value={query} onChange={setQuery} placeholder="VP Engineering SaaS UK" />
          </Field>
          <Field label="Job title">
            <Input value={title} onChange={setTitle} placeholder="Head of Marketing" />
          </Field>
          <Field label="Company domain">
            <Input value={companyDomain} onChange={setCompanyDomain} placeholder="stripe.com" />
          </Field>
          <Field label="Location">
            <Input value={location} onChange={setLocation} placeholder="London, United Kingdom" />
          </Field>
          <Field label="Max results">
            <Input value={limit} onChange={setLimit} type="number" min={1} max={50} />
          </Field>
          <ProviderSelect capability="people:search" value={provider} onChange={setProvider} />
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
          <button type="button" className="btn" disabled={loading} onClick={runSearch} data-testid="gtm-search-people">
            {loading ? 'Searching…' : 'Search people'}
          </button>
          <Link to="contacts" className="btn secondary small">Open Classic CRM Contacts</Link>
        </div>
      </section>

      {error ? (
        <div className="card" style={{ padding: 14, marginBottom: 12 }} role="alert">
          <strong>Search unavailable</strong>
          <p className="small" style={{ margin: '4px 0 0' }}>{error}</p>
        </div>
      ) : null}

      {attribution ? <Attribution attr={attribution} compact /> : null}

      {loading ? (
        <Spinner />
      ) : (
        <CrmDataTable
          tableId="find-people"
          title="People results"
          rows={results}
          columns={columns}
          rowKey={(r) => r.key || r.email || r.full_name || Math.random().toString(36)}
          searchPlaceholder="Filter returned people…"
          exportFilename="artemis-find-people.csv"
          emptyMessage={
            searched
              ? 'No people were returned. Try a broader description, a company domain, or another provider preference.'
              : 'Search for people above to populate real Treg results. Provider calls require an approved spend ceiling and Treg token.'
          }
          quickFilters={[
            { id: 'with-email', label: 'Has email', predicate: (r) => !!r.email },
            { id: 'with-title', label: 'Has title', predicate: (r) => !!r.title },
          ]}
          bulkActions={[
            { id: 'bulk-save-crm', label: 'Bulk save to CRM', tone: 'primary', onRun: bulkSave },
          ]}
          onRowClick={(r) => {
            storeRecord('people', { ...r, _attribution: r._attribution || attribution || undefined });
            navigate(prospectingProfileRoute('people', r.key));
          }}
          rowActions={(r) => (
            <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
              <Link to={prospectingProfileRoute('people', r.key)} className="btn secondary small">Profile</Link>
              <button
                type="button"
                className="btn secondary small"
                disabled={busyKey === r.key}
                data-testid="gtm-enrich-people"
                onClick={async () => {
                  const res = await enrich(r, provider);
                  if (res) {
                    setResults((prev) => prev.map((x) => (x.key === r.key ? res.record : x)));
                  }
                }}
              >
                {busyKey === r.key ? 'Enriching…' : 'Enrich'}
              </button>
              <SaveToCrmButton
                kind="people"
                record={r}
                attribution={r._attribution || attribution}
                onSaved={() => setSavedCount((c) => c + 1)}
              />
              <button type="button" className="btn secondary small" onClick={() => setListRecord(r)}>
                List
              </button>
            </div>
          )}
        />
      )}

      {listRecord ? (
        <SaveToListModal
          kind="people"
          record={listRecord}
          attribution={listRecord._attribution || attribution}
          onClose={() => setListRecord(null)}
        />
      ) : null}
    </div>
  );
}

function ProfilePage({ kind, id }: { kind: GtmKind; id: string }) {
  const decodedId = decodeURIComponent(id);
  const [record, setRecord] = useState<GtmRecord | null>(() => loadRecord(kind, decodedId));
  const [crmRecord, setCrmRecord] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [noteBody, setNoteBody] = useState('');
  const [loadingDb, setLoadingDb] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const { enrich, busyKey } = useEnrich(kind);

  const deals = useLoad<any[]>(() => api.get('/api/opportunities?status=all'), []);
  const tasks = useLoad<any[]>(() => api.get('/api/tasks?status=all'), []);

  useEffect(() => {
    let active = true;
    const cached = loadRecord(kind, decodedId);
    if (cached) setRecord(cached);
    setLoadingDb(true);
    const endpoint = kind === 'companies' ? `/api/companies/${encodeURIComponent(decodedId)}` : `/api/contacts/${encodeURIComponent(decodedId)}`;
    api
      .get<any>(endpoint)
      .then((res) => {
        if (!active || !res) return;
        const entity = res.company || res.contact || res;
        setCrmRecord(entity);
        setRecord((prev) => ({
          ...prev,
          key: decodedId,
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
        api
          .get<any[]>(`${endpoint}/notes`)
          .then((ns) => {
            if (active && Array.isArray(ns)) setNotes(ns);
          })
          .catch(() => undefined);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, [kind, decodedId]);

  const relatedDeals = useMemo(() => {
    const all = Array.isArray(deals.data) ? deals.data : [];
    const nameKey = (record?.name || record?.company || '').toLowerCase();
    return all.filter((d) => d.contact_id === decodedId || (nameKey && (d.contact_company || '').toLowerCase() === nameKey));
  }, [deals.data, decodedId, record]);

  const relatedTasks = useMemo(() => {
    const all = Array.isArray(tasks.data) ? tasks.data : [];
    return all.filter((t) => t.contact_id === decodedId);
  }, [tasks.data, decodedId]);

  const addNote = async () => {
    if (!noteBody.trim() || !crmRecord?.id) return;
    const endpoint = kind === 'companies'
      ? `/api/companies/${encodeURIComponent(crmRecord.id)}/notes`
      : `/api/contacts/${encodeURIComponent(crmRecord.id)}/notes`;
    const created = await act(() => api.post(endpoint, { body: noteBody.trim() }), 'Note added');
    if (created) {
      setNoteBody('');
      setNotes((prev) => [created, ...prev]);
    }
  };

  if (!record && loadingDb) {
    return (
      <div className="page crm-tpl-page">
        <Spinner />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="page crm-tpl-page">
        <PageHead title={kind === 'companies' ? 'Company profile' : 'Person profile'} />
        <Empty>
          Record not found in PostgreSQL CRM or recent search cache.{' '}
          <Link to={kind === 'companies' ? 'find-companies' : 'find-people'}>Return to search</Link>
        </Empty>
      </div>
    );
  }

  const displayTitle =
    kind === 'companies'
      ? record.name || record.domain || 'Company profile'
      : record.full_name || [record.first_name, record.last_name].filter(Boolean).join(' ') || record.email || 'Person profile';

  const properties: CrmDetailProperty[] =
    kind === 'companies'
      ? [
          { label: 'Domain', value: record.domain || '—' },
          { label: 'Industry', value: record.industry || '—' },
          { label: 'Size', value: record.size || '—' },
          { label: 'Location', value: record.location || [record.city, record.country].filter(Boolean).join(', ') || '—' },
          { label: 'Website', value: record.website || '—' },
          { label: 'CRM Status', value: crmRecord?.id ? 'Saved in PostgreSQL CRM' : 'External prospect' },
        ]
      : [
          { label: 'Title', value: record.title || '—' },
          { label: 'Company', value: record.company_name || record.company || record.domain || '—' },
          { label: 'Email', value: record.email || '—' },
          { label: 'Phone', value: record.phone || '—' },
          { label: 'Location', value: record.location || [record.city, record.country].filter(Boolean).join(', ') || '—' },
          { label: 'CRM Status', value: crmRecord?.id ? 'Saved in PostgreSQL CRM' : 'External prospect' },
        ];

  return (
    <>
      <CrmDetailLayout
        backTo={kind === 'companies' ? 'find-companies' : 'find-people'}
        backLabel={kind === 'companies' ? 'Find companies' : 'Find people'}
        title={displayTitle}
        subtitle={kind === 'companies' ? [record.industry, record.location].filter(Boolean).join(' · ') : [record.title, record.company_name || record.company].filter(Boolean).join(' at ')}
        badges={
          <>
            {crmRecord?.id ? <Badge tone="green">In CRM</Badge> : <Badge tone="gray">Prospect</Badge>}
            {record.domain ? <Badge tone="gray">{record.domain}</Badge> : null}
          </>
        }
        actions={
          <>
            <button
              type="button"
              className="btn secondary small"
              disabled={busyKey === record.key}
              onClick={async () => {
                const res = await enrich(record, '');
                if (res) setRecord(res.record);
              }}
            >
              {busyKey === record.key ? 'Enriching…' : 'Enrich with Treg'}
            </button>
            {!crmRecord?.id ? (
              <SaveToCrmButton
                kind={kind}
                record={record}
                attribution={record._attribution || null}
                onSaved={(res) => setCrmRecord(res.record)}
              />
            ) : (
              <Link to={kind === 'companies' ? `companies/${encodeURIComponent(crmRecord.id)}` : `contacts/${encodeURIComponent(crmRecord.id)}`} className="btn secondary small">
                Open Classic CRM
              </Link>
            )}
            {kind === 'people' ? (
              <button type="button" className="btn secondary small" onClick={() => setListOpen(true)}>
                Save to list
              </button>
            ) : null}
          </>
        }
        kpis={[
          { label: 'Related deals', value: relatedDeals.length, subtitle: 'Matched in PostgreSQL opportunities' },
          { label: 'Customer tasks', value: relatedTasks.length, subtitle: 'Linked tasks' },
          { label: 'Notes', value: notes.length, subtitle: crmRecord?.id ? 'Persisted CRM notes' : 'Save to CRM to add notes' },
        ]}
        properties={properties}
        sidebarExtra={record._attribution ? <Attribution attr={record._attribution} compact /> : null}
        tabs={[
          {
            id: 'overview',
            label: 'Overview',
            content: <RecordProfileFields kind={kind} record={record} />,
          },
          {
            id: 'notes',
            label: 'Notes & Activity',
            badge: notes.length,
            content: (
              <div>
                {crmRecord?.id ? (
                  <div className="row" style={{ gap: 8, marginBottom: 12 }}>
                    <input
                      style={{ flex: 1 }}
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Add a CRM note…"
                    />
                    <button type="button" className="btn small" disabled={!noteBody.trim()} onClick={addNote}>
                      Add note
                    </button>
                  </div>
                ) : (
                  <p className="muted small">Save this record to CRM first to persist notes in PostgreSQL.</p>
                )}
                {notes.length === 0 ? (
                  <Empty>No notes recorded yet.</Empty>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {notes.map((n, i) => (
                      <div key={n.id || i} className="crm-deal-card">
                        <div>{n.body}</div>
                        <div className="muted small">{n.created_at ? String(n.created_at).slice(0, 16) : ''}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'deals',
            label: 'Deals',
            badge: relatedDeals.length,
            content:
              relatedDeals.length === 0 ? (
                <Empty>No linked deals yet. Create one in <Link to="crm-deals">CRM Deals</Link>.</Empty>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {relatedDeals.map((d) => (
                    <div key={d.id} className="crm-deal-card">
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>{d.name}</strong>
                        <Badge tone={d.status === 'won' ? 'green' : 'gray'}>{d.status}</Badge>
                      </div>
                      <div className="muted small">Value: £{Number(d.value || 0).toLocaleString('en-GB')}</div>
                    </div>
                  ))}
                </div>
              ),
          },
          {
            id: 'tasks',
            label: 'Tasks',
            badge: relatedTasks.length,
            content:
              relatedTasks.length === 0 ? (
                <Empty>No tasks linked to this record. Manage tasks in <Link to="crm-tasks">Customer Tasks</Link>.</Empty>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {relatedTasks.map((t) => (
                    <div key={t.id} className="crm-deal-card">
                      <strong>{t.title}</strong>
                      <div className="muted small">{t.done ? 'Completed' : 'Open'}{t.due_at ? ` · Due ${t.due_at.slice(0, 10)}` : ''}</div>
                    </div>
                  ))}
                </div>
              ),
          },
          {
            id: 'enrichment',
            label: 'Enrichment',
            content: (
              <div>
                <GtmStatusCard compact />
                {record._attribution ? <Attribution attr={record._attribution} /> : <Empty>No Treg enrichment attribution recorded yet. Click “Enrich with Treg” above when spend execution is enabled.</Empty>}
              </div>
            ),
          },
        ]}
      />

      {listOpen ? (
        <SaveToListModal
          kind="people"
          record={record}
          attribution={record._attribution || null}
          onClose={() => setListOpen(false)}
        />
      ) : null}
    </>
  );
}

export function CompanyProfilePage({ id }: { id: string }) {
  return <ProfilePage kind="companies" id={id} />;
}

export function PersonProfilePage({ id }: { id: string }) {
  return <ProfilePage kind="people" id={id} />;
}
