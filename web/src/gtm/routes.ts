import { lazyPages } from '../lazy';

const { IntelligencePage } = lazyPages(() => import('../pages/Intelligence'), 'IntelligencePage');
const { ApolloPeoplePage } = lazyPages(() => import('../pages/ApolloPeople'), 'ApolloPeoplePage');
const { ApolloCompaniesPage } = lazyPages(() => import('../pages/ApolloCompanies'), 'ApolloCompaniesPage');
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
const {
  CrmPipelineVerbatimPage,
  CrmDealsMapVerbatimPage,
  CrmDealDetailVerbatimPage,
  CrmDealCreateVerbatimPage,
  FindPeopleVerbatimPage,
  FindPeopleCreateVerbatimPage,
  FindCompaniesVerbatimPage,
  FindCompaniesCreateVerbatimPage,
  PersonProfileVerbatimPage,
  CompanyProfileVerbatimPage,
} = lazyPages(
  () => import('../om-v090/OmCrmVerbatimPages'),
  'CrmPipelineVerbatimPage',
  'CrmDealsMapVerbatimPage',
  'CrmDealDetailVerbatimPage',
  'CrmDealCreateVerbatimPage',
  'FindPeopleVerbatimPage',
  'FindPeopleCreateVerbatimPage',
  'FindCompaniesVerbatimPage',
  'FindCompaniesCreateVerbatimPage',
  'PersonProfileVerbatimPage',
  'CompanyProfileVerbatimPage',
);

export const GTM_ROUTE_PAGES: Record<string, unknown[]> = {
  'find-people': [ApolloPeoplePage, PersonProfileVerbatimPage],
  'crm-people': [FindPeopleVerbatimPage, FindPeopleCreateVerbatimPage, PersonProfileVerbatimPage],
  'find-companies': [ApolloCompaniesPage, CompanyProfileVerbatimPage],
  'crm-companies': [FindCompaniesVerbatimPage, FindCompaniesCreateVerbatimPage, CompanyProfileVerbatimPage],
  lists: [GtmLists],
  'crm-deals': [CrmDealsVerbatimPage, CrmDealDetailVerbatimPage, CrmDealCreateVerbatimPage],
  'crm-pipeline': [CrmPipelineVerbatimPage],
  'crm-deals-map': [CrmDealsMapVerbatimPage],
  prospecting: [PersonProfileVerbatimPage, CompanyProfileVerbatimPage],
  'data-enrichment': [DataEnrichment],
  intelligence: [IntelligencePage],
  'enrich-arena': [TregSurfacePage],
  'web-arena': [TregSurfacePage],
  'data-providers': [TregSurfacePage],
};

export {
  ApolloPeoplePage,
  ApolloCompaniesPage,
  IntelligencePage,
  TregSurfacePage,
  FindPeople,
  PersonProfilePage,
  FindCompanies,
  CompanyProfilePage,
  DataEnrichment,
  GtmLists,
  CrmDealsVerbatimPage,
  CrmPipelineVerbatimPage,
  CrmDealsMapVerbatimPage,
  CrmDealDetailVerbatimPage,
  CrmDealCreateVerbatimPage,
  FindPeopleVerbatimPage,
  FindPeopleCreateVerbatimPage,
  FindCompaniesVerbatimPage,
  FindCompaniesCreateVerbatimPage,
  PersonProfileVerbatimPage,
  CompanyProfileVerbatimPage,
};
