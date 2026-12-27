/**
 * Vite shim for next/navigation used by the verbatim Open Mercato v0.9.0 pages.
 * Bridges to the GoHyperLevel SPA router (history.pushState + 'pghl:nav').
 * Open Mercato backend paths are mapped onto the Artemis Fusion routes.
 */
import * as React from 'react';
import { navigate } from '../../ui';

const PATH_MAP: Array<[RegExp, string]> = [
  [/^\/backend\/customers\/deals\/pipeline(?=$|[/?#])/, '/app/crm-pipeline'],
  [/^\/backend\/customers\/deals\/map(?=$|[/?#])/, '/app/crm-deals-map'],
  [/^\/backend\/customers\/deals\/create(?=$|[/?#])/, '/app/crm-deals/create'],
  [/^\/backend\/customers\/deals(?=$|[/?#])/, '/app/crm-deals'],
  [/^\/backend\/customers\/people-v2(?=\/)/, '/app/find-people'],
  [/^\/backend\/customers\/companies-v2(?=\/)/, '/app/find-companies'],
  [/^\/backend\/customers\/people(?=$|[/?#])/, '/app/find-people'],
  [/^\/backend\/customers\/companies(?=$|[/?#])/, '/app/find-companies'],
];

export function mapOmHref(href: string): string {
  if (!href.startsWith('/')) return href;
  for (const [re, to] of PATH_MAP) {
    if (re.test(href)) return href.replace(re, to);
  }
  return href;
}

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb);
  window.addEventListener('pghl:nav', cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener('pghl:nav', cb);
  };
}

function go(href: string, replace: boolean) {
  const target = mapOmHref(href);
  if (replace) {
    history.replaceState(null, '', target);
    window.dispatchEvent(new Event('pghl:nav'));
    return;
  }
  navigate(target);
}

export function useRouter() {
  return React.useMemo(
    () => ({
      push: (href: string, _options?: { scroll?: boolean }) => go(href, false),
      replace: (href: string, _options?: { scroll?: boolean }) => go(href, true),
      refresh: () => window.dispatchEvent(new Event('om-v090:refresh')),
      back: () => history.back(),
      forward: () => history.forward(),
      prefetch: () => {},
    }),
    [],
  );
}

export function usePathname(): string {
  return React.useSyncExternalStore(subscribe, () => window.location.pathname, () => '/app/crm-deals');
}

export function useSearchParams(): URLSearchParams {
  const search = React.useSyncExternalStore(subscribe, () => window.location.search, () => '');
  return React.useMemo(() => new URLSearchParams(search), [search]);
}

export function useParams(): Record<string, string> {
  return {};
}

export function redirect(href: string): never {
  go(href, false);
  throw new Error('redirect');
}

export function notFound(): never {
  throw new Error('notFound');
}
