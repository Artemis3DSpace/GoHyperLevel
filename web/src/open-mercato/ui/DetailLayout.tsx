/*
 * Ported Open Mercato Record Detail 2-column layout (MIT License)
 * Source: open-mercato/open-mercato/packages/core/src/modules/customers/backend/customers/{companies,people}/[id]/page.tsx
 */
import { useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from '../compat/next-shim';
import { IconTile, Page } from './Primitives';

export interface OmDetailProperty {
  label: string;
  value: ReactNode;
}

export interface OmDetailTab {
  id: string;
  label: string;
  count?: number;
  content: ReactNode;
}

export function DetailLayout({
  backHref,
  backLabel,
  icon,
  title,
  subtitle,
  badges,
  actions,
  properties,
  sidebarFooter,
  tabs,
}: {
  backHref: string;
  backLabel: string;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  badges?: ReactNode;
  actions?: ReactNode;
  properties: OmDetailProperty[];
  sidebarFooter?: ReactNode;
  tabs: OmDetailTab[];
}) {
  const [active, setActive] = useState(tabs[0]?.id || 'overview');
  const current = tabs.find((t) => t.id === active) || tabs[0];

  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--om-muted)', marginBottom: 12 }}>
        <Link href={backHref} className="om-cell-sub">{backLabel}</Link>
        <ChevronRight size={13} />
        <span style={{ color: 'var(--om-fg)', fontWeight: 500 }}>{title}</span>
      </div>

      <header className="om-detail-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <IconTile>{icon}</IconTile>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{title}</h1>
              {badges}
            </div>
            {subtitle ? <div className="om-cell-sub" style={{ marginTop: 3 }}>{subtitle}</div> : null}
          </div>
        </div>
        {actions ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>{actions}</div> : null}
      </header>

      <div className="om-detail-grid">
        <aside className="om-card" style={{ padding: '16px 18px' }}>
          <div className="om-kpi-overline" style={{ marginBottom: 8 }}>Properties</div>
          {properties.map((p, idx) => (
            <div key={idx} className="om-prop-item">
              <div className="om-cell-sub">{p.label}</div>
              <div className="om-cell-main" style={{ marginTop: 2 }}>{p.value || '—'}</div>
            </div>
          ))}
          {sidebarFooter ? <div style={{ marginTop: 14 }}>{sidebarFooter}</div> : null}
        </aside>

        <section className="om-card" style={{ padding: '16px 20px', minWidth: 0 }}>
          <nav className="om-view-tabs" style={{ marginBottom: 16 }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`om-view-tab${current?.id === tab.id ? ' active' : ''}`}
                onClick={() => setActive(tab.id)}
              >
                {tab.label}
                {tab.count !== undefined ? <span className="om-cell-sub">({tab.count})</span> : null}
              </button>
            ))}
          </nav>
          <div>{current?.content}</div>
        </section>
      </div>
    </Page>
  );
}
