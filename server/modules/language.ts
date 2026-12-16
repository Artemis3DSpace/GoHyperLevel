import type { Module } from '../core/app.js';
import { bad } from '../core/http.js';
import { FUSION_UI_EN } from '../i18n/fusion-en.js';

/**
 * Surface language (i18n – docs/translating.md). Artemis Fusion locks the customer UI to English:
 * Accept-Language, prior German profile prefs, and the language switcher no longer change the UI.
 * Internal catalogs still use German source strings as message ids.
 *
 *   GET /api/language          public – { lang, locales }
 *   GET /api/me/language       user   – { lang, auto, locales }
 *   PUT /api/me/language       user   – { lang: 'de' | 'en' | null } (forced to en when Fusion lock is on)
 */

export const UI_LOCALES = ['de', 'en'] as const;
export type UiLocale = (typeof UI_LOCALES)[number];
const DEFAULT: UiLocale = FUSION_UI_EN ? 'en' : 'de';
const OFFERED: readonly UiLocale[] = FUSION_UI_EN ? (['en'] as const) : UI_LOCALES;
const isUiLocale = (v: unknown): v is UiLocale => typeof v === 'string' && (UI_LOCALES as readonly string[]).includes(v);

/** `en-US,en;q=0.9,de;q=0.8` → supported language with highest weight; Fusion lock always returns English. */
export function pickLocale(header: string | string[] | undefined): UiLocale {
  if (FUSION_UI_EN) return 'en';
  const raw = (Array.isArray(header) ? header.join(',') : (header ?? '')).slice(0, 1000);
  const ranked = raw
    .split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => /^\s*q=([01](?:\.\d{1,3})?)\s*$/.exec(p)?.[1]).find(Boolean);
      return { base: tag.trim().toLowerCase().split(/[-_]/)[0], q: q === undefined ? 1 : Number(q), i };
    })
    .filter((x) => x.base && x.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  const hit = ranked.find((x) => isUiLocale(x.base));
  return hit ? (hit.base as UiLocale) : DEFAULT;
}

export const languageModule: Module = {
  name: 'language',
  migrations: [
    ['001-user-lang', `ALTER TABLE users ADD COLUMN lang TEXT;`],
    // Artemis Fusion: coerce saved German / null preferences to English so refresh/restart stay English.
    [
      '002-fusion-ui-en',
      FUSION_UI_EN
        ? `UPDATE users SET lang = 'en' WHERE lang IS NULL OR lang = '' OR lang = 'de';`
        : `SELECT 1;`,
    ],
  ],
  async register(app) {
    const { router, db } = app;
    if (FUSION_UI_EN) {
      // Idempotent repair for databases that already ran 001 before the Fusion lock existed.
      await db.run(`UPDATE users SET lang = 'en' WHERE lang IS NULL OR lang = '' OR lang = 'de'`);
    }
    const saved = async (userId: string): Promise<UiLocale | null> => {
      if (FUSION_UI_EN) return 'en';
      const v = (await db.get<{ lang: string | null }>('SELECT lang FROM users WHERE id = ?', userId))?.lang;
      return isUiLocale(v) ? v : null;
    };

    // /api/me answers with the saved language, so the app starts in it without another request.
    app.services.meFields = [...(app.services.meFields ?? []), async (user: { id: string }) => ({ lang: await saved(user.id) })];

    router.get('/api/language', 'public', (ctx) => ({
      lang: FUSION_UI_EN ? 'en' : pickLocale(ctx.req.headers['accept-language']),
      locales: OFFERED,
    }));

    router.get('/api/me/language', 'user', async (ctx) => ({
      lang: await saved(ctx.user!.id),
      auto: FUSION_UI_EN ? 'en' : pickLocale(ctx.req.headers['accept-language']),
      locales: OFFERED,
    }));

    router.put('/api/me/language', 'user', async (ctx) => {
      if (FUSION_UI_EN) {
        await db.run('UPDATE users SET lang = ? WHERE id = ?', 'en', ctx.user!.id);
        return { lang: 'en' as UiLocale };
      }
      const lang = ctx.body?.lang ?? null;
      if (lang !== null && !isUiLocale(lang)) throw bad(`Unknown language – allowed: ${UI_LOCALES.join(', ')}`);
      await db.run('UPDATE users SET lang = ? WHERE id = ?', lang, ctx.user!.id);
      return { lang };
    });
  },
};
