import type { Locale } from './registry-types';

/**
 * Artemis Fusion: lock the customer UI to English until multilingual work is explicitly authorised.
 * Kept in a tiny module so the JSX English overlay can import it without circular deps through registry.
 */
export const UI_LOCALE_LOCK: Locale | null = 'en';
