#!/usr/bin/env node
/**
 * Artemis Fusion — sequential browser localisation audit against the running app.
 *
 *   node scripts/fusion-english-browser-audit.mjs
 *   BASE_URL=http://127.0.0.1:4700 node scripts/fusion-english-browser-audit.mjs
 *
 * Uses Playwright if available; otherwise Chromium via puppeteer-core / system Chrome.
 * Visits discoverable /app routes, extracts visible text, flags residual German.
 * Does not click payments, send mail, or mutate destructive controls.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4700').replace(/\/$/, '');
const outDir = path.join(root, 'web/src/i18n/_gen');
const outPath = path.join(outDir, 'fusion-english-browser-audit.json');

const GERMAN = /[äöüÄÖÜß]|\b(der|die|das|und|für|nicht|oder|mit|ohne|Einstellungen|Speichern|Löschen|Abbrechen|Aufgabe|Rechnung|Kampagne|Willkommen|Fehler|Agentur|Kunden|Vorlage|Suchen|Bearbeiten|Anlegen|Zurück|Weiter|Überspringen|Kapitel|Fertig)\b/i;

function routes() {
  const auditPath = path.join(outDir, 'fusion-english-audit.json');
  if (fs.existsSync(auditPath)) {
    const a = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
    if (Array.isArray(a.routes) && a.routes.length) return a.routes;
  }
  const r = spawnSync('node', [path.join(root, 'scripts/fusion-english-audit.mjs'), '--routes'], { encoding: 'utf8' });
  return (r.stdout || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

async function withPage(fn) {
  // Prefer playwright-core / playwright if present in the tree; else skip gracefully.
  let chromium;
  for (const mod of ['playwright', 'playwright-core']) {
    try {
      ({ chromium } = await import(mod));
      break;
    } catch {
      /* try next */
    }
  }
  if (!chromium) {
    return { skipped: true, reason: 'playwright not installed — use Chrome DevTools MCP crawl instead' };
  }
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  try {
    return await fn(page);
  } finally {
    await browser.close();
  }
}

async function extractGerman(page) {
  return page.evaluate((patternSource) => {
    const re = new RegExp(patternSource, 'i');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const hits = [];
    let n;
    while ((n = walker.nextNode())) {
      const t = (n.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length < 2 || t.length > 240) continue;
      if (!re.test(t)) continue;
      // skip script/style
      const p = n.parentElement;
      if (!p || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(p.tagName)) continue;
      hits.push(t);
      if (hits.length >= 40) break;
    }
    return hits;
  }, GERMAN.source);
}

async function main() {
  const list = routes();
  const result = await withPage(async (page) => {
    const visited = [];
    // Guest / existing session — open app shell first
    await page.goto(`${BASE}/app`, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1500);
    for (const route of list) {
      const url = route.startsWith('http') ? route : `${BASE}${route.startsWith('/') ? route : `/app/${route}`}`;
      const entry = { route, url, ok: false, german: [], title: '' };
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForTimeout(900);
        entry.title = await page.title();
        entry.german = await extractGerman(page);
        entry.ok = true;
      } catch (e) {
        entry.error = String(e?.message || e);
      }
      visited.push(entry);
      console.log(JSON.stringify({ route: entry.route, german: entry.german.length, ok: entry.ok }));
    }
    return { skipped: false, visited };
  });

  const report = {
    generatedAt: new Date().toISOString(),
    base: BASE,
    ...result,
    routesDiscovered: list.length,
    routesVisited: result.visited?.length || 0,
    routesWithGerman: (result.visited || []).filter((v) => v.german?.length).length,
    routesVerifiedEnglish: (result.visited || []).filter((v) => v.ok && !v.german?.length).length,
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ report: path.relative(root, outPath), ...report, visited: undefined }, null, 2));
  if (report.routesWithGerman > 0) process.exitCode = 2;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
