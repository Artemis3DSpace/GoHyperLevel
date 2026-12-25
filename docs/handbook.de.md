[English](handbook.md) · **Deutsch**

# Handbuch: Die Firma mit HyperLevel übernehmen

Dieses Handbuch ist die gedruckte Fassung des Gesamt-Guides **„Firma übernehmen“** aus der **Akademie** (Menüpunkt *Akademie* in HyperLevel). Es führt eine Nachfolgerin oder einen Nachfolger in 14 Kapiteln durch alles, was man braucht, um die Firma zu führen – vom sicheren Zugang über die Tagesroutine bis zum Betrieb des Servers. Zusammen dauert das etwa 5 Stunden; jedes Kapitel lässt sich einzeln machen und später fortsetzen.

> Am besten machst du the Kapitel direkt in the App: the Tour markiert dort jedes Feld and jeden Knopf, erklärt ihn and wartet, until du ihn ausprobiert hast. to Üben legt the Akademie on Wunsch a **Übungs-Firma** with erfundenen Kunden to – dort can nichts kaputtgehen and nichts is verschickt.

**Inhalt**

1. [Zugang & Sicherheit](#kapitel-1-zugang--sicherheit) – Passwort, Zwei-Faktor-Login, Geräte, who Zugang has – and wo Zugangsdaten liegen (never in Klartext).
2. [Agency Overview](#kapitel-2-agency-overview) – Projekte and Kunden, Projekt-Wechsler, Strg+K and the Claude-Sitzungen jedes Projekts.
3. [Tagesroutine](#kapitel-3-tagesroutine) – the 15-Minuten-Runde jeden Morgen: Posteingang (inkl. WhatsApp and Anrufe), Aufgaben, Termine, Pipeline, Tickets – and dein eigenes Dashboard.
4. [Kunden & Projekte](#kapitel-4-kunden--projekte) – Kontakt- and Firmen-Steckbriefe, eigene Objekte and Eigenschaften, Projekt-Steckbrief, Website-Überwachung, Dokumente and Claude-Artefakte.
5. [Marketing](#kapitel-5-marketing) – Kampagnen with the E-Mail-Designer, Social Planner, Workflows, Attribution, Affiliates, Werbung, Lead-Scoring and Marketing-Berichte.
6. [Websites & funnels](#kapitel-6-websites--funnels) – Seiten-Builder, Blog, A/B-Tests, Formulare, Kalender-Buchung and eigene Domains.
7. [Courses & community](#kapitel-7-courses--community) – Online-Kurse, Mitgliederbereich and Community-Gruppen – Zugang, Moderation, Mitglieder.
8. [Revenue](#kapitel-8-revenue) – invoices & Angebote, Stripe, Produkte & Kauf-Links, Buchhaltung with Norman, Verträge.
9. [reputation](#kapitel-9-reputation) – Bewertungen sammeln, Google-Profil verbinden, auf Rezensionen antworten.
10. [Service & Support](#kapitel-10-service--support) – Tickets and SLAs, Zuweisung, Support-Postfach, Wissensdatenbank, Zufriedenheit (CSAT/NPS) and gefährdete Kunden in Health-Score.
11. [AI](#kapitel-11-ai) – KI-Assistent in Posteingang and Chat, KI-Telefonagent and the Claude-Werkzeuge (MCP).
12. [Settings & Integrationen](#kapitel-12-settings--integrationen) – Kanäle, Telefonie, Stripe, Integrations-Katalog, Zapier/Make/n8n, HubSpot-Import, OAuth, Todoist, Supabase, Android-App, SaaS, White-Label, Domains, Snapshots.
13. [Operations](#kapitel-13-operations) – Backups, Protokoll, the wöchentliche Server-Ressourcen-Routine and what to tun is, wenn a Website down is.
14. [Abschluss-Checkliste](#kapitel-14-abschluss-checkliste) – Alles abhaken: Zugänge, Versand, Zahlungen, Backups, Websites, Automationen – then is the Firma übernommen.

---

## Kapitel 1: Zugang & Sicherheit

Passwort, Zwei-Faktor-Login, Geräte, who Zugang has – and wo Zugangsdaten liegen (never in Klartext). *(ca. 20 Minuten)*

1. **Willkommen zur Übernahme** – Dieser Guide führt dich in 14 Kapiteln durch alles, what du brauchst, um the Firma with HyperLevel to führen. Jedes Kapitel dauert 10–35 Minuten. Pausiere jederzeit with ✕ – in the Akademie geht es genau here weiter.
2. **Grundregel for Zugangsdaten** – Passwörter, API-Schlüssel and Tokens gehören in einen **Passwort-Manager** (z. B. 1Password or Bitwarden) – never in Notizen, E-Mails, Chats or the Projekt-Steckbrief. HyperLevel zeigt gespeicherte Geheimnisse never wieder to, nur „hinterlegt“.
3. **Dein Passwort** *(Settings → My account)* – Hast du dein Passwort von jemand anderem bekommen? then ändere es jetzt – lang, einzigartig, from the Passwort-Manager.
4. **Turn on two-factor login** – with 2FA reicht a gestohlenes Passwort not mehr. Beim Anmelden fragt HyperLevel zusätzlich einen 6-stelligen Code from deiner Authenticator-App. – *So geht's:* Klicke on **2FA einrichten**, scanne the QR-Code with the App and gib the Code a.
5. **Backup-Codes sichern** – after the Einschalten erscheinen Backup-Codes. Speichere sie in Passwort-Manager or drucke sie from – sie helfen, wenn the phone verloren geht.
6. **Signed-in devices** – for a Übergabe: alle anderen Geräte abmelden. Danach bist nur still du angemeldet.
7. **Wer hat Zugang?** *(Settings → Team)* – Lösche Zugänge ehemaliger Mitarbeiter and prüfe, who **Admin** is. Every Admin sollte the grüne 2FA-Zeichen haben – otherwise „2FA zurücksetzen“ and neu einrichten lassen.
8. **Handover status** *(Academy)* – here siehst du on einen Blick, who still without 2FA is, what set up is and what fehlt. Wir kommen am Ende darauf zurück.
9. **Schlüssel for Claude & Co.** *(Agency → API & MCP)* – Agentur-Schlüssel erlauben Claude (MCP) and anderen Programmen the Zugriff. Unbekannte or alte Schlüssel delete; new are nur einmal angezeigt – immediately in the Passwort-Manager.
10. **API-Schlüssel des Sub-Accounts** *(Settings → API & webhooks)* – Dasselbe je Sub-Account: what du not kennst, delete. „Zuletzt benutzt“ zeigt, what still gebraucht is.
11. **Konten außerhalb von HyperLevel** – Liste alle Konten on, the zur Firma gehören: Domain-Anbieter, Server (z. B. Hostinger), Stripe, Twilio, Meta, Google, Anthropic, E-Mail-Postfach. for jedes gilt: Zugang in Passwort-Manager, 2FA to, Rechnungs- and Kontakt-E-Mail aktuell.

**What you've learned:**

- Wo Zugangsdaten hingehören: in the Passwort-Manager, never in Notizen or Mails
- the eigenen Zugang with 2FA and Backup-Codes absichern
- Fremde Geräte abmelden
- Zugänge, Admins and Schlüssel check

Mehr dazu: [Funktionen: Sicherheit](../README.de.md#funktionen)

---

## Kapitel 2: Agency Overview

Projekte and Kunden, Projekt-Wechsler, Strg+K and the Claude-Sitzungen jedes Projekts. *(ca. 15 Minuten)*

1. **All projects** *(Agency → Projekte)* – Every Karte is a Projekt or Kunde (Sub-Account) – with Status, Website-Erreichbarkeit, offenen Deals, Aufgaben and Post. a click wechselt hinein.
2. **Dein Projekt** *(Project)* – Jedes Projekt has einen Steckbrief: what is the, wie läuft es, wo liegt what.
3. **Projekt-Wechsler** – Oben links wechselst du zwischen den Projekten – mit Suche. Zuletzt benutzte stehen oben.
4. **Strg+K** – the Befehlsleiste findet Projekte, Seiten, Dokumente and Claude-Sitzungen. – *So geht's:* Klicke on **Springen** or drücke Strg+K.
5. **Probier es** – Tippe the Namen a Projekts and drücke Enter. Esc schließt the Leiste.
6. **Claude sessions** – for viele Projekte gibt es a Claude-Sitzung (claude.ai/code), in the am Projekt gearbeitet is. the Link steht here and in Claude-Knopf – so übernimmst du also the laufende Entwicklung.
7. **Dokumente & Artefakte** – Berichte, Konzepte and Claude-Artefakte to Projekt. Lies sie for the Übernahme einmal durch.
8. **Customers** *(Agency → Customers)* – Alle Kunden with Kontakten, Websites and Logins. here legst du also new Kunden to.
9. **Across all projects** *(Agency → Projekte)* – Kontakte, Deals, Aufgaben and Dokumente gibt es also projektübergreifend – praktisch for the Überblick am Morgen.
10. **Hilfe ist immer da** – Weißt du on a Seite not weiter, klick oben rechts on the **?** – dort startet the passende Tour.

**What you've learned:**

- Alle Projekte and Kunden finden
- with Projekt-Wechsler and Strg+K schnell springen
- Wo the Claude-Sitzungen and Dokumente a Projekts hängen
- Projektübergreifende Listen nutzen

Mehr dazu: [Als Agentur](../README.de.md#als-agentur)

---

## Kapitel 3: Tagesroutine

the 15-Minuten-Runde jeden Morgen: Posteingang (inkl. WhatsApp and Anrufe), Aufgaben, Termine, Pipeline, Tickets – and dein eigenes Dashboard. *(ca. 20 Minuten)*

1. **Die Morgenrunde** – Jeden Morgen the same Runde, ca. 15 Minuten: 1. Dashboard, 2. Posteingang, 3. verpasste Anrufe, 4. Aufgaben, 5. Termine, 6. Pipeline – and wenn ihr Kundenservice macht: 7. Tickets. for mehreren Projekten: zuerst the Agentur-Übersicht.
2. **1. Dashboard** *(Dashboard)* – a Blick genügt: new Kontakte, Nachrichten, Termine, Umsatz. Ungewöhnliche Zahlen? Nachhaken.
3. **2. Inbox: new only** *(Conversations)* – Email, SMS, WhatsApp, Messenger, Instagram, chat and calls all land here. – *So geht's:* Click **New**.
4. **Work through them** – Top to bottom: open, reply or save as a task. Under “Drafts”, AI assistant replies and imported mail drafts wait for your approval.
5. **Reply** – At the bottom of the thread choose the channel and write. For WhatsApp the 24-hour window applies – afterwards only with a template.
6. **3. Verpasste Anrufe** *(Calls)* – who angerufen has and niemanden erreicht has – with Voicemail to Anhören. – *So geht's:* Klicke auf **Verpasst**.
7. **Call back** – „Zurückrufen“ klingelt only for dir (phone or Browser) and verbindet then.
8. **4. Aufgaben** *(Tasks)* – what is heute due, what overdue (rot)? Erledigtes abhaken, Neues with date anlegen.
9. **5. Termine** *(Calendar)* – the anstehenden Termine. after einem Termin the Status setzen (erschienen / not erschienen) – the zählt fürs Dashboard and can Workflows starten.
10. **6. Pipeline** *(Opportunities)* – Deals weiterziehen, values aktualisieren, Gewonnenes and Verlorenes markieren. a gepflegte Pipeline is deine Umsatzprognose.
11. **7. Tickets** *(Tickets)* – Macht ihr Support: „SLA zuerst“ sortieren and on „not zugewiesen“ filtern – what gefährdet is, kommt zuerst dran. Mehr in Kapitel „Service & Support“.
12. **Dein Morgen-Dashboard** *(Reports)* – under **Berichte** legst du dir with einem click a Dashboard from a Vorlage to (z. B. „Vertrieb“ or „Aktivität“) – and lässt es dir with „Per E-Mail“ jeden Morgen schicken.
13. **Alle Projekte auf einmal** *(Agency → Tasks)* – Mit mehreren Projekten: Agentur → Aufgaben zeigt alle offenen Aufgaben aller Projekte, overduee zuerst.
14. **Tipp: Push aufs Handy** *(Settings → My account)* – Schalte Push-Benachrichtigungen a, then musst du not ständig nachsehen: new Nachrichten, fällige Aufgaben, Zahlungen.

**What you've learned:**

- Die feste Reihenfolge der Morgenrunde
- Ungelesene Nachrichten and verpasste Anrufe abarbeiten
- Aufgaben and Termine in Blick behalten
- Die Pipeline pflegen
- Ein eigenes Dashboard unter Berichte nutzen

Mehr dazu: [Functions at a glance](../README.de.md#funktionen)

---

## Kapitel 4: Kunden & Projekte

Kontakt- and Firmen-Steckbriefe, eigene Objekte and Eigenschaften, Projekt-Steckbrief, Website-Überwachung, Dokumente and Claude-Artefakte. *(ca. 25 Minuten)*

1. **Einen Kunden finden** *(Contacts)* – Name, E-Mail, Telefon or Firma – the Suche findet alles. – *So geht's:* Such einen Kunden, z. B. „Anna“.
2. **Open** – a click on the Zeile öffnet the Kontakt-Steckbrief with allen Daten and the Verlauf. – *So geht's:* Klicke auf einen Kontakt.
3. **Profile** – Alle Daten, eigene Felder, Tags, „not stören“ and Aktionen: anrufen, Bewertung anfragen, invoice schreiben.
4. **History** – Alles, what with the Kunden passiert is: Nachrichten, Termine, Formulare, Käufe, Notizen, Aufgaben. Lies for wichtigen Kunden einmal alles durch.
5. **Tags** – Tags steuern Newsletter, Workflows and Kurszugänge. Ändere sie bewusst – a entfernter Tag can z. B. einen Kurszugang entziehen.
6. **Companies** *(Companies)* – Kontakte gehören to Firmen – automatisch over the Feld „Firma“ or the E-Mail-Domain. the Firmenseite zeigt alle Kontakte, Deals, Tickets and Aufgaben a Firma.
7. **Doppelte Firmen** – after a Übernahme gibt es Firmen oft doppelt („Muster GmbH“ and „Muster“). Such after the Namen and führ sie on the Firmenseite with „Zusammenführen“ zusammen.
8. **Eigene Objekte** *(Objects)* – Gibt es eigene Objekte wie Projekte, Verträge or Fahrzeuge? Sie stehen here and in the Seitenleiste – with Datensätzen and Verknüpfungen to Kontakten and Firmen.
9. **Der Projekt-Steckbrief** *(Project)* – what is the Projekt, welche Ziele, welche Links, welche Server? Halte ihn aktuell – er is the Gedächtnis the Firma.
10. **Website monitoring** – Grün = the Website antwortet. Alle 10 Minuten is geprüft; for einem Ausfall gibt es a Meldung.
11. **Website eintragen** – Fehlt the Adresse, is also the Überwachung from.
12. **Dokumente & Artefakte** – Konzepte, Berichte and Claude-Artefakte. Claude legt Berichte over the MCP-Werkzeuge direkt here ab.
13. **Alle Dokumente** *(Agency → Documents)* – Alle Dokumente aller Projekte to einem Ort – also over Strg+K to finden.
14. **Properties** *(Properties)* – Fehlt dir a Information (z. B. „Vertragsende“)? under Eigenschaften legst du eigene Felder for Kontakte, Firmen, Deals and eigene Objekte to – in Gruppen and with Hilfetext.

**What you've learned:**

- Einen Kunden finden and alles over ihn sehen
- Tags and Notizen sinnvoll nutzen
- Firmen, eigene Objekte and Eigenschaften
- Den Projekt-Steckbrief aktuell halten
- Website-Überwachung, Dokumente and Claude-Artefakte

Mehr dazu: [Funktionen: Kontakte & Projekte](../README.de.md#funktionen)

---

## Kapitel 5: Marketing

Kampagnen with the E-Mail-Designer, Social Planner, Workflows, Attribution, Affiliates, Werbung, Lead-Scoring and Marketing-Berichte. *(ca. 30 Minuten)*

1. **what läuft gerade?** – for a Übernahme zuerst schauen, what automatisch passiert: aktive Workflows, geplante Kampagnen, geplante Social-Posts. only verstehen, then ändern.
2. **Campaigns** *(Campaigns)* – Newsletter per E-Mail or SMS. Geplante Kampagnen gehen von selbst raus – prüfe, ob sie still passen.
3. **Vorlagen & Designer** – Vorlagen nutzt the Posteingang and jeder Workflow. Gestaltet are sie with the E-Mail-Designer (eigene Tour).
4. **Automations** *(Automations)* – Workflows laufen in Hintergrund – z. B. Willkommens-Mails, Erinnerungen, „Verpasster Anruf → SMS“. Status „aktiv“ heißt: läuft wirklich.
5. **the Liste check** – Öffne jeden aktiven Workflow einmal: Auslöser, Schritte, Verlauf. what niemand mehr braucht, pausieren statt delete.
6. **Social Planner** *(Social Planner)* – Geplante Posts for Instagram, Facebook, LinkedIn & Co. in Monatskalender.
7. **Woher kommen die Kunden?** *(Attribution → Report)* – Attribution zeigt Leads, Deals and Umsatz je Quelle, Kampagne or Funnel – ganz without Fremd-Tracking.
8. **Marketing** – are Meta- or Google-Ads connected: Kosten pro Lead and Umsatz pro Werbe-Euro je Kampagne. So siehst du, welche Anzeige sich lohnt.
9. **Affiliates** *(Affiliates)* – Partner, the dich empfehlen, bekommen Provision. Einmal in month: Provisionen freigeben and auszahlen.
10. **Lead scoring** *(Lead scoring)* – Punkte for passende Eigenschaften and Aktivität zeigen, who kaufbereit is. Ab a Schwelle wie MQL or SQL can a Workflow the Vertrieb informieren – prüfe, ob Regeln and Schwellen still stimmen.
11. **Marketing-Dashboard** *(Reports → Templates)* – the Vorlage „Marketing“ zeigt new Leads, Lead → Deal, Leads je Quelle and Kampagnen-Performance – with einem click as eigenes Dashboard.
12. **Tiefer einsteigen** – for jeden Bereich gibt es a Modul-Tour with Übungen: Kampagnen, E-Mail-Designer, Workflows, „Webhook empfangen“, Social Planner, Attribution, Affiliates, Lead-Scoring and Berichte.

**What you've learned:**

- what gerade to Kampagnen and Workflows läuft
- Wo Newsletter and Vorlagen gestaltet are
- Social-Posts planen
- Woher Kunden kommen and what Werbung kostet
- Welche Leads kaufbereit sind (Lead-Scoring)

Mehr dazu: [Attribution, Affiliates & Werbung](growth.de.md)

---

## Kapitel 6: Websites & funnels

Seiten-Builder, Blog, A/B-Tests, Formulare, Kalender-Buchung and eigene Domains. *(ca. 30 Minuten)*

1. **Alle Seiten** *(Funnels & websites)* – Funnels (Abfolgen wie Anmeldung → Danke) and ganze Websites. Every Karte zeigt Aufrufe and Domain.
2. **The list** – Öffne jede Website einmal and klick on „Live ↗“: Sieht alles richtig from, stimmen Impressum and Datenschutz?
3. **Edit** – Seiten bestehen from Blöcken (Hero, Text, Bild, Formular, Kalender, FAQ, Preise …) with Live-Vorschau. the Tour „Funnels & Websites“ zeigt es Schritt for Schritt.
4. **Blog** – Every Website has einen Blog (Reiter „Blog“ in Editor). Beiträge können geplant are; Claude can Entwürfe schreiben.
5. **A/B-Tests** – Je Seite kannst du zwei Versionen gegeneinander testen (Reiter „A/B-Test“) and the Gewinner with einem click live schalten.
6. **Forms** *(Forms & surveys)* – Formulare and Umfragen legen Kontakte to and starten Workflows. under „Einsendungen“ siehst du alles, what reinkam.
7. **Formular-Liste** – Achte on the Einsendungen: Kommt nichts mehr rein, is vielleicht a Formular kaputt or von the Website verschwunden.
8. **Online-Buchung** *(Calendar)* – Kalender haben a öffentliche Buchungsseite. – *So geht's:* Klicke auf **Kalender**.
9. **Buchungslink** – Diesen Link findest du on Websites, in E-Mails and beim KI-Telefonagenten. Ändere ihn not leichtfertig.
10. **Domains** *(Agency → Domains)* – Eigene Domains: A-Record beim Domain-Anbieter on the Server, HTTPS kommt von selbst. Wichtig: Domains rechtzeitig verlängern!

**What you've learned:**

- Welche Websites and Funnels es gibt and wie man sie bearbeitet
- Wo Blog and A/B-Tests stecken
- Formulare and Buchungsseiten
- Wie Domains funktionieren

Mehr dazu: [Blog & Kurse](../README.de.md#blog--kurse)

---

## Kapitel 7: Courses & community

Online-Kurse, Mitgliederbereich and Community-Gruppen – Zugang, Moderation, Mitglieder. *(ca. 15 Minuten)*

1. **Courses** *(Courses)* – Kurse with Modulen and Lektionen. Mitglieder lernen in Mitgliederbereich, without Passwort – sie bekommen einen Login-Link per E-Mail.
2. **Kursliste** – Status, Lektionen, Teilnehmer. Öffne einen Kurs, um Inhalt, Teilnehmer and Zugang to sehen.
3. **Member portal** – Adresse and Aussehen des Mitgliederbereichs. without funktionierenden E-Mail-Versand kommen no Login-Links to!
4. **Wie man Zugang bekommt** – Per Tag (z. B. kauf:kurs), beim Kauf a Produkts, per Workflow or von Hand. is the Tag entfernt, is the Zugang weg.
5. **Community** *(Community)* – Gruppen with Kanälen, Beiträgen, Terminen and Rangliste in Mitgliederbereich.
6. **Moderation** – Schau regelmäßig after Meldungen: Beiträge ausblenden, delete or Mitglieder sperren. Beiträge as Team schreibst du in the Gruppe.

**What you've learned:**

- Wie Kurse aufgebaut are and wie Mitglieder Zugang bekommen
- Den Mitgliederbereich (Login per E-Mail-Link)
- Community-Gruppen and Moderation

Mehr dazu: [Community](../README.de.md#community)

---

## Kapitel 8: Revenue

invoices & Angebote, Stripe, Produkte & Kauf-Links, Buchhaltung with Norman, Verträge. *(ca. 30 Minuten)*

1. **Invoices** *(Invoices & quotes)* – Oben: wie viel offen is and wie viel bezahlt. Einmal pro Woche: Überfälliges nachfassen.
2. **The list** – Status je invoice. a blaues **Norman**-Badge heißt: the invoice is already in the Buchhaltung.
3. **Angebote & Abos** – Angebote can the Kunde online annehmen. Abos are invoices, the sich automatisch wiederholen – prüfe, ob alle still laufen sollen.
4. **Rechnungsdaten** *(Settings → Invoices)* – Nummernkreis, USt, Zahlungsziel – and ganz wichtig: Bankverbindung and Steuernummer. Ändert sich the Konto, here anpassen.
5. **Stripe** *(Settings → Stripe)* – with Stripe zahlen Kunden per Karte, SEPA or Apple/Google Pay. „Live“ heißt echtes Geld, „Testmodus“ not.
6. **Webhook check** – Steht hier „fehlt“, werden Zahlungen nicht automatisch verbucht. Die Anleitung steht direkt darunter.
7. **Produkte & Kauf-Links** *(Products)* – Leistungen with Preisen. with Stripe has jedes Produkt einen Kauf-Link (/buy/…), optional with Order-Bump, Upsell and Rabattcodes.
8. **Buchhaltung mit Norman** – Bezahlte invoices überträgt Claude over the MCP-Werkzeuge in Norman (Buchhaltung) – inklusive receipt. Zuständig is the Claude-Sitzung or. deine Steuerberatung; prüfe monatlich, ob alle invoices the Norman-Badge haben.
9. **Contracts** *(Contracts)* – Contracts from templates, signed online, with a checksum and log. You can print signed contracts as a PDF at any time.

**What you've learned:**

- Offene and bezahlte invoices in Blick
- Rechnungsdaten and Stripe check
- Produkte, Kauf-Links and Abos
- Wie Rechnungen in die Buchhaltung (Norman) kommen
- Verträge online unterschreiben lassen

Mehr dazu: [Stripe & payments](stripe.de.md)

---

## Kapitel 9: reputation

Bewertungen sammeln, Google-Profil verbinden, auf Rezensionen antworten. *(ca. 10 Minuten)*

1. **Reviews** *(Reviews)* – Durchschnitt and Verteilung. Ziel: regelmäßig new Bewertungen – sie are the stärkste Verkaufsargument.
2. **Enquiries** – Nach jedem abgeschlossenen Auftrag eine Anfrage senden – am besten automatisch per Workflow nach dem Termin.
3. **Google** – new Google-Rezensionen erscheinen here. Beantworte jede – also the schlechten, freundlich and sachlich.
4. **Widget** – the Bewertungs-Widget zeigt gute Bewertungen on the Website. is es eingebaut? otherwise Code kopieren and in the Website einfügen.
5. **Google-Profil verbinden** *(Settings → Reviews)* – with verbundenem Unternehmensprofil antwortest du direkt from HyperLevel and veröffentlichst Google-Beiträge.

**What you've learned:**

- Bewertungsanfragen senden
- Google-Rezensionen lesen and beantworten
- Das Bewertungs-Widget

Mehr dazu: [Google-Bewertungen](self-hosting.de.md#google-bewertungen)

---

## Kapitel 10: Service & Support

Tickets and SLAs, Zuweisung, Support-Postfach, Wissensdatenbank, Zufriedenheit (CSAT/NPS) and gefährdete Kunden in Health-Score. *(ca. 20 Minuten)*

1. **Service in Überblick** – Macht the Firma Kundenservice, läuft er over Tickets: jede Anfrage with Nummer, Zuständigkeit and Frist. for a Übernahme zuerst klären: who bearbeitet Tickets – and welche Fristen wurden Kunden versprochen?
2. **Open tickets** *(Tickets)* – Filtere on „not zugewiesen“ and „SLA: Überschritten“. what dort steht, is the dringendste Baustelle – verteile es zuerst.
3. **The list** – a click öffnet the Ticket with Verlauf, Antworten, internen Notizen, SLA and Zufriedenheit. the Tour „Tickets“ zeigt alles Schritt for Schritt.
4. **Overview** *(Tickets → Overview)* – SLA-Quoten, Antwort- and Lösungszeiten, CSAT and NPS the letzten Wochen – so siehst du, wie gut the Service gerade läuft.
5. **Workload** *(Tickets → Workload)* – who has wie viele offene, dringende and overduee Tickets? is jemand überlastet or geht, verteilst du here um.
6. **SLAs & Zuweisung** *(Settings → Service)* – Welche Fristen gelten je Priorität, and zählen nur Geschäftszeiten? under „Teams & Zuweisung“ steht, who new Tickets bekommt – prüfe, ob ehemalige Mitarbeiter still in Teams are.
7. **Support mailbox** – under „E-Mail → Ticket“ steht, welche Mails to Tickets are. the Weiterleitung beim Mail-Anbieter (z. B. support@…) gehört with on the Liste the Konten.
8. **Knowledge base** *(Knowledge base)* – Hilfe-Artikel fürs öffentliche Hilfe-Center – sie helfen also beim Antworten and the KI-Assistenten. Veraltete Artikel (Preise, Abläufe) zuerst überarbeiten.
9. **Satisfaction** *(Surveys → Satisfaction (CSAT))* – after jedem gelösten Ticket bewertet the Kunde with 1–5 Smileys. Lies the schlechten Bewertungen the letzten Wochen – and ruf for Bedarf zurück.
10. **Gefährdete Kunden** *(Contacts)* – the Health-Score fasst Tickets, Bewertungen, Aktivität, offene invoices and Deals to a Ampel zusammen. Filtere on „kritisch“ – diese Kunden rufst du after the Übernahme zuerst to.

**What you've learned:**

- Wo Kundenanfragen landen and who sie bearbeitet
- SLA-Fristen, Teams and Zuweisung check
- Wissensdatenbank and Hilfe-Center aktuell halten
- Zufriedenheit messen and gefährdete Kunden erkennen

Mehr dazu: [Service: Tickets, SLAs & mehr](helpdesk.de.md)

---

## Kapitel 11: AI

KI-Assistent in Posteingang and Chat, KI-Telefonagent and the Claude-Werkzeuge (MCP). *(ca. 20 Minuten)*

1. **AI assistant** *(Settings → AI assistant)* – Claude schlägt in Posteingang Antworten vor, fasst zusammen and can in Website-Chat antworten. Oben: to/from, Modell, Verbrauch.
2. **Schlüssel & Kosten** – the Anthropic-Schlüssel läuft over a Anthropic-Konto the Firma – prüfe, wem es gehört and wohin the invoice geht.
3. **Wissen pflegen** – Ändern sich Preise, Leistungen or Öffnungszeiten, here nachziehen – otherwise erzählt the Assistent Altes.
4. **In the inbox** *(Conversations)* – suggestions erscheinen neben dem Verlauf. Gesendet wird nie automatisch.
5. **AI phone agent** *(Settings → Telephony)* – Nimmt Anrufe to, bucht Termine and nimmt Nachrichten on. after jedem Anruf gibt es a Zusammenfassung am Kontakt.
6. **Claude-Werkzeuge (MCP)** *(Agency → API & MCP)* – over MCP arbeitet Claude direkt with HyperLevel: Kontakte, Deals, Posteingang, Blog-Entwürfe, Berichte, Buchhaltung. Every Änderung steht in Protokoll.
7. **Claude sessions** – Entwicklung and größere Aufgaben laufen in Claude-Sitzungen je Projekt (Projekt → Claude-Sitzungen). Dort steht also, woran zuletzt gearbeitet wurde.

**What you've learned:**

- what the KI-Assistent darf and what not
- Wissen and Limit pflegen
- Wie der KI-Telefonagent arbeitet
- Wie Claude over MCP with the Firma arbeitet

Mehr dazu: [AI assistant](ai-assistant.de.md)

---

## Kapitel 12: Settings & Integrationen

Kanäle, Telefonie, Stripe, Integrations-Katalog, Zapier/Make/n8n, HubSpot-Import, OAuth, Todoist, Supabase, Android-App, SaaS, White-Label, Domains, Snapshots. *(ca. 45 MinutenFor the Agency)*

1. **Ein Wort zu Geheimnissen** – In allen Settings gilt: Gespeicherte Passwörter, Tokens and Schlüssel are never wieder angezeigt. Musst du einen ändern, enter du einfach the neuen a – the alten brauchst du not.
2. **Firmendaten** *(Settings → Company)* – Name, Adresse, Telefon, E-Mail for Team-Benachrichtigungen – for a Übernahme meist the Erste, what sich ändert.
3. **Sending email** *(Settings → Email & SMS)* – „Nur speichern“ heißt: Es geht no E-Mail raus. Prüfe, dass SMTP set up is and schick dir a Testnachricht.
4. **Channels** *(Settings → Channels)* – WhatsApp, Messenger and Instagram over the Meta-App. the Tokens gehören to einem System-Benutzer in Meta Business Manager the Firma.
5. **Telephony** *(Settings → Telephony)* – Twilio-Zugang and Nummer, Weiterleitung, Voicemail, Browser-Telefon and KI-Telefonagent.
6. **Stripe** *(Settings → Stripe)* – the Stripe-Konto des Sub-Accounts. Zugang to Stripe-Dashboard gehört in the Passwort-Manager.
7. **Integrations-Katalog** *(Apps)* – the Katalog zeigt je Sub-Account, welche Integrationen set up, unvollständig or offen are – with direktem Weg zur Einstellung. Ideal as Checkliste for the Übernahme.
8. **Zapier, Make & n8n** *(Settings → API & webhooks)* – Welche Automatisierungs-Tools hängen am System? Jedes Abo zeigt Quelle and letzte Antwort. Unbekanntes pausieren – and klären, wem the Zapier-, Make- or n8n-Konto gehört.
9. **Umzug aus HubSpot** *(Settings → Import)* – Kommt the Firma from HubSpot (or GoHighLevel)? here holst du the Daten herüber – with Probelauf and mehrfach ausführbar. Danach the HubSpot-Token wieder trennen.
10. **Google & Microsoft** *(Agency → Integrations)* – the OAuth-Apps the Agentur for Kalender-Sync and Google-Profil. Sie gehören to einem Google-Cloud- or. Microsoft-Konto the Firma.
11. **Mail Boxes** – IMAP-Abgleich the Postfächer with Regeln, welche Mail in welches Projekt kommt.
12. **Todoist** – Abgleich the Aufgaben with Todoist – läuft with the Todoist-Konto, dessen Token here hinterlegt is. for einem Wechsel: neuen Token eintragen.
13. **Supabase-Spiegel** – Spiegelt Daten in a Supabase-Datenbank for andere Projekte. not genutzt? Einfach from lassen.
14. **App for your phone** *(Settings → My account)* – the Android-App bringt Posteingang, Aufgaben, Zahlen and Widgets aufs phone (QR-Code under „Zur App“, gekoppelte Handys under „Geräte (App)“ – fremde abmelden). on iPhone and iPad läuft HyperLevel as Web-App from Home-Bildschirm, with Mitteilungen and Zahl on the Symbol.
15. **SaaS-Modus** *(Agency → SaaS)* – Verkauft HyperLevel as Abo to Kunden – with eigenem Agentur-Stripe. Prüfe the current Kunden-Abos.
16. **White-Label** *(Agency → White-Label)* – Name, Logo, Farbe, Login-Texte and **Support-E-Mail** – the solltest du for the Übernahme on dich ändern.
17. **Domains** *(Agency → Domains)* – Alle Domains mit Status. Die Domains selbst liegen beim Domain-Anbieter – Ablaufdaten im Kalender eintragen!
18. **Snapshots** *(Agency → Snapshots)* – Startpakete for new Kunden. Exportiere deine wichtigsten Snapshots einmal as file – the is zugleich a Sicherung deiner Vorlagen.

**What you've learned:**

- Welche Integrationen es gibt and wo sie eingestellt are
- Dass Geheimnisse nie wieder angezeigt werden – nur ersetzt
- Automatisierungs-Tools, Importe and gekoppelte Handys check
- Agentur-weite Settings: White-Label, Domains, SaaS, Snapshots

Mehr dazu: [Betrieb & Integrationen](self-hosting.md)

---

## Kapitel 13: Operations

Backups, Protokoll, the wöchentliche Server-Ressourcen-Routine and what to tun is, wenn a Website down is. *(ca. 20 MinutenFor the Agency)*

1. **Backups** *(Settings → Sub-accounts)* – Täglich automatisch, the letzten 14 bleiben on the Server. Lade jetzt eins herunter and leg es to einen zweiten Ort – monatlich wiederholen. – *So geht's:* Klicke auf **Jetzt herunterladen**.
2. **Was im Backup ist** – the komplette Datenbank (alle Sub-Accounts, Kontakte, invoices …). Bilder and Uploads liegen zusätzlich in Datenordner des Servers – the sichert the Server-Anbieter with.
3. **Das Protokoll** *(Agency → Log)* – Every Änderung with Zeit, Person and Weg (Oberfläche, API, MCP). Wenn etwas „von allein“ anders is, findest du here the Ursache.
4. **Wöchentliche Server-Routine** – Einmal pro Woche (10 Minuten): 1) Letztes Backup von heute? 2) Alle Websites grün? 3) in Server-Panel (z. B. Hostinger → VPS) CPU, Arbeitsspeicher and Speicherplatz ansehen – over 80 % Speicher heißt: alte Backups/Logs aufräumen or Paket vergrößern. 4) Gibt es Warnungen beim Domain- or Server-Anbieter?
5. **Website down – Schritt 1** *(Agency → Projekte)* – a roter Punkt heißt: the Website antwortet not. Öffne sie selbst in Browser (also am phone without WLAN) – vielleicht war es nur kurz.
6. **Website down – Schritt 2** – Dauert es to: Beim Domain-Anbieter check, ob the Domain bezahlt is and the A-Record on the Server zeigt. then in Server-Panel check, ob the Server läuft – notfalls neu starten.
7. **Website down – Schritt 3** – Hilft the not: Öffne the Claude-Sitzung des Projekts (Strg+K → „Claude: …“) and beschreib, what du siehst. Kunden kurz informieren – ehrlich and with a Zeitangabe.
8. **Meldungen aufs Handy** *(Settings → My account)* – with Push erfährst du immediately, wenn a Website ausfällt – and wenn sie wieder läuft.
9. **Updates** – new Versionen von HyperLevel spielt a Entwickler or. Claude a (siehe Claude-Sitzung). Vorher immer a Backup anlegen; Datenbank-Änderungen laufen beim Start automatisch.

**What you've learned:**

- Backups herunterladen and sicher ablegen
- in Protokoll nachvollziehen, who what geändert has
- The weekly server routine
- Der Notfallplan bei einer ausgefallenen Website

Mehr dazu: [Backup](../README.de.md#backup)

---

## Kapitel 14: Abschluss-Checkliste

Alles abhaken: Zugänge, Versand, Zahlungen, Backups, Websites, Automationen – then is the Firma übernommen. *(ca. 15 MinutenFor the Agency)*

1. **The handover status** *(Academy)* – Geh die offenen Punkte von oben nach unten durch. Jeder Punkt hat einen Link dorthin, wo er erledigt wird.
2. **Additions** – Alle Passwörter in Passwort-Manager, 2FA for allen Admins, alte Zugänge, Schlüssel and fremde Handys (Geräte the App) entfernt, Konten for Domain-, Server-, Zahlungs- and KI-Anbietern on dich umgestellt.
3. **☐ Versand** – E-Mail-Versand set up and with a Testnachricht geprüft; SMS/WhatsApp, falls genutzt, ebenfalls.
4. **☐ Geld** – Bankverbindung and Steuernummer on invoices stimmen, Stripe-Webhook set up, Abos geprüft, Buchhaltung (Norman) on the Stand.
5. **☐ Sicherheit des Betriebs** – a Backup liegt außer Haus, alle Websites are grün, Domains verlängert, the wöchentliche Server-Routine steht in Kalender.
6. **☐ Automatik** – Du kennst alle aktiven Workflows, geplanten Kampagnen/Posts, Berichte per E-Mail and the Abos von Zapier, Make or n8n. what not mehr passen soll, is pausiert.
7. **☐ Service** – Offene Tickets are verteilt, SLA-Ziele and Teams stimmen, the Support-Postfach leitet to HyperLevel weiter and the Hilfe-Artikel are aktuell.
8. **☐ Kunden & Team** – Support-E-Mail and Absender on dich geändert, Team informiert, wichtigste Kunden persönlich kontaktiert.
9. **The manual** *(Academy → Handbook)* – Druck dir the Handbuch from or speichere es as PDF – for the Ordner in Büro.
10. **Geschafft!** *(Academy)* – Du hast the Firma übernommen. 🎉 the Modul-Touren bleiben to Nachschlagen – and the **?** oben rechts hilft on jeder Seite.

**What you've learned:**

- Alle Zugänge gehören dir and are gesichert
- Versand, Zahlungen and Backups funktionieren
- Du weißt, what automatisch passiert and wo du nachsiehst
- Das Handbuch liegt ausgedruckt bereit

Mehr dazu: [Handbook](handbook.de.md)

---

## Anhang: Alle Modul-Touren

Neben the Gesamt-Guide gibt es for jeden Bereich a kurze Tour (5–15 Schritte). Du findest sie in the Akademie or over the **?** oben rechts on jeder Seite.

### First steps

- **Finding your way around** (10 Schritte, ca. 5 Min.) – Menu, project switcher, search, Ctrl+K and the “?” – the interface in five minutes.
- **The Academy & the practice firm** (7 Schritte, ca. 4 Min.) – Full guide, module tours, badges, handover status and the handbook.
- **Undo, History, and Trash** (8 Schritte, ca. 3 Min.) – Every change can be undone: the notice after the change, Ctrl+Z, history and trash.
- **Fehler melden & Wunschliste** (15 Schritte, ca. 4 Min.) – Einen error with Screenshot melden, Antworten under „Meine Meldungen“ lesen and for new Funktionen abstimmen.

### Kurs: Deine Firma führen

- **Firmen-Setup: Branding, Team, Rechte, Steuerdaten** (6 Schritte, ca. 15 Min.) – Firmendaten, Logo and Farben, Steuer- and Rechnungsdaten, the Team with the richtigen Rechten – the Fundament for alles Weitere.
- **Vertrieb: Pipeline, Lead-Scoring, Sequenzen, Angebote** (6 Schritte, ca. 15 Min.) – from Interessenten to Kunden: a Pipeline, the to your Verkaufsprozess passt, Lead-Scoring, persönliche Sequenzen and Angebote with Unterschrift.
- **Marketing: Funnels, Formulare, E-Mail, Social, Attribution** (6 Schritte, ca. 15 Min.) – Landingpage and Warteliste, Formulare with Double-Opt-in, Newsletter, Social Planner and the Frage, welcher Kanal wirklich Kunden bringt.
- **Kundenservice: Posteingang, Helpdesk, SLAs, Wissensdatenbank** (6 Schritte, ca. 15 Min.) – Alle Kanäle in einem Posteingang, Tickets with SLA, a Wissensdatenbank, the Fragen beantwortet, bevor sie gestellt are.
- **Finanzen: Rechnungen, SEPA, Mahnwesen, DATEV, Gewinnrechner** (6 Schritte, ca. 20 Min.) – invoices with XRechnung/ZUGFeRD, Lastschrift per SEPA, automatisches Mahnwesen, DATEV-Export, Buchhaltung light and the Gewinnrechner for deine Preise.
- **Projekte & Zeit** (6 Schritte, ca. 10 Min.) – Aufgaben, Projekte, wiederkehrende Routinen and Zeiterfassung – damit the Roadmap and deine Woche not in Kopf leben.
- **KI-Mitarbeiter & Automatisierung** (6 Schritte, ca. 15 Min.) – Workflows, the dir Routine abnehmen, and KI-Agenten with klaren Grenzen: Entwürfe, Freigaben, Protokoll – nichts geht ungeprüft to Kunden.
- **Kennzahlen & Wochen-Routine** (6 Schritte, ca. 15 Min.) – the CEO-Cockpit with MRR, ARR, Testphasen, Conversion, Kündigungen, Quellen and SLA – and a Wochen-Review in 30 Minuten.
- **Datenschutz & Compliance: DSGVO, AVV, Aufbewahrung, GoBD** (6 Schritte, ca. 15 Min.) – Einwilligungen with Nachweis, Auftragsverarbeitung, Löschfristen and unveränderbare receipts – what the App übernimmt and what du selbst regeln musst.
- **Skalieren: Team, Rollen, Snapshots, Agentur-Modus** (6 Schritte, ca. 15 Min., Agentur) – Wenn es mehr is: Rollen statt Einzelrechte, Vorlagen statt Handarbeit, Agentur-Modus for Partner – and when du einstellst statt automatisierst.

### Kunden & Tagesgeschäft

- **Reading the dashboard** (7 Schritte, ca. 3 Min.) – Metrics, new contacts, appointments, pipeline and lead sources at a glance.
- **Projekt-Steckbrief & Website-Überwachung** (11 Schritte, ca. 5 Min.) – Status, Website-Check alle 10 Minuten, Ziele, Dokumente, Claude-Sitzungen and Server-Hinweise je Projekt.
- **Inbox: every message in one place** (7 Schritte, ca. 5 Min.) – Email, SMS, chat, WhatsApp, Messenger, Instagram and calls – read, filter, reply.
- **Anrufe & Browser-Telefon** (7 Schritte, ca. 4 Min.) – Anrufliste, verpasste Anrufe, Voicemails, Zurückrufen and Telefonieren direkt in Browser.
- **Kalender & Online-Buchung** (9 Schritte, ca. 6 Min.) – Termine sehen, Kalender with Buchungsseite anlegen, Verfügbarkeit and Erinnerungen einstellen.
- **Kalender-Sync mit Google & Outlook** (7 Schritte, ca. 4 Min.) – the eigenen Google- or Outlook-Kalender verbinden, damit nichts doppelt booked is.
- **Manage contacts** (13 Schritte, ca. 7 Min.) – Search, filter, create, apply tags, read the timeline, import and export.
- **Pipeline & Deals** (10 Schritte, ca. 5 Min.) – Deals als Karten durch die Stufen ziehen, Werte pflegen, gewonnen/verloren markieren.
- **Tasks** (7 Schritte, ca. 3 Min.) – To-dos anlegen, with Fälligkeit versehen, abhaken – also am Kontakt.
- **Power dialler: work through call lists** (7 Schritte, ca. 6 Min.) – Build a call list from smart lists or tags, call contact by contact, record the outcome, arrange callbacks – while automatically respecting consent, “Do not disturb” and calling hours.
- **Team inbox: assign, snooze, note** (13 Schritte, ca. 7 Min.) – Who does what: views, assignees, status, snoozing, internal notes, response deadlines and the rules for new conversations.
- **Team calendars: round robin, questions, payment, video** (13 Schritte, ca. 8 Min.) – Share bookings across the team, ask questions, take payment at booking, create video links and use routing forms.
- **Projektplanung: Projekte, Board & Gantt** (15 Schritte, ca. 8 Min.) – Projekte with Aufgaben, Unteraufgaben and Abhängigkeiten planen – as Liste, Board, Kalender or Gantt-Diagramm.
- **Time tracking: timer, timesheets, billing** (14 Schritte, ca. 6 Min.) – Track time with a timer or log it afterwards, approve weeks, analyse reports and turn billable hours into invoices.
- **Berichte & Dashboards** (11 Schritte, ca. 7 Min.) – Dashboard from Vorlage, Zeitraum and Filter, teilen, per E-Mail verschicken – and eigene Berichte bauen.
- **Companies** (12 Schritte, ca. 6 Min.) – Company list with views, automatic matching by email domain, the company page with links – and merging duplicates.
- **Own properties & links** (14 Schritte, ca. 7 Min.) – Eigene Datensatz-Typen wie Fahrzeuge or Verträge: Objekt-Builder, Datensätze and Verknüpfungen with Labels.
- **Eigenschaften & Gruppen** (12 Schritte, ca. 5 Min.) – Eigene Felder for Kontakte, Firmen, Deals and eigene Objekte – in Gruppen, with Typ and Hilfetext – and the Labels for Verknüpfungen.
- **Wiki: capture team knowledge** (12 Schritte, ca. 7 Min.) – Pages in spaces and hierarchies, with live cards from the CRM, checklists, comments, version history and sharing links.
- **Team chat: coordinate quickly** (9 Schritte, ca. 6 Min.) – Channels, direct messages and threads — with CRM cards, commands such as /task, and the AI agent.
- **Living Boards: your workspace, the way you want it** (12 Schritte, ca. 7 Min.) – Build your own home screen from blocks – by dragging or by telling the board what you want to see – with history and undo.
- **Sequences: reach out to prospects in multiple steps** (11 Schritte, ca. 7 Min.) – From your own mailbox: emails, tasks and calls with wait times – and stops automatically as soon as someone replies.
- **Quotas, duplicates and access** (10 Schritte, ca. 8 Min.) – Targets and leaderboard for your team, clean duplicate contact merging and record-level access rules.

### Marketing

- **Kampagnen & Newsletter** (11 Schritte, ca. 7 Min.) – E-Mail- or SMS-Newsletter to Tags or Smart Lists – with Testversand and Planung.
- **E-Mail-Marketing: Segmente, Tests & Zustellbarkeit** (13 Schritte, ca. 8 Min.) – Fertige Vorlagen, Zielgruppen after Verhalten, A/B-Tests, Bestzeit-Versand and Zustellbarkeit – for mehr Öffnungen and weniger Spam-Ordner.
- **Email designer** (10 Schritte, ca. 6 Min.) – Schöne E-Mails per Drag & Drop: Abschnitte, Blöcke, Vorschau am phone, Testmail.
- **Automationen (Workflows)** (11 Schritte, ca. 8 Min.) – Auslöser → Aktionen: automatisch E-Mails senden, Tags setzen, Aufgaben anlegen, warten, verzweigen.
- **Social Planner** (5 Schritte, ca. 4 Min.) – Posts for Instagram, Facebook, LinkedIn & Co. planen – in Monatskalender.
- **Video studio** (8 Schritte, ca. 5 Min.) – from langen Videos KI-gewählte Shorts with Untertiteln – check, anpassen and in Social Planner einplanen.
- **Attribution & advertising** (9 Schritte, ca. 6 Min.) – Where leads and revenue come from – UTM, campaigns, funnels – plus cost per lead and ROAS from Meta/Google Ads.
- **Affiliates (Partnerprogramm)** (8 Schritte, ca. 5 Min.) – Partner empfehlen dich with eigenem Link – Provisionen freigeben and auszahlen.
- **Workflows: finding and configuring steps** (12 Schritte, ca. 6 Min.) – Over 130 actions and over 140 triggers: picker with search and help, forms per step, triggers by topic and filters for every trigger.
- **Workflows: testing, versions and exchange** (9 Schritte, ca. 5 Min.) – Test with sample data, read the log per step, publish drafts, restore versions and exchange workflows as JSON.
- **Lead-Scoring: MQL & SQL** (12 Schritte, ca. 7 Min.) – Punkte for passende Eigenschaften and Aktivität, Schwellen wie MQL and SQL, Zerfall – and the Score to Kontakt and Kontaktliste.
- **Canvas: zeichnen, planen, gestalten** (15 Schritte, ca. 8 Min.) – Infinite boards with shapes, arrows, notes and designs – with live cards from the CRM, AI drawing and collaboration.
- **Anzeigen: Meta & Google** (15 Schritte, ca. 8 Min.) – Kampagnen for Facebook, Instagram and Google direkt in HyperLevel anlegen, check, steuern – alles startet pausiert, Geld fließt only after deiner Bestätigung.
- **Webinare: Automatisiert anmelden and verkaufen** (15 Schritte, ca. 8 Min.) – a Video to Termin abspielen, Anmeldungen einsammeln, erinnern, Fragen and Angebot einblenden – and sehen, who wie lange dabei war.
- **Comment to DM on Instagram and Facebook** (9 Schritte, ca. 6 Min.) – On a keyword in a comment, reply publicly, send the link privately and create the contact.
- **„Webhook empfangen“ in Workflows** (10 Schritte, ca. 6 Min.) – Daten from Shops, Typeform & Co. per Webhook annehmen: geheime URL, Test-Daten, Feldzuordnung and Signatur.

### Websites, Kurse & Community

- **Funnels & Websites bauen** (13 Schritte, ca. 8 Min.) – Landingpages and ganze Websites from Blöcken – with Live-Vorschau, SEO and eigener Domain.
- **Website-Baukasten: Vorlagen, Abschnitte & Design** (9 Schritte, ca. 9 Min.) – from a von 23 Vorlagen starten, Abschnitte with Spalten ziehen, for phone and Tablet feinschleifen, Farben and Kopfzeile einmal for the ganze Website festlegen.
- **Sammlungen, Weiterleitungen & Statistik** (7 Schritte, ca. 8 Min.) – Team, Projekte or Produkte as Sammlung pflegen, alte Adressen weiterleiten and je Schritt sehen, wo Besucher abspringen.
- **Blog schreiben** (6 Schritte, ca. 5 Min.) – Beiträge in Markdown with Titelbild – Entwurf, geplant or veröffentlicht, with RSS and Sitemap.
- **A/B-Tests** (5 Schritte, ca. 5 Min.) – Zwei Versionen a Seite gegeneinander testen – with Ziel, Aufteilung and Gewinner per click.
- **Forms & surveys** (14 Schritte, ca. 8 Min.) – Felder bauen, Leads ins CRM schicken, Workflows starten, einbetten – also Frage for Frage, with Punkten and fertigen Vorlagen.
- **Kurse & Mitgliederbereich** (14 Schritte, ca. 9 Min.) – Online-Kurse with eigenem Video, Modulen and Lektionen – Zugang per Tag, Kauf, Workflow or von Hand; Lernpfade, Cohorts, Diskussion and Auswertung.
- **Community** (15 Schritte, ca. 10 Min.) – Gruppen with Kanälen, Beiträgen, Terminen, Punkten and Rangliste – with öffentlicher Beitrittsseite, Bezahl-Stufen, Zahlen, Challenges, Live-Calls and Nachrichten.
- **Quizzes, assignments and certificates** (10 Schritte, ca. 8 Min.) – Wissen check, Aufgaben abnehmen and Zertifikate with PDF and Prüfseite ausstellen.

### Revenue

- **Invoices & quotes** (15 Schritte, ca. 7 Min.) – Create and finalise invoices, send as PDF/XRechnung, record payments and issue cancellations or credit notes.
- **Products & buy links** (7 Schritte, ca. 5 Min.) – Create services with prices and sell them via Stripe as a /buy/… checkout page, including order bump and upsell.
- **Stripe verbinden & Order-Bumps** (5 Schritte, ca. 5 Min.) – Online-Zahlung per Karte, SEPA, Apple/Google Pay – Schlüssel, Webhook, Testmodus, Order-Bump and Upsell.
- **Sign contracts online** (5 Schritte, ca. 4 Min.) – Templates with placeholders, signing link, checksum and audit log.
- **Buchhaltung light: Belege, Buchungen, DATEV** (14 Schritte, ca. 8 Min.) – receipts sammeln, bookings vorbereiten, Bank abgleichen and alles the tax adviser übergeben – without zertifizierte Software to ersetzen.
- **Inventory & purchasing** (11 Schritte, ca. 6 Min.) – Articles, stock and storage locations, minimum stock alerts, supplier purchase orders, stocktakes and inventory valuation.
- **Profit calculator** (15 Schritte, ca. 8 Min.) – What do you earn at which price and how many customers – after all costs, fees and taxes? Change the figures; the table recalculates immediately.
- **Payment plans: customers pay in instalments** (8 Schritte, ca. 5 Min.) – Attach an instalment plan to a product, offer it on the checkout page and track payment progress.
- **Collections: failed payments and overdue invoices** (14 Schritte, ca. 8 Min.) – Catch failed subscription payments, follow up on overdue invoices, and let customers manage their own subscription.
- **SEPA: Direct debit without a payment provider** (12 Schritte, ca. 7 Min.) – Collect mandates, collect open invoices via direct debit, record returns and generate bank transfer files for suppliers.
- **Quotes: from deal to signature** (11 Schritte, ca. 8 Min.) – Deal line items, a quote with options and deposit, online signature and invoice.
- **Buchhaltung: Lexware Office & sevDesk** (6 Schritte, ca. 4 Min.) – Festgeschriebene invoices gehen von selbst to Lexware Office or sevDesk, Zahlungseingänge kommen zurück – and gewonnene Deals on Wunsch to Google Ads.

### reputation

- **Bewertungen sammeln** (7 Schritte, ca. 4 Min.) – Bewertungsanfragen senden: 4–5★ gehen to Google, Kritik bleibt intern – plus Widget for the Website.
- **Google-Unternehmensprofil** (5 Schritte, ca. 4 Min.) – Profil verbinden: alle Rezensionen, direkt antworten, Google-Beiträge veröffentlichen.

### Service & Support

- **Tickets: handle customer requests** (14 Schritte, ca. 8 Min.) – Filter, saved views, create a ticket, reply or write notes, monitor SLAs — plus team overview and workload.
- **Wissensdatenbank & Hilfe-Center** (11 Schritte, ca. 6 Min.) – Hilfe-Artikel in Kategorien schreiben, veröffentlichen and in öffentlichen Hilfe-Center zeigen – also as Vorschlag beim Antworten.
- **Umfragen (CSAT & NPS) and Health-Score** (9 Schritte, ca. 6 Min.) – Zufriedenheit after gelösten Tickets, Weiterempfehlung per NPS-Umfrage and the Kunden-Ampel from allen Signalen.
- **Service einrichten: SLAs, Teams & Zuweisung** (12 Schritte, ca. 10 Min.) – SLA-Ziele and Geschäftszeiten, Ticket-Pipelines, Teams and Zuweisungsregeln, E-Mail → Ticket, Antworten, CSAT, Portal and Health-Score.

### AI

- **Analyse conversations: summary, tasks, scorecards** (9 Schritte, ca. 6 Min.) – Transcribe and analyse recorded calls and meeting recordings: summary, tasks, sentiment, talk share, filler words – and score with scorecards.
- **KI-Assistent einrichten** (10 Schritte, ca. 6 Min.) – Claude schlägt Antworten vor, fasst zusammen, betreut the Website-Chat – with eigenem Schlüssel and Monatslimit.
- **AI phone agent** (6 Schritte, ca. 5 Min.) – Claude nimmt Anrufe to, bucht Termine, nimmt Nachrichten on and verbindet weiter.
- **KI-Werkzeuge verbinden (Codex, ChatGPT, Claude)** (10 Schritte, ca. 5 Min.) – Codex, Claude Code, Cursor, ChatGPT and Claude.ai arbeiten direkt with HyperLevel – per eigenem Schlüssel or per Anmeldung (OAuth).
- **Claude-Werkzeuge (MCP)** (5 Schritte, ca. 4 Min., Agentur) – Claude & Co. arbeiten direkt with HyperLevel: Kontakte, Deals, Posteingang, Blog-Entwürfe, Berichte.
- **The AI agent** (10 Schritte, ca. 5 Min.) – a KI-Mitarbeiter on jeder Seite: sucht, fasst zusammen, legt to and erledigt Aufgaben – with Bestätigung vor Änderungen.
- **AI providers (BYOK)** (8 Schritte, ca. 4 Min.) – Jedes Modell with your eigenen Schlüssel: OpenAI, Anthropic, Gemini, OpenRouter, Groq, lokale Modelle, fal.ai, kie.ai and mehr.
- **AI Studio: Apps im Chat bauen (Beta)** (5 Schritte, ca. 3 Min.) – with your eigenen Claude-, OpenAI- or OpenRouter-Key kleine Apps and Websites in Chat bauen, in the Vorschau check and under a eigenen Adresse veröffentlichen.
- **Media studio: Images, Videos & Speech** (12 Schritte, ca. 5 Min.) – Generate images, videos, music and speech with your own AI providers (fal.ai, kie.ai, Replicate, OpenAI, Gemini, ElevenLabs …) – using any model.
- **Workshop: Bringing your ideas to life** (15 Schritte, ca. 6 Min.) – A wish is a plan; once you’ve confirmed it, it’ll become a feature or a custom plugin – just for you, to start with.
- **Marketplace: Discover and install plugins** (8 Schritte, ca. 4 Min.) – Plugins with categories, search, live preview and reviews – install them using a clear list of permissions.
- **Stimme & Spracherkennung** (10 Schritte, ca. 6 Min.) – Eigene Stimme for Telefonagent and KI-Agent, Mikrofon-Taste, Voicemail as Text – with your Anbieter (ElevenLabs, OpenAI, Deepgram, lokal …).
- **Workflows mit KI bauen** (8 Schritte, ca. 5 Min.) – Einen Ablauf in Alltagssprache beschreiben, the Vorschlag check and as Entwurf speichern.

### Settings & Kanäle

- **Phone menu, schedules and queues** (9 Schritte, ca. 7 Min.) – Greet callers with an announcement, route by key press, respect opening hours and holidays, ring groups and queues – and test the flow beforehand.
- **Buy numbers, assign them and calls by source** (5 Schritte, ca. 6 Min.) – Buy and release Twilio numbers, give each number a destination, tracking numbers per campaign and pool numbers for the website – with a report of calls by source.
- **Postfach verbinden: Gmail & Outlook** (12 Schritte, ca. 5 Min.) – Gmail or Outlook direkt verbinden: Mails in Posteingang, from HyperLevel in selben Thread antworten, archivieren, Labels, Entwürfe and geplantes Senden.
- **Space mode and XR: work with gaze, pinch and glasses** (9 Schritte, ca. 5 Min.) – Large targets for Vision Pro, Quest and Android XR, up to four pages side by side on an ultrawide display – and boards as floating panels in space.
- **Dein Konto absichern** (6 Schritte, ca. 4 Min.) – Passwort, Zwei-Faktor-Login, angemeldete Geräte and hell/dunkel.
- **Customise appearance** (11 Schritte, ca. 5 Min.) – Theme, Akzentfarbe, Bereichsfarben, schmale Seitenleiste, Icon-Pack and welche Bereiche in Menü stehen.
- **App & Push-Benachrichtigungen** (5 Schritte, ca. 3 Min.) – HyperLevel as App installieren and Push for Nachrichten, Website-Ausfälle, Aufgaben and Zahlungen.
- **Settings: the Grundlagen** (11 Schritte, ca. 7 Min.) – Firmendaten, E-Mail- and SMS-Versand, Rechnungsdaten, eigene Felder & Tags, API.
- **Consent & legal** (11 Schritte, ca. 8 Min.) – Einwilligungen nachweisbar einholen, Cookie-Banner, Rechtstexte and Bestellseite after deutschem Recht – as Entwurf, not as Rechtsberatung.
- **Kanäle: WhatsApp, Messenger, Instagram** (5 Schritte, ca. 5 Min.) – the Meta-App verbinden, damit WhatsApp-, Messenger- and Instagram-Nachrichten in Posteingang landen.
- **Weitere Kanäle: Telegram, Discord, Slack, Push** (7 Schritte, ca. 6 Min.) – Telegram-Bot, Discord-Community, Slack fürs Team and Browser-Push to Kontakte verbinden.
- **Telefonie & Browser-Telefon** (5 Schritte, ca. 6 Min.) – Twilio verbinden, Weiterleitung, Geschäftszeiten, Voicemail – and Telefonieren in Browser.
- **Website chat** (5 Schritte, ca. 3 Min.) – Chat-Blase for jede Website – Nachrichten landen in Posteingang, optional antwortet the KI-Assistent.
- **Team & Zugänge** (6 Schritte, ca. 4 Min., Agentur) – Mitarbeiter and Kunden-Logins anlegen, Rechte je Bereich vergeben, 2FA zurücksetzen.
- **Dein Cloud-Konto** (11 Schritte, ca. 5 Min.) – Nur for gehostete Konten: Tarif and invoices, Team, Verbrauch, Datenexport and Konto delete.
- **Switching over: from your previous tool to here** (14 Schritte, ca. 7 Min.) – Bring contacts, deals, tickets, projects, wiki pages, tables, forms, appointments and more from 24 tools — from Mailchimp to sevDesk — with preview, dry run and undo.
- **Check email delivery** (9 Schritte, ca. 5 Min.) – Check SPF, DKIM, DMARC and MX for your sender domain and copy any missing DNS records — so campaigns do not land in spam.
- **Knowledge memory (Cognee)** (9 Schritte, ca. 5 Min.) – Einen Wissensgraph from Wiki, Notizen, Tickets & Co. befragen – nur with the, what dein Sub-Account ausdrücklich freigibt, with Schwärzung and Löschung.
- **Integrations-Katalog & Apps** (7 Schritte, ca. 4 Min.) – what connected is and what still geht: alle Integrationen with Status, Anleitung and direktem Weg zur Einrichtung.
- **Composio: 250+ Apps verbinden** (9 Schritte, ca. 6 Min.) – Slack, HubSpot, Shopify, Google Sheets & Co. over Composio verbinden, in Workflows nutzen, App-Ereignisse empfangen and for KI & MCP freigeben.
- **Nango: Apps mit eigenen OAuth-Apps** (7 Schritte, ca. 5 Min.) – Hunderte APIs over Nango verbinden – the Agentur richtet einmal je Anbieter a OAuth-App a, Sub-Accounts klicken nur „Verbinden“.
- **Externe MCP-Server als Werkzeuge** (8 Schritte, ca. 6 Min.) – GitHub, Notion, Linear, Zapier & Co. over MCP anbinden: Werkzeuge freigeben, in Workflows and in KI-Agenten nutzen, to Claude and Codex weitergeben.
- **Zapier, Make & n8n (REST-Hooks)** (7 Schritte, ca. 5 Min.) – API-Schlüssel je Tool, Sofort-Auslöser per REST-Hook, Zustell-Protokoll and the API-Referenz.
- **Umzug aus HubSpot** (8 Schritte, ca. 5 Min.) – Kontakte, Firmen, Deals, Notizen, Aufgaben, Aktivitäten and Tickets from HubSpot holen – with Probelauf and Fortschritt.
- **App fürs phone & Widgets** (7 Schritte, ca. 4 Min.) – the Android-App installieren and koppeln, gekoppelte Geräte verwalten, Widgets and Benachrichtigungen.
- **iPhone & iPad: HyperLevel als App** (9 Schritte, ca. 4 Min.) – to Home-Bildschirm hinzufügen, Mitteilungen and Zahl on the Symbol einschalten, iPad-Ansicht and Tastaturkürzel.

### Agentur & Betrieb

- **People: leave, absences, employees** (13 Schritte, ca. 7 Min.) – Request and approve leave, team calendar, staff records with protected salary fields and checklists for joiners and leavers.
- **Agency Overview** (7 Schritte, ca. 5 Min., Agentur) – Alle Projekte with Kennzahlen and Website-Status, projektübergreifende Kontakte, Deals, Aufgaben and Dokumente.
- **Kunden & Snapshots** (5 Schritte, ca. 4 Min., Agentur) – Neue Kunden in Sekunden: Sub-Account aus einem Startpaket, Kunden-Login, eigenes Branding.
- **SaaS-Modus** (5 Schritte, ca. 5 Min., Agentur) – Sub-Accounts as Abo verkaufen: Tarife, Anmeldeseite, Limits, Zahlungen over the Agentur-Stripe.
- **Cloud-Betrieb** (12 Schritte, ca. 7 Min., Agentur) – Gehostete Version betreiben: Kennzahlen, Kunden, Preise, Fair Use, Zahlungsausfall, Stripe and Rechtstexte.
- **White-Label & Domains** (7 Schritte, ca. 5 Min., Agentur) – Eigener Name, Logo, Farbe and App-Domain – and Domains for Kunden-Websites.
- **Anmeldung: SSO, Passkeys & Regeln** (7 Schritte, ca. 6 Min., Agentur) – Wie sich Team and Kunden anmelden: Google, Microsoft, GitHub, Apple, eigener SSO-Anbieter, Passkeys, E-Mail-Link – with Regeln for new Konten and 2FA.
- **Integrationen: OAuth, Postfächer, Postiz** (5 Schritte, ca. 5 Min., Agentur) – Google-/Microsoft-Apps for Kalender & Google-Profil, IMAP-Postfach-Sync and the Social Planner.
- **Todoist-Abgleich** (5 Schritte, ca. 3 Min., Agentur) – Aufgaben aller Projekte in beide Richtungen mit deinem Todoist abgleichen.
- **Supabase-Spiegel** (5 Schritte, ca. 3 Min., Agentur) – Projekte, Kontakte, Deals, Aufgaben, invoices and Dokumente laufend in deine Supabase.
- **Betrieb: Backups, Protokoll, Störungen** (6 Schritte, ca. 6 Min., Agentur) – Backups ziehen, the Protokoll lesen, Server-Ressourcen check – and what to tun is, wenn a Website down is.
- **Partner-Links** (5 Schritte, ca. 2 Min., Agentur) – „Konto anlegen“-Links to Anbietern: Partner-Links ersetzen, einzeln or ganz abschalten and Klicks sehen.
