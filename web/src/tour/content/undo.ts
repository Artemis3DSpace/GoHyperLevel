import type { Tour } from '../types';

/** Rückgängig, Verlauf and Papierkorb (docs/undo.md). */
export const UNDO_TOURS: Tour[] = [
  {
    id: 'undo',
    title: 'Undo, History, and Trash',
    summary: 'Every change can be undone: the notice after the change, Ctrl+Z, history and trash.',
    icon: 'undo',
    group: 'start',
    minutes: 3,
    routes: ['trash'],
    practice: true,
    keywords: 'undo ctrl z history trash deleted restore accidentally ticked off',
    learned: ['Undo a change with the notice at the bottom or with **Ctrl+Z**', 'See what changed when in **History** and restore it', 'Recover deleted items from **Trash** — kept for 30 days', 'Know what cannot be undone (items already sent)'],
    docs: { label: 'Undo, History, and Trash', file: 'undo' },
    steps: [
      { title: 'Nothing gets lost anymore', text: 'Every change you make – ticking off a task, deleting a contact, moving a deal – is remembered by {brand}. You can undo it even days later.' },
      { title: 'The notice after every change', target: 'undo-toast', optional: true, missing: 'The notice appears at the bottom after every change, e.g. when ticking off a task, and disappears after 8 seconds.', text: 'At the bottom you see e.g. “Task … completed · Undo”. It stays for 8 seconds – as long as the mouse or keyboard focuses it, the timer pauses.' },
      { title: 'Ctrl+Z', text: 'Ctrl+Z (⌘+Z on Mac) undoes your latest change anywhere, as long as you are not typing inside a text field. Ctrl+Shift+Z repeats it.' },
      { title: 'History', target: 'history-button', kind: 'click', text: 'Your recent changes sorted by day – showing “before → after”.', do: 'Click **History**.' },
      { title: 'Search and filter', target: 'history-filters', optional: true, missing: 'History is closed again. Use the **History** button at the top to reopen it at any time.', text: 'Search by name or filter by type: tasks, contacts, deals, appointments and more. Admins can optionally inspect changes made by everyone.' },
      { title: 'Restore', target: 'history-restore', optional: true, missing: 'As soon as you make a change, “Restore” appears here.', text: 'One click restores the previous state. If the record has changed since then, {brand} shows the difference and confirms before overwriting.' },
      { title: 'Trash', route: 'trash', target: 'page-head', text: 'Deleted items – such as a contact with notes, tasks and deals, a form or an automation – remain in Trash for 30 days. Admins can also delete items permanently there.' },
      { title: 'What cannot be undone', text: 'Items already sent cannot be recalled: emails, SMS, payments and published adverts. {brand} only resets the record status and alerts you.' },
    ],
  },
];
