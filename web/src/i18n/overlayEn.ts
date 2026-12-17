import { UI_LOCALE_LOCK } from './lock-flag';
import overlay from './overlay-map.json';
import supplement from './overlay-supplement.json';

/** Catalogs + generated overlay + curated supplement (supplement wins on conflict). */
const dict = { ...(overlay as Record<string, string>), ...(supplement as Record<string, string>) };

/** Artemis Fusion English lock: look up a German UI literal in the overlay map (catalogs + generated). */
export function overlayEn(text: string | undefined | null): string {
  if (!text || !UI_LOCALE_LOCK || UI_LOCALE_LOCK !== 'en') return text ?? '';
  const hit = Object.prototype.hasOwnProperty.call(dict, text) ? dict[text] : undefined;
  if (hit) return hit;
  // JSX often emits " Neues Board" (leading space after an icon). Match the trimmed key and keep spacing.
  const trimmed = text.trim();
  if (trimmed !== text) {
    const tHit = Object.prototype.hasOwnProperty.call(dict, trimmed) ? dict[trimmed] : undefined;
    if (tHit) {
      const lead = text.match(/^\s*/)?.[0] ?? '';
      const trail = text.match(/\s*$/)?.[0] ?? '';
      return lead + tHit + trail;
    }
  }
  return text;
}

export function overlayEnMaybe(text: string | undefined | null): string | undefined | null {
  if (text == null) return text;
  return overlayEn(text);
}
