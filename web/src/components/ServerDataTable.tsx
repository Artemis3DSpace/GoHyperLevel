import * as React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  columnResizingFeature, columnSizingFeature, columnVisibilityFeature, rowPaginationFeature,
  rowSelectionFeature, rowSortingFeature, tableFeatures, useTable,
  type ColumnDef, type PaginationState, type RowData, type SortingState, type Updater,
} from '@tanstack/react-table';

export const serverTableFeatures = tableFeatures({
  columnSizingFeature, columnResizingFeature, columnVisibilityFeature, rowSelectionFeature,
  rowSortingFeature, rowPaginationFeature,
});

type Props<T extends RowData> = {
  data: T[];
  columns: ColumnDef<typeof serverTableFeatures, T>[];
  getRowId: (row: T) => string;
  rowCount: number;
  pagination: PaginationState;
  onPaginationChange: (updater: Updater<PaginationState>) => void;
  sorting: SortingState;
  onSortingChange: (updater: Updater<SortingState>) => void;
  loading: boolean;
  error?: string;
  height?: number;
};

/** Server supplies already-filtered, sorted and paginated rows; callers own the request and scope. */
export function ServerDataTable<T extends RowData>({ data, columns, getRowId, rowCount, pagination, onPaginationChange, sorting, onSortingChange, loading, error, height = 400 }: Props<T>) {
  const table = useTable({
    features: serverTableFeatures, data, columns, getRowId, rowCount,
    state: { pagination, sorting }, onPaginationChange, onSortingChange,
    manualPagination: true, manualSorting: true, columnResizeMode: 'onEnd',
  });
  const scroll = React.useRef<HTMLDivElement>(null);
  const rows = table.getRowModel().rows;
  const virtual = useVirtualizer({ count: rows.length, getScrollElement: () => scroll.current, estimateSize: () => 40, getItemKey: index => rows[index].id, overscan: 5 });
  const items = virtual.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = virtual.getTotalSize() - (items[items.length - 1]?.end ?? 0);
  return (
    <section aria-busy={loading}>
      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Loading…</p>}
      <div ref={scroll} style={{ height, overflow: 'auto' }}>
        <table>
          <thead>{table.getHeaderGroups().map(group => <tr key={group.id}>
            <th><input type="checkbox" aria-label="Select all rows on this page" checked={table.getIsAllPageRowsSelected()} onChange={table.getToggleAllPageRowsSelectedHandler()} /></th>
            {group.headers.map(header => <th key={header.id} style={{ width: header.getSize() }}>
              {!header.isPlaceholder && <button type="button" aria-label={`Sort by ${header.column.id}`} onClick={header.column.getToggleSortingHandler()} disabled={!header.column.getCanSort()}><table.FlexRender header={header} /></button>}
              {header.column.getCanResize() && <span role="separator" aria-orientation="vertical" onMouseDown={header.getResizeHandler()} onTouchStart={header.getResizeHandler()} />}
            </th>)}
          </tr>)}</thead>
          <tbody>
            {top > 0 && <tr aria-hidden="true"><td colSpan={columns.length + 1} style={{ height: top }} /></tr>}
            {items.map(item => { const row = rows[item.index]; return <tr key={row.id} data-index={item.index} ref={virtual.measureElement}>
              <td><input type="checkbox" aria-label="Select row" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} /></td>
              {row.getVisibleCells().map(cell => <td key={cell.id} style={{ width: cell.column.getSize() }}><table.FlexRender cell={cell} /></td>)}
            </tr>; })}
            {bottom > 0 && <tr aria-hidden="true"><td colSpan={columns.length + 1} style={{ height: bottom }} /></tr>}
          </tbody>
        </table>
      </div>
      <fieldset><legend>Columns</legend>{table.getAllLeafColumns().map(column => <label key={column.id}>
        <input type="checkbox" checked={column.getIsVisible()} disabled={!column.getCanHide()} onChange={column.getToggleVisibilityHandler()} />{column.id}
      </label>)}</fieldset>
      <div><button type="button" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Previous</button>
        <span>{pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}</span>
        <button type="button" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Next</button></div>
    </section>
  );
}
