import type { Tour } from '../types';

/** „Fehler melden“, „Meine Meldungen“ and the wish list – for every login. */
export const FEEDBACK_TOURS: Tour[] = [
  {
    id: 'feedback',
    title: 'Fehler melden & Wunschliste',
    summary: 'Einen error with Screenshot melden, Antworten under „Meine Meldungen“ lesen and for new Funktionen abstimmen.',
    icon: 'bug',
    group: 'start',
    minutes: 4,
    routes: ['feedback', 'wishes'],
    keywords: 'fehler melden bug feedback screenshot problem wunsch wunschliste roadmap abstimmen idee was ist neu changelog support',
    learned: ['Einen error with Screenshot and Diagnosedaten melden', 'Diagnosedaten ansehen and einzeln entfernen', 'Antworten and Status under „Meine Meldungen“ verfolgen', 'for Wünsche abstimmen and selbst einen einreichen', 'Roadmap and „what is neu“ lesen'],
    docs: { label: 'Bugs & wishes', file: 'bug-reports.de', anchor: 'fehler-melden' },
    steps: [
      { title: 'Something not working?', target: 'feedback-button', text: 'over **Feedback** oben rechts meldest du error, stellst Fragen and reichst Wünsche a. a roter Punkt zeigt Antworten des Teams and Neues from „what is neu“.' },
      { title: 'Context Menu', target: 'feedback-button', kind: 'click', text: 'here geht es also to „Meine Meldungen“, zur Wunschliste and to „what is neu“.', do: 'Klicke auf **Feedback**.', demo: { click: true, label: 'Zeig’s mir' } },
      { title: 'Report a bug', target: 'fb-menu-report', kind: 'click', text: 'Schneller geht es mit der Tastenkombination **Strg + Umschalt + F** – auf jeder Seite.', do: 'Klicke auf **Fehler melden**.', demo: { click: true, label: 'Zeig’s mir' } },
      { title: 'error, Wunsch or Frage', target: 'fb-category', text: 'error and Fragen sieht nur the Team. a Verbesserungswunsch landet – without deinen Namen – in the Wunschliste, wo andere dafür stimmen.' },
      { title: 'What happened?', target: 'fb-what', kind: 'fill', text: 'a, zwei Sätze reichen. Darunter kannst du ergänzen, what du erwartet hast and wie man the error nachstellt.', do: 'Beschreibe kurz, was passiert ist.', demo: { fill: 'Übung: Beim Speichern dreht sich the Kreis endlos' } },
      { title: 'How bad is it? ', target: 'fb-severity', text: 'the Schweregrad bestimmt the Priorität beim Team – „Blockiert mich“ is schneller bearbeitet as a Kleinigkeit.' },
      { title: 'Screenshot', target: 'fb-screenshot', text: 'a Bild sagt mehr as viele Worte: with **Strg + V** from the Zwischenablage einfügen, a file wählen or with „Bildschirm aufnehmen“ direkt diese Seite fotografieren.' },
      { title: 'Diagnosedaten', target: 'fb-diagnostics', text: 'Seite, Version, Browser and the letzten technischen error gehen automatisch with – never Formularinhalte or Passwörter. with „Ansehen“ siehst du alles, with ✕ entfernst du einzelne Angaben.' },
      { title: 'Send', target: 'fb-send', text: 'after the Senden bekommst du the Ticketnummer. for diese Übung schließt du the Fenster einfach with ✕ oben rechts.' },
      { title: 'My reports', route: 'feedback', target: 'page-head', text: 'Alle deine Meldungen with Status (Neu, Bestätigt, In Arbeit, Behoben, Ausgeliefert) and the Antworten des Teams. Du kannst Infos nachreichen or a erledigte Meldung wieder öffnen.' },
      { title: 'Notifications', target: 'fb-prefs', text: 'Ändert sich the Status or antwortet the Team, siehst du es here, per Push and per E-Mail. „error automatisch melden“ schickt technische error without Inhalte ans Team.' },
      { title: 'Die Wunschliste', route: 'wishes', target: 'wish-filters', text: 'Alle Wünsche aller Nutzer – suchen, after Bereich filtern and after Stimmen, neu or Status sortieren. with ▲ stimmst du ab (still a click nimmt the Stimme zurück).' },
      { title: 'Eigener Wunsch', target: 'wish-new', text: 'Fehlt dir a Funktion? Titel, kurze Beschreibung, Bereich – optional with Screenshot. Du and alle, the abgestimmt haben, erfahren, wenn er geplant or fertig is.' },
      { title: 'Roadmap & Was ist neu', target: 'tab-roadmap', text: 'the Roadmap zeigt Idee → Geplant → In Arbeit → Fertig. under „what is neu“ stehen umgesetzte Wünsche and behobene error with Versionsnummer.' },
      { title: 'for the Agentur', route: 'agency/feedback', target: 'agency-feedback-settings', admin: true, text: 'Alle Meldungen landen as Tickets in Support-Sub-Account (Pipeline „error & Wünsche“). in Ticket zeigt a Feld Diagnose, Screenshots and Betroffene – with „as Duplikat von …“ and „Behoben in Version …“.' },
    ],
  },
];
