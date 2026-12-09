import type { Tour } from '../tour/types';

/** Academy tour: the Canvas (boards, tools, live CRM cards, AI drawing, sharing and export). */
export const CANVAS_TOURS: Tour[] = [
  {
    id: 'canvas',
    title: 'Canvas: zeichnen, planen, gestalten',
    summary: 'Unendliche Boards with Formen, Pfeilen, Notizen and Designs – with Live-Karten from the CRM, KI-Zeichnen and gemeinsamer Arbeit.',
    icon: 'canvas',
    group: 'marketing',
    perm: 'canvas',
    minutes: 8,
    routes: ['canvas'],
    practice: true,
    keywords: 'canvas whiteboard zeichnen design mindmap flussdiagramm board miro excalidraw figma skizze wireframe notiz agent ki',
    learned: ['a Board anlegen – leer, from a Vorlage or von the KI gezeichnet', 'Zeichnen, Pfeile to Formen heften and Rahmen for Designs nutzen', 'Live-Karten from the CRM aufs Board legen and Notizen to Aufgaben machen', 'Zusammenarbeiten, kommentieren and the Board exportieren or teilen'],
    docs: { label: 'Canvas', file: 'canvas' },
    steps: [
      { title: 'Canvas', route: 'canvas', target: 'page-head', text: 'Unendliche Boards to Zeichnen, Planen and Gestalten: Ideen, Abläufe, Entwürfe – and Live-Daten from the CRM, alles to einem Ort. Jedes Board gehört to diesem Sub-Account.' },
      { title: 'Von der KI zeichnen lassen', target: 'canvas-ai-new', text: 'Beschreibe in einem Satz, what du brauchst, z. B. „Kundenreise for unseren Onlinekurs“. the KI legt a neues Board with Flussdiagramm, Mindmap or Wireframe to.' },
      { title: 'New board', target: 'canvas-new', kind: 'click', text: 'or starte selbst: leer or with a Vorlage wie Mindmap, Flussdiagramm, SWOT, Kanban, Wireframe or Social-Post.', do: 'Klicke auf **Neues Board**.' },
      { title: 'Name and Vorlage', target: 'canvas-new-name', kind: 'fill', text: 'Gib the Board einen Namen. Darunter wählst du a Vorlage, daneben stellst du a, who in Projekt es sehen or bearbeiten darf.', do: 'Tippe einen Namen, z. B. „Herbst-Kampagne“.', demo: { fill: 'Herbst-Kampagne (Übung)' } },
      { title: 'Create', target: 'canvas-new-create', kind: 'wait', wait: { appear: 'canvas-tools' }, text: '„Board anlegen“ öffnet the leere, unendliche Fläche.', do: 'Klicke auf **Board anlegen**.' },
      { title: 'The area/expansion', target: 'canvas-stage', placement: 'top', text: 'Mausrad or zwei Finger verschieben, Strg + Mausrad or Spreizen zoomt, Leertaste + Ziehen greift the Fläche. Doppelklick schreibt Text, Rechtsklick öffnet the Menü.' },
      { title: 'Die Werkzeuge', target: 'canvas-tools', text: 'Auswählen, Formen, Pfeile, Stift, Text, Notizen, Rahmen, Bilder, Icons, Tabellen and Diagramme. Pfeile bleiben to Formen haften and folgen, wenn du sie verschiebst. the Taste **?** zeigt alle Kürzel.' },
      { title: 'Templates', target: 'canvas-tool-templates', text: 'Fertige Startpunkte: Mindmap, Flussdiagramm, Customer Journey, Funnel-Plan, Vertriebsprozess, Organigramm, SWOT, Kanban, Wireframe-Kit and Social-Post-Layouts.' },
      { title: 'Live-Karten aus dem CRM', target: 'canvas-tool-crm', text: 'Kontakte, Firmen, Deals, Aufgaben, Tickets, Termine, Berichte and ganze Pipelines as Karte – immer with the aktuellen Stand. a Doppelklick öffnet the Datensatz.' },
      { title: 'KI zeichnen lassen', target: 'canvas-ai', text: 'here entstehen Diagramme, Mindmaps and Wireframes from a Beschreibung. with Auswahl: **Auswahl erklären**, **In Aufgaben verwandeln** and **Layout aufräumen**.' },
      { title: 'Stil and Umwandeln', target: 'canvas-inspector', text: 'Farbe, Linie, Schrift, Ecken – and „Handgezeichnet“ for the Skizzen-Look. for a Notiz legst du here with einem click a Aufgabe or einen Deal in CRM to.' },
      { title: 'Zusammen arbeiten', target: 'canvas-people', text: 'who gerade am Board is, siehst du here and on the Fläche with Cursor. also KI-Agenten (the HyperLevel-Agent, Claude, ChatGPT) zeichnen live with – with eigenem, beschriftetem Cursor.' },
      { title: 'Exportieren and verwenden', target: 'canvas-export', text: 'PNG, SVG or PDF – ganzes Board, Auswahl or a Rahmen. or direkt as Social-Post, E-Mail-Entwurf or Funnel-Bild weiterverwenden.' },
      { title: 'Share', target: 'canvas-share', text: 'Team-Zugriff, einzelne Personen and a öffentlicher Link to Ansehen – without Anmeldung, without Live-Daten, jederzeit widerrufbar.' },
      { title: 'Versions', target: 'canvas-history', text: 'the Board sichert sich selbst Versionen. Du kannst eigene anlegen and a ältere zurückholen – the aktuelle Stand is vorher gesichert.' },
    ],
  },
];
