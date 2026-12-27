import type { Tour } from '../tour/types';

/** Academy tour: the Canvas (boards, tools, live CRM cards, AI drawing, sharing and export). */
export const CANVAS_TOURS: Tour[] = [
  {
    id: 'canvas',
    title: 'Canvas: zeichnen, planen, gestalten',
    summary: 'Infinite boards with shapes, arrows, notes and designs – with live cards from the CRM, AI drawing and collaboration.',
    icon: 'canvas',
    group: 'marketing',
    perm: 'canvas',
    minutes: 8,
    routes: ['canvas'],
    practice: true,
    keywords: 'canvas whiteboard zeichnen design mindmap flussdiagramm board miro excalidraw figma skizze wireframe notiz agent ki',
    learned: ['Create a board – empty, from a template or drawn by AI', 'Draw, pin arrows to shapes and use frames for designs', 'Place live CRM cards on the board and turn notes into tasks', 'Collaborate, comment and export or share the board'],
    docs: { label: 'Canvas', file: 'canvas' },
    steps: [
      { title: 'Canvas', route: 'canvas', target: 'page-head', text: 'Infinite boards for drawing, planning and designing: ideas, flows, drafts – and live CRM data in one place. Each board belongs to this sub-account.' },
      { title: 'Draw with AI', target: 'canvas-ai-new', text: 'Describe in one sentence what you need, e.g. “customer journey for our online course”. AI creates a new board with a flowchart, mind map or wireframe.' },
      { title: 'New board', target: 'canvas-new', kind: 'click', text: 'Or start yourself: empty or with a template such as mind map, flowchart, SWOT, Kanban, wireframe or social post.', do: 'Click **New board**.' },
      { title: 'Name and template', target: 'canvas-new-name', kind: 'fill', text: 'Give the board a name. Below you choose a template; beside that you set who in the project may view or edit it.', do: 'Type a name, e.g. “Autumn campaign”.', demo: { fill: 'Autumn campaign (practice)' } },
      { title: 'Create', target: 'canvas-new-create', kind: 'wait', wait: { appear: 'canvas-tools' }, text: '“Create board” opens the empty infinite canvas.', do: 'Click **Create board**.' },
      { title: 'The area/expansion', target: 'canvas-stage', placement: 'top', text: 'Scroll or two fingers to pan; Ctrl + scroll or pinch to zoom; Space + drag to grab the canvas. Double-click to add text; right-click opens the menu.' },
      { title: 'The tools', target: 'canvas-tools', text: 'Select, shapes, arrows, pen, text, notes, frames, images, icons, tables and charts. Arrows stay attached to shapes and follow when you move them. The **?** key shows all shortcuts.' },
      { title: 'Templates', target: 'canvas-tool-templates', text: 'Ready starting points: mind map, flowchart, customer journey, funnel plan, sales process, org chart, SWOT, Kanban, wireframe kit and social post layouts.' },
      { title: 'Live CRM cards', target: 'canvas-tool-crm', text: 'Contacts, companies, deals, tasks, tickets, appointments, reports and whole pipelines as cards – always with the current state. Double-click opens the record.' },
      { title: 'Draw with AI', target: 'canvas-ai', text: 'Create diagrams, mind maps and wireframes from a description. With a selection: **Explain selection**, **Turn into tasks** and **Tidy layout**.' },
      { title: 'Stil and Umwandeln', target: 'canvas-inspector', text: 'Farbe, Linie, Schrift, Ecken – and „Handgezeichnet“ for the Skizzen-Look. for a Notiz legst du here with einem click a Aufgabe or einen Deal in CRM to.' },
      { title: 'Collaborate', target: 'canvas-people', text: 'Who is on the board right now appears here and on the canvas with a cursor. AI agents (the Artemis Fusion assistant and connected AI assistants) also draw live – with their own labelled cursor.' },
      { title: 'Export and use', target: 'canvas-export', text: 'PNG, SVG or PDF – whole board, selection or a frame. Or reuse directly as a social post, email draft or funnel image.' },
      { title: 'Share', target: 'canvas-share', text: 'Team access, individual people and a public view link – no sign-in, no live data, revocable any time.' },
      { title: 'Versions', target: 'canvas-history', text: 'The board saves versions itself. You can create your own and restore an older one – the current state is saved first.' },
    ],
  },
];
