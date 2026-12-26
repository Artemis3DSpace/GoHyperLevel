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
const { CrmDealsPage, CrmPipelinePage, CrmDealsMapPage, CrmTasksPage } = lazyPages(
  () => import('../pages/CrmTemplates'),
  'CrmDealsPage',
  'CrmPipelinePage',
  'CrmDealsMapPage',
  'CrmTasksPage',
);

export const GTM_ROUTE_PAGES: Record<string, unknown[]> = {
  'find-people': [FindPeople, PersonProfilePage],
  'find-companies': [FindCompanies, CompanyProfilePage],
  prospecting: [CompanyProfilePage, PersonProfilePage],
  lists: [GtmLists],
  'data-enrichment': [DataEnrichment],
  'crm-deals': [CrmDealsPage],
  'crm-pipeline': [CrmPipelinePage],
  'crm-deals-map': [CrmDealsMapPage],
  'crm-tasks': [CrmTasksPage],
  intelligence: [IntelligencePage],
  'enrich-arena': [TregSurfacePage],
  'web-arena': [TregSurfacePage],
  'data-providers': [TregSurfacePage],
};

export {
  IntelligencePage,
  TregSurfacePage,
  FindPeople,
  PersonProfilePage,
  FindCompanies,
  CompanyProfilePage,
  DataEnrichment,
  GtmLists,
  CrmDealsPage,
  CrmPipelinePage,
  CrmDealsMapPage,
  CrmTasksPage,
};
