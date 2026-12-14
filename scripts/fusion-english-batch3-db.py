#!/usr/bin/env python3
"""
Artemis Fusion: reproducible UK English localisation repair for Batch 3 fictional demo rows
in the existing SQLite database (workflows, workflow_versions, nps_campaigns, nps_responses,
store_settings, store_orders, social_queues, social_queue_items, social_approval_links,
social_approvals).

Does not reset or reseed the database, and leaves owner-approved data (contacts, products,
locations, invoices, tickets, pm, etc.) untouched.
"""
import json
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = ROOT / "demo-data" / "pghl.db"

WORKFLOW_NAME_MAP = {
    "Customer geworden → Pipeline & Tags aufräumen": "Became customer → Tidy up pipeline & tags",
    "Demo request → Task for Terminvorschläge": "Demo request → Task for suggested dates",
    "Kündigung → Thank you, Reason erfragen, Rückgewinnung after 45 Tagen": "Cancellation → Thank you, ask reason, win-back after 45 days",
    "Trial endet (3 days vorher) → Proposal": "Trial ending (3 days left) → Proposal",
    "Trial: Onboarding (Tag 0/1/3/7/12) mit Check-in": "Trial: Onboarding (Days 0/1/3/7/12) with check-in",
    "Waitlist: Double opt-in confirmed → Welcomes-Series": "Waitlist: Double opt-in confirmed → Welcome series",
    "Warenkorbabbruch-Serie": "Abandoned cart series",
}

TAG_MAP = {
    "kunde": "customer",
    "s-kunde": "customer",
    "status:kunde": "status:customer",
    "termin-gebucht": "appointment-booked",
    "warenkorbabbruch": "abandoned-cart",
}

PLAIN_MAP = {
    # Workflow step texts, subjects, bodies, tasks, notifications
    "Adventskalender mit 24 Kaffees – nur solange der Vorrat reicht! 🎄":
        "Advent calendar with 24 coffees – only whilst stocks last! 🎄",
    "Backup fliegt always again raus? Please not einfach erneut einschalten – lass es prüfen.":
        "Does the backup fuse keep tripping? Please don’t just switch it back on – have it checked.",
    "Barista-Course in January: still 4 Plätze frei. Jetzt buchen.":
        "Barista course in January: 4 places still left. Book now.",
    "Customers antworten Even  ein Zwischenstand zählt) or das Ticket neu zuweisen.":
        "Reply to customer (even an interim update counts) or reassign the ticket.",
    "Danach lassen wir you into Ruhe.":
        "After that, we’ll leave you in peace.",
    "Defaultversand": "Standard shipping",
    "2–4 Werktage": "2–4 working days",
    "Dein Warenkorb waiting": "Your cart is waiting",
    "Dein Warenkorb waits for you.": "Your cart is waiting for you.",
    "Deine Anfrage #{{event.ticket.number}}: {{event.ticket.subject}}":
        "Your enquiry #{{event.ticket.number}}: {{event.ticket.subject}}",
    "Deine Trial endet bald – our Proposal": "Your trial is ending soon – our proposal",
    "Deine erste Automation (dauert 5 Minutes)": "Your first automation (takes 5 minutes)",
    "Du bist to der Waitlist 🎉": "You’re on the waitlist 🎉",
    "You are on the waitlist 🎉": "You’re on the waitlist 🎉",
    "Du hast etwas vergessen, {{contact.first_name|}}":
        "You left something behind, {{contact.first_name|}}",
    "Ein Ticket nähert sich seiner Frist. Please now antworten or neu zuweisen.":
        "A ticket is approaching its SLA deadline. Please reply or reassign now.",
    "Gut zu wissen": "Good to know",
    "Halbzeit der Trial. 15 Minutes: That klappt, that missing, passt der Plan? Result als Note in the Contact festhalten.":
        "Halfway through the trial. 15 minutes: What works, what’s missing, does the plan fit? Record the result as a note on the contact.",
    "Hello {{contact.first_name|du}},\n\ndanke for deine Message! We melden us innerhalb von 24 hours.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|there}},\n\nthank you for your message! We will get back to you within 24 hours.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|du}},\n\nmagst du direkt einen Book appointments? Here geht es zum Calendar: …\n\n{{location.name}}":
        "Hello {{contact.first_name|there}},\n\nwould you like to book an appointment directly? Here is the link to the calendar: …\n\n{{location.name}}",
    "Hello {{contact.first_name|du}},\n\nschön, dass wir zusammenarbeiten!\n\n{{location.name}}":
        "Hello {{contact.first_name|there}},\n\ngreat that we are working together!\n\n{{location.name}}",
    "Hello {{contact.first_name|du}},\n\nwir haben dich heute missed. Buch dir gern einen neuen Appointment.\n\n{{location.name}}":
        "Hello {{contact.first_name|there}},\n\nwe missed you today. Feel free to book a new appointment.\n\n{{location.name}}",
    "Hello {{contact.first_name|du}}, du warst just now dabei, „{{event.product_name|da product}}“ zu bestellen. Too einem Klick geht es there weiter, wo du aufgehört hast.":
        "Hello {{contact.first_name|there}}, you were just about to order “{{event.product_name|the product}}”. One click picks up right where you left off.",
    "Hello {{contact.first_name|du}}, vielleicht hast du you still eine Question gestellt, bevor du bestellst. Here sind the Replying to the häufigsten.":
        "Hello {{contact.first_name|there}}, maybe you still had a question before ordering. Here are the answers to the most common ones.",
    "Hello {{contact.first_name|du}}, wir möchten you not nerven. Deshalb is das here the letzte Email zu „{{event.product_name|deiner Order}}“.":
        "Hello {{contact.first_name|there}}, we don’t want to bother you. That’s why this is the final email about “{{event.product_name|your order}}”.",
    "Hello {{contact.first_name|}},\n\ndanke for deinen Proposal! Er is now to unserer Roadmap-List. We schauen any Week, that the meisten need – and melden us, wenn sich at deinem Request etwas tut.\n\nEhrlich gesagt: Not any Request wird gebaut. Aber any wird read.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nthanks for your suggestion! It is now on our roadmap list. Every week we look at what most people need – and we will get in touch if something moves on your request.\n\nHonestly: not every request gets built. But every one gets read.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\ndanke, dass du deine Sign-into confirmed hast – du stehst now to der Waitlist for HyperLevel Cloud.\n\nKurz, that you erwartet:\n- We laden into Wellen ein, damit der Support for all gut bleibt.\n- Du bekommst von us ungefähr eine Mayl pro Week, not more.\n- HyperLevel is Open Source (AGPL). Du kannst es jederzeit also selbst hosten – free.\n\nEine Please: Reply kurz to diese Mayl and erzähl mir, welches Tool du today nutzt and that you daran in the meisten nervt. Ich lese any Answer selbst.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nthanks for confirming your sign-up – you are now on the waitlist for HyperLevel Cloud.\n\nWhat to expect:\n- We invite people in waves so support stays solid for everyone.\n- You will get roughly one email a week from us, no more.\n- HyperLevel is open source (AGPL). You can always self-host for free.\n\nOne favour: reply briefly and tell me which tool you use today and what frustrates you most. I read every reply myself.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\ndeine Kündigung is angekommen. Thank you, dass du HyperLevel ausprobiert hast.\n\nDarf ich fragen, woran es lag? Eine Row reicht – wir read any Answer and change wirklich Dinge daran.\n\nDeine Daten kannst du bis zum Vertragsende unter Settings exportieren. And falls du selbst hosten willst: Das bleibt free.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nyour cancellation has arrived. Thank you for trying HyperLevel.\n\nMay I ask why? One line is enough – we read every reply and genuinely change things because of it.\n\nYou can export your data under Settings until the end of your contract. And if you want to self-host: that stays free.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\ndeine Trial endet into zwei Tagen. Danach passiert nichts automatic – du entscheidest:\n- Next too Cloud: Solo 49,99 €, Team & Company 99,99 € or Agency 199 € pro Month.\n- Selbst hosten: free, deine Daten nimmst du too.\n- Or Pause: Deine Daten kannst du vorher jederzeit exportieren.\n\nFragen? Reply einfach.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nyour trial ends in two days. Nothing happens automatically after that – you decide:\n- Continue on Cloud: Solo €49.99, Team & Company €99.99 or Agency €199 per month.\n- Self-host: free, and you take your data with you.\n- Or pause: you can export your data any time beforehand.\n\nQuestions? Simply reply.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nder Switch over is meistens der größte Brocken. Darum gibt es the Scope „Switch over“: Er holt Contacts, Pipelines, Appointments and more aus HighLevel, HubSpot and anderen Tools – too Preview and Undo.\n\nWenn etwas not passt, schreib us. We help you beim Switch over, also per Bildschirmteilen.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nmoving over is usually the biggest hurdle. That is why we have “Switch over”: it brings in contacts, pipelines, appointments and more from HighLevel, HubSpot and other tools – with preview and undo.\n\nIf something does not fit, write to us. We’ll help you switch over, even via screen sharing.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\neine Week is um. Ganz ehrlich: Passt HyperLevel zu deiner Company – or missing etwas?\n\nAntworte too einem Satz, gern also critical. If du magst, machen wir einen 15-Minutes-Call and richten gemeinsam ein, that still hakt.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\none week is up. Honestly: does HyperLevel fit your company – or is something missing?\n\nReply in a single sentence, feel free to be critical. If you like, we can do a 15-minute call and set up whatever is still sticking.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nheute ein kleiner Step too großer Wirkung: Lass HyperLevel new Enquiries automatic begrüßen.\n\nAutomations → New workflow → Trigger „Form submitted“ → Action „Send email“. Done.\n\nTipp: Teste ihn too dem Trockenlauf, bevor du ihn aktivierst – dann geht garantiert nichts on echte Customers.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\ntoday a small step with a big effect: let HyperLevel welcome new enquiries automatically.\n\nAutomations → New workflow → trigger “Form submitted” → action “Send email”. Done.\n\nTip: dry-run it before you activate – nothing goes to real customers by accident.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nin drei Tagen endet deine Trial. If du now into einen Cloud-Plan wechselst, richten wir you into einem gemeinsamen Appointment (30 Minutes) deine Pipeline and erste Automation ein – without Aufpreis.\n\nKein Druck: If HyperLevel not passt, sag es us gern – das hilft us more als any Rating.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nyour trial ends in three days. If you switch to a Cloud plan now, we’ll set up your pipeline and first automation together in a 30-minute call – at no extra charge.\n\nNo pressure: if HyperLevel isn’t right for you, please tell us – that helps us more than any rating.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nschön, dass du HyperLevel testest! Drei Dinge reichen for the Anfang:\n1. Company details and Logo eintragen (Settings → Company).\n2. Deine Import contacts – als CSV or direkt aus HighLevel/HubSpot (Switch over).\n3. Eine Pipeline create or unsere Template nehmen.\n\nIn der Academy zeigt you eine geführte Tour jeden Step direkt into der App.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nglad you are trying HyperLevel! Three things are enough to start:\n1. Enter your company details and logo (Settings → Company).\n2. Import your contacts – as CSV or straight from HighLevel/HubSpot (Switch over).\n3. Create a pipeline or use our template.\n\nIn the Academy, a guided tour walks you through every step right inside the app.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nviele kleine Companies zahlen for CRM, Newsletter, Appointments, Invoices and Helpdesk fünf verschiedene Subscriptions – and keins davon kennt the Daten der anderen.\n\nHyperLevel brings das into eine Surface, gehostet into Deutschland or to deinem eigenen Server. We nutzen es selbst, um unsere Company zu führen – any Mayl, the du von us bekommst, kommt aus HyperLevel.\n\nWas wir (still) not können, sagen wir you ehrlich. The Roadmap is publicly, and Wünsche aus der Waitlist kommen at us zuerst to the Tisch.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nmany small firms pay for CRM, newsletters, bookings, invoices and helpdesk as five different subscriptions – and none of them share data.\n\nHyperLevel puts that into one workspace, hosted in the EU or on your own server. We run our own company on it – every email you get from us comes from HyperLevel.\n\nWhere we still fall short, we say so honestly. The roadmap is public, and waitlist requests land on our desk first.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nvor ein paar weeks hast du HyperLevel verlassen. Seitdem haben wir einiges verbessert – also dank Rückmeldungen wie deiner.\n\nWenn du still einmal reinschauen willst: Reply to diese Mayl, dann schalten wir you 14 Days free frei. If not, is das völlig okay – dann melden wir us not more.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nyou left HyperLevel a few weeks ago. Since then we have improved quite a bit – thanks to feedback like yours.\n\nIf you’d like to take another look: reply to this email and we’ll unlock 14 days for free. If not, that’s completely fine – we won’t follow up again.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}},\n\nwir haben deine Anfrage erhalten and kümmern us darum.\n\nKind regards\n{{location.name}}":
        "Hello {{contact.first_name|}},\n\nwe have received your enquiry and are looking into it.\n\nKind regards,\n{{location.name}}",
    "Hello {{contact.first_name|}}, sorry, wir haben deinen Call just now missed. We rufen so fast wie möglme zurück – or antworte einfach here per SMS. {{location.name}}":
        "Hi {{contact.first_name|}}, sorry we just missed your call. We’ll call you back as soon as possible – or simply reply here by SMS. {{location.name}}",
    "Hi {{contact.first_name|}}, sollen wir einen neuen Appointment finden? {{location.name}}":
        "Hi {{contact.first_name|}}, shall we find a new appointment? {{location.name}}",
    "Innerhalb eines Werktags zwei Terminvorschläge schicken.":
        "Send two suggested appointment dates within one working day.",
    "Is into the Form submissions „Feature request“. Freitags into der Roadmap-Run sichten.":
        "Check the “Feature request” form submissions. Review them in Friday’s roadmap round.",
    "Kommst du von HighLevel or HubSpot?": "Are you switching from HighLevel or HubSpot?",
    "Kurze Rückfrage": "Quick question",
    "Kündigungsgrund eintragen: {{contact.first_name}} {{contact.last_name}}":
        "Record cancellation reason: {{contact.first_name}} {{contact.last_name}}",
    "Last Reminder: „{{event.product_name|da product}}“":
        "Final reminder: “{{event.product_name|the product}}”",
    "Neuer Feature request von {{contact.first_name}}":
        "New feature request from {{contact.first_name}}",
    "Neues Event aus {{event.app}} for {{contact.name}} prüfen":
        "Check new event from {{event.app}} for {{contact.name}}",
    "Noch Ask zu „{{event.product_name|deiner Order}}“?":
        "Still have questions about “{{event.product_name|your order}}”?",
    "Noch zwei Days Trial": "Two days left on your trial",
    "Reason ins Field „Kündigungsgrund“ schreiben – er zählt into der Monatsauswertung.":
        "Write the reason into the “Cancellation reason” field – it counts towards the monthly report.",
    "Return call: {{contact.name}} ({{contact.phone}})":
        "Callback: {{contact.name}} ({{contact.phone}})",
    "Thank you for deine Anfrage, {{contact.first_name|}}!":
        "Thank you for your enquiry, {{contact.first_name|}}!",
    "Warum wir HyperLevel bauen": "Why we are building HyperLevel",
    "{{location.name}}\n\nDas is unsere letzte Reminder\n\nHallo {{contact.first_name|du}}, wir möchten you not nerven. Deshalb is das here the letzte Email zu „{{event.product_name|deiner Order}}“.\n\nDoch still bestellen: {{event.recovery_url}}\n\nWenn du no Interesse more hast, musst du nichts tun. We wünschen you everything Gute!\n\n--\n{{location.name}}\n{{location.address}}\nYou are receiving this email because you signed up with us.\nSign out: %%unsubscribe_url%%":
        "{{location.name}}\n\nThis is our final reminder\n\nHello {{contact.first_name|there}}, we don’t want to bother you. That’s why this is the final email regarding “{{event.product_name|your order}}”.\n\nStill want to order: {{event.recovery_url}}\n\nIf you’re no longer interested, you don’t need to do anything. We wish you all the best!\n\n--\n{{location.name}}\n{{location.address}}\nYou are receiving this email because you signed up with us.\nUnsubscribe: %%unsubscribe_url%%",
    "{{location.name}}\n\nFAST GESCHAFFT\n\nDein Warenkorb waiting\n\nHallo {{contact.first_name|du}}, du warst just now dabei, „{{event.product_name|da product}}“ zu bestellen. Too einem Klick geht es there weiter, wo du aufgehört hast.\n\nJetzt close: {{event.recovery_url}}\n\nGut zu wissen\n\n✓ Sichere Bezahlung\n✓ Immediately startklar after Purchase\n✓ At Ask help wir you gern\n\n--\n{{location.name}}\n{{location.address}}\nYou are receiving this email because you signed up with us.\nSign out: %%unsubscribe_url%%":
        "{{location.name}}\n\nALMOST DONE\n\nYour cart is waiting\n\nHello {{contact.first_name|there}}, you were just about to order “{{event.product_name|the product}}”. One click takes you right back where you left off.\n\nComplete now: {{event.recovery_url}}\n\nGood to know\n\n✓ Secure payment\n✓ Ready immediately after purchase\n✓ Happy to help if you have questions\n\n--\n{{location.name}}\n{{location.address}}\nYou are receiving this email because you signed up with us.\nUnsubscribe: %%unsubscribe_url%%",
    "{{location.name}}\n\nStill unsmeer?\n\nHallo {{contact.first_name|du}}, vielleicht hast du you still eine Question gestellt, bevor du bestellst. Here sind the Replying to the häufigsten.\n\nPasst das zu mir?\n\nJa, wenn du eine einfache Resolution suchst. Reply us kurz, wir beraten you ehrlich.\n\nWas, wenn es not passt?\n\nDu hast 14 Days Time, es you into Ruhe anzusehen. Ohne If and Aber.\n\nBack To meiner Order: {{event.recovery_url}}\n\n--\n{{location.name}}\n{{location.address}}\nYou are receiving this email because you signed up with us.\nSign out: %%unsubscribe_url%%":
        "{{location.name}}\n\nStill unsure?\n\nHello {{contact.first_name|there}}, perhaps you still had a question before ordering. Here are the answers to the most frequent ones.\n\nIs this right for me?\n\nYes, if you are looking for a straightforward solution. Send us a quick reply and we’ll give you honest advice.\n\nWhat if it doesn’t fit?\n\nYou have 14 days to look through it at your own pace. No ifs or buts.\n\nBack to my order: {{event.recovery_url}}\n\n--\n{{location.name}}\n{{location.address}}\nYou are receiving this email because you signed up with us.\nUnsubscribe: %%unsubscribe_url%%",

    "Demo: Step 2 is paused – der Workflow regardingspringt ihn and macht too dem nächsten weiter.":
        "Demo: Step 2 is paused – the workflow skips it and continues to the next one.",
    "✓ Sichere Bezahlung\n✓ Immediately startklar after Purchase\n✓ At Ask help wir you gern":
        "✓ Secure payment\n✓ Ready immediately after purchase\n✓ Happy to help if you have questions",
    "status:warteliste": "status:waitlist",
    "roadmap:wunsch": "roadmap:request",
    "app-ereignis": "app-event",
    # NPS campaigns & responses
    "Kundenzufriedenheit 2026": "Customer satisfaction 2026",
    "Shorte Question: Würdest there us morempfehlen?": "Quick question: would you recommend us?",
    "Wie wahrscheinlich ist es, dass du Nordlicht Digital Freunden or Kollegen empfiehlst?":
        "How likely are you to recommend Northern Light Digital to friends or colleagues?",
    "Wie wahrscheinlich ist es, dass du Praxis Sonnenweg Freunden or Kollegen empfiehlst?":
        "How likely are you to recommend Sonnenweg Physio Practice to friends or colleagues?",
    "Wie wahrscheinlich ist es, dass du Elektro Meyer Freunden or Kollegen empfiehlst?":
        "How likely are you to recommend Meyer Electric to friends or colleagues?",
    "Wie wahrscheinlich ist es, dass du FitWerk Coaching Freunden or Kollegen empfiehlst?":
        "How likely are you to recommend FitWerk Coaching to friends or colleagues?",
    "Wie wahrscheinlich ist es, dass du Taktwerk Software Freunden or Kollegen empfiehlst?":
        "How likely are you to recommend Taktwerk Software to friends or colleagues?",
    "Wie wahrscheinlich is es, dass du Rösterei Hafenbohne Freunden or Colleagues empfiehlst?":
        "How likely are you to recommend Harbour Bean Roastery to friends or colleagues?",
    "Wie wahrscheinlich ist es, dass du Rösterei Hafenbohne Freunden or Colleagues empfiehlst?":
        "How likely are you to recommend Harbour Bean Roastery to friends or colleagues?",
    "Top Beratung, ich habe euch schon zweimal weiterempfohlen.":
        "Great advice – I have already recommended you twice.",
    "Everything hat perfekt geklappt.": "Everything went smoothly.",
    "Passt, die All prices are etwas high.": "Fine overall, though the prices are a little high.",
    "Return call kam erst after drei Tagen.": "The callback only came after three days.",
    "Gut, aber die Terminfindung dauert manchmal.": "Good, though finding an appointment slot takes a while sometimes.",
    "Die Invoice war zuerst falsch.": "The invoice was wrong at first.",

    # Store settings & orders
    "Rösterei Hafenbohne": "Harbour Bean Roastery",
    "Please als Geschenk verpacken.": "Please wrap as a gift.",
    "Hafenbohne Espresso (500 g)": "Harbour Bean espresso (500 g)",
    "Fördeblick Filterkaffee (500 g)": "Bay View filter coffee (500 g)",
    "Entkoffeiniert Nachtwache (250 g)": "Decaf Night Watch (250 g)",
    "Handfilter-Set Keramik": "Ceramic pour-over set",

    # Social queues, queue items, approval links, approvals
    "Tipps & Wissen": "Tips & knowledge",
    "Kundenstimmen": "Customer testimonials",
    "Posts for the nächsten zwei weeks": "Posts for the next two weeks",
    "Please ein Foto vom Team statt Grafik.": "Please use a photo of the team instead of a graphic.",
    "3 Workouts à 20 Minutes pro Week reichen for the Anfang. Konstanz schlägt Intensity. 💪":
        "Three 20-minute workouts per week are enough to start with. Consistency beats intensity. 💪",
    "Ein Contact form mit drei Feldern bekommt more Enquiries als eins mit zehn. Less ist more!":
        "A contact form with three fields gets more enquiries than one with ten. Less is more!",
    "Kaffee always luftdicht, dunkel and kühl lagern – aber bitte not in Kühlschrank.":
        "Always store coffee airtight, dark and cool – but please not in the fridge.",
    "Live-Q&A am Thursday um 19 Uhr – stellt eure Ask schon now in die Comments.":
        "Live Q&A on Thursday at 7 pm – post your questions in the comments now.",
    "Muskelkater? Lockere Bewegung hilft more als komplette Pause.":
        "Muscle soreness? Gentle movement helps more than a complete rest.",
    "New ab January: Rückenkurs in the Samstagvormittag! Jetzt online anmelden.":
        "New from January: Saturday morning back class! Register online now.",
    "New into Taktwerk 2.0: Schichtgruppen for Küche, Service and Inventory. Jetzt into der Waitlist eintragen!":
        "New in Taktwerk 2.0: shift groups for kitchen, front of house and stock. Join the waitlist now!",
    "Newsletter-Betreffzeilen unter 40 characters werden häufiger opened. Try it aus.":
        "Newsletter subject lines under 40 characters are opened more often. Give it a try.",
    "Our Team wächst: Welcome, Lena! Sie verstärkt us als Physiotherapeutin too Schwerpunkt Sportverletzungen.":
        "Our team is growing: welcome, Lena! She joins us as a physiotherapist specialising in sports injuries.",
    "Our freees Webinar „More Enquiries regarding Google“ – nächster Appointment on Thursday. Link into der Bio.":
        "Our free webinar “More enquiries via Google” – next date on Thursday. Link in bio.",
    "PV-Anlage in Winter? Also at Kälte produzieren Modules Strom – sogar effizienter als at Hitze.":
        "Solar panels in winter? Panels generate electricity even in the cold – even more efficiently than in heat.",
    "Practice der Week: Katze-Kuh in Vierfüßlerstand – 10 Recurrenceen mobilisieren the ganze Wirbelsäule. 🐈":
        "Exercise of the week: cat-cow on all fours – 10 repetitions mobilise the whole spine. 🐈",
    "Ruhezeiten im Blick: Taktwerk warnt automatic, wenn between zwei Schichten less als 11 hourn liegen.":
        "Rest periods at a glance: Taktwerk warns automatically if fewer than 11 hours lie between two shifts.",
    "Rösttag! This week frisch: der new Brasilien-Espresso too Noten von Schokolade and Haselnuss.":
        "Roasting day! Fresh this week: the new Brazilian espresso with notes of chocolate and hazelnut.",
    "Schichtplan into 10 Minutes: Too Templates for Früh-, Spät- and Nachtschicht planst du the Week per Klick.":
        "Shift rota in 10 minutes: plan the week in a click with templates for early, late and night shifts.",
    "Sitzt du just now? Steh kurz to and streck you – dein Back sagt thanks.":
        "Sitting down right now? Stand up for a moment and stretch – your back will thank you.",
    "Smart Home nachrüsten geht also in Period property – meist ganz without Wände aufzustemmen.":
        "Smart home retrofitting also works in older properties – usually without chiselling open walls.",
    "Testimonial: „In 30 Tagen fitter als in zwei Jahren Fitnessstudio.“ – Thank you, Sophie!":
        "Testimonial: “Fitter in 30 days than in two years at the gym.” – Thanks, Sophie!",
    "Thank you an 40 Teams, die Taktwerk schon daily nutzen! 🎉":
        "Thank you to the 40 teams already using Taktwerk every day! 🎉",
    "The Tauschbörse lässt dein Team Schichten selbst tauschen – du gibst nur still frei.":
        "The shift swap board lets your team trade shifts themselves – you simply approve.",
    "Tip: Mit dem Calendar-Abo landen all Schichten direkt im Phone-Calendar.":
        "Tip: with the calendar subscription, all shifts go straight to your phone calendar.",
    "Vorher/Nachher: The new Website der Bäckerei Morgenrot is live! 🥐 Faster, mobil optimiert and too Online-Vorbestellung.":
        "Before/after: Morgenrot Bakery’s new website is live! 🥐 Faster, mobile-optimised and with online pre-ordering.",
    "We search Verstärkung: Juneor-Webdesigner (m/w/d) into Berlin. Jetzt bewerben!":
        "We are hiring: Junior Web Designer in Berlin. Apply now!",
    "Webinar: Schichtplanung without Excel – live am Wednesday, 11 Uhr.":
        "Webinar: Shift planning without Excel – live on Wednesday at 11:00.",
    "Wie fast lädt deine Website to dem Phone? Via 3 Sekunden springt any zweite Visitors ab. We prüfen es free.":
        "How fast does your website load on mobile? Over 3 seconds and one in two visitors leaves. We check it for free.",
    "Wir bilden aus! Ausbildung zum Elektroniker (m/w/d) ab August – now bewerben.":
        "We train apprentices! Electronics technician apprenticeship starting in August – apply now.",
    "Wusstest du? Präventionskurse werden von vielen Krankenkassen bis zu 80 % bezuschusst.":
        "Did you know? Preventive courses are subsidised up to 80% by many health insurers.",
    "Wärme or Kälte at Rückenschmerzen? At Verspannungen hilft meist Wärme.":
        "Heat or cold for back pain? For tension, heat usually helps.",
    "Zwischen den Jahren opened: 27.–30.12. von 8 bis 14 Uhr.":
        "Open between Christmas and New Year: 27–30 Dec, 8:00 to 14:00.",
    "☕ Brüh-Tip: 60 g Kaffee to einen Liter Wasser – damit liegst du beim Filter fast always richtig.":
        "☕ Brewing tip: 60 g coffee per litre of water – that puts you right almost every time for filter coffee.",
    "💡 Tip: Replying to every Google review – also auf die criticalen. Prospects read the replies too.":
        "💡 Tip: Reply to every Google review – including critical ones. Prospects read the replies too.",
    "⭐⭐⭐⭐⭐ „Das 1:1-Coaching hat mein Training komplett verchanges – endlich ein Plan, der zu meinem Schichtdienst passt.“":
        "⭐⭐⭐⭐⭐ “1:1 coaching has completely transformed my training – finally a plan that fits around my shift work.”",
    "⭐⭐⭐⭐⭐ „Der Rückenkurs in the Wednesday is super – macht sogar Spaß.“":
        "⭐⭐⭐⭐⭐ “The Wednesday back class is great – it’s even fun.”",
    "⭐⭐⭐⭐⭐ „Der beste Espresso into Kiel! And der Barista-Course war richtig gut.“":
        "⭐⭐⭐⭐⭐ “The best espresso in Kiel! And the barista course was really good.”",
    "⭐⭐⭐⭐⭐ „Endlich eine Agency, the erklärt statt Fachchinesisch zu reden. Clear Recommendation!“":
        "⭐⭐⭐⭐⭐ “Finally an agency that explains things instead of talking jargon. Clear recommendation!”",
    "⭐⭐⭐⭐⭐ „Fitter in 30 days than in two years at the gym. The community is gold.“":
        "⭐⭐⭐⭐⭐ “Fitter in 30 days than in two years at the gym. The community is brilliant.”",
    "⭐⭐⭐⭐⭐ „Frisch geröstet, fast geliefert, super friendly.“":
        "⭐⭐⭐⭐⭐ “Freshly roasted, delivered fast, super friendly.”",
    "⭐⭐⭐⭐⭐ „Gemütlicher Load too Blick aufs Wasser, tolle Beratung.“":
        "⭐⭐⭐⭐⭐ “Cosy shop with a view of the water, great advice.”",
    "⭐⭐⭐⭐⭐ „Google-Ads-Betreuung top: more Enquiries bei gleichem Budget.“":
        "⭐⭐⭐⭐⭐ “Great Google Ads management: more enquiries on the same budget.”",
    "⭐⭐⭐⭐⭐ „Great motivierend and trotzdem realistisch.“":
        "⭐⭐⭐⭐⭐ “Super motivating and still realistic.”",
    "⭐⭐⭐⭐⭐ „Notdienst am Sunday kam innerhalb einer Stunde. Fairer Price.“":
        "⭐⭐⭐⭐⭐ “Sunday emergency call-out arrived within the hour. Fair price.”",
    "⭐⭐⭐⭐⭐ „Onboarding in einem Nachmittag, the Teon war immediately dabei.“":
        "⭐⭐⭐⭐⭐ “Onboarding in one afternoon, the team was right on board.”",
    "⭐⭐⭐⭐⭐ „Online-Appointment into zwei Minutes gebucht, pünktlich drangekommen. So muss das sein.“":
        "⭐⭐⭐⭐⭐ “Online appointment booked in two minutes, seen on time. That is how it should be.”",
    "⭐⭐⭐⭐⭐ „Our new website is faster and brings noticeably more enquiries. Appointments were always kept.“":
        "⭐⭐⭐⭐⭐ “Our new website is faster and brings noticeably more enquiries. Appointments were always kept.”",
    "⭐⭐⭐⭐⭐ „PV-Anlage in zwei Tagen montiert, alles sauber hinterlassen. Sign-in beim Netzbetreiber lief reibungslos.“":
        "⭐⭐⭐⭐⭐ “Solar PV installed in two days, everything left spotless. Grid operator registration went smoothly.”",
    "⭐⭐⭐⭐⭐ „Taktwerk hat unsere Schichtplanung von Excel befreit. Der Support antwortet blitzschnell.“":
        "⭐⭐⭐⭐⭐ “Taktwerk freed our shift planning from Excel. Support answers in a flash.”",
    "⭐⭐⭐⭐⭐ „The Tauschbörse spart unserer Leitung any Week Hours.“":
        "⭐⭐⭐⭐⭐ “The shift swap board saves our management hours every week.”",
    "⭐⭐⭐⭐⭐ „To sechs Terminen sind meine Rückenschmerzen deutlich besser. Very einfühlsames Team!“":
        "⭐⭐⭐⭐⭐ “After six sessions my back pain is noticeably better. Very empathetic team!”",
    "⭐⭐⭐⭐⭐ „Wallbox installiert, everything erklärt, sehr friendly.“":
        "⭐⭐⭐⭐⭐ “Wallbox installed, everything explained, very friendly.”",
}

HTML_TEXT_MAP = {
    "We beantworten, that you still zögern lässt.": "We’ll answer whatever is still holding you back.",
    "Still unsmeer?": "Still unsure?",
    "Hello {{contact.first_name|du}}, vielleicht hast du you still eine Question gestellt, bevor du bestellst. Here sind the Replying to the häufigsten.":
        "Hello {{contact.first_name|there}}, perhaps you still had a question before ordering. Here are the answers to the most frequent ones.",
    "Passt das zu mir?": "Is this right for me?",
    "Ja, wenn du eine einfache Resolution suchst. Reply us kurz, wir beraten you ehrlich.":
        "Yes, if you are looking for a straightforward solution. Send us a quick reply and we’ll give you honest advice.",
    "That, wenn es not passt?": "What if it doesn’t fit?",
    "Du hast 14 Days Time, es you into Ruhe anzusehen. Ohne If and Aber.":
        "You have 14 days to look through it at your own pace. No ifs or buts.",
    "Back To meiner Order": "Back to my order",
    "Sign out": "Unsubscribe",
    "Dein Warenkorb waits for you.": "Your cart is waiting for you.",
    "FAST GESCHAFFT": "ALMOST DONE",
    "Dein Warenkorb waiting": "Your cart is waiting",
    "Hello {{contact.first_name|du}}, du warst just now dabei, „{{event.product_name|da product}}“ zu bestellen. Too einem Klick geht es there weiter, wo du aufgehört hast.":
        "Hello {{contact.first_name|there}}, you were just about to order “{{event.product_name|the product}}”. One click takes you right back where you left off.",
    "Jetzt close": "Complete now",
    "Gut zu wissen": "Good to know",
    "✓ Sichere Bezahlung": "✓ Secure payment",
    "✓ Immediately startklar after Purchase": "✓ Ready immediately after purchase",
    "✓ At Ask help wir you gern": "✓ Happy to help if you have questions",
    "Danach lassen wir you into Ruhe.": "After that, we’ll leave you in peace.",
    "Das is unsere letzte Reminder": "This is our final reminder",
    "Hello {{contact.first_name|du}}, wir möchten you not nerven. Deshalb is das here the letzte Email zu „{{event.product_name|deiner Order}}“.":
        "Hello {{contact.first_name|there}}, we don’t want to bother you. That’s why this is the final email about “{{event.product_name|your order}}”.",
    "Doch still bestellen": "Still want to order",
    "If du no Interesse more hast, musst du nichts tun. We wünschen you everything Gute!":
        "If you’re no longer interested, you don’t need to do anything. We wish you all the best!",
}


def translate_html(html: str) -> str:
    out = html.replace('<html lang="de"', '<html lang="en-GB"')
    for src, dst in HTML_TEXT_MAP.items():
        out = out.replace(src, dst)
    return out


def translate_val(val):
    if isinstance(val, str):
        if val in TAG_MAP:
            return TAG_MAP[val]
        if val in PLAIN_MAP:
            return PLAIN_MAP[val]
        if val in HTML_TEXT_MAP:
            return HTML_TEXT_MAP[val]
        if val.startswith("<!doctype html>"):
            return translate_html(val)
        return val
    if isinstance(val, list):
        return [translate_val(x) for x in val]
    if isinstance(val, dict):
        return {k: translate_val(v) for k, v in val.items()}
    return val


def repair_db(db_path: Path = DEFAULT_DB) -> dict[str, int]:
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    counts: dict[str, int] = {}

    with conn:
        # 1. workflows
        changed = 0
        for r in conn.execute("SELECT id, name, steps, settings FROM workflows").fetchall():
            new_name = WORKFLOW_NAME_MAP.get(r["name"], PLAIN_MAP.get(r["name"], r["name"]))
            steps = json.loads(r["steps"])
            new_steps = translate_val(steps)
            new_steps_str = json.dumps(new_steps, ensure_ascii=False, separators=(",", ":"))
            new_settings_str = json.dumps(translate_val(json.loads(r["settings"])), ensure_ascii=False, separators=(",", ":")) if r["settings"] else r["settings"]
            if new_name != r["name"] or new_steps_str != r["steps"] or new_settings_str != r["settings"]:
                conn.execute("UPDATE workflows SET name = ?, steps = ?, settings = ? WHERE id = ?", (new_name, new_steps_str, new_settings_str, r["id"]))
                changed += 1
        counts["workflows"] = changed

        # 2. workflow_versions
        changed = 0
        for r in conn.execute("SELECT id, name, steps, settings, note FROM workflow_versions").fetchall():
            new_name = WORKFLOW_NAME_MAP.get(r["name"], PLAIN_MAP.get(r["name"], r["name"]))
            steps = json.loads(r["steps"])
            new_steps = translate_val(steps)
            new_steps_str = json.dumps(new_steps, ensure_ascii=False, separators=(",", ":"))
            new_settings_str = json.dumps(translate_val(json.loads(r["settings"])), ensure_ascii=False, separators=(",", ":")) if r["settings"] else r["settings"]
            new_note = PLAIN_MAP.get(r["note"], r["note"]) if r["note"] else r["note"]
            if new_name != r["name"] or new_steps_str != r["steps"] or new_settings_str != r["settings"] or new_note != r["note"]:
                conn.execute("UPDATE workflow_versions SET name = ?, steps = ?, settings = ?, note = ? WHERE id = ?", (new_name, new_steps_str, new_settings_str, new_note, r["id"]))
                changed += 1
        counts["workflow_versions"] = changed

        # 3. nps_campaigns & nps_responses
        changed = 0
        for r in conn.execute("SELECT id, name, question, subject FROM nps_campaigns").fetchall():
            nn = PLAIN_MAP.get(r["name"], r["name"])
            nq = PLAIN_MAP.get(r["question"], r["question"])
            ns = PLAIN_MAP.get(r["subject"], r["subject"])
            if (nn, nq, ns) != (r["name"], r["question"], r["subject"]):
                conn.execute("UPDATE nps_campaigns SET name = ?, question = ?, subject = ? WHERE id = ?", (nn, nq, ns, r["id"]))
                changed += 1
        counts["nps_campaigns"] = changed

        changed = 0
        for r in conn.execute("SELECT id, comment FROM nps_responses").fetchall():
            nc = PLAIN_MAP.get(r["comment"], r["comment"])
            if nc != r["comment"]:
                conn.execute("UPDATE nps_responses SET comment = ? WHERE id = ?", (nc, r["id"]))
                changed += 1
        counts["nps_responses"] = changed

        # 4. store_settings & store_orders
        changed = 0
        for r in conn.execute("SELECT location_id, data FROM store_settings").fetchall():
            d = json.loads(r["data"])
            nd = translate_val(d)
            ns = json.dumps(nd, ensure_ascii=False, separators=(",", ":"))
            if ns != r["data"]:
                conn.execute("UPDATE store_settings SET data = ? WHERE location_id = ?", (ns, r["location_id"]))
                changed += 1
        counts["store_settings"] = changed

        changed = 0
        for r in conn.execute("SELECT id, items, shipping, note FROM store_orders").fetchall():
            ni = json.dumps(translate_val(json.loads(r["items"])), ensure_ascii=False, separators=(",", ":"))
            ns = json.dumps(translate_val(json.loads(r["shipping"])), ensure_ascii=False, separators=(",", ":"))
            nn = PLAIN_MAP.get(r["note"], r["note"])
            if (ni, ns, nn) != (r["items"], r["shipping"], r["note"]):
                conn.execute("UPDATE store_orders SET items = ?, shipping = ?, note = ? WHERE id = ?", (ni, ns, nn, r["id"]))
                changed += 1
        counts["store_orders"] = changed

        # 5. social_queues, social_queue_items, social_approval_links, social_approvals
        changed = 0
        for r in conn.execute("SELECT id, name FROM social_queues").fetchall():
            nn = PLAIN_MAP.get(r["name"], r["name"])
            if nn != r["name"]:
                conn.execute("UPDATE social_queues SET name = ? WHERE id = ?", (nn, r["id"]))
                changed += 1
        counts["social_queues"] = changed

        changed = 0
        for r in conn.execute("SELECT id, content FROM social_queue_items").fetchall():
            nc = PLAIN_MAP.get(r["content"], r["content"])
            if nc != r["content"]:
                conn.execute("UPDATE social_queue_items SET content = ? WHERE id = ?", (nc, r["id"]))
                changed += 1
        counts["social_queue_items"] = changed

        changed = 0
        for r in conn.execute("SELECT id, title FROM social_approval_links").fetchall():
            nt = PLAIN_MAP.get(r["title"], r["title"])
            if nt != r["title"]:
                conn.execute("UPDATE social_approval_links SET title = ? WHERE id = ?", (nt, r["id"]))
                changed += 1
        counts["social_approval_links"] = changed

        changed = 0
        for r in conn.execute("SELECT id, content, note FROM social_approvals").fetchall():
            nc = PLAIN_MAP.get(r["content"], r["content"])
            nr = PLAIN_MAP.get(r["note"], r["note"]) if r["note"] else r["note"]
            if (nc, nr) != (r["content"], r["note"]):
                conn.execute("UPDATE social_approvals SET content = ?, note = ? WHERE id = ?", (nc, nr, r["id"]))
                changed += 1
        counts["social_approvals"] = changed

    conn.close()
    return counts


if __name__ == "__main__":
    db = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_DB
    print(json.dumps(repair_db(db), indent=2))