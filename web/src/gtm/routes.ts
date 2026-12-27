import { lazyPages } from '../lazy';

const { IntelligencePage } = lazyPages(() => import('../pages/Intelligence'), 'IntelligencePage');
const { TregSurfacePage } = lazyPages(() => import('../pages/TregSurface'), 'TregSurfacePage');
const { FindPeople, PersonProfilePage, FindCompanies, CompanyProfilePage } = lazyPages(
  () => import('../pages/GtmProspect'),
  'FindPeople',
  'PersonProfilePage',
  'FindCompanies',
  'CompanyProfilePage',
);
const { DataEnrichment } = lazyPages(() => import('../pages/GtmEnrichment'), 'DataEnrichment');
const { GtmLists } = lazyPages(() => import('../pages/GtmLists'), 'GtmLists');
const { CrmDealsVerbatimPage } = lazyPages(() => import('../om-v090/CrmDealsVerbatimPage'), 'CrmDealsVerbatimPage');

export const GTM_ROUTE_PAGES: Record<string, unknown[]> = {
  'find-people': [FindPeople, PersonProfilePage],
  'find-companies': [FindCompanies, CompanyProfilePage],
  lists: [GtmLists],
  'crm-deals': [CrmDealsVerbatimPage],
  'data-enrichment': [DataEnrichment],
  intelligence: [IntelligencePage],
  'enrich-arena': [TregSurfacePage],
  'web-arena': [TregSurfacePage],
  'data-providers': [TregSurfacePage],
};

export { IntelligencePage, TregSurfacePage, FindPeople, PersonProfilePage, FindCompanies, CompanyProfilePage, DataEnrichment, GtmLists, CrmDealsVerbatimPage };
