#!/usr/bin/env python3
"""
Reproducible Batch 4 localisation DB migration for GoHyperLevel SQLite (pghl.db).
Translates German custom field keys for the Meyer Electric demo location
('objektart' -> 'property_type', 'baujahr' -> 'year_built') across
custom_fields, contacts.custom, and rest_hook_samples.payload.
Idempotent: safe to re-run.
"""

import json
import os
import sqlite3
import sys

DB_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(__file__), "..", "demo-data", "pghl.db"
)

KEY_MAP = {
    "objektart": "property_type",
    "baujahr": "year_built",
}


def rename_keys(obj: dict) -> tuple[dict, bool]:
    changed = False
    out = {}
    for k, v in obj.items():
        nk = KEY_MAP.get(k, k)
        if nk != k:
            changed = True
        out[nk] = v
    return out, changed


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    cf_updated = 0
    for old_key, new_key in KEY_MAP.items():
        cur.execute(
            "UPDATE custom_fields SET key = ? WHERE key = ? AND location_id = 'nUoTvwY3mMnRlJuc'",
            (new_key, old_key),
        )
        cf_updated += cur.rowcount

    contacts_updated = 0
    for cid, raw in cur.execute(
        "SELECT id, custom FROM contacts WHERE custom LIKE '%objektart%' OR custom LIKE '%baujahr%'"
    ).fetchall():
        try:
            data = json.loads(raw)
        except Exception:
            continue
        if isinstance(data, dict):
            new_data, changed = rename_keys(data)
            if changed:
                cur.execute(
                    "UPDATE contacts SET custom = ? WHERE id = ?",
                    (json.dumps(new_data, ensure_ascii=False), cid),
                )
                contacts_updated += 1

    hooks_updated = 0
    for rid, raw in cur.execute(
        "SELECT rowid, payload FROM rest_hook_samples WHERE payload LIKE '%objektart%' OR payload LIKE '%baujahr%'"
    ).fetchall():
        try:
            data = json.loads(raw)
        except Exception:
            continue
        if isinstance(data, dict) and isinstance(data.get("contact"), dict) and isinstance(data["contact"].get("custom"), dict):
            new_custom, changed = rename_keys(data["contact"]["custom"])
            if changed:
                data["contact"]["custom"] = new_custom
                cur.execute(
                    "UPDATE rest_hook_samples SET payload = ? WHERE rowid = ?",
                    (json.dumps(data, ensure_ascii=False, separators=(",", ":")), rid),
                )
                hooks_updated += 1

    # Set English invoice number range prefixes for Meyer Electric (instead of German RE-/GS-/ST-/AN-)
    loc_row = cur.execute(
        "SELECT settings FROM locations WHERE id = 'nUoTvwY3mMnRlJuc'"
    ).fetchone()
    if loc_row is not None:
        settings = json.loads(loc_row[0] or "{}")
        inv_cfg = settings.setdefault("invoices", {})
        ranges = inv_cfg.setdefault("ranges", {})
        english_prefixes = {
            "invoice": "INV-",
            "credit": "CN-",
            "storno": "CANC-",
            "estimate": "QUO-",
        }
        loc_changed = False
        for rkey, eprefix in english_prefixes.items():
            rcfg = ranges.setdefault(rkey, {})
            if rcfg.get("prefix") != eprefix:
                rcfg["prefix"] = eprefix
                loc_changed = True
        if loc_changed:
            cur.execute(
                "UPDATE locations SET settings = ? WHERE id = 'nUoTvwY3mMnRlJuc'",
                (json.dumps(settings, ensure_ascii=False),),
            )

    # Translate Meyer Electric custom_values rows to English
    cv_updates = [
        ("anfahrtspauschale", "call_out_fee", "Call-out fee", "€39 net within city limits", "General"),
        ("meisterbrief", "master_certificate", "Master certificate", "Master electrician, listed in the trades register", "General"),
        ("notdienst", "emergency_service", "Emergency service", "+49 30 1234 920 (24/7)", "General"),
    ]
    cv_updated = 0
    for old_key, new_key, new_name, new_val, new_folder in cv_updates:
        cur.execute(
            """UPDATE custom_values
               SET key = ?, name = ?, value = ?, folder = ?
               WHERE location_id = 'nUoTvwY3mMnRlJuc' AND key = ?""",
            (new_key, new_name, new_val, new_folder, old_key),
        )
        cv_updated += cur.rowcount

    conn.commit()
    conn.close()
    print(f"Batch 4 DB migration complete: custom_fields={cf_updated}, contacts={contacts_updated}, rest_hook_samples={hooks_updated}, custom_values={cv_updated}")


if __name__ == "__main__":
    main()
