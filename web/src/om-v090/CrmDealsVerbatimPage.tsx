/**
 * Mounts the verbatim Open Mercato v0.9.0 Deals page inside Artemis Fusion.
 * The page component and every UI component it renders are byte-identical copies of
 * open-mercato/open-mercato v0.9.0 (commit f451ce4c390087f90d5314e002e9d009d5339e08).
 */
import './shims/process-shim';
import './om-tailwind.css';
import { installOmApiBridge } from './shims/apiCall';
installOmApiBridge();

import * as React from 'react';
import { I18nProvider } from './vendor/packages/shared/src/lib/i18n/context';
import { FlashMessages } from './vendor/packages/ui/src/backend/FlashMessages';
import CustomersDealsPage from './vendor/packages/core/src/modules/customers/backend/customers/deals/page';
import { omEnglishDictionary } from './shims/i18n';

/**
 * Radix popovers, selects, tooltips, dialogs and the row-action menu portal to document.body,
 * outside .om-v090-root. Mark those nodes so the scoped Open Mercato styles apply to them,
 * without putting Open Mercato tokens on the GoHyperLevel shell.
 */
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
        !!node.querySelector('[data-radix-popper-content-wrapper], [role="dialog"], [role="menu"], [role="listbox"]');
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

export function CrmDealsVerbatimPage() {
  usePortalScope(true);
  return (
    <div className="om-v090-root" data-om-version="0.9.0">
      <I18nProvider locale="en" dict={omEnglishDictionary} localeLocked supportedLocales={['en']}>
        <CustomersDealsPage />
        <FlashMessages />
      </I18nProvider>
    </div>
  );
}
