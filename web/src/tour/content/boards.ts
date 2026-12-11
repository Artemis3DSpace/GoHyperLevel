import type { Tour } from '../types';

/** Living Boards: workspaces put together from widgets – by dragging or by telling the board what you want. */
export const BOARD_TOURS: Tour[] = [
  {
    id: 'boards',
    title: 'Living Boards: your workspace, the way you want it',
    summary: 'Build your own home screen from blocks – by dragging or by telling the board what you want to see – with history and undo.',
    icon: 'boards',
    group: 'crm',
    perm: 'dashboard',
    minutes: 7,
    routes: ['boards'],
    keywords: 'board boards living dashboard home workspace widget block tile kpi chart pipeline calendar note wish voice speak template marketplace history undo team',
    learned: [
      'Create a board, start from a template and decide who can see it',
      'Move, resize, add and configure widgets – including with the keyboard',
      'Tell the board in text or speech what it should show, and review the change',
      'Restore any change from history and share a board as a template',
    ],
    docs: { label: 'Living Boards', file: 'living-boards' },
    steps: [
      { title: 'Boards', route: 'boards', target: 'nav-boards', text: 'A board is a workspace you build from blocks: KPIs, lists, pipeline, calendar, notes and more. It always shows what matters right now.' },
      { title: 'New board', target: 'board-new', text: 'Start blank or with a ready-made board: Solo cockpit, Sales, Agency overview, Service or Projects. You decide whether only you see it or the whole team.' },
      { title: 'Templates', target: 'tab-vorlagen', text: 'Here are the starters, your own templates and – when someone has published them – boards from the Marketplace. A template holds layout and settings only, no data.' },
      { title: 'Open a board', target: 'board-card', kind: 'wait', wait: { appear: 'board-page' }, optional: true, missing: 'First create a board with “New board” – then continue here.', do: 'Click a board.', text: 'Every card shows a preview of the board. A click opens it.' },
      { title: 'Customise', target: 'board-edit', kind: 'click', optional: true, missing: 'Open a board, then find “Customise” at the top right.', do: 'Click **Customise**.', text: 'In customise mode every card gets a handle, a corner to resize and settings. Everything you change is saved immediately and can be undone.' },
      { title: 'Move and resize', target: 'board-grid', optional: true, text: 'Drag a card by the handle; the bottom-right corner changes size – other cards make room. With the keyboard: select the handle, Space, arrow keys, Space. On the phone you sort with arrows.' },
      { title: 'Add widget', target: 'board-add', optional: true, text: 'The picker is searchable and filterable by theme. If a block is missing, you can have it built in the Workshop.' },
      { title: 'Widget settings', target: 'board-widget-settings', optional: true, text: 'The icon opens settings at the side: title, KPI, filters, period. Every widget shows data with the rights of the person viewing the board.' },
      { title: 'Tell the board what you want', target: 'board-prompt', optional: true, text: 'Write or speak what you want to see, for example “Show open quotes next to the calendar”. The board checks the wish and shows you what will change before you apply it.' },
      { title: 'History and undo', target: 'board-history-btn', optional: true, text: 'Every change is a version – including wishes or agent changes. In history you see who changed what when, and you can restore any state.' },
      { title: 'Board settings', target: 'board-config', optional: true, text: 'Name, icon and colour, who can see and edit the board, set as home, duplicate – and save as a template or publish in the Marketplace.' },
      { title: 'Together in real time', text: 'When someone else changes the board – or the agent does – you see it immediately and a line says what changed. The team works on the same board without reloading.' },
    ],
  },
];
