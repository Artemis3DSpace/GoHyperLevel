import type { PlanKey } from './demo-seed-data.js';

/**
 * Content for the history and depth of the demo seed (services/demo-seed-history.ts): invented customers, deal kinds,
 * invoice volumes, courses and landing pages per business. Pure data – every name is fictional.
 */

/** Invented businesses for the many deals and customers of the history (no real companies). */
export const CUSTOMER_POOL = [
  'Baeckerei Kornfeld', 'Fahrschule Lindner', 'Zahnarztpraxis Dr. Brandt', 'Blumenhaus Fruehling', 'Tischlerei Wiedemann', 'Steuerbuero Hartwig',
  'Pflegedienst Sonnenhof', 'Gasthaus Zur Linde', 'Fliesenleger Krause', 'Autowerkstatt Brueckner', 'Yogastudio Lotos', 'Weingut Sonnenhang',
  'Kita Regenbogen', 'Malerbetrieb Fuchs', 'Reisebuero Fernweh', 'Tierarztpraxis Dr. Ahlers', 'Buchhandlung Seitenweise', 'Eiscafé Dolce Nord',
  'Sanitaer Reinhardt', 'Hausverwaltung Lenz', 'Fotostudio Blende 8', 'Friseursalon Schnittpunkt', 'Optiker Klarblick', 'Schreinerei Vollmer',
  'Dachdecker Heller', 'Ingenieurbuero Maibaum', 'Kosmetikstudio Glanzzeit', 'Eventagentur Funkenflug', 'Bio-Hofladen Wiesengrund', 'Anwaltskanzlei Roth & Kern',
  'Taxi Nordstern', 'Metzgerei Haselbach', 'Kletterhalle Gipfelstuermer', 'Musikschule Taktgefuehl', 'Gaertnerei Immergruen', 'Apotheke am Rosenplatz',
  'Elektrohandel Funke', 'Hotel Seeblick', 'Segelschule Windrose', 'Brauerei Hopfenglueck', 'Immobilien Lindenhof', 'Druckerei Farbpunkt',
  'Physio Bewegungsraum', 'Tanzschule Schwung', 'Catering Loeffelweise', 'Umzuege Kistenkoenig', 'Reinigung Blitzblank', 'Schluesseldienst Sicher & Fix',
];

/** Deal kinds per business: title, lowest and highest value in euros. */
export const DEAL_KINDS: Record<PlanKey, [kind: string, min: number, max: number][]> = {
  agency: [['Website relaunch', 4800, 9800], ['SEO-Paket', 2400, 4800], ['Onlineshop', 8900, 16500], ['Landing page', 1200, 2400], ['Logo + Corporate Design', 2200, 4200], ['Google Ads management', 1800, 3600], ['Maintenance contract', 890, 1600], ['Social media package', 2600, 4400], ['Newsletter-Setup', 700, 1400], ['CRM-Einrichtung', 2400, 5200]],
  physio: [['Corporate fitness', 3200, 7400], ['Prevention course', 900, 1800], ['Club support', 1800, 3200], ['Massage vouchers', 400, 1100], ['Back school', 1400, 2600], ['Gait analysis', 450, 900], ['Workplace health days', 2400, 4600]],
  craft: [['PV system', 14500, 24800], ['Wallbox installation', 2400, 5200], ['E-Check', 450, 1400], ['Electrical install new build', 16000, 38000], ['Smart home retrofit', 3800, 8200], ['Meter cabinet renewal', 1800, 3600], ['LED lighting', 2200, 5800], ['Maintenance contract', 2400, 8800], ['Intercom', 1400, 3200]],
  coach: [['1:1-Coaching 3 Monate', 1290, 1690], ['Jahresmitgliedschaft', 490, 690], ['Firmen-Challenge', 2400, 5200], ['Workshop Gesund im Homeoffice', 900, 1800], ['Personal Training 10er-Karte', 650, 950], ['Retreat-Wochenende', 1900, 2900]],
  saas: [['Business', 3800, 5800], ['Team', 1100, 1300], ['Starter', 500, 700]],
  shop: [['Coffee subscription', 900, 2200], ['Wholesale supply', 3200, 8400], ['Corporate gifts', 1100, 2600], ['Barista workshop', 450, 900], ['Roast course team event', 600, 1400]],
};

/** Deals created in the oldest month (the number grows 8 % per month). */
export const DEAL_RATE: Record<PlanKey, number> = { agency: 4, physio: 3, craft: 4, coach: 4, saas: 0, shop: 3 };

/** Invoices in the oldest month (growing 7.5 % per month), the quantity range and – instead of the products – own line items in cents. */
export const REVENUE: Record<PlanKey, { perMonth: number; qtyMax: number; custom?: [name: string, cents: number][] }> = {
  agency: { perMonth: 2, qtyMax: 1, custom: [['Website relaunch', 680000], ['Website package S', 249000], ['SEO-Audit', 69000], ['Logo + Corporate Design', 320000], ['Google Ads setup', 89000], ['Social media package (Quartal)', 180000], ['Maintenance & hosting (Jahr)', 106800], ['Newsletter templates', 95000]] },
  physio: { perMonth: 4, qtyMax: 6 },
  craft: { perMonth: 2, qtyMax: 2, custom: [['PV system 9,8 kWp', 1890000], ['Electrical install new build (Abschlag)', 2460000], ['Smart home retrofit', 630000], ['11 kW wallbox incl. installation', 149000], ['Meter cabinet renewal', 280000], ['E-Check apartment building', 189000], ['Electrical system maintenance', 72000]] },
  coach: { perMonth: 3, qtyMax: 3, custom: [['Firmen-Challenge Hafenlogistik', 390000], ['Retreat-Wochenende Ostsee', 240000], ['Workshop Gesund im Homeoffice', 120000]] },
  saas: { perMonth: 1, qtyMax: 1, custom: [['Onboarding & data import', 29000], ['Shift planning training (2 Std.)', 34000], ['Custom integration', 120000]] },
  shop: { perMonth: 4, qtyMax: 10, custom: [['Wholesale supply Café Kompass', 186000], ['Coffee subscription Fjord office collective (Quartal)', 43200], ['Corporate gifts Weihnachten', 92500]] },
};

/** Subscriptions besides the SaaS book: product name, how many customers, quantity. */
export const SUBSCRIPTIONS: Partial<Record<PlanKey, { product: string; n: number; qty?: number }>> = {
  agency: { product: 'Maintenance (monthly)', n: 12 },
  physio: { product: 'Prevention flat rate (month)', n: 9 },
  craft: { product: 'Maintenance contract Elektroanlage (Monat)', n: 8 },
  coach: { product: '1:1 coaching (month)', n: 8 },
  shop: { product: 'Hafenbohne Espresso (500 g)', n: 9, qty: 4 },
};

/** A course: modules with lessons [title, text, minutes], a quiz on the first lesson of the second module, enrolments and reviews. */
export interface CoursePlan {
  title: string;
  description: string;
  modules: [title: string, lessons: [title: string, text: string, minutes: number][]][];
  quiz?: { title: string; questions: { text: string; options: [string, boolean][] }[] };
  enroll: number;
  reviews?: [rating: number, title: string, text: string][];
}
const L = (title: string, text: string, minutes = 8): [string, string, number] => [title, text, minutes];
const GOOD: [number, string, string][] = [
  [5, 'Very clearly structured', 'Short lessons you can actually put into practice day to day.'],
  [5, 'Exactly what I needed', 'Finally a course without jargon – thank you!'],
  [4, 'Good and practical', 'One or two more examples would be nice, otherwise great.'],
  [5, 'Clear recommendation', 'I already saw results after the first week.'],
];

export const COURSE_PLANS: Record<PlanKey, CoursePlan[]> = {
  agency: [
    {
      title: 'Online marketing for local businesses',
      description: 'Nordlicht Digital’s customer academy: get visible, win more enquiries, collect reviews – in short lessons.',
      modules: [
        ['Get visible', [L('Set up your Google Business Profile', 'Name, category, opening hours and photos: how to complete the profile – and why being up to date beats perfection.'), L('Find local search terms', 'Three simple questions show what customers in your town really search for.'), L('Check your website in five minutes', 'Load time, mobile view, clear contact path: the quick-test checklist.', 12)]],
        ['Win more enquiries', [L('A contact form people actually fill in', 'Fewer fields, clear benefit, fast reply: three levers for more enquiries.'), L('Newsletter with a plan', 'How often, about what and with which subject – a yearly plan you can copy.'), L('Collect reviews systematically', 'Best timing, the right question and a message template.', 10)]],
      ],
      quiz: { title: 'Knowledge check: Win more enquiries', questions: [{ text: 'What belongs in a complete Google Business Profile?', options: [['Opening hours, category and photos', true], ['Only the company name', false], ['A logo photo is enough', false]] }, { text: 'Why do current opening hours matter?', options: [['Customers rely on them – wrong details cost trust', true], ['They have no effect', false]] }] },
      enroll: 22,
      reviews: GOOD,
    },
  ],
  physio: [
    {
      title: 'Back fitness in daily life',
      description: 'Ten minutes a day: exercises and tips from the practice for desk work, home and leisure.',
      modules: [
        ['Basics', [L('How the back works', 'Spine, discs and muscles – briefly explained so you know why movement helps.', 6), L('Sit well – and stand up more often', 'The best sitting posture is the next one. Three mini-breaks per hour ease your back.', 7), L('Warm-up in two minutes', 'Shoulders, pelvis, thoracic spine: the short morning routine.', 5)]],
        ['Strengthen', [L('Plank variations', 'From beginner to advanced – with common mistakes.', 9), L('Mobilise the thoracic spine', 'Gentle rotations that ease upper-back tension.', 8), L('Your 4-week plan', 'When to train what and how you spot progress.', 6)]],
      ],
      quiz: { title: 'Quiz: working with a healthy back', questions: [{ text: 'How often should you stand up briefly at a desk?', options: [['Several times an hour', true], ['Once a day', false]] }] },
      enroll: 26,
      reviews: GOOD,
    },
  ],
  craft: [
    {
      title: 'Understanding photovoltaics',
      description: 'The course for homeowners and landlords: how a PV system works, what it costs and which funding exists.',
      modules: [
        ['Basics', [L('How a PV system works', 'Modules, inverter, meter: the path from sunlight to the socket.', 9), L('How large may the system be?', 'Roof area, orientation and consumption set the right size.', 8), L('Storage: yes or no?', 'When a battery storage unit pays off – and when it does not.', 10)]],
        ['Planning & operations', [L('From enquiry to commissioning', 'Process, deadlines and registration with the grid operator at a glance.', 9), L('Maintenance and monitoring', 'What you can check yourself and when the specialist comes.', 7), L('Funding and tax', 'A short overview – always check with your tax adviser.', 8)]],
      ],
      quiz: { title: 'Quiz: photovoltaics basics', questions: [{ text: 'What converts the modules’ DC into AC?', options: [['The inverter', true], ['The meter', false], ['The storage', false]] }] },
      enroll: 18,
      reviews: GOOD,
    },
  ],
  coach: [
    {
      title: 'Fit in 30 days',
      description: 'Four weeks, twelve videos, one plan – for beginners.',
      modules: [
        ['Week 1: Basics', [L('Welcome & your plan', 'How to use the course: weekly plan, training days and your start photo.', 6), L('Warm up properly', 'Five minutes that help prevent injury.', 7), L('Full-body basics (15 min)', 'Squat, press-up, row: the fundamentals with technique tips.', 15)]],
        ['Week 2: Build strength', [L('Full-body workout (20 min)', 'Your first full workout – with beginner and advanced variants.', 20), L('Morning mobility', 'Gentle movement for a smoother start to the day.', 10), L('Nutrition: simple weekly planning', 'One shopping list, three base recipes and a weekly plan to tick off.', 12)]],
        ['Week 3: Endurance', [L('Intervals for beginners', 'Short hard efforts and easy rests – how to build endurance.', 14), L('Sleep and recovery', 'Why progress happens in the rest.', 8), L('Stay motivated', 'Small rituals against the inner critic.', 7)]],
        ['Week 4: Stick with it', [L('Your final test', 'Repeat the week-1 basics and compare with your starting values.', 18), L('What comes next', 'Your plan for the next 90 days.', 6)]],
      ],
      quiz: { title: 'Quiz: training and warm-up', questions: [{ text: 'Why do you warm up before training?', options: [['To help prevent injury', true], ['Because it is mandatory', false]] }, { text: 'How long should a warm-up routine last at least?', options: [['About five minutes', true], ['One hour', false]] }] },
      enroll: 34,
      reviews: GOOD,
    },
    {
      title: 'Nutrition made simple',
      description: 'Without bans or calorie counting: improve eating habits step by step.',
      modules: [
        ['Basics', [L('What your body really needs', 'Protein, carbohydrates, fats – clear and without dogma.', 9), L('The plate as a rule of thumb', 'How much of each – without a scale.', 6)]],
        ['Everyday life', [L('Meal prep for people at work', 'Two hours on Sunday, five relaxed weekdays.', 14), L('Snacks and cravings', 'What helps when you are hungry between meals.', 8), L('Eating out', 'Canteen, restaurant, business trip: tips on the go.', 7)]],
        ['Stick with it', [L('Plan for setbacks', 'One slip is not failure – how to handle it.', 7)]],
      ],
      enroll: 21,
      reviews: GOOD,
    },
    {
      title: 'Mobility & back',
      description: 'Mobile and pain-free: daily routines for hips, shoulders and spine.',
      modules: [
        ['Mobility', [L('Open the hips', 'Five exercises against stiff hips.', 10), L('Shoulders and neck', 'Against screen tension.', 9)]],
        ['Stability', [L('Core strength without gear', 'A 12-minute core routine.', 12), L('Your weekly plan', 'Three short sessions a week are enough.', 6)]],
      ],
      enroll: 16,
      reviews: GOOD,
    },
  ],
  saas: [
    {
      title: 'Taktwerk Academy: master shift planning',
      description: 'The onboarding course for new customers: from the first plan to the shift exchange and payroll export.',
      modules: [
        ['First steps', [L('Set up team and sites', 'Import staff, assign roles and create sites.', 7), L('Build shift templates', 'Early, late and night shifts as templates – create once, reuse always.', 9), L('The first weekly plan', 'From a blank plan to publish in ten minutes.', 10)]],
        ['For advanced users', [L('Shift exchange and leave requests', 'How your team swaps shifts themselves – with manager approval.', 8), L('Rules and rest periods', 'Minimum rest, maximum hours and warnings in the plan.', 9), L('Reports and export', 'Hours per person, premiums and the payroll export.', 8)]],
        ['Integrations', [L('Calendar feed and reminders', 'Shifts in the phone calendar and email reminders.', 6), L('Work securely: rights and data protection', 'Who sees what – and how you audit access.', 8)]],
      ],
      quiz: { title: 'Quiz: your first shift plan', questions: [{ text: 'What are shift templates for?', options: [['Entering recurring shifts quickly', true], ['Deleting staff', false]] }, { text: 'Who approves a swap from the shift exchange?', options: [['Management', true], ['Nobody', false]] }] },
      enroll: 30,
      reviews: GOOD,
    },
  ],
  shop: [
    {
      title: 'Coffee knowledge: from bean to cup',
      description: 'Roasting, grind size, brewing: the barista course for home.',
      modules: [
        ['The bean', [L('Varieties and growing', 'Arabica and Robusta, altitude and what that means for taste.', 9), L('How roasting tastes', 'Light, medium, dark – a tasting you can join in.', 10), L('Keep it fresh and store it', 'Light, air and heat are the enemies – how to store properly.', 6)]],
        ['Brewing', [L('Understand grind size', 'Why grind size is the most important lever.', 8), L('Pour-over like in a café', 'Water temperature, brew time and pouring technique step by step.', 12), L('Espresso on a portafilter machine', 'Dose, tamp and extraction.', 14)]],
      ],
      quiz: { title: 'Quiz: coffee basics', questions: [{ text: 'What influences taste the most?', options: [['Grind size', true], ['The colour of the cup', false]] }] },
      enroll: 24,
      reviews: GOOD,
    },
  ],
};

/** Landing pages and funnels besides the website: what is on them and how much traffic they get. */
export interface SitePlan {
  name: string;
  template: 'leadmagnet' | 'booking' | 'blank';
  pages?: { name: string; slug: string; blocks: Record<string, any>[] }[];
  /** Visitors per day at the start of the 60 days (it grows to about 1.6×). */
  traffic: number;
  /** Share of the visitors that continue to the next page. */
  flow: number[];
  conversion: 'form' | 'booking' | 'purchase';
}
const hero = (heading: string, subheading: string, extra: Record<string, any> = {}) => ({ type: 'hero', heading, subheading, align: 'center', ...extra });
const webinar = (title: string, sub: string, thanks: string, replay: string): NonNullable<SitePlan['pages']> => [
  { name: 'Anmeldung', slug: 'anmeldung', blocks: [hero(title, sub, { button_text: 'Platz sichern', button_url: '#anmeldung' }), { type: 'form', form_id: '', heading: 'Jetzt anmelden' }] },
  { name: 'Danke', slug: 'danke', blocks: [hero('Du bist dabei! 🎉', thanks)] },
  { name: 'Replay', slug: 'replay', blocks: [hero('Das Replay', replay)] },
];
export const SITE_PLANS: Record<PlanKey, SitePlan[]> = {
  agency: [
    { name: 'Intro call booking page', template: 'booking', traffic: 9, flow: [1], conversion: 'booking' },
    { name: 'Landing page SEO-Check', template: 'leadmagnet', traffic: 14, flow: [0.34, 1], conversion: 'form' },
    { name: 'Webinar: More enquiries via Google', template: 'blank', traffic: 11, flow: [0.42, 0.7, 0.5], conversion: 'form', pages: webinar('Mehr Anfragen ueber Google', 'Live-Webinar: In 45 Minuten zum besseren Google-Profil.', 'Den Link zum Webinar bekommst du per Email.', 'Aufzeichnung und Folien zum Download.') },
  ],
  physio: [
    { name: 'Online appointment booking', template: 'booking', traffic: 18, flow: [1], conversion: 'booking' },
    { name: 'Landing page Prevention course', template: 'leadmagnet', traffic: 12, flow: [0.3, 1], conversion: 'form' },
    { name: 'Webinar: desk back pain', template: 'blank', traffic: 8, flow: [0.4, 0.65, 0.45], conversion: 'form', pages: webinar('desk back pain?', 'Kostenloses Live-Webinar mit unseren Physiotherapeuten.', 'Wir schicken dir den Zugangslink per Email.', 'Replay und Uebungsblatt zum Nachmachen.') },
  ],
  craft: [
    { name: 'Appointment booking On-site consultation', template: 'booking', traffic: 8, flow: [1], conversion: 'booking' },
    { name: 'Landing page wallbox offer', template: 'leadmagnet', traffic: 12, flow: [0.28, 1], conversion: 'form' },
    { name: 'Webinar: Solar fuer Hausbesitzer', template: 'blank', traffic: 7, flow: [0.38, 0.6, 0.4], conversion: 'form', pages: webinar('Solar fuer Hausbesitzer', 'Kosten, funding, Ablauf – live erklaert vom Elektromeister.', 'Der Link kommt per Email.', 'Aufzeichnung und Checkliste zum Download.') },
  ],
  coach: [
    { name: 'Application page 1:1-Coaching', template: 'booking', traffic: 16, flow: [1], conversion: 'booking' },
    { name: 'Landing page free training plan', template: 'leadmagnet', traffic: 26, flow: [0.36, 1], conversion: 'form' },
    { name: 'Webinar-Funnel: Masterclass', template: 'blank', traffic: 20, flow: [0.45, 0.72, 0.5], conversion: 'purchase', pages: webinar('Masterclass: Fit trotz Buerojob', 'Live-Webinar mit Fragerunde und Bonus fuer alle Teilnehmer.', 'Alle Infos stehen in deinem Postfach.', 'Replay und Sonderangebot: „Fit in 30 Tagen“ nur 48 Stunden mit Rabatt.') },
  ],
  saas: [
    { name: 'Landing page Trial', template: 'leadmagnet', traffic: 38, flow: [0.34, 1], conversion: 'form' },
    { name: 'Booking page Product demo', template: 'booking', traffic: 14, flow: [1], conversion: 'booking' },
    { name: 'Webinar: shift planning without Excel', template: 'blank', traffic: 22, flow: [0.44, 0.7, 0.48], conversion: 'form', pages: webinar('shift planning without Excel', 'Live-Demo mit Fragerunde: So planst du dein Team in zehn Minuten.', 'Wir sehen uns im Webinar – der Link ist unterwegs.', 'Aufzeichnung, Folien und Trialn-Gutschein.') },
  ],
  shop: [
    { name: 'Landing page Kaffee-sampler pack', template: 'leadmagnet', traffic: 16, flow: [0.32, 1], conversion: 'purchase' },
    { name: 'Buchung Barista course', template: 'booking', traffic: 8, flow: [1], conversion: 'booking' },
    { name: 'Online tasting', template: 'blank', traffic: 9, flow: [0.4, 0.66, 0.45], conversion: 'form', pages: webinar('Online tasting', 'Drei Roestungen, ein Abend – das Probierset kommt vorab per Post.', 'Dein Probierset ist auf dem Weg.', 'Die Verkostung zum Nachschauen.') },
  ],
};
