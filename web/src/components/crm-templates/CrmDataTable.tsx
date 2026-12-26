import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Empty } from '../../ui';
import './crm-templates.css';

export type FilterOperator = 'contains' | 'equals' | 'starts_with' | 'gt' | 'lt' | 'is_empty' | 'not_empty';

export interface CrmFilterRule {
  id: string;
  field: string;
  operator: FilterOperator;
  value: string;
}

export interface CrmQuickFilter<T> {
  id: string;
  label: string;
  predicate: (row: T) => boolean;
}

export interface CrmColumn<T> {
  id: string;
  label: string;
  accessor: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  defaultVisible?: boolean;
  align?: 'left' | 'right';
}

export interface CrmBulkAction<T> {
  id: string;
  label: string;
  tone?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  onRun: (rows: T[]) => void | Promise<void>;
}

export interface CrmKpiCard {
  label: string;
  value: string | number;
  subtitle?: string;
  segments?: Array<{ color: string; weight: number; label?: string }>;
}

export function evaluateFilterRule<T>(row: T, rule: CrmFilterRule, columns: CrmColumn<T>[]): boolean {
  const col = columns.find((c) => c.id === rule.field);
  if (!col) return true;
  const raw = col.accessor(row);
  const text = raw == null ? '' : String(raw).trim();
  const target = rule.value.trim();
  const textLower = text.toLowerCase();
  const targetLower = target.toLowerCase();

  switch (rule.operator) {
    case 'is_empty':
      return text.length === 0;
    case 'not_empty':
      return text.length > 0;
    case 'contains':
      return !targetLower || textLower.includes(targetLower);
    case 'equals':
      return !targetLower || textLower === targetLower;
    case 'starts_with':
      return !targetLower || textLower.startsWith(targetLower);
    case 'gt': {
      const a = Number(raw);
      const b = Number(target);
      return Number.isFinite(a) && Number.isFinite(b) ? a > b : textLower > targetLower;
    }
    case 'lt': {
      const a = Number(raw);
      const b = Number(target);
      return Number.isFinite(a) && Number.isFinite(b) ? a < b : textLower < targetLower;
    }
    default:
      return true;
  }
}

export function loadStoredColumns(tableId: string, defaults: string[]): string[] {
  try {
    const raw = window.localStorage.getItem(`artemis.crm.cols.${tableId}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed.map(String);
  } catch {
    // ignore storage errors
  }
  return defaults;
}

export function saveStoredColumns(tableId: string, ids: string[]): void {
  try {
    window.localStorage.setItem(`artemis.crm.cols.${tableId}`, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function exportCsv<T>(filename: string, rows: T[], columns: CrmColumn<T>[]) {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => esc(c.label)).join(',');
  const lines = rows.map((r) => columns.map((c) => esc(c.accessor(r))).join(','));
  const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const OPERATOR_LABELS: Record<FilterOperator, string> = {
  contains: 'contains',
  equals: 'equals',
  starts_with: 'starts with',
  gt: 'greater than',
  lt: 'less than',
  is_empty: 'is empty',
  not_empty: 'is not empty',
};

export function CrmKpiStrip({ cards }: { cards: CrmKpiCard[] }) {
  if (!cards.length) return null;
  return (
    <div className="crm-kpi-grid">
      {cards.map((c, idx) => {
        const totalWeight = (c.segments || []).reduce((s, x) => s + Math.max(0, x.weight), 0);
        return (
          <div key={idx} className="crm-kpi-card">
            <div className="crm-kpi-label">{c.label}</div>
            <div className="crm-kpi-value">{c.value}</div>
            {c.subtitle ? <div className="crm-kpi-sub">{c.subtitle}</div> : null}
            {c.segments && totalWeight > 0 ? (
              <div className="crm-kpi-bar" title={c.segments.map((s) => `${s.label || ''}: ${s.weight}`).join(' · ')}>
                {c.segments.map((s, si) => (
                  <span key={si} style={{ flex: s.weight, background: s.color }} />
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function CrmDataTable<T>({
  tableId,
  title,
  rows,
  columns,
  rowKey,
  searchPlaceholder = 'Search records…',
  quickFilters,
  bulkActions,
  headerActions,
  rowActions,
  onRowClick,
  onRefresh,
  exportFilename,
  emptyMessage = 'No records match your current filters.',
  initialPageSize = 25,
  testId,
}: {
  tableId: string;
  title: string;
  rows: T[];
  columns: CrmColumn<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  quickFilters?: CrmQuickFilter<T>[];
  bulkActions?: CrmBulkAction<T>[];
  headerActions?: ReactNode;
  rowActions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  onRefresh?: () => void;
  exportFilename?: string;
  emptyMessage?: string;
  initialPageSize?: number;
  testId?: string;
}) {
  const defaultVisibleIds = useMemo(
    () => columns.filter((c) => c.defaultVisible !== false).map((c) => c.id),
    [columns],
  );
  const [visibleIds, setVisibleIds] = useState<string[]>(() => loadStoredColumns(tableId, defaultVisibleIds));
  const [search, setSearch] = useState('');
  const [activeQuick, setActiveQuick] = useState<string>('all');
  const [rules, setRules] = useState<CrmFilterRule[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [draftField, setDraftField] = useState<string>(() => columns.find((c) => c.filterable !== false)?.id || columns[0]?.id || '');
  const [draftOp, setDraftOp] = useState<FilterOperator>('contains');
  const [draftVal, setDraftVal] = useState('');
  const [sortCol, setSortCol] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  useEffect(() => {
    saveStoredColumns(tableId, visibleIds);
  }, [tableId, visibleIds]);

  useEffect(() => {
    setPage(1);
  }, [search, activeQuick, rules, rows.length, pageSize]);

  const visibleCols = useMemo(() => {
    const set = new Set(visibleIds);
    const list = columns.filter((c) => set.has(c.id));
    return list.length ? list : columns.slice(0, 1);
  }, [columns, visibleIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qf = quickFilters?.find((f) => f.id === activeQuick);
    return rows.filter((row) => {
      if (qf && !qf.predicate(row)) return false;
      if (q) {
        const hit = columns.some((c) => {
          const v = c.accessor(row);
          return v != null && String(v).toLowerCase().includes(q);
        });
        if (!hit) return false;
      }
      for (const rule of rules) {
        if (!evaluateFilterRule(row, rule, columns)) return false;
      }
      return true;
    });
  }, [rows, columns, search, quickFilters, activeQuick, rules]);

  const sorted = useMemo(() => {
    if (!sortCol) return filtered;
    const col = columns.find((c) => c.id === sortCol);
    if (!col) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = col.accessor(a);
      const bv = col.accessor(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortCol, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const selectedRows = useMemo(
    () => rows.filter((r) => selectedKeys.has(rowKey(r))),
    [rows, selectedKeys, rowKey],
  );

  const allPageSelected = paged.length > 0 && paged.every((r) => selectedKeys.has(rowKey(r)));

  const toggleSort = (colId: string) => {
    if (sortCol !== colId) {
      setSortCol(colId);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortCol('');
    }
  };

  const togglePageSelect = () => {
    const next = new Set(selectedKeys);
    if (allPageSelected) {
      paged.forEach((r) => next.delete(rowKey(r)));
    } else {
      paged.forEach((r) => next.add(rowKey(r)));
    }
    setSelectedKeys(next);
  };

  const toggleRow = (key: string) => {
    const next = new Set(selectedKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedKeys(next);
  };

  const addRule = () => {
    if (!draftField) return;
    if (draftOp !== 'is_empty' && draftOp !== 'not_empty' && !draftVal.trim()) return;
    setRules((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, field: draftField, operator: draftOp, value: draftVal.trim() },
    ]);
    setDraftVal('');
    setFilterOpen(false);
  };

  const toggleColumn = (id: string) => {
    setVisibleIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const filterableCols = columns.filter((c) => c.filterable !== false);

  return (
    <section className="crm-table-card" data-testid={testId || `crm-table-${tableId}`}>
      <div className="crm-table-head">
        <div className="row" style={{ alignItems: 'center', gap: 10 }}>
          <h2 className="crm-table-title">{title}</h2>
          <span className="muted small">
            {sorted.length} {sorted.length === 1 ? 'record' : 'records'}
          </span>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {onRefresh ? (
            <button type="button" className="btn secondary small" onClick={onRefresh} title="Refresh">
              Refresh
            </button>
          ) : null}
          {exportFilename ? (
            <button
              type="button"
              className="btn secondary small"
              disabled={!sorted.length}
              onClick={() => exportCsv(exportFilename, selectedRows.length ? selectedRows : sorted, visibleCols)}
            >
              Export CSV
            </button>
          ) : null}
          {headerActions}
        </div>
      </div>

      <div className="crm-toolbar">
        <div className="crm-toolbar-left">
          <input
            type="search"
            className="crm-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
          {quickFilters && quickFilters.length > 0 ? (
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`crm-chip${activeQuick === 'all' ? ' active' : ''}`}
                onClick={() => setActiveQuick('all')}
              >
                All ({rows.length})
              </button>
              {quickFilters.map((qf) => (
                <button
                  key={qf.id}
                  type="button"
                  className={`crm-chip${activeQuick === qf.id ? ' active' : ''}`}
                  onClick={() => setActiveQuick(qf.id)}
                >
                  {qf.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="crm-toolbar-right">
          <div className="crm-popover-wrap">
            <button
              type="button"
              className="btn secondary small"
              onClick={() => {
                setFilterOpen((v) => !v);
                setColsOpen(false);
              }}
            >
              Filters{rules.length ? ` (${rules.length})` : ''}
            </button>
            {filterOpen ? (
              <div className="crm-popover" role="dialog" aria-label="Advanced filters">
                <div style={{ fontWeight: 600, marginBottom: 10 }}>Add filter rule</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <select value={draftField} onChange={(e) => setDraftField(e.target.value)}>
                    {filterableCols.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                  <select value={draftOp} onChange={(e) => setDraftOp(e.target.value as FilterOperator)}>
                    {Object.entries(OPERATOR_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>{lbl}</option>
                    ))}
                  </select>
                  {draftOp !== 'is_empty' && draftOp !== 'not_empty' ? (
                    <input
                      value={draftVal}
                      onChange={(e) => setDraftVal(e.target.value)}
                      placeholder="Value…"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addRule();
                      }}
                    />
                  ) : null}
                  <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                    <button type="button" className="btn secondary small" onClick={() => setFilterOpen(false)}>Cancel</button>
                    <button type="button" className="btn small" onClick={addRule}>Apply filter</button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="crm-popover-wrap">
            <button
              type="button"
              className="btn secondary small"
              onClick={() => {
                setColsOpen((v) => !v);
                setFilterOpen(false);
              }}
            >
              Columns ({visibleCols.length}/{columns.length})
            </button>
            {colsOpen ? (
              <div className="crm-popover" role="dialog" aria-label="Column visibility">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong className="small">Visible columns</strong>
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => setVisibleIds(defaultVisibleIds)}
                  >
                    Reset
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
                  {columns.map((c) => (
                    <label key={c.id} className="row" style={{ gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={visibleIds.includes(c.id)}
                        onChange={() => toggleColumn(c.id)}
                      />
                      <span className="small">{c.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {rules.length > 0 || search.trim() ? (
        <div className="crm-chips-row">
          <span className="muted small">Active:</span>
          {search.trim() ? (
            <span className="crm-chip active">
              Search: “{search.trim()}”
              <button type="button" aria-label="Clear search" onClick={() => setSearch('')}>×</button>
            </span>
          ) : null}
          {rules.map((r) => {
            const col = columns.find((c) => c.id === r.field);
            return (
              <span key={r.id} className="crm-chip active">
                {col?.label || r.field} {OPERATOR_LABELS[r.operator]} {r.value ? `“${r.value}”` : ''}
                <button
                  type="button"
                  aria-label="Remove filter"
                  onClick={() => setRules((prev) => prev.filter((x) => x.id !== r.id))}
                >
                  ×
                </button>
              </span>
            );
          })}
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              setSearch('');
              setRules([]);
              setActiveQuick('all');
            }}
          >
            Clear all
          </button>
        </div>
      ) : null}

      {bulkActions && bulkActions.length > 0 && selectedRows.length > 0 ? (
        <div className="crm-bulk-bar" data-testid="crm-bulk-bar">
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <strong>{selectedRows.length} selected</strong>
            <button type="button" className="btn ghost small" onClick={() => setSelectedKeys(new Set())}>
              Clear selection
            </button>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {bulkActions.map((ba) => (
              <button
                key={ba.id}
                type="button"
                disabled={ba.disabled}
                className={ba.tone === 'danger' ? 'btn danger small' : ba.tone === 'primary' ? 'btn small' : 'btn secondary small'}
                onClick={async () => {
                  await ba.onRun(selectedRows);
                  setSelectedKeys(new Set());
                }}
              >
                {ba.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="crm-table-scroll">
        {paged.length === 0 ? (
          <div style={{ padding: 24 }}>
            <Empty>{emptyMessage}</Empty>
          </div>
        ) : (
          <table className="crm-table">
            <thead>
              <tr>
                {bulkActions && bulkActions.length > 0 ? (
                  <th style={{ width: 36 }}>
                    <input
                      type="checkbox"
                      aria-label="Select all visible rows"
                      checked={allPageSelected}
                      onChange={togglePageSelect}
                    />
                  </th>
                ) : null}
                {visibleCols.map((c) => {
                  const isSorted = sortCol === c.id;
                  const canSort = c.sortable !== false;
                  return (
                    <th
                      key={c.id}
                      className={canSort ? 'sortable' : undefined}
                      style={{ textAlign: c.align || 'left' }}
                      onClick={() => (canSort ? toggleSort(c.id) : undefined)}
                    >
                      {c.label}
                      {canSort ? (
                        <span style={{ marginLeft: 5, opacity: isSorted ? 1 : 0.4 }}>
                          {isSorted ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      ) : null}
                    </th>
                  );
                })}
                {rowActions ? <th style={{ textAlign: 'right' }}>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {paged.map((row) => {
                const k = rowKey(row);
                const checked = selectedKeys.has(k);
                return (
                  <tr
                    key={k}
                    className={onRowClick ? 'clickable' : undefined}
                    onClick={() => (onRowClick ? onRowClick(row) : undefined)}
                  >
                    {bulkActions && bulkActions.length > 0 ? (
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select row ${k}`}
                          checked={checked}
                          onChange={() => toggleRow(k)}
                        />
                      </td>
                    ) : null}
                    {visibleCols.map((c) => (
                      <td key={c.id} style={{ textAlign: c.align || 'left' }}>
                        {c.render ? c.render(row) : (c.accessor(row) ?? '—')}
                      </td>
                    ))}
                    {rowActions ? (
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                        {rowActions(row)}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="crm-pagination">
        <div>
          Showing {sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
        </div>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <label className="row" style={{ gap: 6, alignItems: 'center' }}>
            <span>Rows</span>
            <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>
          <button type="button" className="btn secondary small" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </button>
          <span>
            Page {safePage} of {totalPages}
          </span>
          <button type="button" className="btn secondary small" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
