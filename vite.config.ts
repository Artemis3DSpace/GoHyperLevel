import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { iosHeadPlugin } from './scripts/vite-ios-head';
import { fusionEnglishLiteralsPlugin } from './scripts/vite-fusion-english';

type ModuleInfo = { importedIds: readonly string[] } | null;
const ENTRY = fileURLToPath(new URL('./web/src/main.tsx', import.meta.url)).replace(/\\/g, '/');

/** Everything the entry imports statically: the first download (shell, login, dashboard). One per build. */
const graphs = new WeakMap<object, Set<string>>();
function staticGraph(getModuleInfo: (id: string) => ModuleInfo): Set<string> {
  const known = graphs.get(getModuleInfo);
  if (known) return known;
  const seen = new Set<string>();
  const stack = [ENTRY];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of getModuleInfo(id)?.importedIds ?? []) stack.push(dep.replace(/\\/g, '/'));
  }
  graphs.set(getModuleInfo, seen);
  return seen;
}

/**
 * Vendor and editor chunks: they change less often than the app code (long-term cached across deploys)
 * and keep heavy editors out of the pages that merely link to them. Pages themselves are split by
 * route (web/src/lazy.tsx); the funnel builder is the funnels page's own chunk. The shell's modules are
 * named "app" explicitly – otherwise Rollup would pull shared ones (ui, api) into an editor chunk and the
 * first download would need it. Budget: tests/bundle-budget.test.ts, docs/performance.md.
 */
function manualChunks(id: string, { getModuleInfo }: { getModuleInfo: (id: string) => ModuleInfo }): string | undefined {
  const p = id.replace(/\\/g, '/');
  if (p.includes('/node_modules/')) {
    if (/\/node_modules\/(react|react-dom|scheduler)\//.test(p)) return 'react';
    if (p.includes('/node_modules/lucide-react/')) return 'icons';
    if (p.includes('/node_modules/@twilio/')) return 'twilio';
    return undefined;
  }
  if (p.endsWith('/web/src/icons.tsx')) return 'icons';
  if (p.includes('/web/src/pages/EmailBuilder.tsx') || p.includes('/server/services/email-render.ts') || p.includes('/server/services/email-starters.ts')) return 'email-builder';
  if (p.includes('/web/src/charts/')) return 'charts';
  // Workflow builder tools both editors share (list page and the lazy canvas): their own chunk, so the canvas never imports the page's chunk.
  if (/\/web\/src\/workflow-canvas\/(?!WorkflowCanvas|canvas\.css)|\/web\/src\/pages\/WorkflowTools\.tsx|\/server\/services\/workflow-(validate|layout)\.ts/.test(p)) return 'workflow-builder';
  if (p !== ENTRY && !p.startsWith('\0') && staticGraph(getModuleInfo).has(p)) return 'app';
  return undefined;
}

const jsxEn = fileURLToPath(new URL('./web/src/i18n/jsx-runtime-en.ts', import.meta.url));
const jsxDevEn = fileURLToPath(new URL('./web/src/i18n/jsx-dev-runtime-en.ts', import.meta.url));

/** Artemis Fusion English lock: app JSX goes through overlay; the wrappers keep the real react jsx runtimes. */
function fusionJsxEnglishPlugin() {
  return {
    name: 'fusion-jsx-english',
    enforce: 'pre' as const,
    resolveId(id: string, importer?: string) {
      if (!importer) return null;
      const imp = importer.replace(/\\/g, '/');
      if (id === 'react/jsx-runtime') {
        if (imp.includes('/i18n/jsx-runtime-en.')) return null;
        return jsxEn;
      }
      if (id === 'react/jsx-dev-runtime') {
        if (imp.includes('/i18n/jsx-dev-runtime-en.')) return null;
        return jsxDevEn;
      }
      return null;
    },
  };
}

const omRoot = fileURLToPath(new URL('./web/src/om-v090', import.meta.url));
const omVendor = omRoot + '/vendor';

/**
 * Scope Tailwind utilities generated for the verbatim Open Mercato v0.9.0 pages so generic
 * class names (.flex, .grid, .hidden, .grow, ...) never restyle the original GoHyperLevel UI.
 * Only the stylesheet web/src/om-v090/om-tailwind.css is rewritten.
 */
const OM_SCOPE = ':is(.om-v090-root, .om-v090-portal)';
function scopeSelectorList(selector: string): string {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of selector) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  parts.push(cur);
  return parts.map((raw) => {
    const sel = raw.trim();
    if (!sel) return raw;
    if (sel.includes('om-v090-root') || sel.includes('om-v090-portal')) return sel;
    if (sel === ':root' || sel === ':host' || sel === 'html' || sel === 'body') return OM_SCOPE;
    if (sel.startsWith(':root') || sel.startsWith(':host')) return OM_SCOPE + sel.slice(5);
    return `${OM_SCOPE} ${sel}, ${sel}${OM_SCOPE}`;
  }).join(', ');
}
function scopeCss(css: string): string {
  let out = '';
  let i = 0;
  let buf = '';
  while (i < css.length) {
    const ch = css[i];
    if (ch === '{') {
      const prelude = buf;
      const trimmed = prelude.trim();
      if (trimmed.startsWith('@')) {
        out += prelude + '{';
        buf = '';
        i++;
        if (/^@(keyframes|-webkit-keyframes|property|font-face|import|charset)/.test(trimmed)) {
          // copy block verbatim
          let depth = 1;
          while (i < css.length && depth > 0) {
            if (css[i] === '{') depth++;
            if (css[i] === '}') depth--;
            out += css[i];
            i++;
          }
          continue;
        }
        continue;
      }
      out += scopeSelectorList(prelude) + ' {';
      buf = '';
      i++;
      continue;
    }
    if (ch === '}') { out += buf + '}'; buf = ''; i++; continue; }
    if (ch === ';') { out += buf + ';'; buf = ''; i++; continue; }
    buf += ch;
    i++;
  }
  return out + buf;
}
function omScopeTailwindPlugin() {
  return {
    name: 'om-v090-scope-tailwind',
    enforce: 'post' as const,
    // Tailwind's Vite plugin emits the compiled utilities after `transform`, so scope the final CSS asset.
    generateBundle(_options: unknown, bundle: Record<string, { type: string; source?: string | Uint8Array; fileName: string }>) {
      for (const asset of Object.values(bundle)) {
        if (asset.type !== 'asset' || !asset.fileName.endsWith('.css') || typeof asset.source !== 'string') continue;
        if (!asset.source.includes('om-v090-root')) continue;
        asset.source = scopeCss(asset.source);
      }
    },
    transform(code: string, id: string) {
      // Dev server: compiled CSS arrives here with ?direct or as JS-injected CSS; scope when already compiled.
      const clean = id.split('?')[0];
      if (!clean.endsWith('/web/src/om-v090/om-tailwind.css')) return null;
      if (!code.includes('.flex') && !code.includes('@layer utilities')) return null;
      return { code: scopeCss(code), map: null };
    },
  };
}

export default defineConfig({
  root: 'web',
  plugins: [fusionJsxEnglishPlugin(), fusionEnglishLiteralsPlugin(), react(), tailwindcss(), omScopeTailwindPlugin(), iosHeadPlugin()],
  resolve: {
    alias: [
      { find: /^@open-mercato\/ui\/(.*)$/, replacement: omVendor + '/packages/ui/src/$1' },
      { find: /^@open-mercato\/shared\/(.*)$/, replacement: omVendor + '/packages/shared/src/$1' },
      { find: /^@open-mercato\/core\/modules\/(.*)$/, replacement: omVendor + '/packages/core/src/modules/$1' },
      { find: /^@open-mercato\/core\/(.*)$/, replacement: omVendor + '/packages/core/src/$1' },
      { find: '#generated/entities.ids.generated', replacement: omVendor + '/generated/entities.ids.generated.ts' },
      { find: /^next\/navigation$/, replacement: omRoot + '/shims/next-navigation.ts' },
      { find: /^next\/link$/, replacement: omRoot + '/shims/next-link.tsx' },
      { find: /^next\/dynamic$/, replacement: omRoot + '/shims/next-dynamic.tsx' },
    ],
  },
  build: {
    outDir: '../dist-web',
    emptyOutDir: true,
    // The oldest browsers the app promises to run on – the Android app's WebView minimum (MIN_WEBVIEW_MAJOR in
    // android/…/WebHealth.kt) is the same Chrome number. Nothing in the code needs more, so the output is the same
    // as with Vite's default (Chrome 107); a newer syntax feature in the source gets lowered instead of silently
    // leaving older WebViews with a blank page.
    target: ['chrome92', 'edge92', 'firefox90', 'safari15'],
    rollupOptions: { output: { manualChunks } },
  },
  server: {
    port: 5173,
    proxy: Object.fromEntries(
      // /uploads: pictures the app stores (own background pictures are relative paths, logos absolute ones)
      ['/api', '/book', '/f', '/p', '/i', '/r', '/hooks', '/assets-public', '/uploads'].map((p) => [p, 'http://localhost:4700']),
    ),
  },
});
