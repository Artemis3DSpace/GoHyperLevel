import type { TaxCode } from './acc-vat.js';

/**
 * Chart of accounts of the light accounting: a selection of the main accounts of DATEV's standard charts
 * SKR03 and SKR04 (the ones a small business uses every month), seeded per sub-account. Numbers and names
 * follow the DATEV standard charts; every account can be renamed and own accounts can be added.
 * Always check the account assignment with the tax advisor before the first DATEV export.
 */

export type AccType = 'asset' | 'liability' | 'equity' | 'income' | 'expense';
/** Special role of an account for the postings and reports. */
export type AccKind = '' | 'bank' | 'cash' | 'transit' | 'receivable' | 'payable' | 'vat_in' | 'vat_out' | 'vat_pay' | 'private' | 'opening';
export type Standard = 'skr03' | 'skr04';

export interface SeedAccount {
  n: string;
  name: string;
  type: AccType;
  kind?: AccKind;
  /** DATEV "Automatikkonto": the tax code the account books by itself (no BU-Schlüssel in the export). */
  auto?: TaxCode;
  /** Group in the BWA and the EÜR. */
  grp?: string;
}

export const GROUP_LABELS: Record<string, string> = {
  revenue: 'Revenue',
  other_income: 'Other operating income',
  interest_income: 'Interest income',
  cogs: 'Cost of goods and bought-in services',
  personnel: 'Personnel costs',
  rooms: 'Premises costs',
  insurance: 'Insurance and contributions',
  vehicle: 'Vehicle costs',
  marketing: 'Advertising and travel',
  repairs: 'Repairs and maintenance',
  depreciation: 'Depreciation',
  admin: 'Administration (office, phone, software, advice, fees)',
  other_costs: 'Other costs',
  interest_costs: 'Interest expense',
};
/** Order of the groups in the BWA and EÜR. */
export const GROUP_ORDER = Object.keys(GROUP_LABELS);

const A = (n: string, name: string, extra: Partial<SeedAccount> = {}): SeedAccount => ({ n, name, type: 'asset', ...extra });
const L = (n: string, name: string, extra: Partial<SeedAccount> = {}): SeedAccount => ({ n, name, type: 'liability', ...extra });
const Q = (n: string, name: string, extra: Partial<SeedAccount> = {}): SeedAccount => ({ n, name, type: 'equity', ...extra });
const I = (n: string, name: string, grp: string, extra: Partial<SeedAccount> = {}): SeedAccount => ({ n, name, type: 'income', grp, ...extra });
const E = (n: string, name: string, grp: string, extra: Partial<SeedAccount> = {}): SeedAccount => ({ n, name, type: 'expense', grp, ...extra });

export const SKR03: SeedAccount[] = [
  A('0200', 'Technical plant and machinery'),
  A('0320', 'Cars'),
  A('0420', 'Office equipment'),
  A('0480', 'Low-value assets'),
  A('1000', 'Cash', { kind: 'cash' }),
  A('1200', 'Bank', { kind: 'bank' }),
  A('1360', 'Payment transit (payment providers, e.g. Stripe)', { kind: 'transit' }),
  A('1400', 'Trade receivables', { kind: 'receivable' }),
  A('1570', 'Deductible input VAT', { kind: 'vat_in' }),
  A('1571', 'Deductible input VAT 7%', { kind: 'vat_in' }),
  A('1576', 'Deductible input VAT 19%', { kind: 'vat_in' }),
  A('1577', 'Deductible input VAT under § 13b UStG 19%', { kind: 'vat_in' }),
  L('1600', 'Trade payables', { kind: 'payable' }),
  L('1740', 'Wage and salary liabilities'),
  L('1771', 'Output VAT 7%', { kind: 'vat_out' }),
  L('1776', 'Output VAT 19%', { kind: 'vat_out' }),
  L('1780', 'VAT prepayment', { kind: 'vat_pay' }),
  L('1787', 'Output VAT under § 13b UStG 19%', { kind: 'vat_out' }),
  Q('0800', 'Share capital'),
  Q('0860', 'Retained earnings before appropriation'),
  Q('1800', 'Owner drawings (general)', { kind: 'private' }),
  Q('1890', 'Owner contributions', { kind: 'private' }),
  Q('9000', 'Opening balances, ledger accounts', { kind: 'opening' }),
  I('8195', 'Revenue as small business under § 19 (1) UStG', 'revenue'),
  I('8125', 'Tax-free intra-EU supplies (§ 4 no. 1b UStG)', 'revenue'),
  I('8200', 'Revenue (excluding VAT)', 'revenue'),
  I('8300', 'Revenue 7% VAT', 'revenue', { auto: 'ust7' }),
  I('8336', 'Other EU services (reverse charge, not taxable)', 'revenue'),
  I('8400', 'Revenue 19% VAT', 'revenue', { auto: 'ust19' }),
  I('8700', 'Revenue reductions', 'revenue'),
  I('2700', 'Other operating income', 'other_income'),
  I('2650', 'Other interest and similar income', 'interest_income'),
  E('3100', 'Bought-in services', 'cogs'),
  E('3200', 'Goods received', 'cogs'),
  E('3300', 'Goods received 7% input VAT', 'cogs', { auto: 'vst7' }),
  E('3400', 'Goods received 19% input VAT', 'cogs', { auto: 'vst19' }),
  E('4120', 'Salaries', 'personnel'),
  E('4130', 'Statutory social contributions', 'personnel'),
  E('4210', 'Rent', 'rooms'),
  E('4240', 'Gas, electricity, water', 'rooms'),
  E('4260', 'Maintenance of business premises', 'rooms'),
  E('4360', 'Insurance', 'insurance'),
  E('4380', 'Contributions / fees', 'insurance'),
  E('4510', 'Vehicle tax', 'vehicle'),
  E('4520', 'Vehicle insurance', 'vehicle'),
  E('4530', 'Ongoing vehicle operating costs', 'vehicle'),
  E('4610', 'Advertising costs', 'marketing'),
  E('4650', 'Entertainment expenses', 'marketing'),
  E('4654', 'Non-deductible entertainment expenses', 'marketing'),
  E('4660', 'Employee travel expenses', 'marketing'),
  E('4670', 'Owner travel expenses', 'marketing'),
  E('4800', 'Repairs and maintenance', 'repairs'),
  E('4806', 'Hardware and software maintenance', 'admin'),
  E('4830', 'Depreciation of tangible assets', 'depreciation'),
  E('4855', 'Immediate write-off of low-value assets', 'depreciation'),
  E('4910', 'Postage', 'admin'),
  E('4920', 'Telephone', 'admin'),
  E('4930', 'Office supplies', 'admin'),
  E('4940', 'Journals, books', 'admin'),
  E('4945', 'Training costs', 'admin'),
  E('4950', 'Legal and consulting fees', 'admin'),
  E('4955', 'Bookkeeping costs', 'admin'),
  E('4957', 'Year-end and audit costs', 'admin'),
  E('4960', 'Equipment hire', 'admin'),
  E('4964', 'Licence and software subscription costs', 'admin'),
  E('4970', 'Bank charges', 'admin'),
  E('4980', 'Operating supplies', 'other_costs'),
  E('4985', 'Tools and small equipment', 'other_costs'),
  E('2100', 'Interest and similar expenses', 'interest_costs'),
];

export const SKR04: SeedAccount[] = [
  A('0320', 'Cars'),
  A('0650', 'Office equipment'),
  A('0670', 'Low-value assets'),
  A('1200', 'Trade receivables', { kind: 'receivable' }),
  A('1400', 'Deductible input VAT', { kind: 'vat_in' }),
  A('1401', 'Deductible input VAT 7%', { kind: 'vat_in' }),
  A('1406', 'Deductible input VAT 19%', { kind: 'vat_in' }),
  A('1407', 'Deductible input VAT under § 13b UStG 19%', { kind: 'vat_in' }),
  A('1460', 'Payment transit (payment providers, e.g. Stripe)', { kind: 'transit' }),
  A('1600', 'Cash', { kind: 'cash' }),
  A('1800', 'Bank', { kind: 'bank' }),
  L('3300', 'Trade payables', { kind: 'payable' }),
  L('3720', 'Wage and salary liabilities'),
  L('3801', 'Output VAT 7%', { kind: 'vat_out' }),
  L('3806', 'Output VAT 19%', { kind: 'vat_out' }),
  L('3820', 'VAT prepayment', { kind: 'vat_pay' }),
  L('3837', 'Output VAT under § 13b UStG 19%', { kind: 'vat_out' }),
  Q('2900', 'Share capital'),
  Q('2970', 'Retained earnings before appropriation'),
  Q('2100', 'Owner drawings (general)', { kind: 'private' }),
  Q('2180', 'Owner contributions', { kind: 'private' }),
  Q('9000', 'Opening balances, ledger accounts', { kind: 'opening' }),
  I('4180', 'Revenue under small-business scheme § 19 (1) UStG', 'revenue'),
  I('4125', 'Tax-free intra-EU supplies (§ 4 no. 1b UStG)', 'revenue'),
  I('4200', 'Revenue (excluding VAT)', 'revenue'),
  I('4300', 'Revenue 7% VAT', 'revenue', { auto: 'ust7' }),
  I('4336', 'Other EU services (reverse charge, not taxable)', 'revenue'),
  I('4400', 'Revenue 19% VAT', 'revenue', { auto: 'ust19' }),
  I('4700', 'Revenue reductions', 'revenue'),
  I('4830', 'Other operating income', 'other_income'),
  I('7100', 'Other interest and similar income', 'interest_income'),
  E('5200', 'Goods received', 'cogs'),
  E('5300', 'Goods received 7% input VAT', 'cogs', { auto: 'vst7' }),
  E('5400', 'Goods received 19% input VAT', 'cogs', { auto: 'vst19' }),
  E('5900', 'Bought-in services', 'cogs'),
  E('6020', 'Salaries', 'personnel'),
  E('6110', 'Statutory social contributions', 'personnel'),
  E('6310', 'Rent', 'rooms'),
  E('6325', 'Gas, electricity, water', 'rooms'),
  E('6400', 'Insurance', 'insurance'),
  E('6420', 'Contributions / fees', 'insurance'),
  E('6520', 'Vehicle insurance', 'vehicle'),
  E('6530', 'Ongoing vehicle operating costs', 'vehicle'),
  E('6600', 'Advertising costs', 'marketing'),
  E('6640', 'Entertainment expenses', 'marketing'),
  E('6644', 'Non-deductible entertainment expenses', 'marketing'),
  E('6650', 'Employee travel expenses', 'marketing'),
  E('6670', 'Owner travel expenses', 'marketing'),
  E('6490', 'Other repairs and maintenance', 'repairs'),
  E('6495', 'Hardware and software maintenance', 'admin'),
  E('6220', 'Depreciation of tangible assets', 'depreciation'),
  E('6260', 'Immediate write-off of low-value assets', 'depreciation'),
  E('6800', 'Postage', 'admin'),
  E('6805', 'Telephone', 'admin'),
  E('6815', 'Office supplies', 'admin'),
  E('6820', 'Journals, books', 'admin'),
  E('6821', 'Training costs', 'admin'),
  E('6825', 'Legal and consulting fees', 'admin'),
  E('6830', 'Bookkeeping costs', 'admin'),
  E('6835', 'Equipment hire', 'admin'),
  E('6855', 'Bank charges', 'admin'),
  E('6850', 'Other operating supplies', 'other_costs'),
  E('6845', 'Tools and small equipment', 'other_costs'),
  E('6300', 'Other operating expenses', 'other_costs'),
  E('7300', 'Interest and similar expenses', 'interest_costs'),
];

export const CHARTS: Record<Standard, SeedAccount[]> = { skr03: SKR03, skr04: SKR04 };
export const isStandard = (v: unknown): v is Standard => v === 'skr03' || v === 'skr04';

/** Which account books what – the defaults per chart; the settings can override each of them. */
export const MAPPING_KEYS = [
  'bank',
  'cash',
  'transit',
  'receivable',
  'payable',
  'revenue19',
  'revenue7',
  'revenue0',
  'revenue_small',
  'revenue_ig',
  'revenue_rc',
  'vat_out19',
  'vat_out7',
  'vat_in19',
  'vat_in7',
  'vat_rc_in',
  'vat_rc_out',
  'vat_pay',
  'fees',
  'default_expense',
  'private_withdrawal',
  'private_deposit',
  'opening',
] as const;
export type MappingKey = (typeof MAPPING_KEYS)[number];
export type Mapping = Record<MappingKey, string>;

export const MAPPING_LABELS: Record<MappingKey, string> = {
  bank: 'Bank',
  cash: 'Cash',
  transit: 'Money in transit (Stripe & Co.)',
  receivable: 'Trade receivables',
  payable: 'Trade payables',
  revenue19: 'Revenue 19%',
  revenue7: 'Revenue 7%',
  revenue0: 'Revenue zero-rated (0%)',
  revenue_small: 'Revenue (small-business scheme)',
  revenue_ig: 'Revenue (intra-community supply)',
  revenue_rc: 'Revenue (reverse charge, EU services)',
  vat_out19: 'Output VAT 19%',
  vat_out7: 'Output VAT 7%',
  vat_in19: 'Input VAT 19%',
  vat_in7: 'Input VAT 7%',
  vat_rc_in: 'Input VAT under § 13b VAT Act (UStG)',
  vat_rc_out: 'Output VAT under § 13b VAT Act (UStG)',
  vat_pay: 'VAT prepayment',
  fees: 'Bank transaction charges (payment fees)',
  default_expense: 'Default expense account',
  private_withdrawal: 'Owner drawings',
  private_deposit: 'Owner contributions',
  opening: 'Opening balances',
};

export const DEFAULT_MAPPING: Record<Standard, Mapping> = {
  skr03: {
    bank: '1200', cash: '1000', transit: '1360', receivable: '1400', payable: '1600',
    revenue19: '8400', revenue7: '8300', revenue0: '8200', revenue_small: '8195', revenue_ig: '8125', revenue_rc: '8336',
    vat_out19: '1776', vat_out7: '1771', vat_in19: '1576', vat_in7: '1571', vat_rc_in: '1577', vat_rc_out: '1787', vat_pay: '1780',
    fees: '4970', default_expense: '4980', private_withdrawal: '1800', private_deposit: '1890', opening: '9000',
  },
  skr04: {
    bank: '1800', cash: '1600', transit: '1460', receivable: '1200', payable: '3300',
    revenue19: '4400', revenue7: '4300', revenue0: '4200', revenue_small: '4180', revenue_ig: '4125', revenue_rc: '4336',
    vat_out19: '3806', vat_out7: '3801', vat_in19: '1406', vat_in7: '1401', vat_rc_in: '1407', vat_rc_out: '3837', vat_pay: '3820',
    fees: '6855', default_expense: '6850', private_withdrawal: '2100', private_deposit: '2180', opening: '9000',
  },
};

/** Keywords of the supplier or the text → expense account number per chart (first match wins). Used when no AI and no history helps. */
export const EXPENSE_HINTS: { re: RegExp; skr03: string; skr04: string }[] = [
  { re: /telekom|vodafone|o2\b|1&1|telefon|mobilfunk|congstar|sipgate/i, skr03: '4920', skr04: '6805' },
  { re: /miete|vermieter|hausverwaltung/i, skr03: '4210', skr04: '6310' },
  { re: /strom|gas\b|wasser|stadtwerke|eon|e\.on|vattenfall|enbw/i, skr03: '4240', skr04: '6325' },
  { re: /versicherung|allianz|axa|huk|ergo|signal iduna|haftpflicht/i, skr03: '4360', skr04: '6400' },
  { re: /tankstelle|shell|aral|esso|total|jet\b|kraftstoff|benzin|diesel|tanken/i, skr03: '4530', skr04: '6530' },
  { re: /bahn|lufthansa|flug|hotel|booking\.com|airbnb|taxi|uber|reise/i, skr03: '4670', skr04: '6670' },
  { re: /restaurant|café|cafe|bewirtung|gaststätte|lieferando/i, skr03: '4650', skr04: '6640' },
  { re: /google ads|facebook|meta platforms|werbung|anzeige|druckerei|flyer|vistaprint|canva/i, skr03: '4610', skr04: '6600' },
  { re: /steuerberat|datev|buchhaltung|lohnabrechnung/i, skr03: '4955', skr04: '6830' },
  { re: /rechtsanw|anwalt|notar|beratung|kanzlei/i, skr03: '4950', skr04: '6825' },
  { re: /porto|dhl|deutsche post|hermes|dpd|ups\b|fedex/i, skr03: '4910', skr04: '6800' },
  { re: /fortbildung|seminar|schulung|weiterbildung|udemy|coursera/i, skr03: '4945', skr04: '6821' },
  { re: /buch|zeitschrift|zeitung|abo\b|fachbuch/i, skr03: '4940', skr04: '6820' },
  { re: /software|saas|lizenz|cloud|hosting|server|domain|github|slack|zoom|notion|adobe|microsoft|google workspace|openai|anthropic|stripe|aws|amazon web/i, skr03: '4964', skr04: '6495' },
  { re: /büro|office|staples|papier|toner|druckerpatrone|schreibwaren|amazon|ikea|bürobedarf/i, skr03: '4930', skr04: '6815' },
  { re: /reparatur|werkstatt|instandhaltung|handwerk/i, skr03: '4800', skr04: '6490' },
  { re: /bank|gebühr|kontoführung|paypal|sumup|zettle|mollie/i, skr03: '4970', skr04: '6855' },
];

export function hintAccount(standard: Standard, text: string): string | undefined {
  const hit = EXPENSE_HINTS.find((h) => h.re.test(text));
  return hit ? hit[standard] : undefined;
}
