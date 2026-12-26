import { useState } from 'react';
import { api } from '../api';
import { Empty, Field, Input, Link, PageHead, Spinner, toast, toastError } from '../ui';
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
  storeRecord,
  type GtmAttribution,
  type GtmRecord,
} from './GtmKit';

interface EnrichResponse {
  kind: GtmKind;
  record: GtmRecord;
  attribution: GtmAttribution;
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
    try {
      const record = kind === 'companies' ? company : person;
      const res = await api.post<EnrichResponse>('/api/gtm/enrich', { kind, record, provider: provider || undefined });
      const merged: GtmRecord = { ...res.record, _attribution: res.attribution };
      storeRecord(kind, merged);
      setResult(merged);
      setAttribution(res.attribution);
      toast(`Enriched via ${attributionLabel(res.attribution)}`);
    } catch (e) {
      setError(errorText(e));
      setResult(null);
      setAttribution(null);
      toastError(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page" style={{ maxWidth: 1050 }}>
      <PageHead
        title="Data enrichment"
        sub="Enrich a company or person through Treg, review the source attribution and save the result to the CRM."
      >
        <Link to="find-companies" className="btn secondary">Find companies</Link>
        <Link to="find-people" className="btn secondary">Find people</Link>
      </PageHead>

      <GtmStatusCard />

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <button type="button" className={`btn ${kind === 'companies' ? '' : 'secondary'}`} aria-pressed={kind === 'companies'} onClick={() => switchKind('companies')}>
            Enrich a company
          </button>
          <button type="button" className={`btn ${kind === 'people' ? '' : 'secondary'}`} aria-pressed={kind === 'people'} onClick={() => switchKind('people')}>
            Enrich a person
          </button>
        </div>

        {kind === 'companies' ? (
          <div className="grid2" style={{ gap: 12 }}>
            <Field label="Domain" hint="Strongest identifier, e.g. stripe.com.">
              <Input value={company.domain} onChange={(v) => setCompany({ ...company, domain: v })} placeholder="stripe.com" />
            </Field>
            <Field label="Website">
              <Input value={company.website} onChange={(v) => setCompany({ ...company, website: v })} placeholder="https://stripe.com" />
            </Field>
            <Field label="Company name">
              <Input value={company.name} onChange={(v) => setCompany({ ...company, name: v })} placeholder="Stripe" />
            </Field>
            <Field label="LinkedIn URL">
              <Input value={company.linkedin_url} onChange={(v) => setCompany({ ...company, linkedin_url: v })} placeholder="https://www.linkedin.com/company/stripe" />
            </Field>
            <Field label="Work email (domain fallback)">
              <Input value={company.email} onChange={(v) => setCompany({ ...company, email: v })} placeholder="name@stripe.com" />
            </Field>
            <ProviderSelect capability="companies.enrich" value={provider} onChange={setProvider} />
          </div>
        ) : (
          <div className="grid2" style={{ gap: 12 }}>
            <Field label="Email" hint="Strongest person identifier.">
              <Input value={person.email} onChange={(v) => setPerson({ ...person, email: v })} placeholder="name@company.com" />
            </Field>
            <Field label="LinkedIn URL">
              <Input value={person.linkedin_url} onChange={(v) => setPerson({ ...person, linkedin_url: v })} placeholder="https://www.linkedin.com/in/name" />
            </Field>
            <Field label="Full name">
              <Input value={person.full_name} onChange={(v) => setPerson({ ...person, full_name: v })} placeholder="Ada Lovelace" />
            </Field>
            <Field label="First name">
              <Input value={person.first_name} onChange={(v) => setPerson({ ...person, first_name: v })} />
            </Field>
            <Field label="Last name">
              <Input value={person.last_name} onChange={(v) => setPerson({ ...person, last_name: v })} />
            </Field>
            <Field label="Company domain" hint="Required with a name when no email or LinkedIn URL is supplied.">
              <Input value={person.domain} onChange={(v) => setPerson({ ...person, domain: v })} placeholder="company.com" />
            </Field>
            <ProviderSelect capability="people.enrich" value={provider} onChange={setProvider} />
          </div>
        )}
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn" disabled={loading} onClick={() => void run()}>
            {loading ? 'Enriching via Treg…' : 'Enrich with Treg'}
          </button>
          <Link to="apps/direct" className="btn secondary">Treg connection</Link>
        </div>
      </section>

      {loading ? (
        <div className="card" style={{ padding: 20 }}><Spinner /><span className="muted"> Calling the selected Treg enrichment endpoint…</span></div>
      ) : null}
      {error ? (
        <div className="card" style={{ padding: 16, marginBottom: 12 }} role="alert">
          <strong>Enrichment failed</strong>
          <p style={{ margin: '6px 0 0' }}>{error}</p>
        </div>
      ) : null}
      {!loading && !error && !result ? (
        <Empty>Enter an identity above and run enrichment. Real provider responses show their Treg source, call ID and cost; no result is fabricated.</Empty>
      ) : null}
      {result ? (
        <>
          <Attribution attr={result._attribution || attribution} />
          <section className="card" style={{ padding: 16, marginBottom: 16 }}>
            <h2 style={{ marginTop: 0 }}>{kind === 'companies' ? 'Enriched company' : 'Enriched person'}</h2>
            <RecordProfileFields kind={kind} record={result} />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
              <SaveToCrmButton
                kind={kind}
                record={result}
                attribution={result._attribution || attribution}
                className="btn"
                onSaved={(res) => toast(`Saved to CRM: ${res.crm_url || 'record'}`)}
              />
              {kind === 'people' ? (
                <button type="button" className="btn secondary" onClick={() => setListOpen(true)}>Save to list</button>
              ) : null}
              <Link to={kind === 'companies' ? `find-companies/${encodeURIComponent(result.key)}` : `find-people/${encodeURIComponent(result.key)}`} className="btn secondary">
                Open profile
              </Link>
            </div>
          </section>
        </>
      ) : null}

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
