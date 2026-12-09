import type { Tour } from '../types';

/** Webinare: automated webinars – video at the appointment, registration page, room, reminders, numbers. */
export const WEBINAR_TOURS: Tour[] = [
  {
    id: 'webinars',
    title: 'Webinare: Automatisiert anmelden and verkaufen',
    summary: 'a Video to Termin abspielen, Anmeldungen einsammeln, erinnern, Fragen and Angebot einblenden – and sehen, who wie lange dabei war.',
    icon: 'webinar',
    group: 'marketing',
    perm: 'funnels',
    minutes: 8,
    routes: ['webinars'],
    keywords: 'webinar automatisiert evergreen termin anmeldung erinnerung aufzeichnung replay raum warteraum angebot umfrage fragen show-up teilnehmer verkaufen video',
    learned: ['a Video as automatisiertes Webinar einrichten and ehrlich so nennen', 'Termine festlegen: feste Zeiten, Einzeltermine, „Just in time“, Sofort-Start, Sperrtage', 'Anmeldeseite, Bestätigung and Erinnerungen per E-Mail and SMS', 'Fragen, Umfragen and a Angebot with echter Frist in Raum', 'the Auswertung lesen: Show-up, Sehdauer, Abbruchkurve, Klicks and Umsatz'],
    docs: { label: 'Webinars', file: 'webinars' },
    steps: [
      { title: 'Webinars', route: 'webinars', target: 'nav-webinars', text: 'here richtest du **automatisierte Webinare** a: the Video läuft to Termin ab, for alle Angemeldeten gleichzeitig. the Raum nennt sich immer „Automatisiertes Webinar“ – er behauptet never, live to sein.' },
      { title: 'a Webinar öffnen', target: 'webinars-list', kind: 'navigate', to: 'webinars/', do: 'Klicke on a **Webinar** – or lege with „Neues Webinar“ a to.', optional: true, missing: 'still kein Webinar da: Lege with „Neues Webinar“ a to and öffne es – then geht the Tour weiter.', text: 'In the Liste siehst du Status, nächsten Termin, Anmeldungen and who teilgenommen has. new Webinare are only Entwürfe, the niemand sieht.' },
      { title: 'Das Video', target: 'webinar-source', optional: true, text: 'Lade a file hoch, verlinke a MP4- or HLS-Datei, nimm YouTube, Vimeo or a Video from the Video-Studio. Dateien laufen am genauesten: who später kommt, steigt to the aktuellen Stelle a, vorspulen geht not.' },
      { title: 'Publish', target: 'webinar-publish', optional: true, text: 'only wenn Video, Dauer and mindestens a Termin da are, lässt sich the Webinar veröffentlichen. Fehlt still etwas, steht es over the Reitern.' },
      { title: 'Appointments', target: 'tab-schedule', kind: 'click', do: 'Klicke auf **Termine**.', optional: true, text: 'Hier legst du fest, wann das Webinar startet.' },
      { title: 'Wann startet es?', target: 'webinar-schedule', optional: true, text: 'Feste Wochentage and Uhrzeiten, Einzeltermine, „Just in time“ (the nächste Start in wenigen Minuten) or „immediately starten“. Dazu Sperrtage and optional Plätze pro Termin. Besucher sehen the Zeiten in ihrer eigenen Zeitzone.' },
      { title: 'Sign-in', target: 'tab-registration', kind: 'click', do: 'Klicke auf **Anmeldung**.', optional: true, text: 'the Anmeldeseite is dein Link – or du bettest sie in a Funnel-Seite a.' },
      { title: 'Anmeldeseite and Einwilligung', target: 'webinar-registration', optional: true, text: 'Name, E-Mail, optional Telefon, dazu the Einwilligung. the Anmeldung legt the Kontakt to, setzt Tags and startet Automationen. the persönlichen Link bekommen Angemeldete per E-Mail – with Kalenderdatei.' },
      { title: 'Raum & Angebot', target: 'tab-room', kind: 'click', do: 'Klicke auf **Raum & Angebot**.', optional: true, text: 'Alles, was Zuschauer im Raum sehen.' },
      { title: 'DER RAUM', target: 'webinar-room', optional: true, text: 'Fragen gehen ins Postfach (Konversationen). a Zähler and automatische Chat-Nachrichten are from – and wenn du sie einschaltest, zeigt the Zähler the echte Zahl and jede automatische Nachricht trägt the Hinweis „Automatische Nachricht“.' },
      { title: 'Angebot mit echter Frist', target: 'webinar-offer', optional: true, text: 'a Button to Produkt, Formular or Link erscheint to gewählten Zeitpunkt. a Frist is echt: Danach funktioniert the Button not mehr – for niemanden. the click and a Kauf danach landen in the Auswertung.' },
      { title: 'Erinnerungen', target: 'tab-reminders', kind: 'click', do: 'Klicke auf **Erinnerungen**.', optional: true, text: 'Bestätigung and Erinnerungen vor the Start.' },
      { title: 'Bestätigung and Erinnerungen', target: 'webinar-reminders', optional: true, text: 'Standard: 24 Stunden, 1 Stunde and 15 Minuten vorher and to Start, per E-Mail, on Wunsch per SMS. Every Erinnerung geht einmal raus, never for Zeitpunkte vor the Anmeldung, and „not stören“ gilt.' },
      { title: 'Analytics', target: 'tab-stats', kind: 'click', do: 'Klicke auf **Auswertung**.', optional: true, text: 'Zahlen for the Webinar and jeden Termin.' },
      { title: 'Was die Zahlen sagen', target: 'webinar-stats', optional: true, text: 'Anmeldungen, Show-up-Rate, durchschnittliche Sehdauer, Abbruchkurve, Klicks aufs Angebot, Käufe and Umsatz. who wie lange da war, steht also in the Zeitleiste des Kontakts – and the Automationen reagieren darauf („Webinar verpasst“, „Angesehen ab 50 %“).' },
    ],
  },
];
