import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';

export const scopedQueryKey = (userId: string, locationId: string, ...parts: readonly unknown[]) =>
  ['user', userId, 'location', locationId, ...parts] as const;

/** Mount with a key derived from user and location so neither cache survives a scope change. */
export function ScopedQueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }));
  useEffect(() => {
    const changed = () => { void client.invalidateQueries(); };
    const logout = () => { void client.cancelQueries(); client.clear(); };
    window.addEventListener('pghl:saved', changed);
    window.addEventListener('pghl:logout', logout);
    return () => {
      window.removeEventListener('pghl:saved', changed);
      window.removeEventListener('pghl:logout', logout);
      void client.cancelQueries();
      client.clear();
    };
  }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
