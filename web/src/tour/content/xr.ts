import type { Tour } from '../types';

/** XR: Raum-Modus, Arbeitsfläche, Boards und Canvas im Headset. */
export const XR_TOURS: Tour[] = [
  {
    id: 'xr',
    title: 'Space mode and XR: work with gaze, pinch and glasses',
    summary: 'Large targets for Vision Pro, Quest and Android XR, up to four pages side by side on an ultrawide display – and boards as floating panels in space.',
    icon: 'glasses',
    group: 'settings',
    minutes: 5,
    routes: ['settings/appearance', 'workspace'],
    keywords: 'xr vr ar space mode spatial headset glasses vision pro quest android xreal viture ultrawide workspace panels webxr 3d gaze pinch controller voice board canvas',
    learned: ['Enable Space mode for gaze and pinch (or let it detect your device automatically)', 'View Inbox, Contact, Board and Agent side by side in Workspace', 'Open a Board or Canvas with “Open in XR” as floating panels and ask the board via voice'],
    docs: { label: 'XR: Space mode, Workspace, Boards in headset', file: 'xr' },
    steps: [
      { title: 'Space mode', route: 'settings/appearance', target: 'appearance-spatial', text: 'For headsets and glasses: hit targets are at least 60 px, fonts are larger, buttons gently highlight on gaze, and nothing relies on hover-only controls. Glass panels keep AA contrast.' },
      { title: 'Automatic or manual', target: 'spatial-auto', text: '“Automatic” turns on Space mode whenever an XR headset is detected (Apple Vision Pro, Meta Quest, Android XR). Switch it “On” manually for display glasses or phone touchpad use from a distance.' },
      { title: 'Open workspace', target: 'appearance-workspace', text: 'Designed for 21:9 and 32:9 screens, such as Xreal or Viture: two to four pages side by side. This button opens it straight away, or find “Workspace” in the sidebar.' },
      { title: 'Pages side by side', route: 'workspace', target: 'ws-panels', text: 'Default is Inbox | Contacts | Boards | AI agent. Every panel is a live app page; click its header to switch pages. Below 1000 px width, pages fall back to tabs one at a time.' },
      { title: 'Count and width', target: 'ws-count', text: 'Two, three or four panels. Drag the splitter bars or use arrow keys (Shift: larger steps, double-click: equal width). Your layout is saved per account.' },
      { title: 'Link selection', target: 'ws-sync', text: 'Clicking a contact in Inbox or the pipeline immediately shows that contact in the Contacts panel. Clicking an internal link opens in the matching panel if one is already open.' },
      { title: 'Open in XR', route: 'boards', target: 'xr-open', optional: true, missing: 'Open a Board or Canvas: the header shows “Open in XR” (or “3D preview” without WebXR).', text: 'Board widgets float as panels in an arc around you, while a Canvas hangs as a large surface in the room. Grab and move any panel with controllers or hands – your arrangement is saved.' },
      { title: 'Voice in headset', text: 'In the headset, hold “Speak” and say e.g. “Show me open deals”. Requests run just like typed prompts on the board; apply changes with “Apply” – nothing is committed by voice alone. Allow microphone access on the page first.' },
      { title: 'Install app', text: 'On Quest, Vision Pro and Android XR, installing {brand} opens it in its own window without browser bars. Per-device steps live under Settings → Appearance → “Install app on headset”.' },
    ],
  },
];
