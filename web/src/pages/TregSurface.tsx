import { useEffect, useState } from 'react';
import { api } from '../api';

type Kind = 'enrich-arena' | 'web-arena' | 'data-providers';

const META: Record<Kind, { title: string; path: string; blurb: string }> = {
  'enrich-arena': {
    title: 'Enrich Arena',
    path: '/app',
    blurb: 'Treg Enrich Arena — use the live Treg evaluation UI. Do not replace it with a mock.',
  },
  'web-arena': {
    title: 'Web Arena',
    path: '/app',
    blurb: 'Treg Web Arena — open the live Treg evaluation UI for web research tooling.',
  },
  'data-providers': {
    title: 'Data Providers',
    path: '/app',
    blurb: 'Treg provider catalogue — live counts and capabilities come from the connected Treg instance.',
  },
};

/**
 * GTM Engineering surfaces that reuse the running Treg process (not reimplemented in GoHL).
 */
export function TregSurfacePage({ kind }: { kind: Kind }) {
  const m = META[kind];
  const [health, setHealth] = useState<{ status?: string; detail?: string; base_url?: string; error?: string } | null>(null);

  useEffect(() => {
    void api
      .get<any>('/api/treg/health')
      .then(setHealth)
      .catch((e: any) => setHealth({ status: 'config_required', error: e?.message || String(e) }));
  }, []);

  const base = (health?.base_url || 'http://127.0.0.1:18790').replace(/\/$/, '');
  const href = `${base}${m.path}`;

  return (
    <div className="page" style={{ maxWidth: 840 }}>
      <header className="page-head">
        <h1>{m.title}</h1>
        <p className="muted">{m.blurb}</p>
      </header>
      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontWeight: 600 }}>Treg connector</div>
        <p style={{ marginTop: 8 }}>
          Status: <strong>{health?.status || health?.error || '…'}</strong>
          {health?.detail ? <span className="muted"> — {health.detail}</span> : null}
          {health?.error ? <span className="muted"> — {health.error}</span> : null}
        </p>
        <p className="muted" style={{ fontSize: 13 }}>
          Configure under Apps → Direkt-Verbindungen → Treg. Missing credentials show as configuration-required — never
          fabricated provider success.
        </p>
      </section>
      <section className="card" style={{ padding: 16 }}>
        <a className="btn" href={href} target="_blank" rel="noreferrer">
          Open {m.title} in Treg
        </a>
        <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>
          Target: <code>{href}</code>
        </p>
      </section>
    </div>
  );
}
