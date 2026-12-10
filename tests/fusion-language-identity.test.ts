import { describe, expect, it } from 'vitest';
import { FUSION_UI_EN, fe } from '../server/i18n/fusion-en.js';
import { appManifest, pwaBrand } from '../server/services/pwa-ios.js';
import { publicPage } from '../server/core/page.js';

/**
 * Regression guard: Artemis Fusion must not reintroduce German as the default
 * application language signal (Chrome Translate / PWA / HTML shell).
 */
describe('Fusion English language identity', () => {
  it('keeps the Fusion UI lock on by default', () => {
    expect(FUSION_UI_EN).toBe(true);
    expect(fe('de', 'en')).toBe('en');
  });

  it('publishes an English web app manifest', () => {
    const m = appManifest(pwaBrand({}));
    expect(m.lang).toBe('en');
    expect(m.description.toLowerCase()).not.toMatch(/konversationen|aufgaben|rechnungen/);
    expect(m.shortcuts.every((s) => !/[äöüß]/i.test(s.name))).toBe(true);
  });

  it('renders public HTML shells as English', () => {
    const html = publicPage({ title: 'Hello', body: '<p>ok</p>' });
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('content-language" content="en"');
    expect(html).not.toContain('<html lang="de">');
  });
});
