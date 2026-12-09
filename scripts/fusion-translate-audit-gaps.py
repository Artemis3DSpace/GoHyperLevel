#!/usr/bin/env python3
"""Translate Fusion English-audit UI gaps into overlay-supplement.json via deep-translator.

Prioritises page chrome over academy tour prose. Resumable via translate-progress.json.
Uses the existing .venv-i18n environment (deep-translator already installed).
"""
from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / "web/src/i18n/_gen/fusion-english-audit.json"
MISSING = ROOT / "web/src/i18n/_gen/missing-de.json"
OVERLAY = ROOT / "web/src/i18n/overlay-map.json"
SUPPLEMENT = ROOT / "web/src/i18n/overlay-supplement.json"
PROGRESS = ROOT / "web/src/i18n/_gen/translate-progress.json"

GERMAN = re.compile(
    r"[äöüÄÖÜß]|\b(und|oder|nicht|kein|keine|mit|für|von|zum|zur|der|die|das|ein|eine|"
    r"ist|sind|wird|werden|bitte|noch|auch|wenn|dann|nur|wie|mehr|als|löschen|"
    r"speichern|anlegen|bearbeiten|zurück|weiter|abbrechen|senden|suchen|aufgabe|"
    r"einstellungen|rechnung|kampagne|kontakt|projekt)\b",
    re.I,
)
SKIP = re.compile(
    r"^(Claude Code|Google Ads|Domains|OK|API|CSV|PDF|URL|SMS|SEO|SLA|MCP|SDK|HTTP|JSON|XML|HTML|CSS|AI|ID|"
    r"iOS|Android|Stripe|Twilio|WhatsApp|Facebook|Instagram|LinkedIn|YouTube|TikTok|Gmail|Outlook|HyperLevel|GoHighLevel)$"
)

# Prefer product UI; defer long academy tour mash until after.
PAGE_BOOST = re.compile(r"^web/src/(pages|theme|ios|workflow-canvas|canvas|agent|werkstatt|ui\.tsx|main\.tsx|nav)")
TOUR_PENALTY = re.compile(r"tour/content|handbook")


def load_candidates() -> list[tuple[int, str]]:
    freq: dict[str, int] = {}
    file_boost: dict[str, int] = {}
    if AUDIT.exists():
        audit = json.loads(AUDIT.read_text())
        for g in audit.get("findings") or []:
            de = str(g.get("text") or "").strip()
            if not de:
                continue
            freq[de] = freq.get(de, 0) + 1
            f = str(g.get("file") or "")
            if PAGE_BOOST.search(f):
                file_boost[de] = max(file_boost.get(de, 0), 1000)
            elif TOUR_PENALTY.search(f):
                file_boost[de] = max(file_boost.get(de, 0), -200)
        for row in audit.get("topUiGaps") or []:
            de = str(row.get("text") or "").strip()
            if de:
                freq[de] = max(freq.get(de, 0), int(row.get("n") or 1))
    if MISSING.exists():
        for row in json.loads(MISSING.read_text()):
            de = str(row.get("de") or "").strip()
            if de:
                freq[de] = max(freq.get(de, 0), int(row.get("n") or 1))
    ranked = []
    for de, n in freq.items():
        score = n + file_boost.get(de, 0)
        ranked.append((score, de))
    ranked.sort(key=lambda x: (-x[0], len(x[1]), x[1]))
    return ranked


def main() -> int:
    from deep_translator import GoogleTranslator

    overlay: dict[str, str] = json.loads(OVERLAY.read_text()) if OVERLAY.exists() else {}
    supplement: dict[str, str] = json.loads(SUPPLEMENT.read_text()) if SUPPLEMENT.exists() else {}
    progress: dict[str, str] = json.loads(PROGRESS.read_text()) if PROGRESS.exists() else {}
    known = {**overlay, **supplement, **progress}

    todo: list[str] = []
    for score, de in load_candidates():
        if de in known:
            continue
        if SKIP.match(de.strip()):
            progress[de] = de
            continue
        if not GERMAN.search(de):
            continue
        if len(de) > 280:
            continue
        todo.append(de)

    limit = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else len(todo)
    todo = todo[:limit]
    print(f"known={len(known)} todo={len(todo)} (limit={limit})", flush=True)

    tr = GoogleTranslator(source="de", target="en")
    batch_size = 12
    done = 0
    errors = 0
    i = 0

    def persist() -> None:
        for k, v in progress.items():
            if k != v:
                supplement[k] = v
        SUPPLEMENT.write_text(json.dumps(supplement, ensure_ascii=False, indent=2) + "\n")
        PROGRESS.write_text(json.dumps(progress, ensure_ascii=False, indent=2))
        # Keep overlay-map in sync for runtime (supplement also merged at runtime)
        merged = {**overlay, **supplement}
        OVERLAY.write_text(json.dumps(merged, ensure_ascii=False, indent=2))

    while i < len(todo):
        batch = todo[i : i + batch_size]
        i += batch_size
        try:
            translated = tr.translate_batch(batch)
            if not isinstance(translated, list) or len(translated) != len(batch):
                raise RuntimeError(f"bad batch {translated!r}")
            for de, en in zip(batch, translated):
                en = (en or de).strip()
                progress[de] = en
                if en != de:
                    supplement[de] = en
                done += 1
            persist()
            print(f"batch ok done={done}/{len(todo)} supplement={len(supplement)}", flush=True)
            time.sleep(2.0)
        except Exception as e:
            errors += 1
            print(f"err[{errors}]: {e!s} :: {batch[0][:70]!r}", flush=True)
            time.sleep(6)
            for de in batch:
                if de in progress:
                    continue
                try:
                    en = (tr.translate(de) or de).strip()
                    progress[de] = en
                    if en != de:
                        supplement[de] = en
                    done += 1
                    time.sleep(1.0)
                except Exception as e2:
                    errors += 1
                    print(f"err[{errors}]: {e2!s} :: {de[:70]!r}", flush=True)
                    time.sleep(4)
                    if errors > 100:
                        persist()
                        return 2
            persist()

    persist()
    print(f"finished done={done} errors={errors} supplement={len(supplement)}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
