import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ServerDataTable } from '../web/src/components/ServerDataTable';

describe('server data table', () => {
  it('renders server pagination, visibility controls, loading and errors without changing supplied rows', () => {
    const rows = [{ id: 'one', name: 'First' }];
    const markup = renderToStaticMarkup(createElement(ServerDataTable<typeof rows[number]>, {
      data: rows,
      columns: [{ accessorKey: 'name', header: 'Name' }],
      getRowId: row => row.id,
      rowCount: 42,
      pagination: { pageIndex: 1, pageSize: 10 },
      onPaginationChange: () => {},
      sorting: [],
      onSortingChange: () => {},
      loading: true,
      error: 'Could not load',
    }));
    expect(markup).toContain('Could not load');
    expect(markup).toContain('Loading');
    expect(markup).toContain('2 / 5');
    expect(markup).toContain('Select all rows on this page');
    expect(rows).toEqual([{ id: 'one', name: 'First' }]);
  });
});
