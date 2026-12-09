import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

/**
 * Artemis Fusion English lock: at build time, rewrite German UI string literals / template quasis
 * in app source using overlay-map.json. Complements the JSX runtime overlay (covers dynamic values).
 * Longer keys first so phrases win over single words.
 */
export function fusionEnglishLiteralsPlugin(): Plugin {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const mapPath = path.join(root, 'web/src/i18n/overlay-map.json');
  let pairs: [string, string][] = [];

  const load = () => {
    try {
      const overlay = JSON.parse(fs.readFileSync(mapPath, 'utf8')) as Record<string, string>;
      pairs = Object.entries(overlay)
        .filter(([de, en]) => de && en && de !== en && de.length >= 2)
        .sort((a, b) => b[0].length - a[0].length);
    } catch {
      pairs = [];
    }
  };

  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const rewrite = (code: string) => {
    if (!pairs.length) return code;
    let out = code;
    for (const [de, en] of pairs) {
      if (!out.includes(de)) continue;
      // Single-quoted, double-quoted, and template-literal static chunks
      const reSq = new RegExp(`'${esc(de)}'`, 'g');
      const reDq = new RegExp(`"${esc(de)}"`, 'g');
      const reTpl = new RegExp('`' + esc(de).replace(/`/g, '\\`') + '`', 'g');
      // Template with interpolations: `Erträge ${year}` → `Income ${year}`
      const reTplHead = new RegExp('`' + esc(de) + '(\\$\\{)', 'g');
      const reTplMid = new RegExp('(\\})' + esc(de) + '(\\$\\{)', 'g');
      const reTplTail = new RegExp('(\\})' + esc(de) + '`', 'g');
      const enSq = `'${en.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
      const enDq = `"${en.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
      const enTpl = '`' + en.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';
      out = out.replace(reSq, enSq).replace(reDq, enDq).replace(reTpl, enTpl);
      out = out.replace(reTplHead, '`' + en.replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '$1');
      out = out.replace(reTplMid, '$1' + en.replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '$2');
      out = out.replace(reTplTail, '$1' + en.replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '`');
    }
    return out;
  };

  return {
    name: 'fusion-english-literals',
    enforce: 'pre',
    buildStart() {
      load();
    },
    transform(code, id) {
      const p = id.replace(/\\/g, '/');
      if (!p.includes('/web/src/')) return null;
      if (p.includes('/i18n/') || p.includes('/tour/handbook')) return null;
      if (!/\.(tsx|ts|jsx|js)$/.test(p)) return null;
      // Files that already use the real i18n layer keep German message ids – do not rewrite those.
      if (/\b(useT|tr)\s*\(/.test(code)) return null;
      if (!pairs.some(([de]) => code.includes(de))) return null;
      const next = rewrite(code);
      return next === code ? null : { code: next, map: null };
    },
  };
}
