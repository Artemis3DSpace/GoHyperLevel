import { Badge, Empty, Link, PageHead, Spinner, useLoad } from '../ui';
import { api } from '../api';
import type { GtmStatus } from './GtmKit';

export type TregSurfaceKind = 'enrich-arena' | 'web-arena' | 'data-providers';

const META: Record<TregSurfaceKind, { title: string; path: string; blurb: string }> = {
  'enrich-arena': {
    title: 'Enrich Arena',
    path: '/enrich-arena',
    blurb: 'Treg Enrich Arena — run the live Treg evaluation interface. It is not replaced with a mock.',
  },
  'web-arena': {
    title: 'Web Arena',
    path: '/web-arena',
    blurb: 'Treg Web Arena — open the live Treg evaluation interface for web research tooling.',
  },
  'data-providers': {
    title: 'Data Providers',
    path: '/catalog',
    blurb: 'Treg provider catalogue — platform and capability counts come from the connected Treg instance.',
  },
};

/**
 * GTM Engineering surfaces that reuse the running Treg process (no second provider catalogue).
 * Links use the location's configured Treg base URL, never a hardcoded localhost address.
 */
export function TregSurfacePage({ kind }: { kind: TregSurfaceKind }) {
  const m = META[kind] || META['enrich-arena'];
  const status = useLoad<GtmStatus>(() => api.get('/api/gtm/status'), []);
  const base = (status.data?.base_url || '').replace(/\/$/, '');
  const href = base ? `${base}${m.path}` : '';
  const ready = status.data?.configured && href;
  return (
    <div className="page" style={{ maxWidth: 860 }}>
      <PageHead title={m.title} sub={m.blurb} />
      {status.loading && !status.data ? (
        <div className="card" style={{ padding: 16 }}><Spinner /></div>
      ) : (
        <>
          <section className="card" style={{ padding: 16, marginBottom: 16 }}>
            <div className="row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong>Treg connection</strong>
              <Badge tone={status.data?.status === 'connected' ? 'green' : status.data?.status === 'degraded' ? 'red' : 'yellow'}>
                {status.data?.status || (status.error ? 'error' : 'unknown')}
              </Badge>
            </div>
            <p style={{ marginTop: 8 }}>
              {status.error ? <span role="alert">{status.error}</span> : status.data?.detail || 'Checking the configured Treg instance…'}
            </p>
            {base ? <p className="muted small">Configured Treg base URL: <code>{base}</code></p> : null}
            <p className="muted small">
              Configure under Apps → Direct connections → Treg. Missing credentials show as configuration-required — never fabricated provider success.
            </p>
          </section>
          <section className="card" style={{ padding: 16 }}>
            {ready ? (
              <>
                <a className="btn" href={href} target="_blank" rel="noreferrer">
                  Open {m.title} in Treg
                </a>
                <p className="muted small" style={{ marginTop: 12 }}>
                  Target: <code>{href}</code>. Treg may request its own sign-in if this browser has no Treg session.
                </p>
              </>
            ) : (
              <Empty action={<Link to="apps/direct" className="btn secondary small">Open Direct connections</Link>}>
                Treg is not configured for this sub-account yet. Save the Treg base URL (and optional token) first.
              </Empty>
            )}
          </section>
        </>
      )}
    </div>
  );
}
