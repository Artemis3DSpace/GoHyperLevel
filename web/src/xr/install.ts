import type { XrDevice } from './detect';

/**
 * How to put HyperLevel on the home screen of each headset (a PWA: its own window, no browser bars, push where the device has it).
 * Only what is stable across releases is written down; menu names differ a little between software versions – docs/xr.md.
 */

export interface InstallHint {
  id: XrDevice | 'glasses';
  title: string;
  steps: string[];
}

export const INSTALL_HINTS: InstallHint[] = [
  {
    id: 'visionos',
    title: 'Apple Vision Pro (Safari)',
    steps: ['Open HyperLevel in Safari and sign in.', 'Share icon → “Add to Home Screen”.', 'The app then opens as its own window; gaze and pinch control everything; space mode turns on by itself.'],
  },
  {
    id: 'quest',
    title: 'Meta Quest (Meta Horizon Browser)',
    steps: ['HyperLevel in Browser öffnen and anmelden.', 'Browser-Menü (⋮) → „App installieren“.', 'the App startet danach from the Bibliothek in einem eigenen Fenster. „In XR öffnen“ on einem Board startet the immersive Ansicht.'],
  },
  {
    id: 'android-xr',
    title: 'Android XR (Chrome)',
    steps: ['Open HyperLevel in Chrome and sign in.', 'Menu (⋮) → “Install app” or “Add to Home screen”.', 'The app opens as a window in space; “Open in XR” uses WebXR.'],
  },
  {
    id: 'glasses',
    title: 'Display-Brillen (Xreal, Viture …)',
    steps: ['The headset behaves like a large external display: HyperLevel runs as usual on phone, Mac or PC.', 'For 21:9 and 32:9 open the workspace: inbox, contact, board and agent side by side.', 'Turn on space mode under Settings → Appearance when working from a distance with a phone touchpad or mouse.'],
  },
];

export const hintFor = (device: XrDevice | null) => INSTALL_HINTS.find((h) => h.id === (device === 'pico' || device === 'wolvic' ? 'quest' : device)) ?? null;
