import type { Tour } from '../types';

/** XR: Raum-Modus, Arbeitsfläche, Boards und Canvas im Headset. */
export const XR_TOURS: Tour[] = [
  {
    id: 'xr',
    title: 'Raum-Modus and XR: with Blick, Pinch and Brille arbeiten',
    summary: 'Große Ziele for Vision Pro, Quest and Android XR, vier Seiten nebeneinander on the Riesen-Bildschirm the Brille – and Boards as schwebende Panels in Raum.',
    icon: 'glasses',
    group: 'settings',
    minutes: 5,
    routes: ['settings/appearance', 'workspace'],
    keywords: 'xr vr ar raum modus raummodus headset brille vision pro quest android xreal viture ultrawide arbeitsfläche panels webxr 3d blick pinch controller sprache sprechen board canvas',
    learned: ['the Raum-Modus for Blick and Pinch einschalten (or automatisch erkennen lassen)', 'with the Arbeitsfläche Posteingang, Kontakt, Board and Agent nebeneinander sehen', 'a Board or Canvas with „In XR öffnen“ as schwebende Panels erleben and the Board per Sprache sagen, what du sehen willst'],
    docs: { label: 'XR: Raum-Modus, Arbeitsfläche, Boards in Headset', file: 'xr' },
    steps: [
      { title: 'Raum-Modus', route: 'settings/appearance', target: 'appearance-spatial', text: 'for Headsets and Brillen: Alles is mindestens 60 px groß, the Schrift größer, Schaltflächen leuchten sanft, wenn du sie anschaust, and nichts is nur beim Darüberfahren erreichbar. Glasflächen bleiben lesbar (Kontrast AA).' },
      { title: 'Automatisch or von Hand', target: 'spatial-auto', text: '„Automatisch“ schaltet the Raum-Modus a, sobald a XR-Gerät erkannt is (Apple Vision Pro, Meta Quest, Android XR). with „to“ nutzt du ihn also to a Display-Brille or per Handy-Touchpad from the Ferne.' },
      { title: 'Arbeitsfläche öffnen', target: 'appearance-workspace', text: 'for 21:9 and 32:9, to Beispiel to Xreal or Viture: zwei until vier Seiten nebeneinander. the Knopf bringt dich direkt hin; in Menü steht sie under „Arbeitsfläche“.' },
      { title: 'Seiten nebeneinander', route: 'workspace', target: 'ws-panels', text: 'Standard is Posteingang | Kontakt | Board | KI-Agent. Jedes Panel is a echte Seite the App; over the Titel wählst du a andere. under 1000 px Breite siehst du the Seiten wie gewohnt einzeln.' },
      { title: 'Anzahl and Breite', target: 'ws-count', text: 'Zwei, drei or vier Panels. the Trenner dazwischen ziehst du with the Zeiger or verschiebst sie with the Pfeiltasten (Umschalt: größere Schritte, Doppelklick: gleich breit). the Anordnung is for dich gespeichert.' },
      { title: 'Auswahl verknüpfen', target: 'ws-sync', text: 'a click in Posteingang or in the Pipeline zeigt the Kontakt immediately in Kontakt-Panel. a Link in einem Panel öffnet sich dort, wo diese Art Seite already offen is.' },
      { title: 'Open in XR', route: 'boards', target: 'xr-open', optional: true, missing: 'Öffne a Board or a Canvas: oben steht „In XR öffnen“ (without WebXR „3D-Vorschau“).', text: 'the Widgets a Boards schweben as Panels on einem Bogen um dich, a Canvas hängt as große Fläche in Raum. with Controllern or the Hand greifst du a Panel and schiebst es – deine Anordnung is gespeichert.' },
      { title: 'Sprechen im Headset', text: 'in Headset hältst du „Sprechen“ and sagst to Beispiel „Zeig mir the offenen Angebote“. the Wunsch geht wie getippt to the Board; Änderungen übernimmst du with „Übernehmen“ – gesprochen is never etwas bestätigt. Erlaube the Mikrofon vorher on the Seite.' },
      { title: 'Install app', text: 'on Quest, Vision Pro and Android XR öffnet sich {brand} installiert in einem eigenen Fenster – without Browserleisten. the Schritte pro Gerät stehen in the Karte „Raum-Modus“ under „App on the Headset installieren“.' },
    ],
  },
];
