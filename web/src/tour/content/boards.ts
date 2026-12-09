import type { Tour } from '../types';

/** Living Boards: workspaces put together from widgets – by dragging or by telling the board what you want. */
export const BOARD_TOURS: Tour[] = [
  {
    id: 'boards',
    title: 'Living Boards: dein Arbeitsplatz, wie du ihn willst',
    summary: 'Setze dir from Bausteinen a eigene Startseite zusammen – per Ziehen or indem du the Board sagst, what du sehen willst – with Verlauf and Rückgängig.',
    icon: 'boards',
    group: 'crm',
    perm: 'dashboard',
    minutes: 7,
    routes: ['boards'],
    keywords: 'board boards living dashboard startseite arbeitsfläche widget baustein kachel kennzahl diagramm pipeline kalender notiz wunsch sprache sprechen vorlage marktplatz verlauf rückgängig team',
    learned: ['a Board anlegen, from a Vorlage starten and festlegen, who es sieht', 'Widgets verschieben, vergrößern, hinzufügen and einstellen – also with the Tastatur', 'the Board per Text or Sprache sagen, what es zeigen soll, and the Änderung check', 'with the Verlauf jede Änderung zurückholen and a Board as Vorlage teilen'],
    docs: { label: 'Living Boards', file: 'living-boards' },
    steps: [
      { title: 'Boards', route: 'boards', target: 'nav-boards', text: 'a Board is a Arbeitsfläche, the du dir from Bausteinen zusammensetzt: Kennzahlen, Listen, Pipeline, Kalender, Notizen and mehr. Es zeigt dir immer, what gerade zählt.' },
      { title: 'New board', target: 'board-new', text: 'Starte leer or with einem fertigen Board: Solo-Cockpit, Vertrieb, Agentur-Übersicht, Service or Projekte. Du entscheidest, ob nur du es siehst or the ganze Team.' },
      { title: 'Templates', target: 'tab-vorlagen', text: 'here liegen the Starter, deine eigenen Vorlagen and – wenn jemand sie veröffentlicht has – Boards from the Marktplatz. a Vorlage enthält nur Anordnung and Settings, no Daten.' },
      { title: 'a Board öffnen', target: 'board-card', kind: 'wait', wait: { appear: 'board-page' }, optional: true, missing: 'Lege zuerst mit „Neues Board“ ein Board an – danach geht es hier weiter.', do: 'Klicke auf ein Board.', text: 'Every Karte zeigt a Vorschau des Boards. a click öffnet es.' },
      { title: 'Customise', target: 'board-edit', kind: 'click', optional: true, missing: 'Öffne a Board, then findest du oben rechts „Anpassen“.', do: 'Klicke auf **Anpassen**.', text: 'in Anpassen-Modus bekommt jede Karte einen Griff, a Ecke to Vergrößern and Settings. Alles, what du änderst, is immediately gespeichert and lässt sich rückgängig machen.' },
      { title: 'Verschieben and vergrößern', target: 'board-grid', optional: true, text: 'Ziehe a Karte am Griff, the Ecke unten rechts ändert the Größe – the anderen Karten machen Platz. with the Tastatur: Griff wählen, Leertaste, Pfeiltasten, Leertaste. on the phone sortierst du with Pfeilen.' },
      { title: 'Add widget', target: 'board-add', optional: true, text: 'the Auswahl lässt sich durchsuchen and after Themen filtern. Fehlt dir a Baustein, kannst du ihn direkt in the Werkstatt bauen lassen.' },
      { title: 'Settings a Widgets', target: 'board-widget-settings', optional: true, text: 'the Symbol öffnet the Settings am Rand: Titel, Kennzahl, Filter, Zeitraum. Jedes Widget zeigt the Daten with the Rechten the Person, the the Board gerade ansieht.' },
      { title: 'Sag dem Board, was du willst', target: 'board-prompt', optional: true, text: 'Schreibe or sprich, what du sehen willst, to Beispiel „Zeig the offenen Angebote neben the Kalender“. the Board prüft the Wunsch and zeigt dir vor the Übernehmen, what sich ändert.' },
      { title: 'Verlauf and Rückgängig', target: 'board-history-btn', optional: true, text: 'Every Änderung is a Version – also the per Wunsch or durch the Agenten. in Verlauf siehst du, who when what geändert has, and holst jeden Stand zurück.' },
      { title: 'Board-Einstellungen', target: 'board-config', optional: true, text: 'Name, Symbol and Farbe, who the Board sieht and ändern darf, as Startseite festlegen, duplizieren – and as Vorlage speichern or in Marktplatz veröffentlichen.' },
      { title: 'Gemeinsam in Echtzeit', text: 'Ändert jemand anderes the Board – or the Agent –, siehst du es immediately and a Zeile sagt, what sich geändert has. the Team arbeitet am selben Board, without neu to laden.' },
    ],
  },
];
