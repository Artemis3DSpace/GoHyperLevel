#!/usr/bin/env python3
"""Translate missing German UI strings into overlay-map.json (Artemis Fusion English lock).

Uses Google translate_batch with conservative pacing. Prefer UI pages over tour/handbook prose.
"""
from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MISSING = ROOT / "web/src/i18n/_gen/missing-de.json"
OVERLAY = ROOT / "web/src/i18n/overlay-map.json"
PROGRESS = ROOT / "web/src/i18n/_gen/translate-progress.json"

GERMAN = re.compile(
    r"[äöüÄÖÜß]|\b(und|oder|nicht|kein|keine|mit|für|von|zum|zur|der|die|das|ein|eine|"
    r"ist|sind|wird|werden|bitte|noch|auch|wenn|dann|nur|wie|mehr|als|löschen|"
    r"speichern|anlegen|bearbeiten|zurück|weiter|abbrechen|senden|suchen)\b",
    re.I,
)
SKIP = re.compile(
    r"^(Claude Code|Google Ads|Domains|OK|API|CSV|PDF|URL|SMS|SEO|SLA|MCP|SDK|HTTP|JSON|XML|HTML|CSS|AI|ID|"
    r"iOS|Android|Stripe|Twilio|WhatsApp|Facebook|Instagram|LinkedIn|YouTube|TikTok|Gmail|Outlook)$"
)


def main() -> int:
    from deep_translator import GoogleTranslator

    missing = json.loads(MISSING.read_text())
    overlay: dict[str, str] = json.loads(OVERLAY.read_text()) if OVERLAY.exists() else {}
    progress: dict[str, str] = json.loads(PROGRESS.read_text()) if PROGRESS.exists() else {}

    # Prefer short/medium UI chrome first (buttons, labels, titles)
    candidates = []
    for row in missing:
        de = row["de"]
        if de in overlay or de in progress:
            continue
        if SKIP.match(de.strip()):
            progress[de] = de
            continue
        if not GERMAN.search(de):
            continue
        if len(de) > 220:
            continue
        candidates.append((row.get("n", 1), de))
    candidates.sort(key=lambda x: (-x[0], len(x[1]), x[1]))
    todo = [de for _, de in candidates]

    print(f"overlay={len(overlay)} progress={len(progress)} todo={len(todo)}", flush=True)
    tr = GoogleTranslator(source="de", target="en")
    batch_size = 15
    done = 0
    errors = 0
    i = 0
    while i < len(todo):
        batch = todo[i : i + batch_size]
        i += batch_size
        try:
            translated = tr.translate_batch(batch)
            if not isinstance(translated, list) or len(translated) != len(batch):
                raise RuntimeError(f"bad batch result {translated!r}")
            for de, en in zip(batch, translated):
                if not en:
                    progress[de] = de
                else:
                    progress[de] = en
                    overlay[de] = en
                done += 1
            PROGRESS.write_text(json.dumps(progress, ensure_ascii=False, indent=2))
            OVERLAY.write_text(json.dumps(overlay, ensure_ascii=False, indent=2))
            print(f"batch ok done={done}/{len(todo)} overlay={len(overlay)}", flush=True)
            time.sleep(2.5)
        except Exception as e:
            errors += 1
            print(f"err[{errors}]: {e!s} :: batch starting {batch[0][:60]!r}", flush=True)
            time.sleep(8)
            # fall back to one-by-one for this batch
            for de in batch:
                if de in overlay or de in progress:
                    continue
                try:
                    en = tr.translate(de) or de
                    progress[de] = en
                    overlay[de] = en
                    done += 1
                    time.sleep(1.2)
                except Exception as e2:
                    errors += 1
                    print(f"err[{errors}]: {e2!s} :: {de[:80]!r}", flush=True)
                    time.sleep(5)
                    if errors > 80:
                        PROGRESS.write_text(json.dumps(progress, ensure_ascii=False, indent=2))
                        OVERLAY.write_text(json.dumps(overlay, ensure_ascii=False, indent=2))
                        return 2
            PROGRESS.write_text(json.dumps(progress, ensure_ascii=False, indent=2))
            OVERLAY.write_text(json.dumps(overlay, ensure_ascii=False, indent=2))

    for k, v in progress.items():
        overlay.setdefault(k, v)
    PROGRESS.write_text(json.dumps(progress, ensure_ascii=False, indent=2))
    OVERLAY.write_text(json.dumps(overlay, ensure_ascii=False, indent=2))
    print(f"finished done={done} errors={errors} overlay={len(overlay)}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
