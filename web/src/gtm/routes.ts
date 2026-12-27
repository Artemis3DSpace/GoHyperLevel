import { lazyPages } from '../lazy';

const { IntelligencePage } = lazyPages(() => import('../pages/Intelligence'), 'IntelligencePage');
const { TregSurfacePage } = lazyPages(() => import('../pages/TregSurface'), 'TregSurfacePage');
const {
  OmFindPeoplePage: FindPeople,
  OmPersonProfilePage: PersonProfilePage,
  OmFindCompaniesPage: FindCompanies,
  OmCompanyProfilePage: CompanyProfilePage,
  OmListsPage: GtmLists,
  OmEnrichmentPage: DataEnrichment,
} = lazyPages(
  () => import('../open-mercato/pages/ProspectingPages'),
  'OmFindPeoplePage',
  'OmPersonProfilePage',
  'OmFindCompaniesPage',
  'OmCompanyProfilePage',
  'OmListsPage',
  'OmEnrichmentPage',
);
const {
  OmDealsPage: CrmDealsPage,
  OmPipelinePage: CrmPipelinePage,
  OmDealsMapPage: CrmDealsMapPage,
  OmCustomerTasksPage: CrmTasksPage,
  OmDealDetailPage: CrmDealDetailPage,
} = lazyPages(
  () => import('../open-mercato/pages/DealsWorkspacePages'),
  'OmDealsPage',
  'OmPipelinePage',
  'OmDealsMapPage',
  'OmCustomerTasksPage',
  'OmDealDetailPage',
);

export const GTM_ROUTE_PAGES: Record<string, unknown[]> = {
  'find-people': [FindPeople, PersonProfilePage],
  'find-companies': [FindCompanies, CompanyProfilePage],
  prospecting: [CompanyProfilePage, PersonProfilePage],
  lists: [GtmLists],
  'data-enrichment': [DataEnrichment],
  'crm-deals': [CrmDealsPage, CrmDealDetailPage],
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
  CrmDealDetailPage,
};
