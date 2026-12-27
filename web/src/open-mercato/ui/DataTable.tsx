/*
 * Ported Open Mercato DataTable + FilterBar + FilterOverlay + ColumnChooserPanel (MIT License)
 * Source: open-mercato/open-mercato/packages/ui/src/backend/{DataTable,FilterBar,FilterOverlay}.tsx
 *         & packages/ui/src/backend/columns/ColumnChooserPanel.tsx
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronsUpDown, ChevronUp, Columns3, Filter, RefreshCw, Search, X } from 'lucide-react';
import { EmptyState, RowActions, type RowActionItem } from './Primitives';

export type OmFilterOperator = 'contains' | 'equals' | 'starts_with' | 'gt' | 'lt' | 'is_empty' | 'not_empty';

export interface OmFilterRule {
  id: string;
  field: string;
  operator: OmFilterOperator;
  value: string;
}

export interface OmQuickFilter<T> {
  id: string;
  label: string;
  predicate: (row: T) => boolean;
}

export interface OmColumnDef<T> {
  id: string;
  header: string;
  accessor: (row: T) => string | number | null | undefined;
  cell?: (row: T) => ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  defaultVisible?: boolean;
  align?: 'left' | 'right';
}

export interface OmBulkAction<T> {
  id: string;
  label: string;
  primary?: boolean;
  danger?: boolean;
  onRun: (rows: T[]) => void | Promise<void>;
}

export function evalOmFilterRule<T>(row: T, rule: OmFilterRule, columns: OmColumnDef<T>[]): boolean {
  const col = columns.find((c) => c.id === rule.field);
  if (!col) return true;
  const raw = col.accessor(row);
  const text = raw == null ? '' : String(raw).trim();
  const target = rule.value.trim();
  const tl = text.toLowerCase();
  const vl = target.toLowerCase();
  switch (rule.operator) {
    case 'is_empty': return text.length === 0;
    case 'not_empty': return text.length > 0;
    case 'contains': return !vl || tl.includes(vl);
    case 'equals': return !vl || tl === vl;
    case 'starts_with': return !vl || tl.startsWith(vl);
    case 'gt': {
      const a = Number(raw);
      const b = Number(target);
      return Number.isFinite(a) && Number.isFinite(b) ? a > b : tl > vl;
    }
    case 'lt': {
      const a = Number(raw);
      const b = Number(target);
      return Number.isFinite(a) && Number.isFinite(b) ? a < b : tl < vl;
    }
    default: return true;
  }
}

const OP_LABELS: Record<OmFilterOperator, string> = {
  contains: 'contains',
  equals: 'equals',
  starts_with: 'starts with',
  gt: 'greater than',
  lt: 'less than',
  is_empty: 'is empty',
  not_empty: 'is not empty',
};

function readCols(id: string, fallback: string[]): string[] {
  try {
    const raw = window.localStorage.getItem(`om.cols.${id}`);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) return arr.map(String);
    }
  } catch { /* ignore */ }
  return fallback;
}

function writeCols(id: string, cols: string[]) {
  try {
    window.localStorage.setItem(`om.cols.${id}`, JSON.stringify(cols));
  } catch { /* ignore */ }
}

function downloadCsv<T>(filename: string, rows: T[], cols: OmColumnDef<T>[]) {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = cols.map((c) => esc(c.header)).join(',');
  const body = rows.map((r) => cols.map((c) => esc(c.accessor(r))).join(','));
  const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataTable<T>({
  tableId,
  title,
  titleMeta,
  rows,
  columns,
  rowKey,
  searchPlaceholder = 'Search by title, description…',
  toolbarExtra,
  quickFilters,
  bulkActions,
  rowActions,
  primaryAction,
  onRowClick,
  onRefresh,
  exportFilename,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your search or filters, or create a new record.',
  initialPageSize = 20,
  filterPresets,
  headerExtra,
}: {
  tableId: string;
  title: string;
  titleMeta?: ReactNode;
  rows: T[];
  columns: OmColumnDef<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  toolbarExtra?: ReactNode;
  quickFilters?: OmQuickFilter<T>[];
  bulkActions?: OmBulkAction<T>[];
  rowActions?: (row: T) => RowActionItem[];
  primaryAction?: ReactNode;
  onRowClick?: (row: T) => void;
  onRefresh?: () => void;
  exportFilename?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  initialPageSize?: number;
  filterPresets?: { id: string; label: string; apply: () => OmFilterRule[] }[];
  headerExtra?: ReactNode;
}) {
  const defaultCols = useMemo(() => columns.filter((c) => c.defaultVisible !== false).map((c) => c.id), [columns]);
  const [visibleIds, setVisibleIds] = useState<string[]>(() => readCols(tableId, defaultCols));
  const [search, setSearch] = useState('');
  const [quickId, setQuickId] = useState('all');
  const [rules, setRules] = useState<OmFilterRule[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [draftField, setDraftField] = useState(() => columns.find((c) => c.filterable !== false)?.id || columns[0]?.id || '');
  const [draftOp, setDraftOp] = useState<OmFilterOperator>('contains');
  const [draftVal, setDraftVal] = useState('');
  const [sortCol, setSortCol] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  useEffect(() => {
    writeCols(tableId, visibleIds);
  }, [tableId, visibleIds]);

  useEffect(() => {
    setPage(1);
  }, [search, quickId, rules, rows.length, pageSize]);

  const visibleCols = useMemo(() => {
    const set = new Set(visibleIds);
    const list = columns.filter((c) => set.has(c.id));
    return list.length ? list : columns.slice(0, 1);
  }, [columns, visibleIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qf = quickFilters?.find((f) => f.id === quickId);
    return rows.filter((row) => {
      if (qf && !qf.predicate(row)) return false;
      if (q) {
        const hit = columns.some((c) => {
          const v = c.accessor(row);
          return v != null && String(v).toLowerCase().includes(q);
        });
        if (!hit) return false;
      }
      for (const r of rules) {
        if (!evalOmFilterRule(row, r, columns)) return false;
      }
      return true;
    });
  }, [rows, columns, search, quickFilters, quickId, rules]);

  const sorted = useMemo(() => {
    if (!sortCol) return filtered;
    const col = columns.find((c) => c.id === sortCol);
    if (!col) return filtered;
    return [...filtered].sort((a, b) => {
      const av = col.accessor(a);
      const bv = col.accessor(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortCol, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => sorted.slice((safePage - 1) * pageSize, safePage * pageSize), [sorted, safePage, pageSize]);
  const selectedRows = useMemo(() => rows.filter((r) => selected.has(rowKey(r))), [rows, selected, rowKey]);
  const allOnPage = paged.length > 0 && paged.every((r) => selected.has(rowKey(r)));

  const toggleSort = (id: string) => {
    if (sortCol !== id) { setSortCol(id); setSortDir('asc'); }
    else if (sortDir === 'asc') setSortDir('desc');
    else setSortCol('');
  };

  const addRule = () => {
    if (!draftField) return;
    if (draftOp !== 'is_empty' && draftOp !== 'not_empty' && !draftVal.trim()) return;
    setRules((prev) => [...prev, { id: `r-${Date.now()}-${prev.length}`, field: draftField, operator: draftOp, value: draftVal.trim() }]);
    setDraftVal('');
    setFilterOpen(false);
  };

  return (
    <section className="om-card" data-testid={`om-datatable-${tableId}`}>
      {/* Header bar: Title on left; Refresh, Export, Primary CTA on right (matches crm-deals.png) */}
      <div className="om-dt-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 className="om-dt-title">{title}</h2>
          {titleMeta}
        </div>
        <div className="om-dt-actions">
          {onRefresh ? (
            <button type="button" className="om-btn ghost icon-only" onClick={onRefresh} title="Refresh" aria-label="Refresh">
              <RefreshCw size={15} />
            </button>
          ) : null}
          {exportFilename ? (
            <button
              type="button"
              className="om-btn"
              disabled={!sorted.length}
              onClick={() => downloadCsv(exportFilename, selectedRows.length ? selectedRows : sorted, visibleCols)}
            >
              Export
            </button>
          ) : null}
          {headerExtra}
          {primaryAction}
        </div>
      </div>

      {/* FilterBar: Search input + extra controls on left; Columns & Filters buttons on right */}
      <div className="om-filter-bar">
        <div className="om-filter-left">
          <div className="om-search-box">
            <Search size={14} />
            <input
              type="search"
              className="om-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </div>
          {toolbarExtra}
        </div>

        <div className="om-filter-right">
          <div className="om-pop-wrap">
            <button
              type="button"
              className="om-btn"
              onClick={() => { setColsOpen((v) => !v); setFilterOpen(false); }}
            >
              <Columns3 size={14} />
              Columns
            </button>
            {colsOpen ? (
              <div className="om-popover" role="dialog" aria-label="Column chooser">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: 12.5 }}>Visible columns</strong>
                  <button type="button" className="om-btn ghost sm" onClick={() => setVisibleIds(defaultCols)}>Reset</button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
                  {columns.map((c) => (
                    <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        className="om-checkbox"
                        checked={visibleIds.includes(c.id)}
                        onChange={() =>
                          setVisibleIds((prev) =>
                            prev.includes(c.id) ? (prev.length > 1 ? prev.filter((x) => x !== c.id) : prev) : [...prev, c.id],
                          )
                        }
                      />
                      <span>{c.header}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="om-pop-wrap">
            <button
              type="button"
              className="om-btn"
              onClick={() => { setFilterOpen((v) => !v); setColsOpen(false); }}
            >
              <Filter size={14} />
              Filters{rules.length ? ` (${rules.length})` : ''}
            </button>
            {filterOpen ? (
              <div className="om-popover" role="dialog" aria-label="Filter overlay">
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Filters</div>
                {filterPresets && filterPresets.length > 0 ? (
                  <div className="om-preset-list">
                    {filterPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="om-preset"
                        onClick={() => { setRules(preset.apply()); setFilterOpen(false); }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <select className="om-inline-input" value={draftField} onChange={(e) => setDraftField(e.target.value)}>
                    {columns.filter((c) => c.filterable !== false).map((c) => (
                      <option key={c.id} value={c.id}>{c.header}</option>
                    ))}
                  </select>
                  <select className="om-inline-input" value={draftOp} onChange={(e) => setDraftOp(e.target.value as OmFilterOperator)}>
                    {Object.entries(OP_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>{lbl}</option>
                    ))}
                  </select>
                  {draftOp !== 'is_empty' && draftOp !== 'not_empty' ? (
                    <input
                      className="om-inline-input"
                      value={draftVal}
                      onChange={(e) => setDraftVal(e.target.value)}
                      placeholder="Value…"
                      onKeyDown={(e) => { if (e.key === 'Enter') addRule(); }}
                    />
                  ) : null}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                    <button type="button" className="om-btn sm" onClick={() => setFilterOpen(false)}>Cancel</button>
                    <button type="button" className="om-btn primary sm" onClick={addRule}>Apply</button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Quick filter chips + ActiveFilterChips */}
      {(quickFilters && quickFilters.length > 0) || rules.length > 0 ? (
        <div className="om-chip-bar">
          {quickFilters && quickFilters.length > 0 ? (
            <>
              <button type="button" className={`om-chip${quickId === 'all' ? ' active' : ''}`} onClick={() => setQuickId('all')}>
                All ({rows.length})
              </button>
              {quickFilters.map((qf) => (
                <button key={qf.id} type="button" className={`om-chip${quickId === qf.id ? ' active' : ''}`} onClick={() => setQuickId(qf.id)}>
                  {qf.label}
                </button>
              ))}
            </>
          ) : null}
          {rules.map((r) => {
            const col = columns.find((c) => c.id === r.field);
            return (
              <span key={r.id} className="om-chip active">
                {col?.header || r.field} {OP_LABELS[r.operator]} {r.value ? `“${r.value}”` : ''}
                <button
                  type="button"
                  style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', display: 'inline-flex', padding: 0 }}
                  onClick={() => setRules((prev) => prev.filter((x) => x.id !== r.id))}
                  aria-label="Remove filter"
                >
                  <X size={12} />
                </button>
              </span>
            );
          })}
          {rules.length > 0 ? (
            <button type="button" className="om-btn ghost sm" onClick={() => { setRules([]); setQuickId('all'); setSearch(''); }}>
              Clear all
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Bulk actions bar */}
      {bulkActions && bulkActions.length > 0 && selectedRows.length > 0 ? (
        <div className="om-bulk-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <strong style={{ fontSize: 13 }}>{selectedRows.length} selected</strong>
            <button type="button" className="om-btn ghost sm" onClick={() => setSelected(new Set())}>Clear</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {bulkActions.map((ba) => (
              <button
                key={ba.id}
                type="button"
                className={`om-btn sm${ba.primary ? ' primary' : ''}${ba.danger ? ' danger' : ''}`}
                onClick={async () => {
                  await ba.onRun(selectedRows);
                  setSelected(new Set());
                }}
              >
                {ba.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Dense Open Mercato Table */}
      <div className="om-table-wrap">
          <table className="om-table">
            <thead>
              <tr>
                {bulkActions && bulkActions.length > 0 ? (
                  <th style={{ width: 42 }}>
                    <input
                      type="checkbox"
                      className="om-checkbox"
                      aria-label="Select all rows on page"
                      checked={allOnPage}
                      onChange={() => {
                        const next = new Set(selected);
                        if (allOnPage) paged.forEach((r) => next.delete(rowKey(r)));
                        else paged.forEach((r) => next.add(rowKey(r)));
                        setSelected(next);
                      }}
                    />
                  </th>
                ) : null}
                {visibleCols.map((c) => {
                  const sortable = c.sortable !== false;
                  const active = sortCol === c.id;
                  return (
                    <th
                      key={c.id}
                      className={sortable ? 'sortable' : undefined}
                      style={{ textAlign: c.align || 'left' }}
                      onClick={() => sortable && toggleSort(c.id)}
                    >
                      <span className="om-th-inner">
                        {c.header}
                        {sortable ? (
                          active ? (sortDir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />) : <ChevronsUpDown size={12} style={{ opacity: 0.45 }} />
                        ) : null}
                      </span>
                    </th>
                  );
                })}
                {rowActions ? <th style={{ width: 64, textAlign: 'right' }}>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {paged.map((row) => {
                const key = rowKey(row);
                return (
                  <tr
                    key={key}
                    className={onRowClick ? 'clickable' : undefined}
                    onClick={() => onRowClick?.(row)}
                  >
                    {bulkActions && bulkActions.length > 0 ? (
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="om-checkbox"
                          checked={selected.has(key)}
                          aria-label={`Select ${key}`}
                          onChange={() => {
                            const next = new Set(selected);
                            if (next.has(key)) next.delete(key);
                            else next.add(key);
                            setSelected(next);
                          }}
                        />
                      </td>
                    ) : null}
                    {visibleCols.map((c) => (
                      <td key={c.id} style={{ textAlign: c.align || 'left' }}>
                        {c.cell ? c.cell(row) : (c.accessor(row) ?? '—')}
                      </td>
                    ))}
                    {rowActions ? (
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <RowActions items={rowActions(row)} />
                      </td>
                    ) : null}
                  </tr>
                );
              })}
              {paged.length === 0 ? (
                <tr className="om-empty-row">
                  <td colSpan={visibleCols.length + (bulkActions && bulkActions.length > 0 ? 1 : 0) + (rowActions ? 1 : 0)}>
                    <EmptyState title={emptyTitle} description={emptyDescription} />
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
      </div>

      {/* Pagination Footer */}
      <div className="om-dt-footer">
        <div>
          Showing {sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to {Math.min(safePage * pageSize, sorted.length)} of {sorted.length} results
        </div>
        <div className="om-dt-pager">
          <select className="om-inline-input" style={{ height: 28 }} value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={25}>25 per page</option>
            <option value={50}>50 per page</option>
          </select>
          <button type="button" className="om-btn sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </button>
          <span className="om-page-label">Page {safePage} of {totalPages}</span>
          <button type="button" className="om-btn sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
