#!/usr/bin/env node
/**
 * Artemis Fusion — automated English localisation audit.
 *
 *   node scripts/fusion-english-audit.mjs           # source + demo DB + routes → JSON + summary
 *   node scripts/fusion-english-audit.mjs --json
 *   node scripts/fusion-english-audit.mjs --routes  # print discoverable app routes only
 *   npm run fusion:english-audit
 *
 * Does not mutate SOURCE_LOCALE. German comments / identifiers are ignored; UI strings with
 * German morphology that are missing from en catalogs + overlay are reported.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import { scanSource, ALLOW, repoRoot } from './i18n-check.mjs';

const root = repoRoot;
const require = createRequire(import.meta.url);
const outDir = path.join(root, 'web/src/i18n/_gen');
const reportPath = path.join(outDir, 'fusion-english-audit.json');

const GERMAN = /[äöüÄÖÜß]|\b(der|die|das|und|für|nicht|oder|mit|ohne|auch|noch|schon|Bitte|Speichern|Löschen|Abbrechen|Einstellungen|Aufgabe|Aufgaben|Projekt|Projekte|Kontakt|Kontakte|Rechnung|Kampagne|Automatisierung|Willkommen|Fehler|Hinweis|Suchen|Filtern|Hinzufügen|Bearbeiten|Anmelden|Abmelden|Sprache|Agentur|Kunden|Vorlage|Vorlagen|Fällig|Offen|Geschlossen|Neu|Alle)\b/i;

const SKIP_DIR = /(node_modules|_gen|\.git|dist-web|dist-server)/;
const WEB_ROOTS = [
  'web/src/pages',
  'web/src/theme',
  'web/src/tour',
  'web/src/agent',
  'web/src/areas',
  'web/src/focus',
  'web/src/companion',
  'web/src/ios',
  'web/src/canvas',
  'web/src/workflow-canvas',
  'web/src/presence',
  'web/src/onboarding',
  'web/src/undo',
  'web/src/sortable',
  'web/src/charts',
  'web/src/werkstatt',
  'web/src/xr',
];
const WEB_EXTRA = ['web/src/main.tsx', 'web/src/nav.tsx', 'web/src/ui.tsx', 'web/src/api.ts', 'web/src/demo.tsx', 'web/src/boot.tsx', 'web/src/lazy.tsx', 'web/src/referrals.tsx'];
const SERVER_GLOBS = ['server/modules', 'server/services', 'server/i18n'];

function walk(dir, acc = []) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return acc;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = path.join(dir, e.name).replace(/\\/g, '/');
    if (SKIP_DIR.test(rel)) continue;
    if (e.isDirectory()) walk(rel, acc);
    else if (/\.(tsx|ts)$/.test(e.name) && !e.name.endsWith('.d.ts')) acc.push(rel);
  }
  return acc;
}

function loadOverlay() {
  const map = {};
  for (const name of ['overlay-map.json', 'overlay-supplement.json']) {
    const p = path.join(root, 'web/src/i18n', name);
    if (fs.existsSync(p)) Object.assign(map, JSON.parse(fs.readFileSync(p, 'utf8')));
  }
  // en catalogs via known-en if present
  const known = path.join(outDir, 'known-en.json');
  if (fs.existsSync(known)) Object.assign(map, JSON.parse(fs.readFileSync(known, 'utf8')));
  return map;
}

function discoverRoutes() {
  const main = fs.readFileSync(path.join(root, 'web/src/main.tsx'), 'utf8');
  const routes = new Set();
  // NAV items: ['route', ...
  for (const m of main.matchAll(/\n\s*\['([a-z][a-z0-9-]*)',\s*'[^']+',\s*'[^']+'/g)) routes.add(m[1]);
  // ROUTE_PAGES keys
  for (const m of main.matchAll(/\n\s*(?:'|")([a-z][a-z0-9-]*)(?:'|")\s*:\s*\[/g)) routes.add(m[1]);
  routes.add('agency');
  routes.add('feedback');
  // Agency tabs (common)
  for (const t of ['projects', 'contacts', 'deals', 'tasks', 'documents', 'customers', 'saas', 'snapshots', 'domains', 'white-label', 'login', 'integrations', 'partners', 'api', 'mcp', 'ai', 'providers', 'bugs', 'log', 'system']) {
    routes.add(`agency/${t}`);
  }
  // Settings common tabs
  for (const t of ['company', 'team', 'fields', 'pipelines', 'calendars', 'telephony', 'email', 'billing', 'me', 'notifications', 'security', 'api', 'webhooks', 'import']) {
    routes.add(`settings/${t}`);
  }
  return [...routes].sort();
}

function scanUiFiles(overlay) {
  const files = new Set([...WEB_EXTRA, ...WEB_ROOTS.flatMap((d) => walk(d))]);
  const gaps = [];
  const byFile = {};
  for (const rel of files) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const src = fs.readFileSync(abs, 'utf8');
    let untranslated = [];
    try {
      ({ untranslated } = scanSource(rel, src, { catalogKeys: new Set(Object.keys(overlay)), scan: true }));
    } catch {
      continue;
    }
    for (const u of untranslated) {
      const text = String(u.text || '').trim();
      if (!text || text.length < 2) continue;
      if (ALLOW.has(text)) continue;
      if (!GERMAN.test(text) && !/[äöüÄÖÜß]/.test(text)) continue;
      if (overlay[text] || overlay[text.trim()]) continue;
      // skip pure code-like
      if (/^[a-z0-9_.\-/]+$/i.test(text) && text.length < 40) continue;
      gaps.push({ file: rel, line: u.line, text, why: u.why });
      byFile[rel] = (byFile[rel] || 0) + 1;
    }
  }
  return { gaps, byFile };
}

function scanServerDefaults() {
  const files = SERVER_GLOBS.flatMap((d) => walk(d));
  const hits = [];
  const interesting = /createLocation|DEFAULT_|defaultStages|RECIPES|HQ_|label:\s*'|name:\s*'|title:\s*'|subject:\s*'/;
  for (const rel of files) {
    if (!/demo-seed|hq-template|workflows|helpdesk|opportunities|boards-templates|language|landing|ivr|core\.ts|report-templates|wfx-|mk-gallery|companion/.test(rel)) continue;
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    if (!interesting.test(src) && !GERMAN.test(src)) continue;
    const lines = src.split('\n');
    lines.forEach((line, i) => {
      if (!GERMAN.test(line)) return;
      if (/^\s*\/\//.test(line) || /^\s*\*/.test(line)) return;
      if (/description:|doc:|summary:|keywords:|OpenAPI|TAG_ORDER/.test(line) && /server\/(services\/openapi|modules\/index)/.test(rel)) return;
      const m = line.match(/(['"`])((?:(?!\1).){3,120})\1/);
      if (!m) return;
      const text = m[2];
      if (!GERMAN.test(text)) return;
      if (/^[a-z0-9_.:-]+$/i.test(text)) return;
      hits.push({ file: rel, line: i + 1, text });
    });
  }
  return hits;
}

function scanDemoDb() {
  const dbPath = path.join(root, 'demo-data/pghl.db');
  if (!fs.existsSync(dbPath)) return { ok: false, reason: 'no demo-data/pghl.db', tables: [] };
  const py = `
import json, re, sqlite3, sys
db=sys.argv[1]
con=sqlite3.connect(db)
de=re.compile(r'[äöüÄÖÜß]|\\b(und|für|nicht|oder|mit|Aufgabe|Rechnung|Kampagne|Willkommen|Einstellung|Löschen|Speichern|Agentur|Kunde|Kunden|Angebot|Gewonnen|Verloren|Neu|Termin|Nachricht|Vorlage)\\b', re.I)
skip_table=re.compile(r'(_fts|sqlite_|migrations)', re.I)
skip_col=re.compile(r'^(id|.*_id|password|hash|token|secret|key|email|phone|website|slug|path|blob|status|kind|type|role|lang|timezone|currency)$', re.I)
out=[]
for (t,) in con.execute("SELECT name FROM sqlite_master WHERE type='table'"):
  if skip_table.search(t): continue
  info=list(con.execute(f'PRAGMA table_info(\"{t}\")'))
  cols=[c[1] for c in info if (not skip_col.match(c[1])) and ((c[2] or '').upper().find('TEXT')>=0 or not c[2] or 'CHAR' in (c[2] or '').upper())]
  for col in cols:
    try:
      n=0; sample=None
      for (v,) in con.execute(f'SELECT \"{col}\" FROM \"{t}\" WHERE \"{col}\" IS NOT NULL LIMIT 2000'):
        if isinstance(v,str) and len(v)>2 and de.search(v):
          n+=1
          if sample is None: sample=v[:120]
      if n: out.append({'table':t,'column':col,'hits':n,'sample':sample})
    except Exception:
      pass
print(json.dumps(out))
`;
  const r = spawnSync('python3', ['-c', py, dbPath], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  if (r.status !== 0) return { ok: false, reason: r.stderr || 'python failed', tables: [] };
  try {
    return { ok: true, tables: JSON.parse(r.stdout || '[]') };
  } catch {
    return { ok: false, reason: 'bad json', tables: [] };
  }
}

function main() {
  const args = process.argv.slice(2);
  const routes = discoverRoutes();
  if (args.includes('--routes')) {
    console.log(routes.map((r) => `/app/${r}`).join('\n'));
    return;
  }
  const overlay = loadOverlay();
  const ui = scanUiFiles(overlay);
  const server = scanServerDefaults();
  const demo = scanDemoDb();

  // Unique gap texts ranked
  const freq = new Map();
  for (const g of ui.gaps) freq.set(g.text, (freq.get(g.text) || 0) + 1);
  const topGaps = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de')).slice(0, 200);

  const report = {
    generatedAt: new Date().toISOString(),
    sourceLocale: 'de',
    uiLocaleLock: 'en',
    overlayEntries: Object.keys(overlay).length,
    routesDiscovered: routes.length,
    routes: routes.map((r) => `/app/${r}`),
    uiGaps: ui.gaps.length,
    uiGapsUnique: freq.size,
    uiGapsByFile: Object.entries(ui.byFile)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 80)
      .map(([file, n]) => ({ file, n })),
    topUiGaps: topGaps.map(([text, n]) => ({ text, n })),
    serverDefaultHits: server.length,
    serverSamples: server.slice(0, 80),
    demoDb: {
      ok: demo.ok,
      reason: demo.reason,
      columnsWithGerman: demo.tables?.length || 0,
      top: (demo.tables || []).sort((a, b) => b.hits - a.hits).slice(0, 60),
    },
    findings: ui.gaps.slice(0, 2000),
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  if (args.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      JSON.stringify(
        {
          report: path.relative(root, reportPath),
          routes: report.routesDiscovered,
          uiGaps: report.uiGaps,
          uiGapsUnique: report.uiGapsUnique,
          overlayEntries: report.overlayEntries,
          serverDefaultHits: report.serverDefaultHits,
          demoGermanColumns: report.demoDb.columnsWithGerman,
          topUiGaps: report.topUiGaps.slice(0, 25),
          worstFiles: report.uiGapsByFile.slice(0, 15),
        },
        null,
        2,
      ),
    );
  }

  // Non-zero exit when residual German UI gaps remain (for CI / verification).
  if (args.includes('--strict') && (ui.gaps.length > 0 || (demo.tables || []).length > 0)) process.exit(1);
}

main();
