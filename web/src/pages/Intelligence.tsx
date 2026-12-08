import { useEffect, useState } from 'react';
import { api } from '../api';

/**
 * Artemis Fusion Intelligence — lives inside the GoHyperLevel shell.
 * Shows real Treg connector health and catalogue discovery (no fabricated data).
 */
export function IntelligencePage() {
  const [health, setHealth] = useState<{ status?: string; detail?: string; base_url?: string; error?: string } | null>(null);
  const [platforms, setPlatforms] = useState<unknown>(null);
  const [search, setSearch] = useState<unknown>(null);
  const [q, setQ] = useState('enrich');
  const [busy, setBusy] = useState(false);

  const loadHealth = async () => {
    setBusy(true);
    try {
      const h = await api.get<any>('/api/treg/health');
      setHealth(h);
    } catch (e: any) {
      setHealth({ error: e?.message || String(e), status: 'config_required' });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void loadHealth();
  }, []);

  return (
    <div className="page" style={{ maxWidth: 960 }}>
      <header className="page-head">
        <h1>Intelligence</h1>
        <p className="muted">
          Treg catalogue and enrichment connectivity for Artemis Fusion. Configure under{' '}
          <strong>Apps → Direkt-Verbindungen → Treg</strong>. Paid providers are not executed until explicitly authorised.
        </p>
      </header>

      <section className="card" style={{ marginBottom: 16, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600 }}>Treg connection</div>
            <div className="muted" style={{ fontSize: 13 }}>
              {health?.base_url || '—'}
            </div>
          </div>
          <button className="btn secondary small" type="button" disabled={busy} onClick={() => void loadHealth()}>
            Refresh
          </button>
        </div>
        <p style={{ marginTop: 10 }}>
          Status:{' '}
          <strong>{health?.status || health?.error || (busy ? '…' : 'unknown')}</strong>
          {health?.detail ? <span className="muted"> — {health.detail}</span> : null}
          {health?.error ? <span className="muted"> — {health.error}</span> : null}
        </p>
      </section>

      <section className="card" style={{ marginBottom: 16, padding: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn secondary small"
            type="button"
            onClick={async () => {
              try {
                setPlatforms(await api.get('/api/treg/catalog/platforms'));
              } catch (e: any) {
                setPlatforms({ error: e?.message || String(e) });
              }
            }}
          >
            Load catalogue platforms
          </button>
          <input value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 160 }} />
          <button
            className="btn small"
            type="button"
            onClick={async () => {
              try {
                setSearch(await api.get(`/api/treg/catalog/search?q=${encodeURIComponent(q)}`));
              } catch (e: any) {
                setSearch({ error: e?.message || String(e) });
              }
            }}
          >
            Search catalogue
          </button>
        </div>
        {platforms ? (
          <pre style={{ marginTop: 12, maxHeight: 280, overflow: 'auto', fontSize: 12 }}>{JSON.stringify(platforms, null, 2)}</pre>
        ) : null}
        {search ? (
          <pre style={{ marginTop: 12, maxHeight: 280, overflow: 'auto', fontSize: 12 }}>{JSON.stringify(search, null, 2)}</pre>
        ) : null}
      </section>

      <p className="muted" style={{ fontSize: 13 }}>
        Open the full Treg evaluation UI at <a href="http://localhost:18790/app">http://localhost:18790/app</a> when needed. Do not
        replace working Treg arenas with mocks.
      </p>
    </div>
  );
}
