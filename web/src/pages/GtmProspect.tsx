import { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, Empty, Field, Input, Link, PageHead, Spinner, toast, toastError } from '../ui';
import {
  Attribution,
  GtmKind,
  ProviderSelect,
  RecordProfileFields,
  SaveToCrmButton,
  SaveToListModal,
  attributionLabel,
  errorText,
  loadRecord,
  profileTarget,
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

function ResultActions({
  kind,
  record,
  attribution,
  busy,
  onEnrich,
  onSaveToList,
}: {
  kind: GtmKind;
  record: GtmRecord;
  attribution: GtmAttribution | null;
  busy: boolean;
  onEnrich: () => void;
  onSaveToList?: (record: GtmRecord) => void;
}) {
  const [savedUrl, setSavedUrl] = useState('');
  return (
    <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
      <Link to={profileTarget(kind, record.key)} className="btn secondary small">View profile</Link>
      <button
        type="button"
        className="btn secondary small"
        disabled={busy}
        onClick={onEnrich}
        data-testid={`gtm-enrich-${kind}`}
      >
        {busy ? 'Enriching…' : 'Enrich with Treg'}
      </button>
      <SaveToCrmButton
        kind={kind}
        record={record}
        attribution={record._attribution || attribution}
        onSaved={(res) => setSavedUrl(res.crm_url || '')}
      />
      {kind === 'people' && onSaveToList ? (
        <button type="button" className="btn secondary small" onClick={() => onSaveToList(record)}>
          Save to list
        </button>
      ) : null}
      {savedUrl ? <Link to={savedUrl.replace(/^\/app\//, '')} className="small">Open CRM record</Link> : null}
    </div>
  );
}

function CompanyResultCard({
  record,
  attribution,
  busy,
  onEnrich,
}: {
  record: GtmRecord;
  attribution: GtmAttribution | null;
  busy: boolean;
  onEnrich: () => void;
}) {
  return (
    <article className="card" style={{ padding: 14, marginBottom: 10 }} data-testid="gtm-company-result">
      <div className="row" style={{ justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <div className="row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong>{record.name || record.domain || 'Unnamed company'}</strong>
            {record.domain ? <Badge tone="gray">{record.domain}</Badge> : null}
          </div>
          <div className="muted small" style={{ marginTop: 2 }}>
            {[record.industry, record.size, record.location || [record.city, record.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ') || 'No company details returned'}
          </div>
          {record.description ? <p className="small" style={{ margin: '6px 0 0' }}>{String(record.description).slice(0, 240)}</p> : null}
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <Attribution attr={record._attribution || attribution} compact />
      </div>
      <ResultActions kind="companies" record={record} attribution={attribution} busy={busy} onEnrich={onEnrich} />
    </article>
  );
}

function PersonResultCard({
  record,
  attribution,
  busy,
  onEnrich,
  onSaveToList,
}: {
  record: GtmRecord;
  attribution: GtmAttribution | null;
  busy: boolean;
  onEnrich: () => void;
  onSaveToList: (record: GtmRecord) => void;
}) {
  return (
    <article className="card" style={{ padding: 14, marginBottom: 10 }} data-testid="gtm-person-result">
      <div className="row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <strong>{record.name || record.email || 'Unnamed person'}</strong>
        {record.title ? <span className="muted">{record.title}</span> : null}
      </div>
      <div className="muted small" style={{ marginTop: 2 }}>
        {[record.company, record.company_domain, record.location, record.email].filter(Boolean).join(' · ') || 'No person details returned'}
      </div>
      {record.summary ? <p className="small" style={{ margin: '6px 0 0' }}>{String(record.summary).slice(0, 260)}</p> : null}
      <div style={{ marginTop: 8 }}>
        <Attribution attr={record._attribution || attribution} compact />
      </div>
      <ResultActions
        kind="people"
        record={record}
        attribution={attribution}
        busy={busy}
        onEnrich={onEnrich}
        onSaveToList={onSaveToList}
      />
    </article>
  );
}

export function FindCompanies() {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('');
  const [country, setCountry] = useState('');
  const [limit, setLimit] = useState('10');
  const [provider, setProvider] = useState('');
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { enrich, busyKey, error: enrichError } = useEnrich('companies');

  const search = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post<SearchResponse>('/api/gtm/search', {
        kind: 'companies',
        query,
        domain,
        industry,
        country,
        limit: Number(limit) || 10,
        provider: provider || undefined,
      });
      const rows = Array.isArray(res.results) ? res.results : [];
      rows.forEach((r) => storeRecord('companies', r));
      setResults(rows);
      setAttribution(res.attribution || null);
      setSearched(true);
    } catch (e) {
      setError(errorText(e));
      setResults([]);
      setAttribution(null);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const updateResult = (merged: { record: GtmRecord; attribution: GtmAttribution }) => {
    setResults((rows) => rows.map((r) => (r.key === merged.record.key ? merged.record : r)));
    setAttribution(merged.attribution);
  };
  const enrichRow = async (record: GtmRecord) => {
    const res = await enrich(record, provider);
    if (res) updateResult(res);
  };

  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <PageHead
        title="Find companies"
        sub="Search for companies through your connected Treg providers, enrich a record, then save it to the CRM."
      >
        <Link to="data-enrichment" className="btn secondary">Data enrichment</Link>
        <Link to="lists" className="btn secondary">Lists</Link>
      </PageHead>

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="Company name or keyword" hint="Free-text search, or use a domain / industry below.">
            <Input value={query} onChange={setQuery} placeholder="e.g. B2B SaaS companies in fintech" />
          </Field>
          <Field label="Domain" hint="Strongest identifier, e.g. stripe.com.">
            <Input value={domain} onChange={setDomain} placeholder="stripe.com" />
          </Field>
          <Field label="Industry">
            <Input value={industry} onChange={setIndustry} placeholder="e.g. software, retail, manufacturing" />
          </Field>
          <Field label="Country (ISO code)">
            <Input value={country} onChange={setCountry} placeholder="e.g. GB, US, DE" />
          </Field>
          <ProviderSelect capability="companies.search" value={provider} onChange={setProvider} />
          <Field label="Max results (1–25)">
            <Input value={limit} onChange={setLimit} type="number" min={1} max={25} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn" disabled={loading} onClick={() => void search()}>
            {loading ? 'Searching Treg…' : 'Search companies'}
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={loading}
            onClick={() => {
              setQuery('');
              setDomain('');
              setIndustry('');
              setCountry('');
              setLimit('10');
              setProvider('');
              setResults([]);
              setAttribution(null);
              setSearched(false);
              setError('');
            }}
          >
            Clear
          </button>
        </div>
      </section>

      {loading ? (
        <div className="card" style={{ padding: 20 }}><Spinner /><span className="muted"> Searching providers through Treg…</span></div>
      ) : null}
      {error ? (
        <div className="card" style={{ padding: 16, marginBottom: 12 }} role="alert">
          <strong>Search failed</strong>
          <p style={{ margin: '6px 0 0' }}>{error}</p>
        </div>
      ) : null}
      {enrichError ? <p role="alert" className="small">{enrichError}</p> : null}
      {attribution ? <Attribution attr={attribution} /> : null}
      {!loading && searched && !error && results.length === 0 ? (
        <Empty>No companies were returned. Try a broader keyword, a domain, or another provider preference.</Empty>
      ) : null}
      {!loading && !searched ? (
        <Empty action={<Link to="apps/direct" className="btn secondary small">Check Treg connection</Link>}>
          Search for a company to see real results from your connected Treg providers. Provider calls require an approved spend ceiling and a configured Treg token.
        </Empty>
      ) : null}
      {results.map((r) => (
        <CompanyResultCard
          key={r.key}
          record={r}
          attribution={attribution}
          busy={busyKey === r.key}
          onEnrich={() => void enrichRow(r)}
        />
      ))}
    </div>
  );
}

export function FindPeople() {
  const [query, setQuery] = useState('');
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [companyDomain, setCompanyDomain] = useState('');
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('');
  const [keywords, setKeywords] = useState('');
  const [limit, setLimit] = useState('10');
  const [provider, setProvider] = useState('');
  const [results, setResults] = useState<GtmRecord[]>([]);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listRecord, setListRecord] = useState<GtmRecord | null>(null);
  const { enrich, busyKey, error: enrichError } = useEnrich('people');

  const search = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post<SearchResponse>('/api/gtm/search', {
        kind: 'people',
        query,
        full_name: fullName,
        title,
        company_domain: companyDomain,
        location,
        country,
        keywords,
        limit: Number(limit) || 10,
        provider: provider || undefined,
      });
      const rows = Array.isArray(res.results) ? res.results : [];
      rows.forEach((r) => storeRecord('people', r));
      setResults(rows);
      setAttribution(res.attribution || null);
      setSearched(true);
    } catch (e) {
      setError(errorText(e));
      setResults([]);
      setAttribution(null);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };
  const updateResult = (merged: { record: GtmRecord; attribution: GtmAttribution }) => {
    setResults((rows) => rows.map((r) => (r.key === merged.record.key ? merged.record : r)));
    setAttribution(merged.attribution);
  };
  const enrichRow = async (record: GtmRecord) => {
    const res = await enrich(record, provider);
    if (res) updateResult(res);
  };

  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <PageHead
        title="Find people"
        sub="Search for people through Treg, enrich a profile, then save it to the CRM or an existing list."
      >
        <Link to="data-enrichment" className="btn secondary">Data enrichment</Link>
        <Link to="lists" className="btn secondary">Lists</Link>
      </PageHead>

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="Describe the people you want" hint="Role, seniority, industry, place or audience.">
            <Input value={query} onChange={setQuery} placeholder="e.g. heads of growth at B2B software companies in London" />
          </Field>
          <Field label="Full name" hint="Used when you are looking for one person.">
            <Input value={fullName} onChange={setFullName} placeholder="Ada Lovelace" />
          </Field>
          <Field label="Job title">
            <Input value={title} onChange={setTitle} placeholder="e.g. Head of Marketing" />
          </Field>
          <Field label="Company domain">
            <Input value={companyDomain} onChange={setCompanyDomain} placeholder="stripe.com" />
          </Field>
          <Field label="Location">
            <Input value={location} onChange={setLocation} placeholder="London, United Kingdom" />
          </Field>
          <Field label="Country (ISO code)">
            <Input value={country} onChange={setCountry} placeholder="GB, US, DE" />
          </Field>
          <Field label="Keywords (comma-separated)">
            <Input value={keywords} onChange={setKeywords} placeholder="salesforce, fintech" />
          </Field>
          <ProviderSelect capability="people.search" value={provider} onChange={setProvider} />
          <Field label="Max results (1–50)">
            <Input value={limit} onChange={setLimit} type="number" min={1} max={50} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn" disabled={loading} onClick={() => void search()}>
            {loading ? 'Searching Treg…' : 'Search people'}
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={loading}
            onClick={() => {
              setQuery('');
              setFullName('');
              setTitle('');
              setCompanyDomain('');
              setLocation('');
              setCountry('');
              setKeywords('');
              setLimit('10');
              setProvider('');
              setResults([]);
              setAttribution(null);
              setSearched(false);
              setError('');
            }}
          >
            Clear
          </button>
        </div>
      </section>

      {loading ? (
        <div className="card" style={{ padding: 20 }}><Spinner /><span className="muted"> Searching providers through Treg…</span></div>
      ) : null}
      {error ? (
        <div className="card" style={{ padding: 16, marginBottom: 12 }} role="alert">
          <strong>Search failed</strong>
          <p style={{ margin: '6px 0 0' }}>{error}</p>
        </div>
      ) : null}
      {enrichError ? <p role="alert" className="small">{enrichError}</p> : null}
      {attribution ? <Attribution attr={attribution} /> : null}
      {!loading && searched && !error && results.length === 0 ? (
        <Empty>No people were returned. Try a broader description, a company domain, or another provider preference.</Empty>
      ) : null}
      {!loading && !searched ? (
        <Empty action={<Link to="apps/direct" className="btn secondary small">Check Treg connection</Link>}>
          Search for people to see real results from your connected Treg providers. Enriched people can be saved to CRM or an existing list.
        </Empty>
      ) : null}
      {results.map((r) => (
        <PersonResultCard
          key={r.key}
          record={r}
          attribution={attribution}
          busy={busyKey === r.key}
          onEnrich={() => void enrichRow(r)}
          onSaveToList={setListRecord}
        />
      ))}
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
  const [record, setRecord] = useState<GtmRecord | null>(() => loadRecord(kind, id));
  const [attribution, setAttribution] = useState<GtmAttribution | null>(() => loadRecord(kind, id)?._attribution ?? null);
  const [provider, setProvider] = useState('');
  const [error, setError] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const { enrich, busyKey, error: enrichError } = useEnrich(kind);
  const title = kind === 'companies' ? 'Company profile' : 'Person profile';
  const backTo = kind === 'companies' ? 'find-companies' : 'find-people';
  useEffect(() => {
    if (!record) setRecord(loadRecord(kind, id));
  }, [kind, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!record) {
    return (
      <div className="page" style={{ maxWidth: 860 }}>
        <PageHead title={title} />
        <Empty action={<Link to={backTo} className="btn secondary">Back to search</Link>}>
          This enriched record is not in the current browser session. Run the search again to open its profile.
        </Empty>
      </div>
    );
  }
  const doEnrich = async () => {
    setError('');
    const res = await enrich(record, provider);
    if (res) {
      setRecord(res.record);
      setAttribution(res.attribution);
    }
  };
  return (
    <div className="page" style={{ maxWidth: 960 }}>
      <PageHead
        title={kind === 'companies' ? (record.name || record.domain || title) : (record.name || record.email || title)}
        sub={attributionLabel(record._attribution || attribution)}
      >
        <Link to={backTo} className="btn secondary">Back to search</Link>
        {kind === 'people' ? (
          <button type="button" className="btn" onClick={() => setListOpen(true)}>Save to list</button>
        ) : null}
      </PageHead>
      {error ? <p role="alert">{error}</p> : null}
      {enrichError ? <p role="alert">{enrichError}</p> : null}
      <Attribution attr={record._attribution || attribution} />
      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Profile</h2>
        <RecordProfileFields kind={kind} record={record} />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          <div style={{ flex: '1 1 260px' }}>
            <ProviderSelect capability={kind === 'companies' ? 'companies.enrich' : 'people.enrich'} value={provider} onChange={setProvider} />
          </div>
          <button type="button" className="btn" disabled={!!busyKey} onClick={() => void doEnrich()}>
            {busyKey ? 'Enriching…' : 'Enrich with Treg'}
          </button>
          <SaveToCrmButton
            kind={kind}
            record={record}
            attribution={record._attribution || attribution}
            className="btn secondary"
            onSaved={(res) => toast(`Saved to CRM: ${res.crm_url || 'record'}`)}
          />
          {kind === 'people' ? (
            <button type="button" className="btn secondary" onClick={() => setListOpen(true)}>Save to list</button>
          ) : null}
        </div>
      </section>
      {record.raw ? (
        <section className="card" style={{ padding: 16 }}>
          <details>
            <summary><strong>Provider response details</strong></summary>
            <pre style={{ overflow: 'auto', maxHeight: 320, fontSize: 12 }}>{JSON.stringify(record.raw, null, 2)}</pre>
          </details>
        </section>
      ) : null}
      {listOpen ? (
        <SaveToListModal
          kind={kind}
          record={record}
          attribution={record._attribution || attribution}
          onClose={() => setListOpen(false)}
        />
      ) : null}
    </div>
  );
}

export function CompanyProfilePage({ id }: { id: string }) {
  return <ProfilePage kind="companies" id={id} />;
}

export function PersonProfilePage({ id }: { id: string }) {
  return <ProfilePage kind="people" id={id} />;
}
