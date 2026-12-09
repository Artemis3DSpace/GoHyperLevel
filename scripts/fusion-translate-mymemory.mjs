#!/usr/bin/env node
/**
 * Fill overlay-map.json gaps via MyMemory (free, paced). Artemis Fusion English lock.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const missing = JSON.parse(fs.readFileSync(path.join(root, 'web/src/i18n/_gen/missing-de.json'), 'utf8'));
const overlayPath = path.join(root, 'web/src/i18n/overlay-map.json');
const progressPath = path.join(root, 'web/src/i18n/_gen/translate-progress.json');
const overlay = JSON.parse(fs.readFileSync(overlayPath, 'utf8'));
const progress = fs.existsSync(progressPath) ? JSON.parse(fs.readFileSync(progressPath, 'utf8')) : {};

const supplementPath = path.join(root, 'web/src/i18n/overlay-supplement.json');

function save() {
  // Merge disk + in-memory + curated supplement so we never wipe curated keys.
  const onDisk = JSON.parse(fs.readFileSync(overlayPath, 'utf8'));
  const supplement = fs.existsSync(supplementPath) ? JSON.parse(fs.readFileSync(supplementPath, 'utf8')) : {};
  const merged = { ...onDisk, ...overlay, ...supplement };
  Object.assign(overlay, merged);
  fs.writeFileSync(progressPath, JSON.stringify(progress, null, 2));
  fs.writeFileSync(overlayPath, JSON.stringify(merged, null, 2));
}

const GERMAN =
  /[äöüÄÖÜß]|\b(und|oder|nicht|kein|mit|für|von|zum|zur|der|die|das|ein|eine|ist|sind|wird|werden|bitte|noch|auch|wenn|dann|nur|löschen|speichern|anlegen|bearbeiten|zurück|weiter|abbrechen|senden|suchen)\b/i;

const todo = missing
  .filter((x) => !overlay[x.de] && !progress[x.de] && x.de.length <= 220 && GERMAN.test(x.de))
  .sort((a, b) => b.n - a.n || a.de.length - b.de.length)
  .map((x) => x.de);

console.log(`overlay=${Object.keys(overlay).length} todo=${todo.length}`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = 0;
let errors = 0;

for (const de of todo) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(de)}&langpair=de|en`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    const en = data?.responseData?.translatedText;
    if (!en || /MYMEMORY WARNING/i.test(en) || /QUERY LENGTH LIMIT/i.test(en)) {
      errors++;
      console.log(`quota/limit at done=${done}: ${en?.slice(0, 80) ?? res.status}`);
      if (/WARNING|LIMIT|QUOTA/i.test(String(en)) || errors > 20) break;
      await sleep(5000);
      continue;
    }
    progress[de] = en;
    overlay[de] = en;
    done++;
    if (done % 20 === 0) {
      save();
      console.log(`saved done=${done} overlay=${Object.keys(overlay).length}`);
    }
    await sleep(350);
  } catch (e) {
    errors++;
    console.log(`err ${e.message}`);
    await sleep(2000);
    if (errors > 40) break;
  }
}

save();
console.log(`finished done=${done} errors=${errors} overlay=${Object.keys(overlay).length}`);
