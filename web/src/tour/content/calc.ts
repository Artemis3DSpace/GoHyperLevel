import type { Tour } from '../types';

/** Profit calculator: what remains at which price and how many customers after fees, costs and tax. */
export const CALC_TOURS: Tour[] = [
  {
    id: 'calc',
    title: 'Profit calculator',
    summary: 'What do you earn at which price and how many customers – after all costs, fees and taxes? Change the figures; the table recalculates immediately.',
    icon: 'calculator',
    group: 'revenue',
    perm: 'payments',
    minutes: 8,
    routes: ['calc'],
    keywords: 'profit calculator price customers costs tax fees break-even margin scenario preset levers forecast',
    learned: [
      'Start from a template (HyperLevel tiers, location model, SaaS, agency, course, trades)',
      'Enter pricing, customers, variable and fixed costs and tax',
      'Read the answer sentence, heatmap and waterfall',
      'Compare levers and the growth forecast',
      'Save scenarios and compare them',
    ],
    docs: { label: 'Profit calculator', file: 'gewinnrechner' },
    steps: [
      { title: 'Profit calculator', route: 'calc', target: 'page-head', text: 'The calculator answers: what remains after fees, costs and tax at this price and this customer count? Figures update as you type.' },
      { title: 'Templates', target: 'calc-presets', text: 'Ready-made starting points – you replace them with your own numbers.' },
      { title: 'Pricing model', target: 'calc-pricing', optional: true, missing: 'The “Pricing model” fields are in the Inputs column – on phones via “Inputs” at the top.', text: 'Per plan: base price, included units (locations, seats, accounts), unit price for extras and a cap. Several plans with “customer share” model team-size tiers or agency stages.' },
      { title: 'Customers', target: 'calc-customers', optional: true, text: 'Customer count, churn, share of business and EU customers and – more precise than an average – the distribution of locations per customer. Growth feeds the forecast.' },
      { title: 'Variable costs', target: 'calc-costs', optional: true, text: 'Payment fees (default: Stripe 1.5 % + €0.25), hosting, AI, email/SMS, support time, partner commission and app-store fees. They rise with every customer.' },
      { title: 'Tax', target: 'calc-tax', optional: true, text: 'Choose legal form: income tax with soli, church tax and trade tax – or GmbH with corporation tax. Tariff values are visible and editable. **Estimate, not tax advice.**' },
      { title: 'Answer', target: 'calc-headline', text: 'At the top is the answer in one sentence, below the KPIs: revenue, after variable costs, EBIT, net profit, break-even, recurring revenue, LTV and payback.' },
      { title: 'Table', target: 'calc-matrix', text: 'Each row is a customer count, each column a price. Green means profit, red loss. A click on a cell shows the full breakdown for that combination.' },
      { title: 'Choose metric', target: 'calc-metric', text: 'The table can show revenue, after variable costs, EBIT, net profit after tax or margin – per month or per year.' },
      { title: 'Waterfall', target: 'calc-waterfall', optional: true, text: 'From the customer payment to net profit: VAT, fees, variable costs, fixed costs, acquisition and tax take something away step by step.' },
      { title: 'Levers', target: 'tab-levers', kind: 'click', do: 'Click **Levers**.', text: 'Which dial moves profit most – price, churn or fixed costs?' },
      { title: 'What moves most', target: 'calc-tornado', optional: true, text: 'Each bar shows how annual net profit changes when that one value is 20 % smaller or larger. The levers with the biggest effect are at the top.' },
      { title: 'Forecast', target: 'tab-projection', kind: 'click', do: 'Click **Forecast**.', text: 'Here you see customers, recurring revenue and profit over 12, 24 and 36 months with new customers and churn – and the month from which the business is overall in profit.' },
      { title: 'Save scenarios', target: 'calc-save', optional: true, text: 'Save a set of assumptions under a name, open it again later and compare up to six scenarios side by side.' },
      { title: 'The agent calculates too', target: 'calc-agent', optional: true, text: 'The HyperLevel agent and external AI clients use the same calculator: “what remains for 300 customers?” or “from how many customers am I in profit?” – with assumptions and the estimate disclaimer.' },
    ],
  },
];
