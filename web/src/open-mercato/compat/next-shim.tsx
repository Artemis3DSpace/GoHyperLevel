/* Lightweight Next.js navigation/link compatibility shim onto GoHyperLevel's native SPA router */
import type { ReactNode } from 'react';
import { Link as GohlLink, navigate, useRoute } from '../../ui';

export function useRouter() {
  return {
    push: (href: string) => navigate(href.replace(/^\/app\//, '').replace(/^\//, '')),
    replace: (href: string) => navigate(href.replace(/^\/app\//, '').replace(/^\//, '')),
    refresh: () => undefined,
  };
}

export function usePathname(): string {
  const parts = useRoute();
  return '/app/' + parts.join('/');
}

export function useSearchParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export function Link({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const target = href.replace(/^\/app\//, '').replace(/^\//, '');
  return (
    <GohlLink to={target} className={className}>
      {children}
    </GohlLink>
  );
}
