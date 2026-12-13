import type { Tour } from '../types';

/** SEPA without a payment provider: mandates, collection runs, returns and transfer files (web/src/pages/Sepa.tsx, SepaRuns.tsx). */
export const SEPA_TOURS: Tour[] = [
  {
    id: 'sepa',
    title: 'SEPA: Direct debit without a payment provider',
    summary: 'Collect mandates, collect open invoices via direct debit, record returns and generate bank transfer files for suppliers.',
    icon: 'bank',
    group: 'revenue',
    perm: 'payments',
    minutes: 7,
    routes: ['sepa'],
    keywords: 'sepa direct debit mandate creditor id pre-notification pain.008 pain.001 return transfer collection',
    learned: [
      'Configure your Creditor ID and pre-notification lead time',
      'Record paper mandates or request mandates online with audit proof',
      'Create a collection run with preview, submit it and download the XML file',
      'Record paid and returned collections – invoices update automatically',
      'Generate a credit transfer file for open supplier invoices',
    ],
    docs: { label: 'SEPA', file: 'sepa' },
    steps: [
      { title: 'SEPA', route: 'sepa', target: 'nav-sepa', text: 'Here you collect open invoices by **SEPA direct debit** using your own mandates, without Stripe. HyperLevel generates the XML file to upload in your online banking; it never connects to your bank directly.' },
      { title: 'Overview', target: 'sepa-stats', text: 'Active mandates, currently collectable invoices, submitted collections and recent returns.' },
      { title: 'Settings first', target: 'tab-settings', kind: 'click', do: 'Click **Settings**.', text: 'No direct debits can be created without a Creditor ID.' },
      { title: 'Creditor ID and account', target: 'sepa-creditor', text: 'Enter your SEPA **Creditor ID** (check digits are validated automatically). Your bank account defaults from Invoice settings if left blank.' },
      { title: 'Pre-notification', target: 'sepa-lead', text: 'The standard lead time is **14 days** before collection. A shorter notice (minimum 1 day) is reflected automatically in the mandate wording.' },
      { title: 'Mandates', target: 'tab-mandates', kind: 'click', do: 'Click **Mandates**.', text: 'Every direct debit requires a valid mandate from the account holder.' },
      { title: 'Online mandate', target: 'sepa-new-online', text: 'Send the customer a personal link to review the mandate wording and enter their IBAN. Timestamp, IP subnet, browser fingerprint and text checksum are stored as proof.' },
      { title: 'Paper mandate', target: 'sepa-new-paper', text: 'If you already have a signed paper mandate, record it here using the exact mandate reference.' },
      { title: 'Collect', target: 'tab-collect', kind: 'click', do: 'Click **Collect**.', text: 'Prepare a direct-debit collection run here.' },
      { title: 'Select invoices', target: 'sepa-collect', optional: true, missing: 'No collectable invoices yet: they appear as soon as a finalised open EUR invoice exists for a contact with an active mandate.', text: 'Finalised open invoices for contacts with an active mandate. **FRST** marks the first collection of a mandate, followed by **RCUR**.' },
      { title: 'Preview and date', target: 'sepa-preview', optional: true, text: 'Check the collection date, sequence blocks and totals. Creating the run sends pre-notifications; submit later under **Runs** to download the XML and record paid or returned items.' },
      { title: 'Transfers', target: 'tab-transfers', kind: 'click', do: 'Click **Transfers**.', text: 'Create SEPA credit transfer XML files for booked incoming invoices or a manual payout list.' },
    ],
  },
];
