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
    steps: ['HyperLevel in Safari öffnen and anmelden.', 'Teilen-Symbol → „Zum Home-Bildschirm“ (Home-Ansicht).', 'the App öffnet danach as eigenes Fenster; Blick and Pinch bedienen alles, the Raum-Modus schaltet sich von selbst a.'],
  },
  {
    id: 'quest',
    title: 'Meta Quest (Meta Horizon Browser)',
    steps: ['HyperLevel in Browser öffnen and anmelden.', 'Browser-Menü (⋮) → „App installieren“.', 'the App startet danach from the Bibliothek in einem eigenen Fenster. „In XR öffnen“ on einem Board startet the immersive Ansicht.'],
  },
  {
    id: 'android-xr',
    title: 'Android XR (Chrome)',
    steps: ['HyperLevel in Chrome öffnen and anmelden.', 'Menü (⋮) → „App installieren“ or. „to Startbildschirm hinzufügen“.', 'the App öffnet as Fenster in Raum; „In XR öffnen“ nutzt WebXR.'],
  },
  {
    id: 'glasses',
    title: 'Display-Brillen (Xreal, Viture …)',
    steps: ['the Brille verhält sich wie a großer externer Bildschirm: HyperLevel läuft wie gewohnt on phone, Mac or PC.', 'for 21:9 and 32:9 the Arbeitsfläche öffnen: Posteingang, Kontakt, Board and Agent nebeneinander.', 'Raum-Modus under Settings → Darstellung einschalten, wenn du with Handy-Touchpad or Maus from the Entfernung arbeitest.'],
  },
];

export const hintFor = (device: XrDevice | null) => INSTALL_HINTS.find((h) => h.id === (device === 'pico' || device === 'wolvic' ? 'quest' : device)) ?? null;
