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
  [5, 'Sehr klar aufgebaut', 'Kurze Lektionen, die man wirklich im Alltag umsetzen kann.'],
  [5, 'Genau das, was ich gebraucht habe', 'Endlich ein Kurs ohne Fachchinesisch – danke!'],
  [4, 'Good and practical', 'One or two more examples would be nice, otherwise great.'],
  [5, 'Klare Referral', 'Habe schon nach der ersten Woche Ergebnisse gesehen.'],
];

export const COURSE_PLANS: Record<PlanKey, CoursePlan[]> = {
  agency: [
    {
      title: 'Online-Marketing fuer lokale Betriebe',
      description: 'Die Kunden-Academy von Nordlicht Digital: sichtbar werden, Win more enquiries, Bewertungen sammeln – in kurzen Lektionen.',
      modules: [
        ['Get visible', [L('Das Google Business Profile einrichten', 'Name, Kategorie, Opening hours und Fotos: So fuellst du das Profil vollstaendig aus – und warum Aktualitaet mehr zaehlt als Perfektion.'), L('Lokale Suchbegriffe finden', 'Mit drei einfachen Fragen findest du heraus, wonach deine Kunden in deiner Stadt wirklich suchen.'), L('Die Website in fuenf Minuten pruefen', 'Ladezeit, Handy-Ansicht, klarer Kontaktweg: Die Checkliste fuer den Schnelltest.', 12)]],
        ['Win more enquiries', [L('Ein Contact form, das ausgefuellt wird', 'Weniger Felder, klarer Nutzen, schnelle Antwort: Drei Stellschrauben fuer mehr Anfragen.'), L('Newsletter mit Plan', 'Wie oft, worueber und mit welchem Betreff – ein Jahresplan zum Abschreiben.'), L('Bewertungen systematisch sammeln', 'Der beste Zeitpunkt, die richtige Frage und eine Vorlage fuer die Message.', 10)]],
      ],
      quiz: { title: 'Knowledge check: Win more enquiries', questions: [{ text: 'Was gehoert in ein vollstaendiges Google Business Profile?', options: [['Opening hours, Kategorie und Fotos', true], ['Nur der Firmenname', false], ['Ein Foto vom Logo reicht', false]] }, { text: 'Warum sind aktuelle Opening hours wichtig?', options: [['Kunden verlassen sich darauf – falsche Angaben kosten Vertrauen', true], ['Sie haben keinen Einfluss', false]] }] },
      enroll: 22,
      reviews: GOOD,
    },
  ],
  physio: [
    {
      title: 'Back fitness in daily life',
      description: 'Zehn Minuten am Tag: Uebungen und Tipps aus der Praxis fuer Buero, Haushalt und Freizeit.',
      modules: [
        ['Basics', [L('Wie der Ruecken funktioniert', 'spine, discs und Muskeln – kurz erklaert, damit du verstehst, warum Bewegung hilft.', 6), L('Richtig sitzen – und oefter aufstehen', 'Die beste Sitzhaltung ist die naechste. Mit drei Mini-Pausen pro Stunde entlastest du den Ruecken.', 7), L('Warm-up in zwei Minuten', 'Schultern, Becken, Brustwirbelsaeule: Die kleine Routine fuer den Morgen.', 5)]],
        ['Strengthen', [L('Die Plank-Variationen', 'Von der Einsteiger- bis zur Fortgeschrittenen-Version – mit typischen Fehlern.', 9), L('Mobilisation der Brustwirbelsaeule', 'Sanfte Drehungen, die Verspannungen im oberen Ruecken loesen.', 8), L('Dein 4-Wochen-Plan', 'Wann du was trainierst und woran du Fortschritte erkennst.', 6)]],
      ],
      quiz: { title: 'Quiz: Rueckengesund arbeiten', questions: [{ text: 'Wie oft solltest du im Buero kurz aufstehen?', options: [['Mehrmals pro Stunde', true], ['Einmal pro Tag', false]] }] },
      enroll: 26,
      reviews: GOOD,
    },
  ],
  craft: [
    {
      title: 'Solar verstehen',
      description: 'Der Kurs fuer home builders und landlords: Wie eine PV system funktioniert, was sie kostet und welche funding es gibt.',
      modules: [
        ['Basics', [L('So funktioniert eine PV system', 'Module, inverter, Zaehler: Der Weg vom Sonnenlicht zur Steckdose.', 9), L('Wie gross darf die Anlage sein?', 'Dachflaeche, Ausrichtung und Verbrauch bestimmen die passende Groesse.', 8), L('storage: ja oder nein?', 'Wann sich ein Batteriespeicher lohnt und wann nicht.', 10)]],
        ['Planung & Betrieb', [L('Von der Anfrage bis zur commissioning', 'Ablauf, Fristen und Anmeldung beim grid operator im Ueberblick.', 9), L('Wartung und Monitoring', 'Was du selbst pruefen kannst und wann der Fachbetrieb kommt.', 7), L('funding und Steuer', 'Kurzer Ueberblick – bitte immer mit dem tax adviser abstimmen.', 8)]],
      ],
      quiz: { title: 'Quiz: Solar-Basics', questions: [{ text: 'Was wandelt den Gleichstrom der Module in Wechselstrom um?', options: [['Der inverter', true], ['Der Zaehler', false], ['Der storage', false]] }] },
      enroll: 18,
      reviews: GOOD,
    },
  ],
  coach: [
    {
      title: 'Fit in 30 Tagen',
      description: 'Vier Wochen, zwoelf Videos, ein Plan – fuer Einsteiger.',
      modules: [
        ['Woche 1: Basics', [L('Willkommen & dein Plan', 'So nutzt du den Kurs: Wochenplan, Trainingstage und dein Startfoto.', 6), L('Richtig aufwaermen', 'Fuenf Minuten, die Verletzungen vorbeugen.', 7), L('Full body-Basics (15 Min.)', 'Kniebeuge, Liegestuetz, Rudern: die Grunduebungen mit Technik-Tipps.', 15)]],
        ['Woche 2: Kraft aufbauen', [L('Full body-Workout (20 Min.)', 'Dein erstes volles Workout – mit Varianten fuer Einsteiger und Fortgeschrittene.', 20), L('Mobilitaet am Morgen', 'Sanfte Bewegung fuer einen geschmeidigen Start in den Tag.', 10), L('Ernaehrung: einfache Wochenplanung', 'Eine Einkaufsliste, drei Basisrezepte und ein Wochenplan zum Abhaken.', 12)]],
        ['Woche 3: Ausdauer', [L('Intervalle fuer Einsteiger', 'Kurze, harte Phasen und lockere Pausen – so steigerst du die Ausdauer.', 14), L('Schlaf und Erholung', 'Warum Fortschritt in der Pause passiert.', 8), L('Motivation halten', 'Kleine Rituale gegen den inneren Schweinehund.', 7)]],
        ['Woche 4: Dranbleiben', [L('Dein Abschluss-Test', 'Wiederhole die Basics aus Woche 1 und vergleiche mit deinem Startwert.', 18), L('Wie es weitergeht', 'Dein Plan fuer die naechsten 90 Tage.', 6)]],
      ],
      quiz: { title: 'Quiz: Training und Warm-up', questions: [{ text: 'Warum waermst du dich vor dem Training auf?', options: [['Um Verletzungen vorzubeugen', true], ['Weil es Pflicht ist', false]] }, { text: 'Wie lange sollte eine Aufwaerm-Routine mindestens dauern?', options: [['Etwa fuenf Minuten', true], ['Eine Stunde', false]] }] },
      enroll: 34,
      reviews: GOOD,
    },
    {
      title: 'Ernaehrung einfach gemacht',
      description: 'Ohne Verbote und Kalorienzaehlen: Essgewohnheiten Schritt fuer Schritt verbessern.',
      modules: [
        ['Basics', [L('Was dein Koerper wirklich braucht', 'Eiweiss, Kohlenhydrate, Fette – verstaendlich und ohne Dogma.', 9), L('Der Teller als Faustregel', 'So viel von allem – ohne Waage.', 6)]],
        ['Alltag', [L('Meal-Prep fuer Berufstaetige', 'Zwei Stunden am Sonntag, fuenf entspannte Tage.', 14), L('Snacks und Heisshunger', 'Was hilft, wenn der Magen knurrt.', 8), L('Auswaerts essen', 'Kantine, Restaurant, Dienstreise: Tipps fuer unterwegs.', 7)]],
        ['Dranbleiben', [L('Rueckschlaege einplanen', 'Ein Ausrutscher ist kein Scheitern – so gehst du damit um.', 7)]],
      ],
      enroll: 21,
      reviews: GOOD,
    },
    {
      title: 'Mobility & Ruecken',
      description: 'Beweglich und schmerzfrei: taegliche Routinen fuer Huefte, Schultern und spine.',
      modules: [
        ['Beweglichkeit', [L('Huefte oeffnen', 'Fuenf Uebungen gegen steife Hueften.', 10), L('Schultern und Nacken', 'Gegen Verspannungen am Bildschirm.', 9)]],
        ['Stabilitaet', [L('Rumpfkraft ohne Geraete', 'Eine 12-Minuten-Routine fuer den Core.', 12), L('Dein Wochenplan', 'Drei kurze Einheiten pro Woche genuegen.', 6)]],
      ],
      enroll: 16,
      reviews: GOOD,
    },
  ],
  saas: [
    {
      title: 'Taktwerk-Akademie: shift planning meistern',
      description: 'Der Onboarding-Kurs fuer neue Kunden: vom ersten Plan bis zur Tauschboerse und zum Export fuer die Lohnabrechnung.',
      modules: [
        ['Erste Schritte', [L('Team und Standorte anlegen', 'Mitarbeitende importieren, Rollen vergeben und Standorte einrichten.', 7), L('Schichtvorlagen bauen', 'Frueh-, Spaet- und Nachtschicht als Vorlage – einmal anlegen, immer wieder nutzen.', 9), L('Der erste Wochenplan', 'Vom leeren Plan zur Veroeffentlichung in zehn Minuten.', 10)]],
        ['Fuer Fortgeschrittene', [L('Tauschboerse und Urlaubsantraege', 'Wie dein Team Schichten selbst tauscht – mit Freigabe durch die Leitung.', 8), L('Regeln und Ruhezeiten', 'Mindestruhezeit, Hoechstarbeitszeit und Warnungen im Plan.', 9), L('Auswertungen und Export', 'Stunden pro Person, Zuschlaege und der Export fuer die Lohnabrechnung.', 8)]],
        ['Schnittstellen', [L('Kalender-Abo und Erinnerungen', 'Schichten im Handy-Kalender und Erinnerungen per Email.', 6), L('Sicher arbeiten: Rechte und Datenschutz', 'Wer sieht was – und wie du Zugriffe nachvollziehst.', 8)]],
      ],
      quiz: { title: 'Quiz: Dein erster Schichtplan', questions: [{ text: 'Wofuer nutzt du Schichtvorlagen?', options: [['Wiederkehrende Schichten schnell einzutragen', true], ['Um Mitarbeitende zu loeschen', false]] }, { text: 'Wer gibt einen Schichttausch aus der Tauschboerse frei?', options: [['Die Leitung', true], ['Niemand', false]] }] },
      enroll: 30,
      reviews: GOOD,
    },
  ],
  shop: [
    {
      title: 'Kaffee-Wissen: Von der Bohne zur Tasse',
      description: 'Roestung, Mahlgrad, Zubereitung: der Barista course fuer zu Hause.',
      modules: [
        ['Die Bohne', [L('Sorten und Anbau', 'Arabica und Robusta, Hoehenlagen und was das mit dem Geschmack zu tun hat.', 9), L('Wie Roestung schmeckt', 'Hell, mittel, dunkel – eine Verkostung zum Mitmachen.', 10), L('Frisch halten und lagern', 'Licht, Luft und Waerme sind die Feinde – so lagerst du richtig.', 6)]],
        ['Zubereitung', [L('Mahlgrad verstehen', 'Warum der Mahlgrad die wichtigste Stellschraube ist.', 8), L('Handfilter wie im Café', 'Wassertemperatur, Ziehzeit und Giesstechnik Schritt fuer Schritt.', 12), L('Espresso aus der Siebtraegermaschine', 'Dosierung, Tampen und Extraktion.', 14)]],
      ],
      quiz: { title: 'Quiz: Kaffee-Basics', questions: [{ text: 'Was beeinflusst den Geschmack am staerksten?', options: [['Der Mahlgrad', true], ['Die Farbe der Tasse', false]] }] },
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
