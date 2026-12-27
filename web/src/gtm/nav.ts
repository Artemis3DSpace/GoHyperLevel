import type { IconName } from '../icons';

type GtmNavItem = ['group', string] | [string, IconName, string, string];

/** Artemis Fusion GTM entries: product-owned, English, using the existing GoHyperLevel shell. */
export const GTM_NAV: GtmNavItem[] = [
  ['group', 'Prospect & enrich'],
  ['find-people', 'contacts', 'Find people', 'contacts'],
  ['find-companies', 'company', 'Find companies', 'contacts'],
  ['lists', 'bookmark', 'Lists', 'contacts'],
  ['data-enrichment', 'layers', 'Data enrichment', 'contacts'],
  ['crm-deals', 'deal', 'CRM Deals', 'opportunities'],
  ['crm-pipeline', 'deal', 'Sales Pipeline', 'opportunities'],
  ['crm-deals-map', 'deal', 'Deals Map', 'opportunities'],
  ['group', 'Intelligence'],
  ['intelligence', 'sparkles', 'Intelligence', '*'],
  ['enrich-arena', 'sparkles', 'Enrich Arena', '*'],
  ['web-arena', 'website', 'Web Arena', '*'],
  ['data-providers', 'apps', 'Data Providers', '*'],
];
