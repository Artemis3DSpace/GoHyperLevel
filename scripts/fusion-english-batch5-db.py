#!/usr/bin/env python3
"""
Reproducible Batch 5 localisation DB migration for GoHyperLevel SQLite (pghl.db).
Translates remaining German/Denglisch demo content across Batch 5 tables:
kb_categories, kb_articles, lead_score_history, lead_scores, object_types,
object_records, pm_automations, pm_notifications, tasks, webinars,
wiki_spaces, wiki_pages, and wiki_versions.
Idempotent: safe to re-run.
"""

import json
import os
import sqlite3
import sys

DB_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(__file__), "..", "demo-data", "pghl.db"
)


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    counts = {}

    # 1. kb_categories
    cur.execute(
        "UPDATE kb_categories SET name = 'Getting started', slug = 'getting-started', description = 'Answers to the most frequently asked questions.' WHERE description LIKE '%häufigsten%' OR slug = 'erste-schritte'"
    )
    counts["kb_categories"] = cur.rowcount

    # 2. kb_articles (titles, bodies, and English URL slugs)
    kb_slug_map = {
        "so-buchst-du-einen-termin": "how-to-book-an-appointment",
        "rechnung-herunterladen": "download-an-invoice",
        "termin-absagen-oder-verschieben": "cancel-or-reschedule-appointment",
        "cloud-oder-self-hosting-was-passt-zu-mir": "cloud-or-self-hosting-which-fits-me",
        "was-kostet-hyperlevel": "what-does-hyperlevel-cost",
        "umzug-von-highlevel": "migrating-from-highlevel",
        "dsgvo-auftragsverarbeitung-avv": "gdpr-data-processing-agreement-dpa",
    }
    for old_slug, new_slug in kb_slug_map.items():
        cur.execute("UPDATE kb_articles SET slug = ? WHERE slug = ?", (new_slug, old_slug))
    kb_title_map = {
        "So buchst du einen Appointment": (
            "How to book an appointment",
            "## Booking an appointment\n\n1. Open the booking page.\n2. Choose an available slot.\n3. Enter your name and email address.\n4. Confirm the booking.",
        ),
        "Cancel appointment or verschieben": (
            "Cancel or reschedule an appointment",
            "You will find a link to cancel or reschedule in your confirmation email.",
        ),
        "Invoice download": (
            "Download an invoice",
            "Open the invoice link in your email and click Download PDF.",
        ),
        "Cloud or Self-Hosting – was passt zu mir?": (
            "Cloud or self-hosting – which fits me?",
            None,
        ),
        "Was kostet HyperLevel?": ("What does HyperLevel cost?", None),
        "Switch over von HighLevel": ("Migrating from HighLevel", None),
        "DSGVO & Auftragsverarbeitung (AVV)": (
            "GDPR & data processing agreement (DPA)",
            None,
        ),
    }
    kb_cnt = 0
    for old_title, (new_title, new_body) in kb_title_map.items():
        if new_body is not None:
            cur.execute(
                "UPDATE kb_articles SET title = ?, body = ? WHERE title = ?",
                (new_title, new_body, old_title),
            )
        else:
            cur.execute(
                "UPDATE kb_articles SET title = ? WHERE title = ?",
                (new_title, old_title),
            )
        kb_cnt += cur.rowcount
    counts["kb_articles"] = kb_cnt

    # 3. lead_score_history
    cur.execute(
        "UPDATE lead_score_history SET reason = 'Nightly recalculation' WHERE reason = 'Nächtliche Neuberechnung'"
    )
    counts["lead_score_history"] = cur.rowcount

    # 4. lead_scores breakdown JSON
    ls_cnt = 0
    for r in cur.execute("SELECT rowid, breakdown FROM lead_scores WHERE breakdown LIKE '%Tag „VIP“%' OR breakdown LIKE '%Inaktivität%'").fetchall():
        b = r[1].replace('Tag „VIP“', 'Tag "VIP"').replace('Inaktivität (−10 % je 30 Tage)', 'Inactivity (−10% per 30 days)')
        if b != r[1]:
            cur.execute("UPDATE lead_scores SET breakdown = ? WHERE rowid = ?", (b, r[0]))
            ls_cnt += 1
    counts["lead_scores"] = ls_cnt

    # 5. object_types & object_records
    cur.execute(
        "UPDATE object_types SET singular = 'Project', plural = 'Projects', description = 'Agency client projects' WHERE key = 'p_projekte'"
    )
    counts["object_types"] = cur.rowcount

    cur.execute(
        "UPDATE object_records SET display = 'Bakery Morgenrot relaunch', properties = replace(properties, 'Relaunch Bäckerei Morgenrot', 'Bakery Morgenrot relaunch') WHERE display LIKE '%Bäckerei Morgenrot%'"
    )
    counts["object_records"] = cur.rowcount

    # 6. pm_automations
    cur.execute(
        """UPDATE pm_automations
           SET name = 'After kick-off: create log task',
               conditions = '{"title_contains":"Run kick-off"}',
               actions = replace(actions, 'Kick-off-Notes ins Project', 'Transfer kick-off notes into project')
           WHERE name LIKE '%Kick-off%'"""
    )
    counts["pm_automations"] = cur.rowcount

    # 7. pm_notifications
    pm_notif_replacements = [
        ("Überfällig: ", "Overdue: "),
        ("Heute fällig: ", "Due today: "),
        ("Today due: ", "Due today: "),
        ("Zählerschrank montieren", "Install meter cabinet"),
        ("Kick-off durchführen", "Run kick-off"),
        ("Konzept-Approval durch den Customers", "Concept approval by client"),
        ("weeks-Review (30 min) mit dem CEO-Cockpit", "Weekly review (30 min) with the CEO cockpit"),
        ("Relaunch Bäckerei Morgenrot", "Bakery Morgenrot relaunch"),
    ]
    pm_n_cnt = 0
    for old_s, new_s in pm_notif_replacements:
        cur.execute(
            "UPDATE pm_notifications SET title = replace(title, ?, ?), body = replace(body, ?, ?) WHERE title LIKE ? OR body LIKE ?",
            (old_s, new_s, old_s, new_s, f"%{old_s}%", f"%{old_s}%"),
        )
        pm_n_cnt += cur.rowcount
    # Also fix 'Was due DD.MM.YYYY' -> 'Was due YYYY-MM-DD' or keep clean
    cur.execute(
        "UPDATE pm_notifications SET body = replace(body, 'Was due ', 'Due on ') WHERE body LIKE 'Was due %'"
    )
    counts["pm_notifications"] = pm_n_cnt

    # 8. tasks
    cur.execute(
        """UPDATE tasks
           SET description = 'Review contacts tagged roadmap:wish and "Feature request" submissions, note the top 3, and send replies.'
           WHERE description LIKE '%roadmap:wish%' OR description LIKE '%roadmap:wunsch%'"""
    )
    counts["tasks"] = cur.rowcount

    # 9. webinars
    webinar_map = {
        "More Enquiries regarding Google": "More enquiries from Google",
        "Photovoltaik for Hausbesitzer": "Solar PV for homeowners",
        "Live-Demo: Schichtplanung without Excel": "Live demo: shift planning without Excel",
        "Online-Verkostung: Drei Röstungen in Vergleich": "Online tasting: three roasts compared",
    }
    web_cnt = 0
    for old_t, new_t in webinar_map.items():
        cur.execute("UPDATE webinars SET title = ? WHERE title = ?", (new_t, old_t))
        web_cnt += cur.rowcount
    webinar_slug_map = {
        "mehr-anfragen-uber-google": "more-enquiries-from-google",
        "ruckenschmerzen-im-buro-was-wirklich-hilft": "back-pain-at-the-desk-what-really-helps",
        "photovoltaik-fur-hausbesitzer": "solar-pv-for-homeowners",
        "masterclass-fit-trotz-schreibtischarbeit": "masterclass-fit-despite-desk-work",
        "live-demo-schichtplanung-ohne-excel": "live-demo-shift-planning-without-excel",
        "online-verkostung-drei-rostungen-im-vergleich": "online-tasting-three-roasts-compared",
    }
    for old_slug, new_slug in webinar_slug_map.items():
        cur.execute("UPDATE webinars SET slug = ? WHERE slug = ?", (new_slug, old_slug))
    cur.execute(
        "UPDATE webinars SET description = 'Sample demo webinar: 45 minutes with Q&A.' WHERE description LIKE '%Erfundenes Demo-Webinar%'"
    )
    web_cnt += cur.rowcount

    # Translate German/Denglisch defaults inside webinars.settings JSON
    for wid, raw_s in cur.execute("SELECT id, settings FROM webinars").fetchall():
        try:
            s = json.loads(raw_s or "{}")
        except Exception:
            continue
        changed = False
        reg = s.get("registration") or {}
        if "Kostenlos anmelden" in str(reg.get("button_text", "")):
            reg["button_text"] = "Register for free"
            changed = True
        if "einverstanden" in str(reg.get("consent_text", "")) or "revoked" in str(reg.get("consent_text", "")):
            reg["consent_text"] = "I agree that my details may be processed for webinar registration and that I will receive reminders by email. I can withdraw this consent at any time."
            changed = True
        if "zusätzlich per SMS" in str(reg.get("sms_consent_text", "")):
            reg["sms_consent_text"] = "I would also like to receive SMS reminders about the session."
            changed = True
        if "bist angemeldet" in str(reg.get("thanks_text", "")):
            reg["thanks_text"] = "Thank you, you are registered! Your confirmation with the link to the webinar room is on its way."
            changed = True
        room = s.get("room") or {}
        if room.get("label") == "Automatisiertes Webinar":
            room["label"] = "Automated webinar"
            changed = True
        if room.get("replay_label") == "Aufzeichnung":
            room["replay_label"] = "Replay"
            changed = True
        if "starting gleich" in str(room.get("waiting_text", "")) or "abgespielt" in str(room.get("waiting_text", "")):
            room["waiting_text"] = "The webinar will start shortly. This is an automated webinar: the video plays at the scheduled time for all registrants."
            changed = True
        if "Zuschauen" in str(room.get("ended_text", "")) or "change-sparked" in str(room.get("ended_text", "")):
            room["ended_text"] = "The webinar has ended. Thank you for watching!"
            changed = True
        offer = s.get("offer") or {}
        if offer.get("button_text") == "To Proposal":
            offer["button_text"] = "View offer"
            changed = True
        rem = s.get("reminders") or {}
        if "Anmeldung" in str(rem.get("confirmation_subject", "")) or "dein Platz" in str(rem.get("confirmation_subject", "")).lower():
            rem["confirmation_subject"] = "Your seat: {{webinar.title}}"
            changed = True
        if "Webinar-Raum" in str(rem.get("confirmation_body", "")) or "Kalenderdatei" in str(rem.get("confirmation_body", "")):
            rem["confirmation_body"] = "Hello {{contact.first_name}},\n\nYou are registered for “{{webinar.title}}” on {{session.start_text}}.\n\nJoin the webinar room here:\n{{join_url}}\n\nAdd to calendar: {{ics_url}}\nCancel registration: {{cancel_url}}\n\n{{location.name}}"
            changed = True
        for item in rem.get("items") or []:
            k = item.get("key")
            if k == "24h" and ("Morgen" in str(item.get("body", "")) or "Tomorrow:" in str(item.get("subject", ""))):
                item["subject"] = "Tomorrow: {{webinar.title}}"
                item["body"] = "Hello {{contact.first_name}},\n\nTomorrow the webinar “{{webinar.title}}” starts ({{session.start_text}}).\n\nJoin the webinar room here:\n{{join_url}}\n\n{{location.name}}"
                item["sms_text"] = "{{webinar.title}} starts tomorrow, {{session.start_text}}. Room: {{join_url}}"
                changed = True
            elif k == "1h" and ("Stunde" in str(item.get("subject", "")) or "Stunde" in str(item.get("body", ""))):
                item["subject"] = "In 1 hour: {{webinar.title}}"
                item["body"] = "Hello {{contact.first_name}},\n\nIn one hour the webinar “{{webinar.title}}” starts ({{session.start_text}}).\n\nJoin the webinar room here:\n{{join_url}}\n\n{{location.name}}"
                item["sms_text"] = "{{webinar.title}} starts in 1 hour. Room: {{join_url}}"
                changed = True
            elif k == "15m" and ("Minut" in str(item.get("subject", "")) or "Minut" in str(item.get("body", ""))):
                item["subject"] = "In 15 minutes: {{webinar.title}}"
                item["body"] = "Hello {{contact.first_name}},\n\nIn 15 minutes the webinar “{{webinar.title}}” starts.\n\nJoin the webinar room here:\n{{join_url}}\n\n{{location.name}}"
                item["sms_text"] = "{{webinar.title}} starts in 15 minutes. Room: {{join_url}}"
                changed = True
            elif k == "0m" and ("startet" in str(item.get("subject", "")).lower() or "jetzt" in str(item.get("body", "")).lower()):
                item["subject"] = "Starting now: {{webinar.title}}"
                item["body"] = "Hello {{contact.first_name}},\n\nThe webinar “{{webinar.title}}” is starting now.\n\nJoin the webinar room here:\n{{join_url}}\n\n{{location.name}}"
                item["sms_text"] = "{{webinar.title}} is starting now. Room: {{join_url}}"
                changed = True
        if changed:
            cur.execute("UPDATE webinars SET settings = ? WHERE id = ?", (json.dumps(s, ensure_ascii=False), wid))
            web_cnt += 1

    counts["webinars"] = web_cnt

    # 10. wiki_spaces, wiki_pages, wiki_versions
    cur.execute(
        "UPDATE wiki_spaces SET description = 'Team processes, checklists and knowledge' WHERE description LIKE '%Wissen des Teams%'"
    )
    counts["wiki_spaces"] = cur.rowcount

    wiki_page_map = {
        "Checklist Monatsabschluss": (
            "Month-end checklist",
            "## Month-end closing\n\n1. Reconcile bank transactions and open invoices.\n2. Check overdue payments and dunning.\n3. Export accounting documents and review KPIs.",
        ),
        "Erster Arbeitstag": (
            "First working day",
            "## Welcome to the team\n\n1. Set up your email, calendar and workspace access.\n2. Review the team handbook and key processes.\n3. Schedule a short check-in with your lead.",
        ),
        "Privacy im Alltag": (
            "Data protection in daily work",
            "## Everyday data protection\n\n- Only store customer data needed for the task.\n- Lock your screen when stepping away.\n- Use encrypted channels for sensitive documents.",
        ),
        "So gehen wir mit enquiryn um": (
            "How we handle enquiries",
            "## Response times\n\nEvery enquiry receives a reply within one working day. Urgent cases (outages) are escalated by phone immediately.",
        ),
        "Welcome im Team-Handbook": (
            "Welcome to the team handbook",
            "## Team handbook\n\nHere you will find our core workflows, checklists, and shared standards.",
        ),
    }
    wp_cnt = 0
    for old_t, (new_t, new_md) in wiki_page_map.items():
        plain = new_md.replace("## ", "").replace("- ", "")
        cur.execute(
            "UPDATE wiki_pages SET title = ?, body = ?, text = ? WHERE title = ? OR title = ?",
            (new_t, new_md, plain, old_t, new_t),
        )
        wp_cnt += cur.rowcount
        cur.execute(
            "UPDATE wiki_versions SET title = ?, body = ? WHERE title = ? OR title = 'So gehen wir mit Enquiries um' OR title = 'Preisliste and Quotes'",
            (new_t, new_md, old_t),
        )
    # Clean any remaining German/Denglisch in wiki_pages.text and wiki_versions
    cur.execute(
        "UPDATE wiki_pages SET body = ?, text = ? WHERE title = 'Price list and quotes'",
        (
            "## Principles\n\n- Quotes are valid for 30 days.\n- Discounts over 10% require prior approval.\n- Every invoice states the standard payment terms.",
            "Principles\n\nQuotes are valid for 30 days.\nDiscounts over 10% require prior approval.\nEvery invoice states the standard payment terms.",
        ),
    )
    # Clean any remaining German/Denglisch in wiki_versions
    cur.execute(
        "UPDATE wiki_versions SET title = 'How we handle enquiries', body = ? WHERE title = 'So gehen wir mit Enquiries um'",
        (wiki_page_map["So gehen wir mit enquiryn um"][1],),
    )
    cur.execute(
        "UPDATE wiki_versions SET title = 'Price list and quotes', body = ? WHERE title = 'Preisliste and Quotes'",
        ("## Principles\n\n- Quotes are valid for 30 days.\n- Discounts over 10% require prior approval.\n- Every invoice states the standard payment terms.",),
    )

    # Translate template-created wiki pages (Meeting notes, Process/SOP, Briefing)
    meeting_body = (
        "| | |\n|---|---|\n| **Date** | 16.12.2026 |\n| **Attendees** | |\n| **Minutes** | Alex Demo |\n\n"
        "## Agenda\n1. Point one\n2. Point two\n\n## Notes\n-\n\n"
        "## Decisions\n> [!TIP] Decided\n> What was decided – and by whom?\n\n"
        "## Tasks\n- [ ] Task – owner – due date\n- [ ] Task – owner – due date\n\n## Next meeting\n"
    )
    meeting_text = "Date 16.12.2026\nAttendees\nMinutes Alex Demo\n\nAgenda\nPoint one\nPoint two\n\nNotes\n\nDecisions\nDecided\nWhat was decided – and by whom?\n\nTasks\nTask – owner – due date\nTask – owner – due date\n\nNext meeting"
    cur.execute(
        "UPDATE wiki_pages SET body = ?, text = ? WHERE body LIKE '%**Datum**%' AND body LIKE '%**Teilnehmer**%'",
        (meeting_body, meeting_text),
    )
    wp_cnt += cur.rowcount
    cur.execute(
        "UPDATE wiki_versions SET body = ? WHERE body LIKE '%**Datum**%' AND body LIKE '%**Teilnehmer**%'",
        (meeting_body,),
    )

    sop_body = (
        "> [!INFO] Purpose\n> In one sentence: why does this process exist and when is it needed?\n\n"
        "| | |\n|---|---|\n| **Owner** | Alex Demo |\n| **Applies to** | Meyer Electric |\n| **Last reviewed** | 16.12.2026 |\n\n"
        "## Prerequisites\n- Access to …\n- Template / documents …\n\n"
        "## Steps\n1. First step – what exactly happens?\n2. Second step\n3. Third step\n4. Review and document the outcome\n\n"
        "## Checklist before completion\n- [ ] Everything complete\n- [ ] Client informed\n- [ ] Outcome filed\n\n"
        "## Common mistakes\n> [!WARNING] Attention\n> What tends to go wrong from experience – and how do we avoid it?\n\n"
        "## Questions?\nContact: Alex Demo\n"
    )
    sop_text = "Purpose\nIn one sentence: why does this process exist and when is it needed?\nOwner Alex Demo\nApplies to Meyer Electric\nLast reviewed 16.12.2026\nPrerequisites\nAccess to …\nTemplate / documents …\nSteps\nFirst step – what exactly happens?\nSecond step\nThird step\nReview and document the outcome\nChecklist before completion\nEverything complete\nClient informed\nOutcome filed\nCommon mistakes\nAttention\nWhat tends to go wrong from experience – and how do we avoid it?\nQuestions?\nContact: Alex Demo"
    cur.execute(
        "UPDATE wiki_pages SET body = ?, text = ? WHERE body LIKE '%[!INFO] Zweck%'",
        (sop_body, sop_text),
    )
    wp_cnt += cur.rowcount
    cur.execute(
        "UPDATE wiki_versions SET body = ? WHERE body LIKE '%[!INFO] Zweck%'",
        (sop_body,),
    )

    brief_body = (
        "> [!NOTE] At a glance\n> What is it about, who is it for – and how will we know it succeeded?\n\n"
        "## Goal\n-\n\n## Background\nWhy now? What triggered this?\n\n## Target audience\n-\n\n"
        "## Scope\n**Included:**\n- …\n\n**Not included:**\n- …\n\n"
        "## Milestones\n| Milestone | Owner | Due |\n|---|---|---|\n| Kick-off | Alex Demo | |\n| First draft | | |\n| Sign-off | | |\n\n"
        "## Budget & timeline\n-\n\n## Risks\n- [ ] Risk – mitigation\n\n## Stakeholders\n- Alex Demo (Project lead)\n\n*As of: 16.12.2026*\n"
    )
    brief_text = "At a glance\nWhat is it about, who is it for – and how will we know it succeeded?\nGoal\nBackground\nWhy now? What triggered this?\nTarget audience\nScope\nIncluded:\nNot included:\nMilestones\nMilestone Owner Due\nKick-off Alex Demo\nFirst draft\nSign-off\nBudget & timeline\nRisks\nRisk – mitigation\nStakeholders\nAlex Demo (Project lead)\nAs of: 16.12.2026"
    cur.execute(
        "UPDATE wiki_pages SET title = 'Briefing: Project name', body = ?, text = ? WHERE title = 'Briefing: Projektname' OR body LIKE '%[!NOTE] Auf einen Blick%'",
        (brief_body, brief_text),
    )
    wp_cnt += cur.rowcount
    cur.execute(
        "UPDATE wiki_versions SET title = 'Briefing: Project name', body = ? WHERE title = 'Briefing: Projektname' OR body LIKE '%[!NOTE] Auf einen Blick%'",
        (brief_body,),
    )

    counts["wiki_pages"] = wp_cnt

    conn.commit()
    conn.close()
    print("Batch 5 DB migration complete:", counts)


if __name__ == "__main__":
    main()
