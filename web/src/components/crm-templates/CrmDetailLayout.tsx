import { useState, type ReactNode } from 'react';
import { Link } from '../../ui';
import { CrmKpiStrip, type CrmKpiCard } from './CrmDataTable';
import './crm-templates.css';

export interface CrmDetailProperty {
  label: string;
  value: ReactNode;
}

export interface CrmDetailTab {
  id: string;
  label: string;
  badge?: number | string;
  content: ReactNode;
}

function monogram(title: string): string {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function CrmDetailLayout({
  backTo,
  backLabel,
  title,
  subtitle,
  badges,
  actions,
  kpis,
  propertiesTitle = 'Properties',
  properties,
  sidebarExtra,
  tabs,
  defaultTab,
}: {
  backTo: string;
  backLabel: string;
  title: string;
  subtitle?: string;
  badges?: ReactNode;
  actions?: ReactNode;
  kpis?: CrmKpiCard[];
  propertiesTitle?: string;
  properties: CrmDetailProperty[];
  sidebarExtra?: ReactNode;
  tabs: CrmDetailTab[];
  defaultTab?: string;
}) {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id || 'overview');
  const current = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <div className="page crm-tpl-page">
      <div className="row small muted" style={{ gap: 6, alignItems: 'center', marginBottom: 10 }}>
        <Link to={backTo}>{backLabel}</Link>
        <span>/</span>
        <span>{title}</span>
      </div>

      <header className="crm-detail-header">
        <div className="row" style={{ gap: 14, alignItems: 'center', minWidth: 0 }}>
          <div className="crm-avatar" aria-hidden="true">{monogram(title)}</div>
          <div style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0 }}>{title}</h1>
              {badges}
            </div>
            {subtitle ? <div className="muted small" style={{ marginTop: 4 }}>{subtitle}</div> : null}
          </div>
        </div>
        {actions ? <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>{actions}</div> : null}
      </header>

      {kpis && kpis.length > 0 ? <CrmKpiStrip cards={kpis} /> : null}

      <div className="crm-detail-grid">
        <aside className="card" style={{ padding: 16 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>{propertiesTitle}</h3>
          <div className="crm-prop-list">
            {properties.map((p, idx) => (
              <div key={idx} className="crm-prop-row">
                <div className="crm-prop-label">{p.label}</div>
                <div className="crm-prop-val">{p.value || '—'}</div>
              </div>
            ))}
          </div>
          {sidebarExtra ? <div style={{ marginTop: 14 }}>{sidebarExtra}</div> : null}
        </aside>

        <section className="card" style={{ padding: 16, minWidth: 0 }}>
          <div className="tabs" role="tablist" style={{ marginBottom: 14 }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={current?.id === tab.id}
                className={current?.id === tab.id ? 'on' : undefined}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
                {tab.badge !== undefined && tab.badge !== '' ? (
                  <span className="muted small" style={{ marginLeft: 6 }}>({tab.badge})</span>
                ) : null}
              </button>
            ))}
          </div>
          <div>{current?.content}</div>
        </section>
      </div>
    </div>
  );
}
