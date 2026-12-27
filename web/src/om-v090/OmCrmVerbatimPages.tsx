/**
 * Mounts the remaining verbatim Open Mercato v0.9.0 CRM pages inside Artemis Fusion.
 * Every page component and UI component rendered here is a byte-identical copy of
 * open-mercato/open-mercato v0.9.0 (commit f451ce4c390087f90d5314e002e9d009d5339e08).
 * Detail pages receive their route id through the same `params` prop Next.js passes.
 */
import './shims/process-shim';
import './om-tailwind.css';
import { installOmApiBridge } from './shims/apiCall';
installOmApiBridge();

import * as React from 'react';
import { I18nProvider } from './vendor/packages/shared/src/lib/i18n/context';
import { FlashMessages } from './vendor/packages/ui/src/backend/FlashMessages';
import { omEnglishDictionary } from './shims/i18n';
import DealsKanbanPage from './vendor/packages/core/src/modules/customers/backend/customers/deals/pipeline/page';
import DealsMapPage from './vendor/packages/core/src/modules/customers/backend/customers/deals/map/page';
import DealDetailPage from './vendor/packages/core/src/modules/customers/backend/customers/deals/[id]/page';
import CreateDealPage from './vendor/packages/core/src/modules/customers/backend/customers/deals/create/page';
import CustomersPeoplePage from './vendor/packages/core/src/modules/customers/backend/customers/people/page';
import CreatePersonPage from './vendor/packages/core/src/modules/customers/backend/customers/people/create/page';
import CustomersCompaniesPage from './vendor/packages/core/src/modules/customers/backend/customers/companies/page';
import CreateCompanyPage from './vendor/packages/core/src/modules/customers/backend/customers/companies/create/page';
import PersonDetailV2Page from './vendor/packages/core/src/modules/customers/backend/customers/people-v2/[id]/page';
import CompanyDetailV2Page from './vendor/packages/core/src/modules/customers/backend/customers/companies-v2/[id]/page';

/** Same portal marking as the Deals wrapper: Radix portals land on document.body. */
function usePortalScope(active: boolean) {
  React.useEffect(() => {
    if (!active) return;
    const mark = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.classList.contains('om-v090-root')) return;
      const isPortal =
        node.hasAttribute('data-radix-popper-content-wrapper') ||
        node.getAttribute('role') === 'menu' ||
        node.getAttribute('role') === 'dialog' ||
        node.getAttribute('role') === 'alertdialog' ||
        node.hasAttribute('data-radix-portal') ||
        !!node.querySelector('[data-radix-popper-content-wrapper], [role="dialog"], [role="menu"], [role="listbox"], .leaflet-container');
      if (isPortal) node.classList.add('om-v090-portal');
    };
    document.body.childNodes.forEach(mark);
    const observer = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach(mark);
    });
    observer.observe(document.body, { childList: true });
    return () => {
      observer.disconnect();
      document.querySelectorAll('.om-v090-portal').forEach((el) => el.classList.remove('om-v090-portal'));
    };
  }, [active]);
}

function Shell({ children }: { children: React.ReactNode }) {
  usePortalScope(true);
  return (
    <div className="om-v090-root" data-om-version="0.9.0">
      <I18nProvider locale="en" dict={omEnglishDictionary} localeLocked supportedLocales={['en']}>
        {children}
        <FlashMessages />
      </I18nProvider>
    </div>
  );
}

export function CrmPipelineVerbatimPage() {
  return (
    <Shell>
      <DealsKanbanPage />
    </Shell>
  );
}

export function CrmDealsMapVerbatimPage() {
  return (
    <Shell>
      <DealsMapPage />
    </Shell>
  );
}

export function CrmDealDetailVerbatimPage({ id }: { id: string }) {
  return (
    <Shell>
      <DealDetailPage params={{ id }} />
    </Shell>
  );
}

export function CrmDealCreateVerbatimPage() {
  return (
    <Shell>
      <CreateDealPage />
    </Shell>
  );
}

export function FindPeopleVerbatimPage() {
  return (
    <Shell>
      <CustomersPeoplePage />
    </Shell>
  );
}

export function FindPeopleCreateVerbatimPage() {
  return (
    <Shell>
      <CreatePersonPage />
    </Shell>
  );
}

export function FindCompaniesVerbatimPage() {
  return (
    <Shell>
      <CustomersCompaniesPage />
    </Shell>
  );
}

export function FindCompaniesCreateVerbatimPage() {
  return (
    <Shell>
      <CreateCompanyPage />
    </Shell>
  );
}

export function PersonProfileVerbatimPage({ id }: { id: string }) {
  return (
    <Shell>
      <PersonDetailV2Page params={{ id }} />
    </Shell>
  );
}

export function CompanyProfileVerbatimPage({ id }: { id: string }) {
  return (
    <Shell>
      <CompanyDetailV2Page params={{ id }} />
    </Shell>
  );
}
