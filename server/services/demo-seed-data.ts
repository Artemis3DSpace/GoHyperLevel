/**
 * The fictional companies of the demo (services/demo-seed.ts): the agency “Northern Light Digital” and five client
 * sub-accounts it looks after – a physiotherapy practice, an electrician, an online coach, a small SaaS start-up and a
 * local shop with an online store. Pure data. Names are invented; e-mail addresses use example.com/.org/.net or a
 * `.example` domain, phone numbers the test range +49 30 1234 xxx.
 *
 * Keep the contacts of all sub-accounts (plans plus the form senders) under 400: the background job that scores contacts
 * handles 200 per tick and tests/scheduler-sweep.test.ts gives the demo data two ticks.
 */

export type PlanKey = 'agency' | 'physio' | 'craft' | 'coach' | 'saas' | 'shop';

export interface LocPlan {
  key: PlanKey;
  name: string;
  email: string;
  address: string;
  website: string;
  project: Record<string, any>;
  /** Companies: name, industry, city (contacts get them through their “Company” field). */
  companies: [name: string, industry: string, city: string][];
  sources: string[];
  tags: [name: string, color: string][];
  contacts: number;
  /** Contact fields (custom fields) – each contact gets a value from `options` (or a number in `range`). */
  fields: { key: string; label: string; type: 'select' | 'number' | 'text' | 'date'; options?: string[]; range?: [number, number] }[];
  /** Custom values (placeholders like {{custom_values.oeffnungszeiten}}). */
  values: [name: string, value: string][];
  /** Pipeline name to fill (default: the first pipeline). */
  pipeline?: string;
  deals: [name: string, euros: number][];
  calendars: [name: string, minutes: number, description: string][];
  /** Appointments per weekday over the past and the next four weeks. */
  perDay: number;
  /** A weekly recurring appointment (title, RRULE weekday). */
  series: [title: string, day: 'MO' | 'TU' | 'WE' | 'TH' | 'FR'];
  form: string;
  funnel: string;
  posts: [title: string, intro: string][];
  products: [name: string, description: string, cents: number][];
  /** Review platforms besides the own review requests (imported, as for portals without an API). */
  platforms: string[];
  tickets: number;
  script?: string;
  pm?: { name: string; template?: string; tasks?: [title: string, startDay: number, days: number, milestone?: boolean][] };
  /** Office documents: a text (docx, paragraphs split by blank lines) or table rows (xlsx); without content a short placeholder. */
  office?: [kind: 'docx' | 'xlsx', name: string, content?: string | (string | number)[][]][];
  webinar?: string;
  reports: string[];
  /** Load the built-in template “Software & SaaS company (HQ)” first (services/hq-template.ts). */
  hq?: boolean;
  store?: boolean;
}

export const AGENCY_NAME = 'Northern Light Digital';

export const FIRST = ['Lena', 'Jonas', 'Mia', 'Felix', 'Hannah', 'Lukas', 'Emma', 'Paul', 'Sophie', 'Leon', 'Marie', 'Finn', 'Clara', 'Elias', 'Lea', 'Noah', 'Anna', 'Ben', 'Laura', 'Tim', 'Julia', 'David', 'Nora', 'Moritz', 'Sarah', 'Jan', 'Ida', 'Max', 'Frieda', 'Oskar', 'Greta', 'Emil', 'Romy', 'Theo', 'Pia', 'Karl', 'Merle'];
export const LAST = ['Hoffmann', 'Becker', 'Schulte', 'Wagner', 'Kramer', 'Lindner', 'Vogel', 'Brandt', 'Seidel', 'Kuhn', 'Albrecht', 'Hartmann', 'Busch', 'Franke', 'Roth', 'Winkler', 'Lorenz', 'Haas', 'Pohl', 'Engel', 'Sommer', 'Frank', 'Graf', 'Kraus', 'Jung', 'Bohm', 'Ludwig', 'Simon', 'Arnold', 'Ernst', 'Lang', 'Thiel', 'Marx', 'Kessler', 'Bruck', 'Wolff', 'Ritter'];

/** A demo phone number in the test range: +49 30 1234 000 … 999. */
export const demoPhone = (n: number) => `+49 30 1234 ${String(n % 1000).padStart(3, '0')}`;

export const PLANS: LocPlan[] = [
  {
    key: 'agency',
    name: AGENCY_NAME,
    email: 'hello@nordlicht-digital.example',
    address: 'Linden Avenue 12, 10115 Berlin',
    website: 'https://nordlicht-digital.example',
    project: {
      status: 'live',
      category: 'Agency',
      tagline: 'Websites, campaigns and CRM for small businesses',
      description: 'Fictional agency with five client sub-accounts (white-label). Everything may be tried – emails and SMS are stored only.',
    },
    companies: [
      ['Morningrose Bakery', 'Food', 'Berlin'],
      ['Brandt Timber Ltd', 'Trades', 'Potsdam'],
      ['Seidel & Partners Law Firm', 'Legal', 'Berlin'],
      ['Sundeck Café', 'Hospitality', 'Berlin'],
      ['Vogel Studio', 'Design', 'Leipzig'],
      ['Lindner Landscaping', 'Landscaping', 'Cottbus'],
      ['Canal Hotel', 'Hotels', 'Berlin'],
    ],
    sources: ['Website', 'Google', 'Referral', 'LinkedIn', 'Form: contact form', 'Trade show', 'Live chat'],
    tags: [
      ['Lead', '#f59e0b'],
      ['Customer', '#16a34a'],
      ['Newsletter', '#0ea5e9'],
      ['VIP', '#a855f7'],
      ['Website', '#2563eb'],
      ['SEO', '#14b8a6'],
    ],
    contacts: 52,
    fields: [
      { key: 'branche', label: 'Industry', type: 'select', options: ['Trades', 'Hospitality', 'Health', 'Retail', 'Services'] },
      { key: 'monatsbudget', label: 'Monthly budget (€)', type: 'number', range: [300, 4000] },
    ],
    values: [
      ['Phone hotline', '+49 30 1234 900'],
      ['Office hours', 'Mon–Fri 9–17'],
      ['Booking link', 'https://nordlicht-digital.example/erstgespraech'],
    ],
    deals: [
      ['Website relaunch Morningrose Bakery', 6800],
      ['SEO package 12 months', 4200],
      ['Online shop Brandt Timber Ltd', 12500],
      ['Spring campaign landing page', 1900],
      ['Logo + corporate design', 3200],
      ['Google Ads management', 2400],
      ['Maintenance contract law firm', 1068],
      ['Booking system Canal Hotel', 8900],
      ['Team photo shoot', 1500],
      ['Newsletter templates', 950],
      ['Social media package', 3600],
      ['Accessibility audit', 2200],
      ['Intranet Lindner Landscaping', 7400],
      ['CRM setup Vogel Studio', 2900],
    ],
    calendars: [['Free intro call', 30, '30 minutes by video – we talk through your project.']],
    perDay: 1,
    series: ['Weekly check-in Canal Hotel', 'MO'],
    form: 'Contact form',
    funnel: 'Free website check',
    posts: [
      ['Why slow websites cost customers', 'Every second of load time cuts conversion. Here is how to find the bottleneck …'],
      ['Checklist: relaunch without ranking loss', 'Redirects, sitemap, meta data – the key steps before go-live …'],
      ['Newsletters people actually read', 'One clear subject, one topic, one goal. Three rules for better open rates …'],
    ],
    products: [
      ['Website package S', 'Up to 5 pages, responsive, including copy check', 249000],
      ['Maintenance (monthly)', 'Updates, backups, small changes', 8900],
      ['SEO audit', 'Tech, content and competition', 69000],
    ],
    platforms: ['Google', 'Directory'],
    tickets: 4,
    script: 'Website intro call',
    webinar: 'More enquiries via Google',
    pm: { name: 'Relaunch Morningrose Bakery', template: 'website-projekt' },
    office: [
      [
        'docx',
        'Quote relaunch Morningrose Bakery',
        'Website relaunch quote\n\nMorningrose Bakery, Berlin\n\nSituation: The current site is not mobile-friendly, loads slowly and has no online pre-orders.\n\nScope: Concept and sitemap, design (home plus six subpages), builder implementation, cake pre-orders, copy check and basic SEO, training (1 hour).\n\nTimeline: Kick-off in week 46, draft after two weeks, go-live after six weeks.\n\nInvestment: €6,800 net, 50% on order and 50% at go-live. Optional maintenance €89 / month.',
      ],
      [
        'xlsx',
        'Campaign budget Q4',
        [
          ['Client', 'Channel', 'October (€)', 'November (€)', 'December (€)', 'Total (€)'],
          ['Morningrose Bakery', 'Google Ads', 450, 520, 680, 1650],
          ['Brandt Timber Ltd', 'Google Ads', 900, 900, 600, 2400],
          ['Canal Hotel', 'Meta Ads', 600, 750, 1100, 2450],
          ['Sundeck Café', 'Instagram', 250, 250, 400, 900],
          ['Total', '', 2200, 2420, 2780, 7400],
        ],
      ],
      [
        'docx',
        'Minutes check-in Canal Hotel',
        'Check-in minutes\n\nAttendees: Canal Hotel (management, marketing), Northern Light Digital\n\n1. Booking funnel: Drop-off in step two fell from 48% to 31%.\n\n2. Christmas offer: Landing page by Friday, campaign start Monday.\n\n3. Next meeting: Monday 09:30.\n\nActions: Christmas copy (hotel), approve images (hotel), build landing page (Northern Light).',
      ],
    ],
    reports: ['sales', 'marketing', 'revenue'],
  },
  {
    key: 'physio',
    name: 'Sonnenweg Physio Practice',
    email: 'team@praxis-sonnenweg.example',
    address: 'Sonnenweg 4, 80331 Munich',
    website: 'https://praxis-sonnenweg.example',
    project: {
      status: 'live',
      category: 'Health',
      tagline: 'Physiotherapy & prevention',
      description: 'Fictional physiotherapy practice: online appointments, reminders and reviews.',
    },
    companies: [
      ['Isar Corporate Fitness AG', 'Workplace health', 'Munich'],
      ['Blue-White Sports Club', 'Sports club', 'Munich'],
    ],
    sources: ['Google', 'Referral', 'Website', 'GP referral', 'Instagram'],
    tags: [
      ['Patient', '#16a34a'],
      ['Back', '#ef4444'],
      ['Knee', '#f97316'],
      ['Prevention', '#14b8a6'],
      ['Newsletter', '#0ea5e9'],
    ],
    contacts: 58,
    fields: [
      { key: 'krankenkasse', label: 'Health insurance', type: 'select', options: ['Statutory', 'Private', 'Self-pay'] },
      { key: 'behandlungen_offen', label: 'Open treatments', type: 'number', range: [0, 10] },
    ],
    values: [
      ['Opening hours', 'Mon–Fri 7–20, Sat 9–13'],
      ['Cancellation notice', '24 hours before the appointment'],
      ['Practice phone', '+49 30 1234 910'],
    ],
    deals: [
      ['Corporate fitness Isar AG – 10 courses', 5400],
      ['Back prevention course (group)', 1200],
      ['Blue-White Sports Club – support', 2600],
      ['Christmas massage vouchers', 800],
      ['Back school for care workers', 1900],
      ['Gait analysis package running club', 650],
    ],
    calendars: [
      ['Physiotherapy (45 min)', 45, 'Treatment on prescription or as self-pay.'],
      ['Initial assessment (60 min)', 60, 'Full examination at the first appointment.'],
    ],
    perDay: 4,
    series: ['Back course (group)', 'WE'],
    form: 'Appointment request',
    funnel: 'Back course signup',
    posts: [
      ['5 exercises for desk back pain', 'Long sitting strains the spine. These five exercises take about ten minutes …'],
      ['What happens at the initial assessment?', 'At the first visit we take an hour for discussion and examination …'],
    ],
    products: [
      ['Physiotherapy self-pay (45 min)', 'Individual treatment', 6500],
      ['Back prevention course (8 sessions)', 'Often subsidised by insurers', 16000],
      ['Massage (30 min)', 'Classic massage', 3900],
      ['Prevention flat rate (month)', 'Courses and training floor with no extras', 3900],
    ],
    platforms: ['Google', 'GP directory', 'Facebook'],
    tickets: 3,
    webinar: 'Desk back pain – what actually helps',
    pm: {
      name: 'Prevention room opening',
      tasks: [
        ['Request equipment quotes', -30, 5],
        ['Apply for insurer certification back course', -24, 10],
        ['Paint room and lay floor', -12, 6],
        ['Equipment delivered', -3, 1, true],
        ['Set course schedule and prices', 1, 4],
        ['Announce on website and newsletter', 4, 5],
        ['Open day', 12, 1, true],
      ],
    },
    office: [
      [
        'docx',
        'Hygiene plan practice',
        'Hygiene plan Sonnenweg Practice\n\nTreatment couches: change cover after every treatment, wipe couch daily.\n\nHands: disinfect before and after every patient contact.\n\nDevices: clean after use, disinfect weekly (list at reception).\n\nLaundry: wash towels at 60 °C.\n\nOwner: practice lead, check every Friday.',
      ],
      [
        'xlsx',
        'Therapist utilisation November',
        [
          ['Therapist', 'Appointments', 'No-shows', 'Utilisation (%)'],
          ['Lena Maurer', 132, 6, 91],
          ['Daniel Huber', 118, 9, 84],
          ['Jonas Weiss (massage)', 54, 2, 78],
          ['Total', 304, 17, 86],
        ],
      ],
    ],
    reports: ['revenue'],
  },
  {
    key: 'craft',
    name: 'Meyer Electric',
    email: 'info@elektro-meyer.example',
    address: 'Workshop Lane 7, 30159 Hanover',
    website: 'https://elektro-meyer.example',
    project: {
      status: 'live',
      category: 'Trades',
      tagline: 'Electrical installation, solar and smart home',
      description: 'Fictional master electrician firm with six staff: enquiries, quotes, job sites and invoices.',
    },
    companies: [
      ['Leinetal Housing Co-op', 'Housing', 'Hanover'],
      ['Riedel Motors', 'Car dealership', 'Laatzen'],
      ['Dandelion Daycare', 'Childcare', 'Hanover'],
      ['Sampletown City Council', 'Public administration', 'Sampletown'],
    ],
    sources: ['Google', 'Referral', 'Website', 'Trades portal', 'Vehicle advertising'],
    tags: [
      ['New build', '#2563eb'],
      ['Period property', '#a16207'],
      ['Solar', '#eab308'],
      ['Maintenance', '#64748b'],
      ['Commercial', '#7c3aed'],
    ],
    contacts: 48,
    fields: [
      { key: 'property_type', label: 'Property type', type: 'select', options: ['Detached house', 'Apartment building', 'Commercial', 'Flat'] },
      { key: 'year_built', label: 'Year built', type: 'number', range: [1955, 2024] },
    ],
    values: [
      ['Emergency service', '+49 30 1234 920 (24/7)'],
      ['Call-out fee', '€39 net within city limits'],
      ['Master certificate', 'Master electrician, listed in the trades register'],
    ],
    deals: [
      ['PV system 9.8 kWp Hoffmann family', 18900],
      ['Wallbox installation Riedel Motors', 4200],
      ['E-Check Dandelion Daycare', 890],
      ['Electrical install new build Linden Street', 24600],
      ['Smart home retrofit period property', 6300],
      ['Meter cabinet renewal', 2800],
      ['Workshop LED lighting', 3500],
      ['Maintenance contract Leinetal Housing Co-op', 7200],
      ['Renovation Sampletown Town Hall (lot 3)', 31800],
      ['Intercom multi-family building', 2100],
    ],
    calendars: [['On-site appointment', 60, 'We inspect the system and discuss the quote.']],
    perDay: 2,
    series: ['Site meeting Linden Street new build', 'TH'],
    form: 'Quote request',
    funnel: 'Solar calculator',
    posts: [
      ['Is a wallbox worth it?', 'Costs, grants and what to watch for when connecting …'],
      ['E-Check: required for landlords?', 'Why regular testing avoids trouble and liability …'],
    ],
    products: [
      ['Master electrician hour', 'Labour including tools', 7800],
      ['11 kW wallbox incl. installation', 'Install, connect and register with the grid operator', 149000],
      ['E-Check apartment', 'Inspection per DGUV V3 with report', 18900],
      ['Electrical system maintenance (month)', 'Annual inspection and priority emergency cover', 4900],
    ],
    platforms: ['Google', 'Trades portal'],
    tickets: 2,
    script: 'Solar enquiry',
    webinar: 'Solar for homeowners',
    pm: {
      name: 'Linden Street 14 new build',
      tasks: [
        ['Set up site', -12, 2],
        ['Fit conduits and boxes', -10, 5],
        ['Mount meter cabinet', -4, 3],
        ['Rough-in complete', -1, 1, true],
        ['Pull cables', 1, 6],
        ['Finish switches and sockets', 9, 4],
        ['Measurement and test report', 14, 2],
        ['Handover to client', 17, 1, true],
      ],
    },
    office: [
      [
        'docx',
        'Test report template',
        'Test report per DIN VDE 0100-600\n\nSystem: ____________________   Client: ____________________\n\nInspect: equipment selection, protection against direct contact, circuit labelling.\n\nTest: RCD function, switches and buttons.\n\nMeasure: loop impedance, insulation resistance, RCD trip current and time.\n\nResult: no defects / defects per annex\n\nTester: ____________________   Date: ____________',
      ],
      [
        'xlsx',
        'Materials list Linden Street new build',
        [
          ['Item', 'Qty', 'Unit', 'Unit price (€)', 'Total (€)'],
          ['NYM-J 3×1.5 mm²', 6, 'reel', 69, 414],
          ['NYM-J 5×2.5 mm²', 2, 'reel', 98, 196],
          ['Flush switch boxes', 140, 'pcs', 0.25, 35],
          ['4-bay meter cabinet', 1, 'pcs', 890, 890],
          ['RCD/MCB combo', 12, 'pcs', 48, 576],
          ['Pure white sockets', 64, 'pcs', 3.9, 249.6],
        ],
      ],
    ],
    reports: ['sales', 'revenue'],
  },
  {
    key: 'coach',
    name: 'FitWerk Coaching',
    email: 'support@fitwerk.example',
    address: 'Harbour Street 8, 20457 Hamburg',
    website: 'https://fitwerk.example',
    project: {
      status: 'live',
      category: 'Online courses',
      tagline: 'Online fitness coaching with courses and community',
      description: 'Fictional coaching business: courses, members area, community, webinar and affiliate programme.',
    },
    companies: [['North Harbour Logistics Ltd', 'Logistics', 'Hamburg']],
    sources: ['Instagram', 'YouTube', 'Podcast', 'Referral', 'Affiliate', 'Webinar'],
    tags: [
      ['Member', '#16a34a'],
      ['Lead', '#f59e0b'],
      ['Newsletter', '#0ea5e9'],
      ['Challenge', '#ef4444'],
      ['VIP', '#a855f7'],
    ],
    contacts: 54,
    fields: [
      { key: 'ziel', label: 'Goal', type: 'select', options: ['Lose weight', 'Build muscle', 'Stay fit', 'Strengthen back'] },
      { key: 'trainingstage', label: 'Training days per week', type: 'number', range: [1, 6] },
    ],
    values: [
      ['Community link', 'https://fitwerk.example/community'],
      ['Support hours', 'Mon–Fri 10–16'],
      ['Discount code', 'AUTUMN20'],
    ],
    deals: [
      ['1:1 coaching 3 months', 1490],
      ['Annual membership', 590],
      ['Company challenge harbour logistics', 3900],
      ['Workshop “Healthy home office”', 1200],
      ['Personal training 10-pack', 750],
      ['Baltic retreat weekend', 2400],
    ],
    calendars: [['Strategy call', 45, 'We find which programme fits you.']],
    perDay: 1,
    series: ['Live training (group)', 'TU'],
    form: '1:1 coaching application',
    funnel: '30-day challenge',
    posts: [['Training with a full calendar', 'Three 20-minute workouts a week are enough to start …']],
    products: [
      ['Online programme “Fit in 30 days”', 'Video course with community access', 14900],
      ['1:1 coaching (month)', 'Weekly call and personal plan', 49000],
    ],
    platforms: ['Google', 'Facebook'],
    tickets: 2,
    webinar: 'Masterclass: fit despite a desk job',
    pm: {
      name: 'New Year challenge launch',
      tasks: [
        ['Concept and 30-day flow', -21, 4],
        ['Shoot videos (12 workouts)', -14, 6],
        ['Landing page and checkout', -6, 4],
        ['Videos edited', -1, 1, true],
        ['Write email series', 1, 5],
        ['Start Instagram campaign', 8, 10],
        ['Challenge start', 18, 1, true],
      ],
    },
    office: [
      [
        'docx',
        'Content plan January',
        'Content plan January\n\nWeek 1: New Year challenge start – Reels with day-1 workout, live on Sunday.\n\nWeek 2: Nutrition – three quick breakfast ideas, customer voice Sophie.\n\nWeek 3: Motivation – “Why consistency beats intensity”, live Q&A.\n\nWeek 4: Results – before/after (with consent), 1:1 coaching offer.',
      ],
      [
        'xlsx',
        'Challenge revenue plan',
        [
          ['Channel', 'Visitors', 'Signups', 'Purchases', 'Revenue (€)'],
          ['Instagram', 4200, 610, 96, 14304],
          ['Newsletter', 1800, 420, 88, 13112],
          ['Partners', 950, 140, 31, 4619],
          ['Total', 6950, 1170, 215, 32035],
        ],
      ],
    ],
    reports: ['marketing'],
  },
  {
    key: 'saas',
    name: 'Taktwerk Software',
    email: 'hello@taktwerk.example',
    address: 'Warehouse Street 21, 04109 Leipzig',
    website: 'https://taktwerk.example',
    project: {
      status: 'beta',
      category: 'Software',
      tagline: 'Shift planning for small teams – in the browser',
      description: 'Fictional SaaS start-up using the “Software & SaaS company (HQ)” template: waitlist, trials, support and community.',
    },
    companies: [
      ['Lichtblick Care Service', 'Care', 'Leipzig'],
      ['Ostkreuz Burgers', 'Hospitality', 'Berlin'],
      ['Market Cinema', 'Culture', 'Halle'],
      ['Wacht Security', 'Security', 'Dresden'],
    ],
    sources: ['Website', 'Product Hunt', 'Google', 'Referral', 'Partner'],
    tags: [
      ['Trial', '#f59e0b'],
      ['Customer', '#16a34a'],
      ['Waitlist', '#64748b'],
      ['Partner', '#7c3aed'],
      ['Newsletter', '#0ea5e9'],
    ],
    contacts: 64,
    fields: [
      { key: 'teamgroesse', label: 'Team size', type: 'number', range: [3, 120] },
      { key: 'tarif', label: 'Plan', type: 'select', options: ['Starter', 'Team', 'Business'] },
    ],
    values: [
      ['Status page', 'https://status.taktwerk.example'],
      ['Support email', 'support@taktwerk.example'],
      ['Trial (days)', '14'],
    ],
    pipeline: 'Customers (Cloud)',
    deals: [
      ['Lichtblick Care – Business', 4788],
      ['Ostkreuz Burgers – Team', 1188],
      ['Market Cinema – Team', 1188],
      ['Wacht Security – Business', 9576],
      ['Kornfeld bakery chain – pilot', 2388],
      ['South Park Clinic – enquiry', 14400],
      ['Flink bike courier – Starter', 588],
      ['Pulsschlag events – Team', 1188],
      ['Blank facilities – Starter', 588],
      ['Zoo catering – Business', 4788],
    ],
    calendars: [['Product demo', 30, 'We show Taktwerk live and answer your questions.']],
    perDay: 1,
    series: ['Sprint review', 'FR'],
    form: 'Request demo',
    funnel: 'Taktwerk 2.0 waitlist',
    posts: [['Shift plan in 10 minutes', 'Build your first weekly plan – with templates and a swap board …']],
    products: [
      ['Taktwerk Team (month)', 'Up to 25 staff', 9900],
      ['Taktwerk Business (month)', 'Unlimited, with integrations', 39900],
      ['Taktwerk Starter (month)', 'Up to 8 staff, one site', 4900],
      ['Taktwerk Team (year)', 'Up to 25 staff, 2 months free', 99000],
      ['Taktwerk Business (year)', 'Unlimited, with integrations, 2 months free', 399000],
    ],
    platforms: ['Google', 'Software comparison site'],
    tickets: 4,
    script: 'Demo call qualification',
    pm: { name: 'Onboarding Lichtblick Care', template: 'kunden-onboarding' },
    webinar: 'Live demo: shift planning without Excel',
    office: [
      [
        'docx',
        'Release notes 1.8',
        'Taktwerk 1.8 – release notes\n\nNew: Shift groups (kitchen, service, warehouse) with own colours and templates.\n\nNew: Warning when rest time falls below 11 hours, right in the plan.\n\nImproved: CSV import detects character encoding and separators automatically.\n\nFixed: Calendar feed shows changed shifts within 15 minutes.',
      ],
      [
        'xlsx',
        'Investor update KPIs',
        [
          ['Month', 'MRR (€)', 'Customers', 'Trials', 'Churn (%)'],
          ['July', 2380, 24, 6, 2.1],
          ['August', 2790, 28, 7, 0],
          ['September', 3150, 32, 9, 3.1],
          ['October', 3520, 35, 8, 0],
          ['November', 3890, 37, 8, 2.7],
        ],
      ],
    ],
    reports: ['sales'],
    hq: true,
  },
  {
    key: 'shop',
    name: 'Harbour Bean Roastery',
    email: 'hello@hafenbohne.example',
    address: 'Fish Market 3, 24103 Kiel',
    website: 'https://hafenbohne.example',
    project: {
      status: 'live',
      category: 'Retail',
      tagline: 'Coffee roastery with shop and online store',
      description: 'Fictional coffee roastery: shop, online store with orders, gift cards, courses and reviews.',
    },
    companies: [
      ['Compass Café', 'Hospitality', 'Kiel'],
      ['Fjord Office Collective', 'Office', 'Kiel'],
    ],
    sources: ['Shop', 'Online store', 'Instagram', 'Google', 'Market'],
    tags: [
      ['Regular', '#16a34a'],
      ['Subscription', '#2563eb'],
      ['Hospitality', '#a16207'],
      ['Newsletter', '#0ea5e9'],
      ['Barista course', '#db2777'],
    ],
    contacts: 50,
    fields: [
      { key: 'lieblingsroestung', label: 'Favourite roast', type: 'select', options: ['Espresso', 'Filter', 'Decaf'] },
      { key: 'zubereitung', label: 'Brew method', type: 'select', options: ['Espresso machine', 'Pour-over', 'Bean-to-cup', 'French Press'] },
    ],
    values: [
      ['Shop opening hours', 'Tue–Sat 9–18'],
      ['Shipping', '€4.90, free from €40'],
      ['Roast day', 'Freshly roasted every Thursday'],
    ],
    deals: [
      ['Coffee subscription Fjord office collective', 1440],
      ['Compass Café wholesale', 6200],
      ['Christmas corporate gifts', 1850],
      ['Barista workshop team event', 690],
    ],
    calendars: [['Barista course', 120, 'Two hours of espresso-machine practice in the roastery.']],
    perDay: 1,
    series: ['Roast planning', 'TH'],
    form: 'Newsletter signup',
    funnel: 'Coffee subscription',
    posts: [['Filter coffee like in the café', 'Grind size, water temperature, brew time – three dials for better taste …']],
    products: [
      ['Harbour Bean espresso (500 g)', 'Chocolatey, low acidity – for espresso machines', 1690],
      ['Bay View filter coffee (500 g)', 'Fruity with berry notes', 1590],
      ['Decaf Night Watch (250 g)', 'Gently decaffeinated', 990],
      ['Ceramic pour-over set', 'Filter, jug and 100 filter papers', 3900],
    ],
    platforms: ['Google', 'Facebook'],
    tickets: 2,
    webinar: 'Online tasting: three roasts compared',
    pm: {
      name: 'Christmas trading',
      tasks: [
        ['Choose advent calendar blends', -28, 3],
        ['Order packaging and labels', -24, 4],
        ['Shop photos', -14, 2],
        ['Advent calendar live in shop', -8, 1, true],
        ['Fill corporate gifts', 2, 8],
        ['Prepare shipping peak (temp help)', 6, 10],
        ['Last shipping day', 31, 1, true],
      ],
    },
    office: [
      [
        'xlsx',
        'Roast plan December',
        [
          ['Roast', 'Origin', 'Amount (kg)', 'Roast day'],
          ['Harbour Bean espresso', 'Brazil', 120, 'Thursday'],
          ['Bay View filter', 'Ethiopia', 60, 'Thursday'],
          ['Night Watch decaf', 'Colombia', 20, 'every other Thursday'],
          ['Advent calendar blend', 'various', 35, 'one-off'],
        ],
      ],
      [
        'docx',
        'Filter coffee recipe card',
        'Filter coffee like in the café\n\n1. Grind 15 g coffee medium-fine.\n\n2. Rinse filter paper, warm the jug.\n\n3. Pour 30 g water (94 °C), bloom 30 seconds.\n\n4. Circle to 250 g total, about three minutes overall.',
      ],
    ],
    reports: ['revenue'],
    store: true,
  },
];
