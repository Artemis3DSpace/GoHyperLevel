import { Modal } from '../ui';
import type { DialogProps } from './dialogs';

/** Keyboard and mouse reference ("?" on the board). */

const SECTIONS: { title: string; rows: [string, string][] }[] = [
  {
    title: 'Tools',
    rows: [
      ['V', 'Select'],
      ['H or Leertaste + Ziehen', 'Board verschieben'],
      ['Q or Strg + Ziehen', 'Lasso-Auswahl'],
      ['R · O · D', 'Rechteck · Ellipse · Raute'],
      ['A · L', 'Pfeil · Linie'],
      ['P', 'Stift'],
      ['T · S', 'Text · Notiz'],
      ['F', 'Rahmen / Artboard'],
      ['I', 'Insert Image'],
      ['C', 'Kommentar setzen'],
      ['X', 'Radierer'],
      ['K', 'KI zeichnen lassen'],
    ],
  },
  {
    title: 'View',
    rows: [
      ['Mausrad / Zwei Finger', 'Move'],
      ['Strg + Mausrad / Zwei Finger spreizen', 'Zoom'],
      ['Strg + 0', 'Zoom 100 %'],
      ['Strg + + / Strg + −', 'Vergrößern / Verkleinern'],
      ['⇧ 1', 'Fit everything'],
      ['⇧ 2', 'Auswahl einpassen'],
    ],
  },
  {
    title: 'Edit',
    rows: [
      ['Strg + Z / Strg + ⇧ + Z', 'Rückgängig / Wiederholen'],
      ['Strg + C / X / V', 'Kopieren / Ausschneiden / Einfügen (also Bilder from the Zwischenablage)'],
      ['Strg + D or Alt + Ziehen', 'Duplicate'],
      ['Strg + A', 'Select All'],
      ['Strg + G / Strg + ⇧ + G', 'Gruppieren / Gruppierung aufheben'],
      ['Strg + L', 'Sperren / Entsperren'],
      ['Del', 'Delete'],
      ['Pfeiltasten (⇧ = 10 px)', 'Auswahl verschieben'],
      ['Enter or Doppelklick', 'Text bearbeiten'],
      ['] / [ (mit Strg: ganz)', 'Nach vorne / hinten'],
      ['⇧ beim Ziehen', 'Seitenverhältnis halten · Linien in 45°-Schritten'],
      ['Alt beim Ziehen', 'Vom Mittelpunkt aus · ohne Einrasten'],
    ],
  },
];

export function ShortcutsDialog({ onClose }: DialogProps) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose} wide>
      <div className="cv-keys">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h3>{s.title}</h3>
            <dl>
              {s.rows.map(([k, v]) => (
                <div key={k}>
                  <dt>
                    <kbd>{k}</kbd>
                  </dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="muted small">Auf Mac gilt ⌘ statt Strg. Mit Maus: Rechtsklick öffnet das Kontextmenü, Doppelklick auf eine freie Stelle legt einen Text an.</p>
    </Modal>
  );
}
