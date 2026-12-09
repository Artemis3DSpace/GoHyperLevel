/**
 * Artemis Fusion: when `UI_LOCALE_LOCK` is English, patch React's automatic JSX runtime so hardcoded
 * German UI strings (pages not yet wired through useT) resolve via the overlay map (en catalogs + generated).
 * Data from the API is untouched – only string literals that appear as JSX text / UI attributes.
 */
import { Fragment, jsx as jsxOrig, jsxs as jsxsOrig } from 'react/jsx-runtime';
import { UI_LOCALE_LOCK } from './lock-flag';
import { overlayEn } from './overlayEn';

export { Fragment };

const UI_ATTR = /^(title|label|hint|placeholder|alt|aria-label|aria-description|aria-roledescription|aria-valuetext)$/;

function en(text: string): string {
  return overlayEn(text);
}

function mapChild(child: unknown): unknown {
  return typeof child === 'string' ? en(child) : child;
}

function mapProps(props: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!props || !UI_LOCALE_LOCK) return props;
  let changed = false;
  const next: Record<string, unknown> = { ...props };
  for (const key of Object.keys(next)) {
    const v = next[key];
    if (typeof v === 'string' && (UI_ATTR.test(key) || key === 'children')) {
      const t = en(v);
      if (t !== v) {
        next[key] = t;
        changed = true;
      }
    }
  }
  if ('children' in next) {
    const c = next.children;
    if (typeof c === 'string') {
      const t = en(c);
      if (t !== c) {
        next.children = t;
        changed = true;
      }
    } else if (Array.isArray(c)) {
      const mapped = c.map(mapChild);
      if (mapped.some((x, i) => x !== c[i])) {
        next.children = mapped;
        changed = true;
      }
    }
  }
  return changed ? next : props;
}

export function jsx(type: unknown, props: Record<string, unknown> | null, key?: unknown) {
  return jsxOrig(type as never, mapProps(props) as never, key as never);
}

export function jsxs(type: unknown, props: Record<string, unknown> | null, key?: unknown) {
  return jsxsOrig(type as never, mapProps(props) as never, key as never);
}
