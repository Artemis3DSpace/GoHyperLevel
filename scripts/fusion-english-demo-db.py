#!/usr/bin/env python3
"""Targeted English migration for Artemis Fusion demo SQLite content."""
from __future__ import annotations
import json, re, sqlite3, sys, time
from pathlib import Path

root = Path(__file__).resolve().parents[1]
db_path = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'demo-data' / 'pghl.db')

CURATED = {
  'Gekündigt / Rückgewinnung': 'Cancelled / win-back',
  'Presse & Influencer': 'Press & influencers',
  'Agentur-Partner': 'Agency partners',
  'Agency-Partner': 'Agency partners',
  'Kunden (Cloud)': 'Customers (Cloud)',
  'Neuer Lead': 'New lead',
  'Kontaktiert': 'Contacted',
  'Termin gebucht': 'Appointment booked',
  'Angebot': 'Proposal',
  'Gewonnen': 'Won',
  'Verloren': 'Lost',
  'Warteliste': 'Waitlist',
  'Testphase': 'Trial',
  '"name":"Kunde"': '"name":"Customer"',
  'Gekündigt': 'Cancelled',
  'Interessiert': 'Interested',
  'Erstgespräch': 'Intro call',
  'Pilot-Kunde': 'Pilot customer',
  'Partner aktiv': 'Active partner',
  'Pausiert': 'Paused',
  'Recherchiert': 'Researched',
  'Im Gespräch': 'In conversation',
  'Veröffentlicht': 'Published',
  'Kein Interesse': 'Not interested',
  'Vertrieb': 'Sales',
  'Qualifiziert': 'Qualified',
  'In Bearbeitung': 'In progress',
  'Wartet auf Kunde': 'Waiting on customer',
  'Gelöst': 'Resolved',
  'Geschlossen': 'Closed',
  'Niedrig': 'Low',
  'Dringend': 'Urgent',
  'Newsletter Herbst': 'Autumn newsletter',
  'Aktion zum Saisonstart': 'Season launch promotion',
  'Neukunden-Willkommen': 'New customer welcome',
  'Sommer-Update': 'Summer update',
  'Adventsaktion': 'Advent promotion',
  'Winter-Aktion (Entwurf)': 'Winter promotion (draft)',
  'Winter-Aktion': 'Winter promotion',
  'Neuer Lead: Willkommen + Follow-up': 'New lead: welcome + follow-up',
  'Termin gebucht: Tag + Aufgabe': 'Appointment booked: tag + task',
  'No-Show: neu buchen lassen': 'No-show: rebook',
  'Nach dem Termin: Bewertung anfragen': 'After the appointment: ask for a review',
  'Deal gewonnen: Kunde taggen': 'Deal won: tag customer',
  'Verpasster Anruf: SMS zurück + Rückruf-Aufgabe': 'Missed call: SMS back + callback task',
  'SLA überschritten: Priorität hoch + Team informieren': 'SLA breached: raise priority + notify team',
  'Neues Ticket: Eingangsbestätigung': 'New ticket: acknowledgement',
  'App-Ereignis: Kontakt taggen + Aufgabe': 'App event: tag contact + task',
  'Warenkorbabbruch-Serie': 'Cart abandonment series',
  'Terminbestätigung': 'Appointment confirmation',
  'Warteliste 1 – Willkommen': 'Waitlist 1 – Welcome',
  'Warteliste 2 – Warum wir das bauen': 'Waitlist 2 – Why we are building this',
  'Warteliste 3 – Einladung': 'Waitlist 3 – Invitation',
  "Testphase Tag 0 – Los geht’s": "Trial day 0 – Let's go",
  'Testphase Tag 1 – Erste Automation': 'Trial day 1 – First automation',
  'Testphase Tag 3 – Umzug': 'Trial day 3 – Migration',
  'Testphase Tag 7 – Halbzeit': 'Trial day 7 – Halfway',
  'Testphase Tag 12 – Endspurt': 'Trial day 12 – Final stretch',
  'Testphase endet – Angebot': 'Trial ending – offer',
  'Kündigung – Danke und eine Frage': 'Cancellation – thanks and one question',
  'Rückgewinnung – Was sich geändert hat': 'Win-back – what has changed',
  'Warteliste & Newsletter': 'Waitlist & newsletter',
  'Demo-Anfrage': 'Demo request',
  'Feature-Wunsch': 'Feature request',
  'Auf die Warteliste': 'Join the waitlist',
  'Preis zu hoch': 'Price too high',
  'Kein Budget': 'No budget',
  'Mitbewerber gewählt': 'Chose a competitor',
  'Kein Bedarf mehr': 'No longer needed',
  'Keine Rückmeldung': 'No response',
  'Zeitpunkt passt nicht': 'Timing does not fit',
  'Sonstiges': 'Other',
  'Per Automation': 'Via automation',
  'Einstellungen': 'Settings',
  'Vielen Dank': 'Thank you',
  'Mit freundlichen Grüßen': 'Kind regards',
  'Liebe Grüße': 'Kind regards',
  'Viele Grüße': 'Kind regards',
}

SKIP_TABLE = re.compile(r'(_fts|_fts_data|_fts_idx|_fts_docsize|_fts_config|sqlite_|migrations)', re.I)
SKIP_COL = re.compile(
  r'^(id|.*_id|password|password_hash|hash|token|secret|key|webhook|external_id|slug|email|phone|website|logo_url|avatar|mime|path|blob|binary|cursor|position|status|kind|type|role|lang|timezone|currency|provider)$',
  re.I,
)

def load_pairs():
  m = dict(CURATED)
  for name in ['overlay-map.json', 'overlay-supplement.json']:
    p = root / 'web' / 'src' / 'i18n' / name
    if not p.exists():
      continue
    for de, en in json.loads(p.read_text()).items():
      if isinstance(de, str) and isinstance(en, str) and len(de) >= 12 and de != en and de not in m:
        m[de] = en
  return sorted(m.items(), key=lambda x: (-len(x[0]), x[0]))

def translate(value: str, pairs):
  if len(value) < 2:
    return value
  if re.fullmatch(r'[a-z0-9_-]{6,}', value, re.I) and not re.search(r'[äöüÄÖÜß ]', value):
    return value
  if value.startswith(('http://', 'https://')):
    return value
  if '@' in value and ' ' not in value:
    return value
  out = value
  for de, en in pairs:
    if de not in out:
      continue
    if len(de) < 10:
      if out == de:
        out = en
      else:
        q = f'"{de}"'
        if q in out:
          out = out.replace(q, f'"{en}"')
      continue
    out = out.replace(de, en)
  return out

def main():
  pairs = load_pairs()
  con = sqlite3.connect(db_path)
  con.execute('PRAGMA journal_mode=WAL')
  tables = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")]
  changed = 0
  samples = []
  con.execute('BEGIN')
  for table in tables:
    if SKIP_TABLE.search(table):
      continue
    info = list(con.execute(f'PRAGMA table_info("{table}")'))
    pk = [c[1] for c in info if c[5]]
    if not pk:
      continue
    text_cols = []
    for c in info:
      name, typ = c[1], (c[2] or '').upper()
      if SKIP_COL.match(name):
        continue
      if (not typ) or 'CHAR' in typ or 'TEXT' in typ or 'CLOB' in typ:
        text_cols.append(name)
    if not text_cols:
      continue
    cols = pk + text_cols
    q = ','.join(f'"{c}"' for c in cols)
    try:
      rows = con.execute(f'SELECT {q} FROM "{table}"').fetchall()
    except Exception:
      continue
    for row in rows:
      data = dict(zip(cols, row))
      sets = []
      vals = []
      for col in text_cols:
        before = data[col]
        if not isinstance(before, str):
          continue
        after = translate(before, pairs)
        if after != before:
          sets.append(f'"{col}"=?')
          vals.append(after)
          changed += 1
          if len(samples) < 40:
            samples.append({'table': table, 'col': col, 'before': before[:120], 'after': after[:120]})
      if not sets:
        continue
      where = ' AND '.join(f'"{k}"=?' for k in pk)
      con.execute(
        f'UPDATE "{table}" SET {", ".join(sets)} WHERE {where}',
        vals + [data[k] for k in pk],
      )
  con.commit()
  report = root / 'demo-data' / 'backups' / f'english-demo-db-{int(time.time())}.json'
  report.parent.mkdir(parents=True, exist_ok=True)
  report.write_text(json.dumps({'changed': changed, 'pairs': len(pairs), 'samples': samples}, indent=2))
  print(json.dumps({'ok': True, 'changed': changed, 'pairs': len(pairs), 'report': str(report)}, indent=2))
  con.close()

if __name__ == '__main__':
  main()
