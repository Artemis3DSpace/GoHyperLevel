import type { IconName } from '../icons';

type GtmNavItem = ['group', string] | [string, IconName, string, string];

/** Artemis Fusion Prospecting & ported Open Mercato CRM entries using GoHyperLevel's native shell. */
export const GTM_NAV: GtmNavItem[] = [
  ['group', 'Prospect & enrich'],
  ['find-people', 'contacts', 'Find people', 'contacts'],
  ['find-companies', 'company', 'Find companies', 'contacts'],
  ['lists', 'bookmark', 'Lists', 'contacts'],
  ['data-enrichment', 'layers', 'Data enrichment', 'contacts'],
  ['group', 'CRM workspace'],
  ['crm-deals', 'opportunities', 'CRM Deals', 'opportunities'],
  ['crm-pipeline', 'layers', 'Sales Pipeline', 'opportunities'],
  ['crm-deals-map', 'website', 'Deals Map', 'opportunities'],
  ['crm-tasks', 'bookmark', 'Customer Tasks', 'contacts'],
  ['group', 'Intelligence'],
  ['intelligence', 'sparkles', 'Intelligence', '*'],
  ['enrich-arena', 'sparkles', 'Enrich Arena', '*'],
  ['web-arena', 'website', 'Web Arena', '*'],
  ['data-providers', 'apps', 'Data Providers', '*'],
];
