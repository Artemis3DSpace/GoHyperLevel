import { useMemo, useState } from 'react';
import { api } from '../api';
import { Badge, Field, Input, Link, PageHead, Spinner, toast, toastError } from '../ui';
import { CrmDataTable, CrmKpiStrip, type CrmColumn } from '../components/crm-templates/CrmDataTable';
import {
  Attribution,
  CataloguePanel,
  GtmKind,
  GtmStatusCard,
  ProviderSelect,
  RecordProfileFields,
  SaveToCrmButton,
  SaveToListModal,
  attributionLabel,
  errorText,
  formatCost,
  storeRecord,
  type GtmAttribution,
  type GtmRecord,
} from './GtmKit';

interface EnrichResponse {
  kind: GtmKind;
  record: GtmRecord;
  attribution: GtmAttribution;
}

interface EnrichRunRow {
  id: string;
  kind: GtmKind;
  label: string;
  provider: string;
  cost: string;
  status: 'Enriched' | 'Blocked' | 'Failed';
  ranAt: string;
  record?: GtmRecord;
  attribution?: GtmAttribution;
}

export function DataEnrichment() {
  const [kind, setKind] = useState<GtmKind>('companies');
  const [company, setCompany] = useState({ domain: '', website: '', name: '', linkedin_url: '', email: '' });
  const [person, setPerson] = useState({ email: '', linkedin_url: '', full_name: '', first_name: '', last_name: '', domain: '' });
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<GtmRecord | null>(null);
  const [attribution, setAttribution] = useState<GtmAttribution | null>(null);
  const [runs, setRuns] = useState<EnrichRunRow[]>([]);
  const [listOpen, setListOpen] = useState(false);

  const switchKind = (next: GtmKind) => {
    setKind(next);
    setProvider('');
    setResult(null);
    setAttribution(null);
    setError('');
  };

  const run = async () => {
    setLoading(true);
    setError('');
    const inputLabel =
      kind === 'companies'
        ? company.domain || company.name || company.website || 'Company lookup'
        : person.email || person.full_name || person.linkedin_url || 'Person lookup';
    try {
      const record = kind === 'companies' ? company : person;
      const res = await api.post<EnrichResponse>('/api/gtm/enrich', { kind, record, provider: provider || undefined });
      const enriched: GtmRecord = { ...res.record, _attribution: res.attribution };
      storeRecord(kind, enriched);
      setResult(enriched);
      setAttribution(res.attribution || null);
      setRuns((prev) => [
        {
          id: `run-${Date.now()}`,
          kind,
          label: enriched.name || enriched.full_name || inputLabel,
          provider: attributionLabel(res.attribution),
          cost: formatCost(res.attribution),
          status: 'Enriched',
          ranAt: new Date().toISOString().slice(11, 19),
          record: enriched,
          attribution: res.attribution,
        },
        ...prev,
      ]);
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
    } catch (e) {
      const msg = errorText(e);
      setError(msg);
      toastError(e);
      setRuns((prev) => [
        {
          id: `run-${Date.now()}`,
          kind,
          label: inputLabel,
          provider: provider || 'Treg auto',
          cost: '£0',
          status: msg.toLowerCase().includes('disabled') || msg.toLowerCase().includes('ceiling') ? 'Blocked' : 'Failed',
          ranAt: new Date().toISOString().slice(11, 19),
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  const runColumns: CrmColumn<EnrichRunRow>[] = useMemo(
    () => [
      { id: 'label', label: 'Target', accessor: (r) => r.label, render: (r) => <strong>{r.label}</strong> },
      { id: 'kind', label: 'Entity', accessor: (r) => r.kind },
      {
        id: 'status',
        label: 'Status',
        accessor: (r) => r.status,
        render: (r) => (
          <span className={`crm-status-pill ${r.status === 'Enriched' ? 'green' : r.status === 'Blocked' ? 'yellow' : 'red'}`}>
            <span className="crm-dot" />
            {r.status}
          </span>
        ),
      },
      { id: 'provider', label: 'Provider', accessor: (r) => r.provider },
      { id: 'cost', label: 'Cost', accessor: (r) => r.cost },
      { id: 'ranAt', label: 'Time (UTC)', accessor: (r) => r.ranAt },
    ],
    [],
  );

  return (
    <div className="page crm-tpl-page">
      <PageHead
        title="Data enrichment"
        sub="Open Mercato table/status template preserving Artemis Fusion Treg enrichment and spend-ceiling enforcement."
      />
      <GtmStatusCard />

      <CrmKpiStrip
        cards={[
          { label: 'Session enrichments', value: runs.length, subtitle: 'Real Treg calls attempted this session' },
          { label: 'Succeeded', value: runs.filter((r) => r.status === 'Enriched').length, subtitle: 'Verified provider payloads' },
          { label: 'Blocked by ceiling', value: runs.filter((r) => r.status === 'Blocked').length, subtitle: 'Spend ceiling & ALLOW_PAID_PROVIDER_CALLS enforced' },
        ]}
      />

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ gap: 8, marginBottom: 12 }}>
          <button type="button" className={kind === 'companies' ? 'btn small' : 'btn secondary small'} onClick={() => switchKind('companies')}>
            Enrich company
          </button>
          <button type="button" className={kind === 'people' ? 'btn small' : 'btn secondary small'} onClick={() => switchKind('people')}>
            Enrich person
          </button>
        </div>

        {kind === 'companies' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <Field label="Domain">
              <Input value={company.domain} onChange={(v) => setCompany({ ...company, domain: v })} placeholder="stripe.com" />
            </Field>
            <Field label="Company name">
              <Input value={company.name} onChange={(v) => setCompany({ ...company, name: v })} placeholder="Stripe" />
            </Field>
            <Field label="Website">
              <Input value={company.website} onChange={(v) => setCompany({ ...company, website: v })} placeholder="https://stripe.com" />
            </Field>
            <ProviderSelect capability="companies:enrich" value={provider} onChange={setProvider} />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <Field label="Work email">
              <Input value={person.email} onChange={(v) => setPerson({ ...person, email: v })} placeholder="alex@stripe.com" />
            </Field>
            <Field label="Full name">
              <Input value={person.full_name} onChange={(v) => setPerson({ ...person, full_name: v })} placeholder="Alex Rivera" />
            </Field>
            <Field label="Company domain">
              <Input value={person.domain} onChange={(v) => setPerson({ ...person, domain: v })} placeholder="stripe.com" />
            </Field>
            <ProviderSelect capability="people:enrich" value={provider} onChange={setProvider} />
          </div>
        )}

        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button type="button" className="btn" disabled={loading} onClick={run} data-testid="gtm-run-enrich">
            {loading ? 'Enriching…' : 'Run Treg enrichment'}
          </button>
        </div>
      </section>

      {loading ? <Spinner /> : null}
      {error ? (
        <div className="card" style={{ padding: 14, marginBottom: 12 }} role="alert">
          <strong>Enrichment failed</strong>
          <p className="small" style={{ margin: '4px 0 0' }}>{error}</p>
        </div>
      ) : null}

      {result ? (
        <>
          <Attribution attr={result._attribution || attribution} />
          <section className="card" style={{ padding: 16, marginBottom: 16 }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>{kind === 'companies' ? 'Enriched company' : 'Enriched person'}</h2>
              <div className="row" style={{ gap: 8 }}>
                <SaveToCrmButton
                  kind={kind}
                  record={result}
                  attribution={result._attribution || attribution}
                  className="btn small"
                  onSaved={(res) => toast(`Saved to CRM: ${res.crm_url || 'record'}`)}
                />
                {kind === 'people' ? (
                  <button type="button" className="btn secondary small" onClick={() => setListOpen(true)}>Save to list</button>
                ) : null}
                <Link
                  to={kind === 'companies' ? `prospecting/companies/${encodeURIComponent(result.key)}` : `prospecting/people/${encodeURIComponent(result.key)}`}
                  className="btn secondary small"
                >
                  Open profile
                </Link>
              </div>
            </div>
            <RecordProfileFields kind={kind} record={result} />
          </section>
        </>
      ) : null}

      <div style={{ marginBottom: 16 }}>
        <CrmDataTable
          tableId="gtm-enrichment-runs"
          title="Enrichment activity"
          rows={runs}
          columns={runColumns}
          rowKey={(r) => r.id}
          searchPlaceholder="Filter enrichment runs…"
          exportFilename="artemis-enrichment-runs.csv"
          emptyMessage="Run an enrichment above to inspect Treg provider responses, call attribution, and cost status here."
          quickFilters={[
            { id: 'enriched', label: 'Succeeded', predicate: (r) => r.status === 'Enriched' },
            { id: 'blocked', label: 'Blocked', predicate: (r) => r.status === 'Blocked' },
          ]}
          rowActions={(r) =>
            r.record ? (
              <Link
                to={r.kind === 'companies' ? `prospecting/companies/${encodeURIComponent(r.record.key)}` : `prospecting/people/${encodeURIComponent(r.record.key)}`}
                className="btn secondary small"
              >
                Profile
              </Link>
            ) : (
              <Badge tone="gray">{r.status}</Badge>
            )
          }
        />
      </div>

      <CataloguePanel initialQuery={kind === 'companies' ? 'companies enrich' : 'people enrich'} />

      {listOpen && result ? (
        <SaveToListModal
          kind="people"
          record={result}
          attribution={result._attribution || attribution}
          onClose={() => setListOpen(false)}
        />
      ) : null}
    </div>
  );
}
