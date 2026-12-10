/**
 * Guards the six confirmed English localisation regressions (2026-12-10).
 * Fails if mangled overlay values or German source chrome for those routes return.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const FORBIDDEN_FRAGMENTS = [
  'Invoicesentwürfe',
  'Zusonmenführungen',
  'Conversationsleitfäden',
  'Still no Aufträge',
  'trägt this Addresses',
  'Kürzer as deine Phone-Voicemail',
  'here eintragen – er will be verschlüsselt',
  'Steuerschuldner ist der Empfänger',
  'innergemeinschaftlmeen',
  'Zinsen and ähnliche Aufwendungen',
];

describe('localisation regression routes (P1)', () => {
  it('source files for trash / workshop / telephony / import / billing use UK English chrome', () => {
    const trash = read('web/src/undo/shared.ts');
    expect(trash).toContain("invoice: { name: 'Invoice drafts'");
    expect(trash).toContain("contact_merge: { name: 'Merges'");
    expect(trash).toContain("call_script: { name: 'Call scripts'");

    const wk = read('web/src/werkstatt/Werkstatt.tsx');
    expect(wk).toContain('No builds yet. Describe what you want');
    expect(wk).not.toMatch(/Noch keine Aufträge/);

    const calls = read('web/src/pages/Calls.tsx');
    expect(calls).toContain('“Connect” writes these addresses onto the number');
    expect(calls).toContain('Keep this shorter than your phone voicemail');
    expect(calls).toContain('Maximum length (seconds)');

    const hs = read('web/src/pages/HubSpotImport.tsx');
    expect(hs).toContain('Enter the token (pat-…) here');

    const inv = read('web/src/pages/InvoiceSettings.tsx');
    expect(inv).toContain('Required for reverse charge and intra-community supplies');
    expect(inv).toContain('Finalised invoices and their XRechnung');
    expect(inv).not.toMatch(/Steuerschuldner ist der Empfänger/);
  });

  it('tax mode and chart labels are English for billing/accounting chrome', () => {
    const tax = read('server/services/invoice-model.ts');
    expect(tax).toContain('Reverse charge (recipient is liable for the tax)');
    expect(tax).not.toMatch(/Steuerschuldner ist der Empfänger/);

    const chart = read('server/services/acc-chart.ts');
    expect(chart).toContain("E('6300', 'Other operating expenses'");
    expect(chart).toContain("revenue19: 'Revenue 19%'");
  });

  it('overlay does not reintroduce known mangled values for regression keys', () => {
    const map = JSON.parse(read('web/src/i18n/overlay-map.json')) as Record<string, string>;
    const supp = JSON.parse(read('web/src/i18n/overlay-supplement.json')) as Record<string, string>;
    for (const table of [map, supp]) {
      for (const val of Object.values(table)) {
        for (const bad of FORBIDDEN_FRAGMENTS) {
          expect(val.includes(bad), `overlay value contains ${bad}`).toBe(false);
        }
      }
    }
    expect(map['Rechnungsentwürfe']).toBe('Invoice drafts');
    expect(map['Zusammenführungen']).toBe('Merges');
    expect(map['Noch keine Aufträge. Beschreibe, was du dir wünschst – die KI schlägt einen Plan vor und baut ihn nach deiner Bestätigung.']).toBe(
      'No builds yet. Describe what you want – the AI proposes a plan and builds it after you confirm.',
    );
  });
});
