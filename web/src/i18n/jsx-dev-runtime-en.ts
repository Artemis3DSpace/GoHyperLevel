/**
 * Dev-mode counterpart of jsx-runtime-en.ts (react/jsx-dev-runtime).
 */
import { Fragment, jsxDEV as jsxDEVOrig } from 'react/jsx-dev-runtime';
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

export function jsxDEV(type: unknown, props: Record<string, unknown> | null, key: unknown, isStatic: boolean, source: unknown, self: unknown) {
  return jsxDEVOrig(type as never, mapProps(props) as never, key as never, isStatic, source as never, self as never);
}
