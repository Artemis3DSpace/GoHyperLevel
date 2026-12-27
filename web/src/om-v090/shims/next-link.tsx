/**
 * Vite shim for next/link used by the verbatim Open Mercato v0.9.0 pages.
 */
import * as React from 'react';
import { mapOmHref } from './next-navigation';
import { navigate } from '../../ui';

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string; query?: Record<string, string> };
  replace?: boolean;
  prefetch?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  passHref?: boolean;
  legacyBehavior?: boolean;
};

const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, replace, prefetch: _p, scroll: _s, shallow: _sh, passHref: _ph, legacyBehavior: _l, onClick, children, ...rest },
  ref,
) {
  const raw = typeof href === 'string' ? href : (href?.pathname ?? '#');
  const target = mapOmHref(raw);
  return (
    <a
      {...rest}
      ref={ref}
      href={target}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (rest.target && rest.target !== '_self') return;
        e.preventDefault();
        if (replace) {
          history.replaceState(null, '', target);
          window.dispatchEvent(new Event('pghl:nav'));
        } else {
          navigate(target);
        }
      }}
    >
      {children}
    </a>
  );
});

export default Link;
