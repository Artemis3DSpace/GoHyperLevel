import { PageHead, Tabs, navigate } from '../ui';
import { SalesAccess } from './SalesAccess';
import { SalesDupes } from './SalesDupes';
import { SalesQuotas } from './SalesQuotas';
import { SalesQuotes } from './SalesQuotes';
import { SalesSequences } from './SalesSequences';
import './sales.css';

/**
 * Vertrieb (docs/sales.md): Sequenzen aus dem eigenen Postfach, Angebote aus dem Deal, Quoten und Rangliste, der Dubletten-Assistent
 * und der Datensatz-Zugriff mit Teams. Positionen am Deal und die Gesprächsnotizen stehen im Deal selbst (Opportunities).
 */

const TABS: [string, string][] = [
  ['sequences', 'Sequences'],
  ['quotes', 'Quotes'],
  ['quotas', 'Quotas & leaderboard'],
  ['duplicates', 'Duplicates'],
  ['access', 'Access & teams'],
];

const TAB_ALIASES: Record<string, string> = {
  sequenzen: 'sequences',
  angebote: 'quotes',
  quoten: 'quotas',
  dubletten: 'duplicates',
  zugriff: 'access',
};

export function Sales({ tab }: { tab?: string }) {
  const mapped = tab ? (TAB_ALIASES[tab] ?? tab) : 'sequences';
  const cur = TABS.some(([k]) => k === mapped) ? mapped : 'sequences';
  return (
    <div className="sales" data-tour="sales-page">
      <PageHead title="Sales" sub="Sequences, quotes, quotas, duplicates, and who can see which records" />
      <Tabs tabs={TABS} value={cur} onChange={(v) => navigate(`sales/${v}`)} />
      <div style={{ marginTop: 14 }}>
        {cur === 'sequences' && <SalesSequences />}
        {cur === 'quotes' && <SalesQuotes />}
        {cur === 'quotas' && <SalesQuotas />}
        {cur === 'duplicates' && <SalesDupes />}
        {cur === 'access' && <SalesAccess />}
      </div>
    </div>
  );
}
