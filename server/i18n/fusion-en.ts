/**
 * Artemis Fusion edition: English-only customer UI from the user's perspective.
 * Source strings in the codebase remain German message ids; defaults that create
 * user-visible records must ship in English when this lock is on.
 *
 * Override with PGHL_UI_LOCALE_LOCK=de only for deliberate multilingual evaluation.
 */
export const FUSION_UI_EN: boolean = (() => {
  const raw = String(process.env.PGHL_UI_LOCALE_LOCK ?? 'en').trim().toLowerCase();
  if (raw === '0' || raw === 'off' || raw === 'false' || raw === 'de') return false;
  return true;
})();

/** Pick English copy when the Fusion UI is locked to English. */
export const fe = <T>(de: T, en: T): T => (FUSION_UI_EN ? en : de);
