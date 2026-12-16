#!/usr/bin/env python3
"""
Idempotent local English repair for demo Project Planning (PM) rows in demo-data/pghl.db:
- Translates seeded German project names/descriptions and PM status labels.
"""
import json
import pathlib
import sqlite3

DB_PATH = pathlib.Path(__file__).resolve().parent.parent / "demo-data" / "pghl.db"

PROJECT_NAME_MAP = {
    "Allgemein": "General",
    "New build Lindenstraße 14": "New build Linden Street 14",
    "Weihnachtsgeschäft": "Christmas campaign",
    "Relaunch Bäckerei Morgenrot": "Relaunch Morgenrot Bakery",
    "Opening Präventionsraum": "Opening Prevention Studio",
    "Onboarding Pflegedienst Lichtblick": "Onboarding Lichtblick Care Service",
}

PROJECT_DESC_MAP = {
    "Tasks without eigenes Project": "Tasks without a project",
    "Aufgaben ohne eigenes Projekt": "Tasks without a project",
}

STATUS_NAME_MAP = {
    "Offen": "Open",
    "In Arbeit": "In progress",
    "In Prüfung": "In review",
    "Erledigt": "Done",
    "Fertig": "Done",
    "Approval Customer": "Client approval",
}


def main():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    updated = 0
    with conn:
        for old, new in PROJECT_NAME_MAP.items():
            cur = conn.execute("UPDATE pm_projects SET name = ? WHERE name = ?", (new, old))
            updated += cur.rowcount
        for old, new in PROJECT_DESC_MAP.items():
            cur = conn.execute("UPDATE pm_projects SET description = ? WHERE description = ?", (new, old))
            updated += cur.rowcount
        for old, new in STATUS_NAME_MAP.items():
            cur = conn.execute("UPDATE pm_statuses SET name = ? WHERE name = ?", (new, old))
            updated += cur.rowcount
    conn.close()
    print(json.dumps({"ok": True, "updated": updated}))


if __name__ == "__main__":
    main()
