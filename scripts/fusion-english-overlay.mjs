#!/usr/bin/env node
/**
 * Artemis Fusion English lock helpers:
 * 1) Load every en/*.ts catalog into a DE→EN map
 * 2) Scan the UI for German strings still shown without t()
 * 3) Emit web/src/i18n/overlay-map.json (known translations) + _gen/missing-de.json
 *
 *   node scripts/fusion-english-overlay.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { scanSource } from './i18n-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const enDir = path.join(root, 'web/src/i18n/en');
const outDir = path.join(root, 'web/src/i18n/_gen');

function walk(d, acc = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === '_gen' || e.name === 'node_modules') continue;
      walk(p, acc);
    } else if (/\.(tsx|ts)$/.test(e.name) && !e.name.endsWith('.d.ts')) acc.push(p);
  }
  return acc;
}

/** Parse catalog .ts default export object into Map(de → en string). */
function loadCatalogs() {
  const known = new Map();
  for (const f of fs.readdirSync(enDir).filter((x) => x.endsWith('.ts'))) {
    let text = fs.readFileSync(path.join(enDir, f), 'utf8');
    text = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    // identifier or quoted key
    const re =
      /(?:^|\n)\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|([A-Za-z_\u00C0-\u024F][\w\u00C0-\u024F]*))\s*:\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|\{[\s\S]*?other\s*:\s*'((?:\\.|[^'\\])*)')/g;
    let m;
    while ((m = re.exec(text))) {
      const key = (m[1] ?? m[2] ?? m[3] ?? '').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, '\n');
      const val = (m[4] ?? m[5] ?? m[6] ?? '').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, '\n');
      if (key && val) known.set(key, val);
    }
  }
  return known;
}

function relFrom(abs) {
  return path.relative(root, abs).replace(/\\/g, '/');
}

const known = loadCatalogs();
const missing = new Map();
const filesHit = new Set();

const roots = [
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
];
const extra = [
  'web/src/main.tsx',
  'web/src/nav.tsx',
  'web/src/ui.tsx',
  'web/src/api.ts',
  'web/src/lazy.tsx',
  'web/src/demo.tsx',
  'web/src/nav-palette.tsx',
  'web/src/referrals.tsx',
  'web/src/tag-chip.tsx',
  'web/src/color-pick.tsx',
  'web/src/boot.tsx',
];

for (const dir of roots) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) continue;
  for (const file of walk(abs)) {
    const rel = relFrom(file);
    const src = fs.readFileSync(file, 'utf8');
    let untranslated = [];
    try {
      ({ untranslated } = scanSource(rel, src, { catalogKeys: new Set(), scan: true }));
    } catch (e) {
      console.error('scan fail', rel, e.message);
      continue;
    }
    for (const u of untranslated) {
      if (known.has(u.text)) continue;
      missing.set(u.text, (missing.get(u.text) || 0) + 1);
      filesHit.add(rel);
    }
  }
}
for (const rel of extra) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const { untranslated } = scanSource(rel, src, { catalogKeys: new Set(), scan: true });
  for (const u of untranslated) {
    if (known.has(u.text)) continue;
    missing.set(u.text, (missing.get(u.text) || 0) + 1);
    filesHit.add(rel);
  }
}

fs.mkdirSync(outDir, { recursive: true });
const missingList = [...missing.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de'));
fs.writeFileSync(path.join(outDir, 'missing-de.json'), JSON.stringify(missingList.map(([de, n]) => ({ de, n })), null, 2));
fs.writeFileSync(path.join(outDir, 'known-en.json'), JSON.stringify(Object.fromEntries(known), null, 2));

// Runtime overlay seed = all known catalog translations (used by jsx patch)
const overlayPath = path.join(root, 'web/src/i18n/overlay-map.json');
const existing = fs.existsSync(overlayPath) ? JSON.parse(fs.readFileSync(overlayPath, 'utf8')) : {};
const supplementPath = path.join(root, 'web/src/i18n/overlay-supplement.json');
const supplement = fs.existsSync(supplementPath) ? JSON.parse(fs.readFileSync(supplementPath, 'utf8')) : {};
fs.writeFileSync(overlayPath, JSON.stringify({ ...existing, ...Object.fromEntries(known), ...supplement }, null, 2));

console.log(
  JSON.stringify(
    {
      known: known.size,
      missingUnique: missingList.length,
      filesWithGaps: filesHit.size,
      overlayMap: path.relative(root, overlayPath),
    },
    null,
    2,
  ),
);
