import { describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { scopedQueryKey } from '../web/src/query-foundation';

describe('scoped query cache', () => {
  it('separates users, locations and filters and can clear on logout', () => {
    const cache = new QueryClient();
    const first = scopedQueryKey('user-a', 'location-a', 'contacts', 'filter=one', 0);
    cache.setQueryData(first, ['first']);
    expect(cache.getQueryData(scopedQueryKey('user-b', 'location-a', 'contacts', 'filter=one', 0))).toBeUndefined();
    expect(cache.getQueryData(scopedQueryKey('user-a', 'location-b', 'contacts', 'filter=one', 0))).toBeUndefined();
    expect(cache.getQueryData(scopedQueryKey('user-a', 'location-a', 'contacts', 'filter=two', 0))).toBeUndefined();
    expect(cache.getQueryData(first)).toEqual(['first']);
    cache.clear();
    expect(cache.getQueryData(first)).toBeUndefined();
  });
});
