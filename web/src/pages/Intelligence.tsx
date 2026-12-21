import { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, Empty, Link, PageHead, Spinner, useLoad } from '../ui';
import { CataloguePanel, GtmStatusCard, errorText } from './GtmKit';
import { TregCapabilityPanel } from './TregCapabilities';

/**
 * Intelligence — Artemis Fusion inside the GoHyperLevel shell.
 * Shows the real Treg connection, provider catalogue search and live platform counts.
 * No fabricated provider results or balances.
 */
export function IntelligencePage() {
  const platforms = useLoad<any>(() => api.get('/api/treg/catalog/platforms'), []);
  const [showPlatforms, setShowPlatforms] = useState(false);
  const [platformError, setPlatformError] = useState('');
  useEffect(() => {
    if (platforms.data && !showPlatforms) setShowPlatforms(true);
  }, [platforms.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (platforms.error) setPlatformError(platforms.error);
  }, [platforms.error]);
  const rows = Array.isArray(platforms.data?.platforms) ? platforms.data.platforms : [];
  const providerNames = platforms.data?.providers && typeof platforms.data.providers === 'object' ? platforms.data.providers : {};
  const loadPlatforms = async () => {
    setPlatformError('');
    setShowPlatforms(true);
    await platforms.reload();
  };
  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <PageHead
        title="Intelligence"
        sub="Provider catalogue and enrichment connectivity through your connected Treg instance. Paid provider calls stay off until explicitly enabled."
      >
        <Link to="data-enrichment" className="btn secondary">Data enrichment</Link>
        <Link to="find-companies" className="btn">Find companies</Link>
      </PageHead>

      <GtmStatusCard />

      <TregCapabilityPanel />

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0 }}>Provider platforms</h2>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              Live platform counts from the connected Treg catalogue — not hardcoded.
            </p>
          </div>
          <button type="button" className="btn secondary small" disabled={platforms.loading} onClick={() => void loadPlatforms()}>
            {platforms.loading ? 'Loading…' : 'Refresh platforms'}
          </button>
        </div>
        {platformError || platforms.error ? <p role="alert" style={{ marginTop: 12 }}>{platformError || platforms.error}</p> : null}
        {platforms.loading && !platforms.data ? <div style={{ marginTop: 12 }}><Spinner /></div> : null}
        {showPlatforms && !platforms.loading && platforms.data && rows.length === 0 ? (
          <Empty>No platforms were returned by the Treg catalogue.</Empty>
        ) : null}
        {rows.length > 0 ? (
          <>
            <p className="muted small" style={{ marginTop: 10 }}>
              {rows.length} platform entries · {Object.keys(providerNames).length} provider display names from Treg.
            </p>
            <div className="table-wrap" style={{ marginTop: 8 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Category</th>
                    <th>Capabilities</th>
                    <th>Endpoints</th>
                    <th>Verified</th>
                    <th>Providers</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p: any) => (
                    <tr key={p.slug || p.label}>
                      <td><strong>{p.label || p.slug}</strong><div className="muted small"><code>{p.slug}</code></div></td>
                      <td>{p.category || '—'}</td>
                      <td>{p.capabilities ?? '—'}</td>
                      <td>{p.endpoints ?? '—'}</td>
                      <td>{p.verified ?? '—'}</td>
                      <td className="small">
                        {Array.isArray(p.providers) && p.providers.length
                          ? p.providers.slice(0, 4).map((s: string) => providerNames[s] || s).join(', ') +
                            (p.providers.length > 4 ? ` +${p.providers.length - 4} more` : '')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </section>

      <CataloguePanel initialQuery="enrich" />

      <section className="card" style={{ padding: 16 }}>
        <div className="row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Badge tone="blue">Licensing</Badge>
          <span className="muted small">
            Treg stays a separate process. Evaluation and hosted usage follow the licensing boundaries in the project docs.
          </span>
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          {errorText(platformError || '') || 'Connect a Treg base URL and token under Apps → Direct connections → Treg. Missing credentials show as configuration-required rather than fabricated results.'}
        </p>
      </section>
    </div>
  );
}
