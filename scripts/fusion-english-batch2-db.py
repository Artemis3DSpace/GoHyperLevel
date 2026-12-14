#!/usr/bin/env python3
"""
Artemis Fusion: reproducible UK English localisation repair for Batch 2 fictional demo rows
in the existing SQLite database (google_reviews, helpdesk_settings, helpdesk_views,
ticket_pipelines, tickets, ticket_events, hr_employees, hr_absences, office_files,
pm_time_entries, review_connections, review_items, review_requests, teamchat_channels,
teamchat_messages + teamchat_fts, and undo_entries labels/changes).

Does not reset or reseed the database, and leaves trigger-protected rows untouched.
"""
import json
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = ROOT / "demo-data" / "pghl.db"

GOOGLE_TEXT = {
    "Endlich eine Agency, the erklärt statt Fachchinesisch zu reden. Clear Recommendation!":
        "Finally an agency that explains things instead of speaking jargon. Clear recommendation!",
    "Gute Work beim Relaunch, the Abstimmung hätte manchmal faster gehen können.":
        "Good work on the relaunch, though coordination could sometimes have been faster.",
    "Google-Ads-Betreuung top: more Enquiries bei gleichem Budget.":
        "Great Google Ads management: more enquiries with the same budget.",
    "Sehr kreatives Team, unser neues Logo kommt bei allen super an.":
        "Very creative team – our new logo went down really well with everyone.",
    "To sechs Terminen sind meine Rückenschmerzen deutlich besser. Very einfühlsames Team!":
        "After six sessions my back pain is noticeably better. Very empathetic team!",
    "Online-Appointment into zwei Minutes gebucht, pünktlich drangekommen. So muss das sein.":
        "Online appointment booked in two minutes and seen on time. That is how it should be.",
    "Kompetente Behandlung, nur Parkplätze sind into der Gegend knapp.":
        "Competent treatment, though parking is tight in this area.",
    "Der Rückenkurs in the Wednesday is super – macht sogar Spaß.":
        "The Wednesday back class is great – it is actually fun too.",
    "Behandlung gut, aber ich musste 20 Minutes warten.":
        "Good treatment, though I had to wait 20 minutes.",
    "Very saubere Praxis and tolle Beratung zu Practiceen for zu Hause.":
        "Very clean practice and great advice on exercises to do at home.",
    "PV-Anlage in zwei Tagen montiert, alles sauber hinterlassen. Sign-in beim Netzbetreiber lief reibungslos.":
        "Solar installation mounted in two days, everything left spotless. Grid operator registration went smoothly.",
    "Notdienst am Sunday kam innerhalb einer Stunde. Fairer Price.":
        "Emergency callout on Sunday arrived within an hour. Fair price.",
    "Gute Arbeit, das Proposal hat allerdings eine Week gedauert.":
        "Good work, although the quote took a week.",
    "Wallbox installiert, everything erklärt, sehr friendly.":
        "Wallbox installed, everything explained clearly, very friendly.",
    "Zuverlässiger Partner for unsere Wohnanlagen – since Jahren.":
        "Reliable partner for our residential properties – for years.",
    "Das 1:1-Coaching hat mein Training komplett verchanges – endlich ein Plan, der zu meinem Schichtdienst passt.":
        "1:1 coaching completely transformed my training – finally a plan that fits my shift schedule.",
    "Gute Videos, ich hätte mir still more Rezepte gewünscht.":
        "Good videos, though I would have liked even more recipes.",
    "Great motivierend and trotzdem realistisch.":
        "Very motivating and still realistic.",
    "Taktwerk hat unsere Schichtplanung von Excel befreit. Der Support antwortet blitzschnell.":
        "Taktwerk freed our shift scheduling from Excel. Support replies in a flash.",
    "Sehr einfache Bedienung, die Lohn-Schnittstelle missing uns still.":
        "Very easy to use, though we are still missing the payroll integration.",
    "The Tauschbörse spart unserer Leitung any Week Hours.":
        "The shift swap board saves our management hours every week.",
    "Onboarding in einem Nachmittag, the Teon war immediately dabei.":
        "Onboarding in one afternoon – the team picked it up straight away.",
    "Der beste Espresso into Kiel! And der Barista-Course war richtig gut.":
        "The best espresso in Kiel! And the barista course was really good.",
    "Frisch geröstet, fast geliefert, super friendly.":
        "Freshly roasted, delivered fast, super friendly.",
    "Toller Kaffee, the Versandkosten könnten cheaper sein.":
        "Great coffee, though shipping costs could be cheaper.",
    "Gemütlicher Load too Blick aufs Wasser, tolle Beratung.":
        "Cosy shop with a waterfront view and great advice.",
    "Our Firmengeschenke kamen super on – everything pünktlich.":
        "Our corporate gifts went down brilliantly – everything arrived on time.",
    "Fördeblick Filterkaffee is mein neuer Liebling.":
        "Fördeblick filter coffee is my new favourite.",
}

GOOGLE_REPLY = {
    "Thank you for das tolle Feedback – es hat Spaß gemacht, too euch zu arbeiten!":
        "Thank you for the great feedback – it was a pleasure working with you!",
    "Thank you! Genau so wollen wir arbeiten.":
        "Thank you! That is exactly how we want to work.",
    "Thank you for the ehrliche Rückmeldung – wir haben unsere Abstimmungswege inbetween verkürzt.":
        "Thank you for the honest feedback – we have since streamlined our coordination.",
    "Das freut uns riesig – thanks!":
        "We are thrilled to hear that – thank you!",
    "Das freut uns sehr – bleiben Sie in Bewegung! Ihr Team der Praxis Sonnenweg":
        "We are so glad to hear that – keep moving! Your Praxis Sonnenweg team",
    "Thank you! Genau dafür haben wir the Online booking eingeführt.":
        "Thank you! That is exactly why we introduced online booking.",
    "Thank you for the Note! Tip: In Parkhaus in the Markt parken Sie too unserem Stempel zwei Hours free.":
        "Thank you for the note! Tip: With our stamp, you get two hours of free parking at the Markt multi-storey car park.",
    "Das tut uns leid – an dem Tag ist eine Kollegin krank ausgefallen. Wir arbeiten daran, dass das die Ausnahme bleibt.":
        "We are sorry about that – a colleague called in sick that day. We are working to make sure that remains an exception.",
    "Thank you for the netten Worte!":
        "Thank you for the kind words!",
    "Thank you! We wünschen viele Sonnenstunden.":
        "Thank you! We wish you many sunny hours ahead.",
    "Thank you – dafür sind wir da!":
        "Thank you – that is what we are here for!",
    "Thank you for the Rückmeldung – into der Hochsaison wird es manchmal knapp, wir arbeiten daran.":
        "Thank you for the feedback – things get tight during peak season, and we are working on it.",
    "Thank you for das Vertrauen!":
        "Thank you for your trust!",
    "Wie schön! Thank you, dass du dabei bist 💪":
        "How lovely! Thank you for being part of it 💪",
    "Thank you dir – so soll es sein!":
        "Thank you – that is how it should be!",
    "Thank you! In neuen Ernährungskurs gibt es now 20 more Rezepte.":
        "Thank you! The new nutrition course now has 20 more recipes.",
    "Thank you! Das hören wir gern.":
        "Thank you! We love to hear that.",
    "Thank you for das Feedback – the Schnittstelle kommt in first Quarter.":
        "Thank you for the feedback – the integration is arriving in the first quarter.",
    "Thank you, das freut uns sehr!":
        "Thank you, that makes us very happy!",
    "Moin and thanks! Bis zum nächsten Course ☕":
        "Hello and thank you! See you at the next course ☕",
    "Thank you you – schön, dass es geschmeckt hat!":
        "Thank you – glad you enjoyed it!",
    "Thank you! Ab 40 € liefern wir versandkostenfrei – vielleicht hilft das.":
        "Thank you! Orders over €40 qualify for free delivery – hopefully that helps.",
    "Das freut us – thanks for the Order!":
        "We are delighted – thank you for your order!",
}

HELPDESK_VIEWS = {
    "7Wi5Pmz9BYk6dOwX": "Bugs & wishes",
    "GEgVhAZvPN8gDAAy": "Automatically captured errors",
    "xs9DYf8GjgggcsRN": "Automatically captured errors",
}

STAGE_NAMES = {
    "Ausgeliefert": "Shipped",
    "Duplikat": "Duplicate",
    "Neu": "New",
    "In Bearbeitung": "In progress",
    "Wartet auf Kunde": "Waiting on customer",
    "Gelöst": "Resolved",
    "Geschlossen": "Closed",
    "Bestätigt": "Confirmed",
    "In Arbeit": "In progress",
    "Abgelehnt": "Rejected",
}

TICKET_CATEGORIES = {
    "Technik": "Technical",
    "Invoice & Plan": "Billing & plan",
    "Switch over": "Migration",
    "Abrechnung": "Billing",
    "Termine": "Appointments",
    "Zugang": "Access",
    "Vertrieb": "Sales",
    "Versand": "Shipping",
    "Vertrag": "Contract",
    "Allgemein": "General",
    "Dokumente": "Documents",
    "Bedienung": "Usability",
    "Einrichtung": "Setup",
    "Schnittstellen": "Integrations",
    "Datenschutz": "Privacy",
    "Fehler": "Bugs",
    "Frage": "Question",
    "Reklamation": "Complaint",
    "Verbesserungswunsch": "Feature request",
    "Invoice": "Billing",
    "Error": "Bugs",
}

TICKET_SOURCES = {
    "manuell": "manual",
    "E-Mail": "Email",
    "Telefon": "Phone",
    "Formular": "Form",
}

TICKET_SUBJECTS = {
    "Invoice doppelt erhalten": "Received duplicate invoice",
    "Question zur Kündigungsfris": "Question about notice period",
    "Website lädt langsam": "Website loading slowly",
    "Question zur Invoice": "Question about invoice",
    "Move appointment": "Reschedule appointment",
    "Access zum Kundenbereich": "Access to customer portal",
    "Proposal anpassen": "Update quote",
    "Lieferung still not angekommen": "Delivery has still not arrived",
    "Kündigungsfris": "Notice period",
    "Please um Return call": "Request for a callback",
    "Wie funktioniert der Export?": "How does export work?",
    "Lob and eine Question": "Compliment and a question",
    "Schichtplan lässt sich not verpubliclyen": "Shift schedule cannot be published",
    "Tauschbörse zeigt no Quotes": "Shift swap board shows no offers",
    "Export for the Lohnabrechnung": "Export for payroll",
    "Neuer Standort create": "Create new location",
    "Invoice zum Tarifwechsel": "Invoice for plan change",
    "Calendar-Abo updated not": "Calendar subscription not updating",
    "Member-Import per CSV": "Member import via CSV",
    "Privacy: Auftragsverarbeitung": "Privacy: Data Processing Agreement",
    "Trial verlängern": "Extend trial period",
    "Feature request: Schichtgruppen": "Feature request: shift groups",
    "[Browser] App-Home failed (not gestartet after 0 s): ReferenceError: Cannot access \"…\" before initialization":
        "[Browser] App startup failed (did not start after 10 s): ReferenceError: Cannot access 'n' before initialisation",
    "[Browser] TypeError: Failed to fetch dynamically imported module: http://localhost:0/assets/nav-palette-CXz0piV0.js":
        "[Browser] TypeError: Failed to fetch dynamically imported module: nav-palette bundle",
}

TICKET_BODIES = {
    "Ich habe die Invoice vom letzten Month zweimal bekommen.":
        "I received last month's invoice twice.",
    "Wie lange running mein Vertrag still?":
        "How long does my contract still run?",
    "Die Home braucht seit gestern sehr lange.":
        "The homepage has been taking a very long time to load since yesterday.",
    "Ich muss meinen Appointment leider verschieben. Welche Zeiten haben Sie into der nächsten Week frei?":
        "Unfortunately I need to reschedule my appointment. Which times do you have free next week?",
    "Ich komme not more in meinen Customersbereich. Ein neues Password kam not an.":
        "I can no longer log in to my customer area. A new password did not arrive.",
    "Könnten Sie das Proposal um einen zweiten Standort erweitern? Please too neuem Gesamtpreis.":
        "Could you expand the quote to include a second location? Please include the new total price.",
    "Mine Order sollte laut Mail gestern kommen. Gibt es eine Tracking number?":
        "According to the email, my order was due yesterday. Is there a tracking number?",
    "Mine Order sollte laut Mayl gestern kommen. Gibt es eine Tracking number?":
        "According to the email, my order was due yesterday. Is there a tracking number?",
    "Wie lange running mein Vertrag still and bis wann muss ich kündigen?":
        "How long does my contract still have to run and by when do I need to give notice?",
    "Ich hätte gern einen Return call zu meiner Anfrage – in the besten mornings.":
        "I would like a callback regarding my enquiry – preferably in the mornings.",
    "Into the Email war der Anhang not dabei. Können Sie ihn stillmal schicken?":
        "The attachment was missing from the email. Could you send it again?",
    "Ich möchte meine Daten als Table download. Wo finde ich das?":
        "I would like to download my data as a spreadsheet. Where can I find that?",
    "Thank you for the tolle Betreuung! Eine Question hätte ich still zur Maintenance.":
        "Thank you for the great support! I still have one question about maintenance.",
    "Beim Publish kommt eine Warning wegen der Ruhezeiten. Wie finde ich die betroffene Schicht?":
        "When publishing, a warning appears about rest periods. How do I find the affected shift?",
    "Mein Team sieht no offenen Schichten into der Tauschbörse. Haben wir etwas falsch eingestellt?":
        "My team cannot see any open shifts in the swap board. Have we configured something incorrectly?",
    "Kann ich the Hours pro Person in CSV-Format exportieren, too Zuschlägen?":
        "Can I export hours per person in CSV format, including allowances?",
    "We eropen eine zweite Filiale. Wie lege ich the Standort on and weise Mitarbeitende zu?":
        "We are opening a second branch. How do I create the location and assign staff?",
    "Wir wechseln von Team auf Business. When wird die Differenz computed?":
        "We are upgrading from Team to Business. When is the difference calculated?",
    "Mein Phone-Calendar zeigt new Schichten erst after Hours. Ist das normal?":
        "My phone calendar only shows new shifts after several hours. Is that normal?",
    "Der Import bricht bei Umlauten ab. Welche Kodierung erwartet ihr?":
        "The import fails on umlauts. Which character encoding do you expect?",
    "We need the AVV for unseren Privacybeauftragten. Wo bekomme ich ihn?":
        "We need the DPA for our data protection officer. Where can I obtain it?",
    "We sind still not ganz durch too dem Test. Is eine Extension um eine Week möglme?":
        "We have still not finished testing. Is a one-week extension possible?",
    "We würden gern Schichten for Gruppen planen (z. B. Küche, Service). Is das scheduled?":
        "We would like to schedule shifts by group (e.g. kitchen, front of house). Is that planned?",
    "So, done: Everything ist umgesetzt. Melde dich gern, falls still etwas hakt.":
        "All done: everything has been implemented. Feel free to get back in touch if anything still needs attention.",
}

CSAT_COMMENTS = {
    "Sehr kompetent, gern wieder.": "Very competent, gladly again.",
    "Everything geklärt, thanks.": "Everything resolved, thank you.",
    "Gut resolved, the Answer hätte etwas faster kommen können.":
        "Well resolved, though the reply could have been a little faster.",
    "Fast and friendly geholfen, thanks!": "Fast and friendly help, thank you!",
    "Es hat etwas gedauert, aber am End hat es geklappt.":
        "It took a little while, but in the end everything worked out.",
}

EVENT_STATUS_BODY = {
    "Neu → In progress": "New → In progress",
    "Lösung: SLA läuft bald ab": "Resolution: SLA about to expire",
    "Lösung: SLA überschritten": "Resolution: SLA breached",
    "Erste Antwort: SLA überschritten": "First response: SLA breached",
}

HR_POSITION = {
    "Geschäftsführer": "Managing Director",
    "Webdesignerin": "Web Designer",
    "Entwickler": "Developer",
    "Praxisinhaberin": "Practice Owner",
    "Physiotherapeutin": "Physiotherapist",
    "Physiotherapeut": "Physiotherapist",
    "Empfang": "Reception",
    "Masseur": "Massage Therapist",
    "Elektrotechnikermeister": "Master Electrical Technician",
    "Elektroniker": "Electrical Technician",
    "Auszubildender": "Apprentice",
    "Büro": "Office Administration",
    "Coach & Greenderin": "Coach & Founder",
    "Community-Manager": "Community Manager",
    "Vertrieb": "Sales",
    "Röster & Inhaber": "Roaster & Owner",
    "Versand": "Shipping & Fulfilment",
}

HR_DEPT = {
    "Leitung": "Management",
    "Entwicklung": "Engineering",
    "Therapie": "Therapy",
    "Verwaltung": "Administration",
    "Montage": "Installation",
    "Vertrieb": "Sales",
}

ABSENCE_NOTES = {
    "Viel Erholung!": "Have a restful break!",
    "automatic confirmed": "automatically confirmed",
}

OFFICE_FILES = {
    "LakaQKZn2Xn6bcK8": "Quote Website Relaunch Bakery Morgenrot.docx",
    "fecoZ2I6CX6HkGLV": "Campaign Budget Q4.xlsx",
    "S1Ibr4eFlT0w60pN": "Minutes Weekly Sync Hotel Am Canal.docx",
    "yOEQEzUdpnZlylCU": "Practice Hygiene Plan.docx",
    "iijBOsEEXWkJtUUr": "Therapist Workload November.xlsx",
    "XSJsunI4k1iKAcai": "Inspection Report Template.docx",
    "qLe6K3gpC9GcMxhQ": "Materials List New Build Linden Street.xlsx",
    "kIxAMzHkbZSBIfDO": "Content Plan January.docx",
    "MqYbrS90EwguCUfg": "Revenue Forecast Challenge.xlsx",
    "bt5cy51ATpbgimaC": "Investor Update KPIs.xlsx",
    "Fw4f8lOaqafB8knO": "Roasting Schedule December.xlsx",
    "jmZ0Xsm2lE1KD7de": "Filter Coffee Recipe Card.docx",
}

TIME_TASKS = {
    "Konzept-Approval durch den Customers": "Client concept approval",
    "Quotes for Devices einholen": "Obtain quotes for equipment",
    "Kassen-Zertifizierung Rückenkurs beantragen": "Apply for health insurer certification (back course)",
    "Raum streichen and Boden verlegen": "Paint room and lay flooring",
    "Baustelle einrichten": "Set up site",
    "Leerrohre and Dosen setzen": "Install conduits and back boxes",
    "Zählerschrank montieren": "Mount meter cabinet",
    "Konzept and Flow der 30 days": "Concept and flow of the 30-day programme",
    "Videos drehen (12 Workouts)": "Film videos (12 workouts)",
    "Vertrag and Auftragsbestätigung ablegen": "File contract and order confirmation",
    "Briefing-Fragebogen an den Customers send": "Send briefing questionnaire to client",
    "Zugangsdaten and Approvals einsammeln": "Collect credentials and approvals",
    "Sorten for the Adventskalender festlegen": "Select varieties for advent calendar",
    "Verpackung and Etiketten bestellen": "Order packaging and labels",
    "Photos for the Shop": "Photos for the shop",
}

REVIEW_CONN_NAMES = {
    "Branchenportal": "Business directory",
    "Arztportal": "Medical directory",
    "Handwerkerportal": "Trades portal",
    "Software-Vergleichsportal": "Software comparison portal",
}

REVIEW_ITEM_TEXT = {
    "Schnelle Answer, faire Pricing.": "Quick response, fair pricing.",
    "Appointment hat gepasst, alles sauber done.": "Appointment ran on time, everything completed cleanly.",
    "Gute Beratung, nur die Wartezeit war etwas lang.": "Good advice, only the waiting time was a bit long.",
    "Top! Gerne wieder.": "Great! Gladly again.",
    "Hat alles bestens geklappt.": "Everything went smoothly.",
}

REVIEW_REQUEST_COMMENTS = {
    "Fast, reliable, tolle Beratung.": "Fast, reliable, great advice.",
    "Hat mir super geholfen.": "Helped me hugely.",
    "Everything bestens, gerne wieder.": "Everything went smoothly, gladly again.",
    "Etwas Wartezeit, sonst top.": "Slightly longer wait, otherwise top.",
    "Klare Empfehlung!": "Clear recommendation!",
    "Immer wieder gern – das ganze Team ist klasse.": "Always happy to return – the whole team is wonderful.",
    "Fair, ehrlich and pünktlich.": "Fair, honest and punctual.",
}

CHANNEL_NAMES = {
    "allgemein": "general",
    "vertrieb": "sales",
}

CHANNEL_TOPICS = {
    "Everything fürs ganze Team": "Everything for the whole team",
    "Enquiries, Quotes, Abschlüsse": "Enquiries, quotes, closed deals",
    "Ask von Kundinnen and Customers": "Questions from customers",
}

TEAMCHAT_MESSAGES = {
    "Good morning zusammen! ☕": "Good morning everyone! ☕",
    "Today Nachmittag ist Teamrunde um 15 Uhr.": "Team catch-up this afternoon at 3:00 pm.",
    "Neue Rating eingegangen – 5 Sterne 🎉": "New review received – 5 stars 🎉",
    "Please denkt an die Time tracking before Wochenende.": "Please remember to submit your time tracking before the weekend.",
    "Proposal for the neuen Prospects is raus – Follow-up in the Thursday.": "Quote for the new prospect has been sent – follow-up on Thursday.",
    "Zwei Appointments for morgen sind confirmed.": "Two appointments for tomorrow are confirmed.",
    "Das große Project is won! 🚀": "The major project is won! 🚀",
    "Wer kann nächste Week the Ago-Ort-Appointment use it?": "Who can cover next week's on-site appointment?",
    "Ticket vom Vormittag is resolved, Customer hat sich bedankt.": "This morning's ticket has been resolved; the customer sent their thanks.",
    "We bekommen öfter the Question zur Invoice – ich schreibe einen Help articles.": "We keep getting the same question about invoices – I will write a help article.",
    "Template for the Default-Answer liegt in Wiki.": "The template for the standard reply is in the Wiki.",
}


def translate_reply_body(body: str) -> str:
    m = re.match(
        r"^Hello ([^,\n]+),\n\nthanks for your message! Ich habe mir das angesehen and kümmere mich darum – du bekommst gleich eine Rückmeldung\.\n\nKind regards\n(.+)$",
        body,
    )
    if m:
        return (
            f"Hello {m.group(1)},\n\nThank you for your message! I have looked into this and am taking care of it – you will hear back shortly.\n\nKind regards\n{m.group(2)}"
        )
    if body.startswith("Error in the browser – automatic logged.") or body.startswith("Fehler im Browser – automatisch erfasst."):
        b = body
        b = b.replace("Error in the browser – automatic logged.", "Error in browser – automatically logged.")
        b = b.replace("Fehler im Browser – automatisch erfasst.", "Error in browser – automatically logged.")
        b = b.replace("Notice: ", "Message: ").replace("Meldung: ", "Message: ")
        b = b.replace("(not gestartet after 10 s)", "(did not start after 10 s)")
        b = b.replace("Stelle: ", "Location: ")
        b = b.replace("Geladene /assets/-Files:", "Loaded /assets/ files:")
        return b
    return TICKET_BODIES.get(body, body)


def main() -> None:
    db_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_DB
    if not db_path.exists():
        print(f"Database not found: {db_path}", file=sys.stderr)
        sys.exit(1)

    con = sqlite3.connect(str(db_path))
    cur = con.cursor()
    changed: dict[str, int] = {}

    def bump(key: str, n: int = 1) -> None:
        if n:
            changed[key] = changed.get(key, 0) + n

    # 1. google_reviews
    for old, new in GOOGLE_TEXT.items():
        cur.execute("UPDATE google_reviews SET text = ? WHERE text = ?", (new, old))
        bump("google_reviews.text", cur.rowcount)
    for old, new in GOOGLE_REPLY.items():
        cur.execute("UPDATE google_reviews SET reply_text = ? WHERE reply_text = ?", (new, old))
        bump("google_reviews.reply_text", cur.rowcount)

    # 2. helpdesk_settings
    for loc_id, raw in cur.execute("SELECT location_id, data FROM helpdesk_settings").fetchall():
        data = json.loads(raw)
        dirty = False
        if "categories" in data and isinstance(data["categories"], list):
            new_cats = []
            seen = set()
            for c in data["categories"]:
                mapped = TICKET_CATEGORIES.get(c, c)
                if mapped not in seen:
                    new_cats.append(mapped)
                    seen.add(mapped)
            if new_cats != data["categories"]:
                data["categories"] = new_cats
                dirty = True
        ar = data.get("auto_reply")
        if isinstance(ar, dict) and isinstance(ar.get("body"), str):
            b = ar["body"]
            if "danke for deine Message" in b and "Ticket at us" in b:
                ar["body"] = (
                    "Hello {{contact.first_name|}},\n\nthank you for your message – we have received it as a ticket. On working days we usually reply within 8 business hours, faster for urgent issues.\n\nMany answers can also be found in the Help Centre (Cloud vs self-hosting, pricing, migration, privacy).\n\nKind regards\n{{location.name}}"
                )
                dirty = True
            elif "danke for deine Message. We haben" in b:
                ar["body"] = (
                    "Hello {{contact.first_name|}},\n\nthank you for your message. We have logged your request as ticket #{{ticket.number}} and will get back to you as soon as possible.\n\nKind regards\n{{location.name}}"
                )
                dirty = True
        hc = data.get("help_center")
        if isinstance(hc, dict):
            if hc.get("title") == "Help-Center":
                hc["title"] = "Help Centre"
                dirty = True
            if isinstance(hc.get("intro"), str):
                if hc["intro"].startswith("Wie können wir help? Replying"):
                    hc["intro"] = "How can we help? Answers on Cloud, self-hosting, pricing, migration and privacy."
                    dirty = True
                elif hc["intro"] == "Wie können wir help?":
                    hc["intro"] = "How can we help?"
                    dirty = True
        if dirty:
            cur.execute("UPDATE helpdesk_settings SET data = ? WHERE location_id = ?", (json.dumps(data, ensure_ascii=False), loc_id))
            bump("helpdesk_settings", cur.rowcount)

    # 3. helpdesk_views
    for vid, name in HELPDESK_VIEWS.items():
        cur.execute("UPDATE helpdesk_views SET name = ? WHERE id = ? AND name != ?", (name, vid, name))
        bump("helpdesk_views", cur.rowcount)

    # 4. ticket_pipelines
    for pid, raw in cur.execute("SELECT id, stages FROM ticket_pipelines").fetchall():
        stages = json.loads(raw)
        dirty = False
        for s in stages:
            if s.get("name") in STAGE_NAMES and s["name"] != STAGE_NAMES[s["name"]]:
                s["name"] = STAGE_NAMES[s["name"]]
                dirty = True
        if dirty:
            cur.execute("UPDATE ticket_pipelines SET stages = ? WHERE id = ?", (json.dumps(stages, ensure_ascii=False), pid))
            bump("ticket_pipelines", cur.rowcount)

    # 5. tickets
    for row in cur.execute("SELECT id, subject, description, category, source, csat_comment FROM tickets").fetchall():
        tid, subj, desc, cat, src, csat = row
        new_subj = TICKET_SUBJECTS.get(subj, subj)
        new_desc = translate_reply_body(desc) if desc else desc
        new_cat = TICKET_CATEGORIES.get(cat, cat)
        new_src = TICKET_SOURCES.get(src, src)
        new_csat = CSAT_COMMENTS.get(csat, csat)
        if (new_subj, new_desc, new_cat, new_src, new_csat) != (subj, desc, cat, src, csat):
            cur.execute(
                "UPDATE tickets SET subject = ?, description = ?, category = ?, source = ?, csat_comment = ? WHERE id = ?",
                (new_subj, new_desc, new_cat, new_src, new_csat, tid),
            )
            bump("tickets", cur.rowcount)

    # 6. ticket_events
    for eid, body in cur.execute("SELECT id, body FROM ticket_events WHERE body != ''").fetchall():
        new_body = EVENT_STATUS_BODY.get(body, translate_reply_body(body))
        if new_body != body:
            cur.execute("UPDATE ticket_events SET body = ? WHERE id = ?", (new_body, eid))
            bump("ticket_events", cur.rowcount)

    # 7. hr_employees
    for old, new in HR_POSITION.items():
        cur.execute("UPDATE hr_employees SET position = ? WHERE position = ?", (new, old))
        bump("hr_employees.position", cur.rowcount)
    for old, new in HR_DEPT.items():
        cur.execute("UPDATE hr_employees SET department = ? WHERE department = ?", (new, old))
        bump("hr_employees.department", cur.rowcount)

    # 8. hr_absences
    for old, new in ABSENCE_NOTES.items():
        cur.execute("UPDATE hr_absences SET decision_note = ? WHERE decision_note = ?", (new, old))
        bump("hr_absences", cur.rowcount)

    # 9. office_files
    for fid, new_name in OFFICE_FILES.items():
        cur.execute("UPDATE office_files SET name = ? WHERE id = ? AND name != ?", (new_name, fid, new_name))
        bump("office_files", cur.rowcount)

    # 10. pm_time_entries
    for row in cur.execute("SELECT id, task_title, note FROM pm_time_entries").fetchall():
        tid, tt, note = row
        new_tt = TIME_TASKS.get(tt, tt)
        new_note = note
        if note.startswith("Work on “") and note.endswith("“"):
            inner = note[9:-1]
            new_inner = TIME_TASKS.get(inner, inner)
            new_note = f'Work on "{new_inner}"'
        elif new_tt != tt and inner_eq(note, tt):
            new_note = f'Work on "{new_tt}"'
        if (new_tt, new_note) != (tt, note):
            cur.execute("UPDATE pm_time_entries SET task_title = ?, note = ? WHERE id = ?", (new_tt, new_note, tid))
            bump("pm_time_entries", cur.rowcount)

    # 11. review_connections
    for cid, name, raw_cfg in cur.execute("SELECT id, name, config FROM review_connections").fetchall():
        new_name = REVIEW_CONN_NAMES.get(name, name)
        cfg = json.loads(raw_cfg) if raw_cfg else {}
        new_lbl = REVIEW_CONN_NAMES.get(cfg.get("platform_label", ""), cfg.get("platform_label", ""))
        dirty = new_name != name or (new_lbl != cfg.get("platform_label", ""))
        if dirty:
            if "platform_label" in cfg:
                cfg["platform_label"] = new_lbl
            cur.execute(
                "UPDATE review_connections SET name = ?, config = ? WHERE id = ?",
                (new_name, json.dumps(cfg, ensure_ascii=False), cid),
            )
            bump("review_connections", cur.rowcount)

    # 12. review_items
    for old, new in REVIEW_ITEM_TEXT.items():
        cur.execute("UPDATE review_items SET text = ? WHERE text = ?", (new, old))
        bump("review_items", cur.rowcount)

    # 13. review_requests
    for old, new in REVIEW_REQUEST_COMMENTS.items():
        cur.execute("UPDATE review_requests SET comment = ? WHERE comment = ?", (new, old))
        bump("review_requests", cur.rowcount)

    # 14. teamchat_channels
    for old, new in CHANNEL_NAMES.items():
        cur.execute("UPDATE teamchat_channels SET name = ? WHERE name = ?", (new, old))
        bump("teamchat_channels.name", cur.rowcount)
    for old, new in CHANNEL_TOPICS.items():
        cur.execute("UPDATE teamchat_channels SET topic = ? WHERE topic = ?", (new, old))
        bump("teamchat_channels.topic", cur.rowcount)

    # 15. teamchat_messages + FTS index
    msg_updated = 0
    for old, new in TEAMCHAT_MESSAGES.items():
        cur.execute("UPDATE teamchat_messages SET body = ? WHERE body = ?", (new, old))
        msg_updated += cur.rowcount
    if msg_updated:
        bump("teamchat_messages", msg_updated)
        cur.execute("DELETE FROM teamchat_fts")
        cur.execute("INSERT INTO teamchat_fts(rowid, body) SELECT rowid, body FROM teamchat_messages WHERE deleted_at IS NULL")

    # 16. undo_entries (labels and field display labels inside historical audit changes JSON)
    undo_label_fixes = [
        (r"^(Appointment .+) als showed markiert$", r"\1 marked as showed"),
        (r"^(Appointment .+) als no-show markiert$", r"\1 marked as no-show"),
        (r"^(Deal .+) als won markiert$", r"\1 marked as won"),
        (r"^(Deal .+) als lost markiert$", r"\1 marked as lost"),
        (r"^Rechnungsentwurf „Entwurf-([^“]+)“ geändert$", r'Invoice draft "Draft-\1" updated'),
    ]
    undo_phrase_replacements = {
        "Customersliste aufräumen": "Clean up customer list",
        "Monatsbericht verschicken": "Send monthly report",
        "Kassen-Zertifizierung Rückenkurs beantragen": "Apply for health insurer certification (back course)",
        "Vertrag and Auftragsbestätigung ablegen": "File contract and order confirmation",
        "Briefing-Fragebogen an den Customers send": "Send briefing questionnaire to client",
        "Zugangsdaten and Approvals einsammeln": "Collect credentials and approvals",
        "Newsletter-Templates": "Newsletter templates",
        "Maintenance contract Kanzlei": "Maintenance contract Law Firm",
        "CRM-Einrichtung Atelier Vogel": "CRM setup Atelier Vogel",
        "Rückenschule for Pflegekräfte": "Back care programme for care staff",
        "Smart-Home-Nachrüstung Period property": "Smart home retrofit period property",
        "Beleuchtung Workshop LED": "Workshop LED lighting",
        "Sprechanlage Mehrfamilienhaus": "Apartment block intercom system",
        "People Training 10er-Card": "Personal training 10-session pass",
        "Prävention": "Prevention",
        "Stammkunde": "Regular customer",
        "Bakery Morgenrot": "Morgenrot Bakery",
        "Erstbefund (60 min)": "Initial assessment (60 min)",
        "Physiotherapie (45 min)": "Physiotherapy (45 min)",
        "Tag „status:kunde": 'Tag "status:customer',
    }
    change_label_map = {
        "Ort": "City",
        "Straße": "Street",
        "PLZ": "Postcode",
        "Land": "Country",
        "Branche": "Industry",
        "Größe": "Size",
        "Aktivitäten": "Activities",
    }
    change_val_map = {
        "Handwerk": "Trades",
        "Recht": "Legal",
        "Gastronomie": "Hospitality",
        "Garten- and Landschaftsbau": "Gardening & Landscaping",
        "Hotellerie": "Hotels",
    }
    for uid, label, raw_changes in cur.execute("SELECT id, label, changes FROM undo_entries").fetchall():
        new_label = label
        for pat, rep in undo_label_fixes:
            new_label = re.sub(pat, rep, new_label)
        for old, new in undo_phrase_replacements.items():
            if old in new_label:
                new_label = new_label.replace(old, new)
        new_label = new_label.replace("„", '"').replace("“", '"')
        new_changes = raw_changes
        if raw_changes and raw_changes != "[]":
            try:
                ch = json.loads(raw_changes)
                ch_dirty = False
                for c in ch:
                    if isinstance(c, dict):
                        if c.get("l") in change_label_map:
                            c["l"] = change_label_map[c["l"]]
                            ch_dirty = True
                        for vk in ("from", "to"):
                            if c.get(vk) in change_val_map:
                                c[vk] = change_val_map[c[vk]]
                                ch_dirty = True
                if ch_dirty:
                    new_changes = json.dumps(ch, ensure_ascii=False)
            except Exception:
                pass
        if (new_label, new_changes) != (label, raw_changes):
            cur.execute("UPDATE undo_entries SET label = ?, changes = ? WHERE id = ?", (new_label, new_changes, uid))
            bump("undo_entries", cur.rowcount)

    for pat, rep in [
        ("Branchenportal", "Business directory"),
        ("Arztportal", "Medical directory"),
        ("Software-Vergleichsportal", "Software review site"),
    ]:
        cur.execute("UPDATE review_connections SET label = ? WHERE label = ?", (rep, pat))
        bump("review_connections_label", cur.rowcount)

    cur.execute("UPDATE tickets SET priority = 'hoch' WHERE priority = 'high'")
    bump("tickets_priority_norm", cur.rowcount)

    con.commit()
    con.close()
    print(json.dumps({"db": str(db_path), "updated": changed}, indent=2))


def inner_eq(note: str, tt: str) -> bool:
    return note == f"Work on “{tt}“" or note == f'Work on "{tt}"'


if __name__ == "__main__":
    main()
