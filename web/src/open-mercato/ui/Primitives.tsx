/*
 * Ported Open Mercato UI primitives (MIT License)
 * Source: open-mercato/open-mercato/packages/ui/src/primitives/ & backend/{Page,RowActions}.tsx
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Link } from '../compat/next-shim';
import '../styles/om-surface.css';

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`om-surface ${className}`.trim()}>{children}</div>;
}

export function PageBody({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export interface ViewTabItem {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
}

export function ViewTabs({ items, activeId }: { items: ViewTabItem[]; activeId: string }) {
  return (
    <nav className="om-view-tabs" aria-label="View switcher">
      {items.map((item) => {
        const cls = `om-view-tab${item.id === activeId ? ' active' : ''}`;
        if (item.href) {
          return (
            <Link key={item.id} href={item.href} className={cls}>
              {item.label}
            </Link>
          );
        }
        return (
          <button key={item.id} type="button" className={cls} onClick={item.onClick}>
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

export type StatusTone = 'progress' | 'lost' | 'win' | 'open' | 'neutral';

export function StatusPill({ label, tone = 'neutral' }: { label: string; tone?: StatusTone }) {
  return (
    <span className={`om-pill ${tone}`}>
      <span className="om-pill-dot" />
      {label}
    </span>
  );
}

export function IconTile({ children }: { children: ReactNode }) {
  return <span className="om-icon-tile" aria-hidden="true">{children}</span>;
}

export interface RowActionItem {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
}

export function RowActions({ items }: { items: RowActionItem[] }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  if (!items.length) return null;

  return (
    <div ref={wrapRef} className="om-pop-wrap" style={{ display: 'inline-block' }}>
      <button
        type="button"
        className="om-btn ghost icon-only"
        aria-label="Row actions"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <MoreHorizontal size={16} />
      </button>
      {open ? (
        <div className="om-menu" role="menu" onClick={(e) => e.stopPropagation()}>
          {items.map((item) =>
            item.href ? (
              <Link key={item.id} href={item.href} className="om-menu-item">
                {item.label}
              </Link>
            ) : (
              <button
                key={item.id}
                type="button"
                className="om-menu-item"
                style={item.danger ? { color: 'var(--om-st-lost-fg)' } : undefined}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--om-muted)' }}>
      <div style={{ fontWeight: 600, color: 'var(--om-fg)', fontSize: 14.5, marginBottom: 4 }}>{title}</div>
      {description ? <div style={{ fontSize: 13, maxWidth: 460, margin: '0 auto 14px' }}>{description}</div> : null}
      {action}
    </div>
  );
}
