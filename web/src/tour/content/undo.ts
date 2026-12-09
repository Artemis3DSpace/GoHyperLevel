import type { Tour } from '../types';

/** Rückgängig, Verlauf and Papierkorb (docs/undo.md). */
export const UNDO_TOURS: Tour[] = [
  {
    id: 'undo',
    title: 'Undo, History, and Trash',
    summary: 'Every Änderung lässt sich zurücknehmen: Hinweis after the Änderung, Strg+Z, Verlauf and Papierkorb.',
    icon: 'undo',
    group: 'start',
    minutes: 3,
    routes: ['trash'],
    practice: true,
    keywords: 'rückgängig undo strg z verlauf papierkorb deleted wiederherstellen versehentlich abgehakt',
    learned: ['a Änderung with the Hinweis unten or with **Strg+Z** zurücknehmen', 'in **Verlauf** sehen, what sich when geändert has, and es wiederherstellen', 'Gelöschtes from the **Papierkorb** zurückholen – 30 days lang', 'what sich not zurückholen lässt (Gesendetes)'],
    docs: { label: 'Undo, History, and Trash', file: 'undo' },
    steps: [
      { title: 'Nichts geht mehr verloren', text: 'Every Änderung, the du machst – a Aufgabe abhaken, einen Kontakt delete, einen Deal verschieben – merkt sich {brand}. Du kannst sie zurücknehmen, also still days später.' },
      { title: 'the Hinweis after jeder Änderung', target: 'undo-toast', optional: true, missing: 'the Hinweis erscheint unten after jeder Änderung, z. B. wenn du a Aufgabe abhakst, and verschwindet after 8 Sekunden.', text: 'Unten steht z. B. „Aufgabe … erledigt · Rückgängig“. Er bleibt 8 Sekunden – solange Maus or Tastatur darauf are, läuft the Zeit not ab.' },
      { title: 'Strg+Z', text: 'Strg+Z (am Mac ⌘+Z) nimmt deine letzte Änderung zurück – überall, solange du not gerade in a Textfeld tippst. Strg+Umschalt+Z wiederholt sie.' },
      { title: 'History', target: 'history-button', kind: 'click', text: 'here stehen deine letzten Änderungen after Tagen sortiert – with „vorher → nachher“.', do: 'Klicke auf **Verlauf**.' },
      { title: 'Search and filter', target: 'history-filters', optional: true, missing: 'the Verlauf is wieder to. with the Knopf **Verlauf** oben öffnest du ihn jederzeit.', text: 'Suche after einem Namen or filtere after Art: Aufgaben, Kontakte, Deals, Termine and mehr. Admins sehen on Wunsch the Änderungen aller.' },
      { title: 'Restore', target: 'history-restore', optional: true, missing: 'Sobald du etwas geändert hast, steht here „Wiederherstellen“.', text: 'a click stellt the alten Zustand her. Wurde the Datensatz seitdem erneut geändert, zeigt {brand} the Unterschied and fragt, ob du trotzdem zurückgehen willst.' },
      { title: 'Der Papierkorb', route: 'trash', target: 'page-head', text: 'Gelöschtes – a Kontakt samt Notizen, Aufgaben and Deals, a Formular, a Automation – bleibt 30 days in Papierkorb. Admins können dort also endgültig delete.' },
      { title: 'what not zurückkommt', text: 'Bereits Gesendetes lässt sich not zurückholen: E-Mails, SMS, Zahlungen and veröffentlichte Anzeigen. {brand} setzt then nur the Status zurück and sagt es dir dazu.' },
    ],
  },
];
