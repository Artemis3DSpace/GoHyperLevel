#!/usr/bin/env python3
"""
Artemis Fusion: reproducible English localisation repair for Batch 1 fictional demo rows
in the existing SQLite database (sequences, deal_quotes, products, inv_places, inv_articles,
and non-frozen invoice titles).

Does not reset or reseed the database, and leaves trigger-protected fiscal rows untouched.
"""
import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = ROOT / "demo-data" / "pghl.db"


SEQUENCE_REPAIRS = {
    "Follow-up after Intro call": {
        "name": "Follow-up after intro call",
        "description": "Step by step – stops automatically as soon as the contact replies.",
        "steps": [
            {
                "subject": "Thank you for our conversation, {{contact.first_name}}",
                "body": "Hello {{contact.first_name}},\n\nThank you for the great chat! As discussed, I will send you a quote by Friday.\n\nKind regards,\n{{user.name}}",
            },
            {"title": "Finalise and send quote"},
            {
                "subject": "Questions about the quote?",
                "body": "Hello {{contact.first_name}},\n\nHave you had a chance to review the quote yet? I would be happy to walk through it together in 15 minutes.",
            },
            {"title": "Quick call to confirm next steps"},
        ],
    },
    "PV-Anfrage: Proposal and Follow-up": {
        "name": "PV enquiry: quote and follow-up",
        "description": "Step by step – stops automatically as soon as the contact replies.",
        "steps": [
            {
                "subject": "Your solar installation enquiry",
                "body": "Hello {{contact.first_name}} {{contact.last_name}},\n\nThank you for your enquiry! For an accurate quote, we inspect the roof and meter cabinet on site. Would an appointment next week suit you?",
            },
            {"title": "Book on-site appointment"},
            {
                "subject": "Your quote – any questions?",
                "body": "Hello {{contact.first_name}} {{contact.last_name}},\n\nDo you have any questions about the quote? Installation is currently available in around six weeks.",
            },
        ],
    },
    "Trial: Aktivierung": {
        "name": "Trial: Activation",
        "description": "Step by step – stops automatically as soon as the contact replies.",
        "steps": [
            {
                "subject": "Welcome to Taktwerk – your first schedule in 10 minutes",
                "body": "Hello {{contact.first_name}},\n\nGreat to have you trialling Taktwerk! Start with a shift template – your first weekly schedule will be ready in ten minutes.",
            },
            {
                "subject": "Tip: Let your team swap shifts",
                "body": "Hello {{contact.first_name}},\n\nWith the shift swap board, your team can trade shifts themselves – you only need to approve.",
            },
            {"title": "Check-in call: How is the trial going? Answer questions"},
            {
                "subject": "3 days left in your trial",
                "body": 'Hello {{contact.first_name}},\n\nYour trial ends in three days. Click "Select plan" to continue seamlessly.',
            },
        ],
    },
}


EXACT_TRANSLATIONS = {
    # Products
    "Bis zu 5 Pages, responsive, inkl. Texte-Check": "Up to 5 pages, responsive, incl. copy review",
    "Einzelbehandlung": "Single session",
    "Von Krankenkassen bezuschusst": "Subsidised by health insurers",
    "Classice Massage": "Classic massage",
    "Arbeitszeit inkl. Werkzeug": "Labour time incl. tools",
    "Videokurs mit Community-Access": "Video course with community access",
    "Bis 25 Mitarbeitende": "Up to 25 staff",
    "Unbegrenzt, mit Schnittstellen": "Unlimited, with integrations",
    "Bis 8 Mitarbeitende, ein Standort": "Up to 8 staff, one location",
    "Bis 25 Mitarbeitende, 2 months geschenkt": "Up to 25 staff, 2 months free",
    "Unbegrenzt, mit Schnittstellen, 2 months geschenkt": "Unlimited, with integrations, 2 months free",
    "Schonend entkoffeiniert": "Gently decaffeinated",
    # Inventory places
    "Hauptlager": "Main warehouse",
    "Praxislager": "Practice storage",
    "Hauptlager Workshop": "Main workshop warehouse",
    "Transporter 1": "Van 1",
    "Transporter 2": "Van 2",
    "Rösterei-Inventory": "Roastery warehouse",
    # Inventory articles
    "Theraband mittel (Role 5,5 m)": "Resistance band medium (5.5 m roll)",
    "Massageöl neutral 1 l": "Massage oil neutral 1 L",
    "Kinesio-Tape 5 cm": "Kinesio tape 5 cm",
    "Liegenauflagen (50 pcs)": "Couch covers (50 pcs)",
    "NYM-J 3×1,5 mm² (Donut 100 m)": "NYM-J 3×1.5 mm² cable (100 m coil)",
    "NYM-J 5×2,5 mm² (Donut 50 m)": "NYM-J 5×2.5 mm² cable (50 m coil)",
    "FI-Schutzschalter 40 A, Typ A": "RCD circuit breaker 40 A, Type A",
    "Leitungsschutzschalter B16": "MCB circuit breaker B16",
    "Schalterdose Unterputz": "Flush-mount switch box",
    "Steckdose reinweiß": "Power socket pure white",
    "Rohkaffee Brasilien Cerrado (60-kg-Sack)": "Green coffee Brazil Cerrado (60 kg sack)",
    "Rohkaffee Äthiopien Sidamo (60-kg-Sack)": "Green coffee Ethiopia Sidamo (60 kg sack)",
    "Rohkaffee Kolumbien Huila (60-kg-Sack)": "Green coffee Colombia Huila (60 kg sack)",
    "Ventilbeutel 500 g, kraft": "Valve bag 500 g, kraft",
    "Ventilbeutel 250 g, kraft": "Valve bag 250 g, kraft",
    "Etiketten Hafenbohne (Role)": "Harbour Bean labels (roll)",
    "Versandkarton S": "Shipping box S",
    "Hafenbohne Espresso (500 g)": "Harbour Bean Espresso (500 g)",
    "Fördeblick Filterkaffee (500 g)": "Bay View Filter Coffee (500 g)",
    "Entkoffeiniert Nachtwache (250 g)": "Decaf Night Watch (250 g)",
    "Handfilter-Set Keramik": "Ceramic pour-over set",
    # Quotes
    "Proposal: Website-Relaunch Bäckerei Morgenrot": "Quote: Website relaunch Bäckerei Morgenrot",
    "Proposal: SEO-Package 12 months": "Quote: SEO package 12 months",
    "Proposal: Firmenfitness Isar AG – 10 Courses": "Quote: Corporate fitness Isar AG – 10 courses",
    "Proposal: Back prevention course (Group)": "Quote: Back prevention course (group)",
    "Proposal: PV-Anlage 9,8 kWp Familie Hoffmann": "Quote: PV system 9.8 kWp Hoffmann family",
    "Proposal: Wallbox-Installation Autohaus Riedel": "Quote: Wallbox installation Riedel Motors",
    "Proposal: 1:1-Coaching 3 months": "Quote: 1:1 coaching 3 months",
    "Proposal: Jahresmitgliedschaft": "Quote: Annual membership",
    "Proposal: Kita Regenbogen – Starter": "Quote: Kita Regenbogen – Starter",
    "Proposal: Malerbetrieb Fuchs – Team": "Quote: Malerbetrieb Fuchs – Team",
    "Proposal: Kaffee-Abo Bürogemeinschaft Förde": "Quote: Coffee subscription Förde Co-working",
    "Proposal: Belieferung Café Kompass": "Quote: Supply agreement Café Kompass",
}


def main():
    db_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_DB
    con = sqlite3.connect(str(db_path))
    cur = con.cursor()
    updated = 0

    # 1. Sequences
    for row_id, name, desc, steps_raw in cur.execute(
        "SELECT id, name, description, steps FROM sequences"
    ).fetchall():
        spec = SEQUENCE_REPAIRS.get(name)
        if not spec:
            continue
        steps = json.loads(steps_raw or "[]")
        for idx, patch in enumerate(spec["steps"]):
            if idx < len(steps):
                steps[idx].update(patch)
        cur.execute(
            "UPDATE sequences SET name = ?, description = ?, steps = ? WHERE id = ?",
            (spec["name"], spec["description"], json.dumps(steps, ensure_ascii=False), row_id),
        )
        updated += 1

    # 2. Products
    for row_id, name, desc in cur.execute("SELECT id, name, description FROM products").fetchall():
        new_name = EXACT_TRANSLATIONS.get(name, name)
        new_desc = EXACT_TRANSLATIONS.get(desc, desc)
        if new_name != name or new_desc != desc:
            cur.execute("UPDATE products SET name = ?, description = ? WHERE id = ?", (new_name, new_desc, row_id))
            updated += 1

    # 3. Inventory places & articles
    for row_id, name in cur.execute("SELECT id, name FROM inv_places").fetchall():
        new_name = EXACT_TRANSLATIONS.get(name, name)
        if new_name != name:
            cur.execute("UPDATE inv_places SET name = ? WHERE id = ?", (new_name, row_id))
            updated += 1

    for row_id, name, unit in cur.execute("SELECT id, name, unit FROM inv_articles").fetchall():
        new_name = EXACT_TRANSLATIONS.get(name, name)
        new_unit = "pcs" if unit == "Stk" else unit
        if new_name != name or new_unit != unit:
            cur.execute("UPDATE inv_articles SET name = ?, unit = ? WHERE id = ?", (new_name, new_unit, row_id))
            updated += 1

    # 4. Deal quotes
    for row_id, title in cur.execute("SELECT id, title FROM deal_quotes").fetchall():
        new_title = EXACT_TRANSLATIONS.get(title, title)
        if new_title != title:
            cur.execute("UPDATE deal_quotes SET title = ? WHERE id = ?", (new_title, row_id))
            updated += 1

    # 5. Non-finalised draft invoices and credit notes (never touch trigger-protected finalised rows)
    title_replacements = [
        ("Credit note zu ", "Credit note for "),
        ("Prävention Flatrate (Month)", "Prevention flat rate (monthly)"),
        ("Physiotherapie Selbstzahler (45 min)", "Private physiotherapy (45 min)"),
        ("Wallbox 11 kW inkl. Montage", "11 kW wallbox incl. installation"),
        ("Maintenance Elektroanlage", "Electrical system maintenance"),
        ("Companies-Challenge Hafenlogistik", "Corporate challenge Hafenlogistik"),
        ("Online-Programme „Fit in 30 Days“", "Online programme “Fit in 30 Days”"),
        ("Belieferung Café Kompass", "Supply agreement Café Kompass"),
        ("Hafenbohne Espresso (500 g)", "Harbour Bean Espresso (500 g)"),
    ]
    notes_replacements = {
        "Reason: Kulanz: Appointment rescheduled": "Reason: Goodwill gesture – appointment rescheduled",
        "Reason: Discount nachträglich gewährt": "Reason: Retroactive discount granted",
        "Reason: Rücksendung": "Reason: Return",
    }
    for row_id, title, notes, items_raw in cur.execute(
        "SELECT id, title, notes, items FROM invoices WHERE finalised_at IS NULL"
    ).fetchall():
        new_title = title or ""
        for old, new in title_replacements:
            new_title = new_title.replace(old, new)
        new_notes = notes_replacements.get(notes or "", notes or "")
        new_items = items_raw or "[]"
        for old, new in [*title_replacements, ("Firmen-Challenge Hafenlogistik", "Corporate challenge Hafenlogistik"), (" – 10 % Nachlass", " – 10% discount")]:
            new_items = new_items.replace(old, new)
        if new_title != (title or "") or new_notes != (notes or "") or new_items != (items_raw or "[]"):
            cur.execute(
                "UPDATE invoices SET title = ?, notes = ?, items = ? WHERE id = ? AND finalised_at IS NULL",
                (new_title, new_notes, new_items, row_id),
            )
            updated += 1

    con.commit()
    con.close()
    print(json.dumps({"ok": True, "updated": updated, "db": str(db_path)}))


if __name__ == "__main__":
    main()
