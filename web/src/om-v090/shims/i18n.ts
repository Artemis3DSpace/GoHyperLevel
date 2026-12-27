/**
 * English dictionary for the verbatim Open Mercato v0.9.0 pages.
 * Merges the original MIT dictionaries shipped with v0.9.0:
 *  - packages/core/src/modules/business_rules/i18n/en.json (common.cancel / common.yes)
 *  - packages/core/src/modules/customers/i18n/en.json
 *  - the template app dictionary (apps/mercato/src/i18n/en.json, ui.* strings)
 * later entries win, matching Open Mercato's merge order (host app dictionary last).
 */
import common from '../vendor/i18n/business_rules.en.json';
import customers from '../vendor/i18n/customers.en.json';
import app from '../vendor/i18n/app.en.json';

export const omEnglishDictionary: Record<string, string> = {
  ...(common as Record<string, string>),
  ...(customers as Record<string, string>),
  ...(app as Record<string, string>),
};
