#!/usr/bin/env python3
"""Rewrite stored form field labels / settings in a GoHL SQLite demo DB to UK English.

Does not commit the database. Safe to re-run (idempotent phrase map).

Usage:
  python3 scripts/fusion-english-form-fields.py --db demo-data/pghl.db
"""
from __future__ import annotations

import argparse
import json
import shutil
import sqlite3
import time
from pathlib import Path

PHRASE = {
    'Vorname': 'First name',
    'Nachname': 'Last name',
    'E-Mail': 'Email',
    'Telefon': 'Phone',
    'Nachricht': 'Message',
    'Ihre Nachricht': 'Your message',
    'Ich stimme der Verarbeitung meiner Daten gemäß Datenschutzerklärung zu.':
        'I agree to the processing of my data in line with the privacy notice.',
    'Ich stimme der Verarbeitung meiner Daten gemaess Privacyerklaerung zu.':
        'I agree to the processing of my data in line with the privacy notice.',
    'Ich habe the Privacyerklaerung read and bin einverstanden, dass meine Angaben zur Bearbeitung stored werden.':
        'I have read the privacy notice and agree that my details may be stored to process this request.',
    'Ja, ich moechte to the Waitlist and the Newsletter (ca. 1 Mail pro Week) erhalten. Sign out geht jederzeit.':
        'Yes, add me to the waitlist and newsletter (about one email a week). Unsubscribe any time.',
    'Welcher Plan interessiert you?': 'Which plan are you interested in?',
    'Wie gross is dein Team?': 'How large is your team?',
    'That moechtest du into der Demo sehen?': 'What would you like to see in the demo?',
    'Beschreibe dein Anliegen': 'Describe your request',
    'That wuenschst du you?': 'What would you like?',
    'Welches Problem wuerde das fuer you loesen?': 'Which problem would that solve for you?',
    'Wie wichtig is es you?': 'How important is it?',
    'Technik': 'Technical',
    'Invoice & Plan': 'Billing & plan',
    'Switch over': 'Migration',
    'Self-Hosting': 'Self-hosting',
    'Wichtig': 'Important',
    'Ohne das kann ich not wechseln': 'I cannot switch without it',
    'More als 20': 'More than 20',
    'Agency too Customers': 'Agency with clients',
    'Only me': 'Just me',
    'Absenden': 'Submit',
    'Danke! Wir melden uns in Kürze.': 'Thank you! We will get back to you shortly.',
    'Thanks! Wir melden uns in Kuerze.': 'Thank you! We will get back to you shortly.',
    'Demo anfragen': 'Request a demo',
    'Thanks! Wir melden uns innerhalb eines Werktags mit Terminvorschlaegen.':
        'Thanks! We will reply within one working day with suggested times.',
    'Thanks! Your request landet auf unserer Roadmap-List.':
        'Thanks! Your request will appear on our roadmap list.',
}


def tr(s: object) -> tuple[object, bool]:
    if not isinstance(s, str):
        return s, False
    if s in PHRASE:
        return PHRASE[s], True
    return s, False


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--db', type=Path, required=True)
    ap.add_argument('--no-backup', action='store_true')
    args = ap.parse_args()
    db: Path = args.db
    if not db.is_file():
        raise SystemExit(f'database not found: {db}')
    if not args.no_backup:
        bak = db.with_name(f'{db.name}.bak-before-form-fields-en-{time.strftime("%Y%m%d-%H%M%S")}')
        shutil.copy2(db, bak)
        print('backup', bak)

    con = sqlite3.connect(db)
    changed = 0
    for form_id, fields, settings in con.execute('SELECT id, fields, settings FROM forms'):
        fs = json.loads(fields or '[]')
        s = json.loads(settings or '{}')
        dirty = False
        for f in fs:
            if not isinstance(f, dict):
                continue
            for key in ('label', 'placeholder', 'hint', 'value'):
                if key in f:
                    nv, hit = tr(f[key])
                    if hit:
                        f[key] = nv
                        dirty = True
            if isinstance(f.get('options'), list):
                opts = []
                for o in f['options']:
                    nv, hit = tr(o)
                    opts.append(nv)
                    dirty = dirty or hit
                f['options'] = opts
        for key in ('submit_text', 'thank_you', 'title', 'description'):
            if key in s:
                nv, hit = tr(s[key])
                if hit:
                    s[key] = nv
                    dirty = True
        if dirty:
            con.execute(
                'UPDATE forms SET fields=?, settings=? WHERE id=?',
                (json.dumps(fs, ensure_ascii=False), json.dumps(s, ensure_ascii=False), form_id),
            )
            changed += 1
    con.commit()
    con.close()
    print('forms updated', changed)


if __name__ == '__main__':
    main()
