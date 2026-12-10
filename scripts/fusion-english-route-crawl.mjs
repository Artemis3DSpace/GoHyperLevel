#!/usr/bin/env node
/**
 * Artemis Fusion — full-route English crawl via Chromium CDP (no extra browser install).
 *
 * Uses system Chrome + chrome-remote-interface if available, else prints instructions.
 * Prefer agent browser MCP when present; this script is the reusable CLI fallback.
 *
 *   BASE_URL=http://127.0.0.1:4700 node scripts/fusion-english-route-crawl.mjs
 *
 * Writes: web/src/i18n/_gen/fusion-english-route-crawl.json
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4700').replace(/\/$/, '');
const outDir = path.join(root, 'web/src/i18n/_gen');
const outPath = path.join(outDir, 'fusion-english-route-crawl.json');
const shotDir = path.join(outDir, 'route-crawl-shots');

const GERMAN =
  /[äöüÄÖÜß]|\b(Einstellungen|Speichern|Löschen|Abbrechen|Aufgabe|Rechnung|Kampagne|Willkommen|Fehler|Agentur|Kunden|Vorlage|Bearbeiten|Anlegen|Zurück|Weiter|Überspringen|Kapitel|Fertig|Automatik|Überweisung|Bitte|Lastschrift|Zahlungsausfälle|Gläubiger|Wünsche|Auftrag|Aufträge)\b/i;

function routes() {
  const r = spawnSync('node', [path.join(root, 'scripts/fusion-english-audit.mjs'), '--routes'], {
    encoding: 'utf8',
  });
  return (r.stdout || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

/** Extractor evaluated in-page */
export const EXTRACTOR = `(() => {
  const GERMAN = ${GERMAN};
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const hits = [];
  let n;
  while ((n = walker.nextNode())) {
    const t = (n.textContent || '').replace(/\\s+/g, ' ').trim();
    if (t.length < 2 || t.length > 180) continue;
    const p = n.parentElement;
    if (!p || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(p.tagName)) continue;
    if (GERMAN.test(t)) {
      hits.push(t);
      if (hits.length >= 12) break;
    }
  }
  const heading = document.querySelector('h1, .page-head h1, [data-page-title]')?.textContent?.trim() || '';
  return {
    route: location.pathname,
    title: document.title,
    heading,
    hitCount: hits.length,
    hits,
    ready: document.readyState,
    hasMain: !!(document.querySelector('.main, .app, nav')),
  };
})()`;

async function main() {
  const list = routes();
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(shotDir, { recursive: true });

  // This CLI records the route list + extractor for the agent/browser MCP to execute.
  // When Playwright is present, run a full crawl here.
  let chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    try {
      ({ chromium } = await import('playwright'));
    } catch {
      chromium = null;
    }
  }

  if (!chromium) {
    const stub = {
      generatedAt: new Date().toISOString(),
      base: BASE,
      mode: 'extractor-only',
      note: 'Playwright not installed — agent browser MCP should execute EXTRACTOR per route.',
      routesDiscovered: list.length,
      routes: list,
      extractor: EXTRACTOR,
      shotDir: path.relative(root, shotDir),
    };
    fs.writeFileSync(outPath, JSON.stringify(stub, null, 2));
    console.log(JSON.stringify({ ok: true, mode: 'extractor-only', routes: list.length, out: path.relative(root, outPath) }, null, 2));
    return;
  }

  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });
  const page = await browser.newPage();
  const visited = [];
  await page.goto(`${BASE}/app`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1200);

  for (const route of list) {
    const url = `${BASE}${route.startsWith('/') ? route : `/${route}`}`;
    const entry = { route, url, ok: false, german: [], heading: '', title: '', error: null, screenshot: null };
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(900);
      const data = await page.evaluate(EXTRACTOR);
      entry.ok = !!data.hasMain;
      entry.title = data.title;
      entry.heading = data.heading;
      entry.german = data.hits || [];
      if (entry.german.length) {
        const safe = route.replace(/[^\w/-]+/g, '_').replace(/\//g, '-');
        const shot = path.join(shotDir, `${safe || 'root'}.png`);
        await page.screenshot({ path: shot, fullPage: false });
        entry.screenshot = path.relative(root, shot);
      }
    } catch (e) {
      entry.error = String(e?.message || e);
    }
    visited.push(entry);
    console.log(JSON.stringify({ route: entry.route, ok: entry.ok, german: entry.german.length, error: !!entry.error }));
  }

  await browser.close();
  const report = {
    generatedAt: new Date().toISOString(),
    base: BASE,
    mode: 'playwright-chrome',
    routesDiscovered: list.length,
    routesVisited: visited.length,
    routesOk: visited.filter((v) => v.ok && !v.error).length,
    routesInaccessible: visited.filter((v) => v.error || !v.ok).length,
    routesWithGerman: visited.filter((v) => v.german?.length).length,
    routesVerifiedEnglish: visited.filter((v) => v.ok && !v.error && !v.german?.length).length,
    visited,
  };
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify(
      {
        out: path.relative(root, outPath),
        routesDiscovered: report.routesDiscovered,
        routesVerifiedEnglish: report.routesVerifiedEnglish,
        routesWithGerman: report.routesWithGerman,
        routesInaccessible: report.routesInaccessible,
      },
      null,
      2,
    ),
  );
  if (report.routesWithGerman > 0 || report.routesInaccessible > 0) process.exitCode = 2;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
