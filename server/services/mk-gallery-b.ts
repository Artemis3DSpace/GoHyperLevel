import { action, bullets, brand, cards, copy, couponBlock, facts, figureBlock, foot, hero, letter, panel, social, stats, steps, tpl, type GalleryTemplate } from './mk-gallery-kit.js';

/** Template gallery, part 2: Event, Webinar, Course, Invoice & payment, Holidays. */

export const EVENT: GalleryTemplate[] = [
  tpl(
    { key: 'event-einladung', name: 'Invitation to an event', category: 'event', description: 'When, where and a sign-up button in two columns – for parties, trade fairs, workshops', subject: 'Invitation: {{location.name}} invites you', preheader: 'Join us – we look forward to seeing you.', theme: 'gold', tags: 'invitation event party fair workshop signup' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'You are invited', title: 'Our summer party', text: 'Hello {{contact.first_name|there}}, we are celebrating – and you belong there. Good conversation, music and something tasty to eat.', padY: 48 }),
      facts(t, [['When', 'Saturday, 12 July\n4:00 – 10:00 pm'], ['Where', '{{location.name}}\n{{location.address|Address to follow}}']], { tone: 'soft' }),
      action(t, 'Sign up now', 'https://example.com/signup', { note: 'Please let us know by 1 July.' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'event-erinnerung', name: 'Reminder: it is tomorrow', category: 'event', description: 'Short reminder the day before with time, place and travel tip', subject: 'It starts tomorrow – all the details at a glance', preheader: 'Time, place and what to bring.', theme: 'ocean', tags: 'reminder day before appointment tomorrow' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Tomorrow', title: 'See you there!', text: 'Hello {{contact.first_name|there}}, one more sleep. Here is everything you need to know.', padY: 34 }),
      facts(t, [['Starts', 'Tomorrow, 10:00 am\nDoors from 9:30 am'], ['Place', '{{location.name}}\n{{location.address|Address to follow}}']], { tone: 'plain' }),
      bullets(t, ['Please bring photo ID', 'Parking is right by the building', 'If you have questions, call us'], { title: 'Good to know', mark: '•' }),
      action(t, 'View directions', 'https://example.com/directions'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'event-danke', name: 'Thanks for coming', category: 'event', description: 'After the event: thanks, downloads and a next step', subject: 'Thank you for being there', preheader: 'The materials and a few photos to look back on.', theme: 'teal', tags: 'thanks follow-up materials download photos' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', title: 'Thank you for being there', text: 'Hello {{contact.first_name|there}}, it was a lovely day with you. Here is what you can take away now.', padY: 40 }),
      steps(t, [['Download the materials', 'All slides and checklists in one pack. [Download](https://example.com/materials)'], ['View photos', 'The best moments of the day. [Gallery](https://example.com/photos)'], ['Give feedback', 'Two minutes help us improve. [Survey](https://example.com/survey)']], { title: 'What you can do now' }),
      letter(t, 'Until next time\n{{location.name}}'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'event-offene-tuer', name: 'Open day', category: 'event', description: 'Invitation with a timed programme – for practices, workshops, clubs', subject: 'Open day at {{location.name}}', preheader: 'Tours, conversations and coffee – drop by.', theme: 'forest', tags: 'open day programme tour club practice workshop' },
    (t) => [
      brand(t),
      hero(t, { tone: 'accent', kicker: 'Saturday, 21 September', title: 'Open day', text: 'See how we work and talk directly with our team.', padY: 40 }),
      steps(t, [['10:00 am · Welcome', 'Coffee, tea and a first walk-round.'], ['11:30 am · Tour', 'Behind the scenes – with time for questions.'], ['2:00 pm · Have a go', 'Try things out, for all ages.']], { title: 'The programme' }),
      facts(t, [['Entry', 'Free'], ['Booking', 'Not required']], { tone: 'soft' }),
      action(t, 'How to find us', 'https://example.com/directions'),
      foot(t),
    ],
  ),
];

export const WEBINAR: GalleryTemplate[] = [
  tpl(
    { key: 'webinar-einladung', name: 'Webinar invitation', category: 'webinar', description: 'Topic, date and three learning points – with a sign-up button', subject: 'Free webinar: {{location.name}} shows you how', preheader: 'Live on Thursday at 6 pm – including Q&A.', theme: 'violet', tags: 'webinar invitation online live signup seminar' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Free live webinar', title: 'Your first result in 60 minutes', text: 'Hello {{contact.first_name|there}}, we walk you through step by step how to start – with time for your questions.', button: ['Reserve a spot', 'https://example.com/webinar'], padY: 48 }),
      facts(t, [['When', 'Thursday, 6:00 pm'], ['Where', 'Online – the link arrives by email']], { tone: 'soft' }),
      bullets(t, ['The three most common mistakes – and how to avoid them', 'A template you can use straight away', 'Your questions answered live'], { title: 'What you take away', mark: '✓' }),
      action(t, 'Sign up free', 'https://example.com/webinar', { note: 'You also get the recording if you cannot join live.' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'webinar-erinnerung', name: 'Webinar starts soon', category: 'webinar', description: 'One hour before: access link first, plus a mini checklist', subject: 'It starts in an hour – here is your link', preheader: 'Your personal webinar access.', theme: 'ocean', tags: 'webinar reminder link access start one hour' },
    (t) => [
      brand(t),
      hero(t, { tone: 'accent', kicker: 'Starting soon', title: 'Your webinar starts in an hour', text: 'Hello {{contact.first_name|there}}, just click the button when it is time.', button: ['Join the webinar room', 'https://example.com/webinar/room'], padY: 44 }),
      bullets(t, ['Have headphones ready', 'Pen and paper for notes', 'Send questions beforehand by replying to this email'], { title: 'Quick prep', mark: '☐' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'webinar-aufzeichnung', name: 'Recording available', category: 'webinar', description: 'For anyone who could not join live – recording link and slides', subject: 'The recording is ready', preheader: 'Watch whenever it suits you.', theme: 'teal', tags: 'webinar recording replay video slides follow-up' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', title: 'The recording is ready', text: 'Hello {{contact.first_name|there}}, thank you for your interest. You can watch the webinar at your own pace – as often as you like.', button: ['Watch the recording', 'https://example.com/recording'], padY: 40 }),
      steps(t, [['Watch the recording', 'About 55 minutes – with chapters to jump around.'], ['Download the slides', 'All content as a PDF. [Download](https://example.com/slides)'], ['Ask questions', 'Just reply to this email.']], { title: 'What next' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'webinar-nachfass', name: 'After the webinar: your offer', category: 'webinar', description: 'Follow-up email with a time-limited offer for attendees', subject: 'Thanks for watching – your offer', preheader: 'For webinar attendees only, until Sunday.', theme: 'ember', tags: 'webinar follow-up offer attendees sale special price' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Attendees only', title: 'Your next step', text: 'Hello {{contact.first_name|there}}, in the webinar you saw how it works. If you want to put it into practice with us, there is a special offer until Sunday.', button: ['View the offer', 'https://example.com/offer'], padY: 44 }),
      panel(t, [figureBlock(t, 'soft', 'Webinar price', '−25%', 'Valid until Sunday, 11:59 pm')], 'soft', 22),
      copy(t, 'Not sure if it is right for you? Write to us – we will tell you honestly what we recommend.', { align: 'center' }),
      foot(t),
    ],
  ),
];

export const KURS: GalleryTemplate[] = [
  tpl(
    { key: 'kurs-launch', name: 'New course starts', category: 'kurs', description: 'Course launch announcement with content, dates and sign-up', subject: 'New: our course starts on 1 October', preheader: 'All content, all dates, sign up now.', theme: 'violet', tags: 'course launch start online training signup' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Starts 1 October', title: 'The course you have been waiting for', text: 'Hello {{contact.first_name|there}}, in six weeks from wish to finished result – with clear guidance and personal support.', button: ['Sign up now', 'https://example.com/course'], padY: 48 }),
      steps(t, [['Weeks 1–2: foundations', 'You lay the groundwork and learn the key tools.'], ['Weeks 3–4: put it into practice', 'With templates and examples your first result takes shape.'], ['Weeks 5–6: polish', 'Feedback, improvements and the path into practice.']], { title: 'What to expect' }),
      stats(t, [['6', 'weeks'], ['24', 'lessons'], ['1×', 'live Q&A per week']]),
      action(t, 'Secure your place', 'https://example.com/course', { note: 'Limited places.' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'kurs-willkommen', name: 'Welcome to the course', category: 'kurs', description: 'Access details, first lesson and help – for learners after purchase', subject: 'Welcome to the course, {{contact.first_name|great to have you}}', preheader: 'Here is your access and the first lesson.', theme: 'teal', tags: 'course welcome access online members area', service: true },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Your access is unlocked', title: 'Welcome to the course', text: 'Hello {{contact.first_name|there}}, you can start now – at your own pace, whenever you have time.', button: ['Go to the course area', 'https://example.com/course/start'], padY: 38 }),
      steps(t, [['Sign in', 'Use the email address you ordered with.'], ['Watch the first lesson', 'It only takes ten minutes.'], ['Ask questions', 'In the course area or by replying to this email.']], { title: 'How to start' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'kurs-weitermachen', name: 'Keep going: the next lesson is waiting', category: 'kurs', description: 'Gentle reminder for anyone who has been away from the course', subject: 'You had already come so far', preheader: 'The next lesson only takes ten minutes.', theme: 'ocean', tags: 'course reminder continue lesson dropout motivation' },
    (t) => [
      brand(t),
      copy(t, 'Hello {{contact.first_name|there}},\n\nin everyday life things get left behind – that is completely normal. Your course is waiting exactly where you stopped, and the next lesson takes about ten minutes.', { title: 'Keeping going is worth it', level: 1 }),
      action(t, 'Continue where I left off', 'https://example.com/course/continue'),
      copy(t, 'If something is stuck: just reply to this email. We will find a way together.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'kurs-zertifikat', name: 'Congratulations on finishing', category: 'kurs', description: 'Congrats with certificate link and an invite to the follow-on course', subject: 'You did it! Your certificate is ready', preheader: 'Congratulations on completing the course.', theme: 'gold', tags: 'course completion certificate congratulations follow-on', service: true },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Course complete', title: 'Congratulations, {{contact.first_name|there}}!', text: 'You have finished every lesson. Your certificate is waiting.', button: ['Download certificate', 'https://example.com/certificate'], padY: 48 }),
      copy(t, 'We are proud of you. If you want to go further: the advanced course goes deeper into the topic.', { title: 'And now?', align: 'center' }),
      action(t, 'View the advanced course', 'https://example.com/advanced'),
      foot(t),
    ],
  ),
];

export const RECHNUNG: GalleryTemplate[] = [
  tpl(
    { key: 'rechnung-neu', name: 'Your invoice', category: 'rechnung', description: 'Straightforward invoice delivery with a button to view online (formal)', subject: 'Your invoice {{event.invoice.number|}}', preheader: 'The invoice is ready to view.', theme: 'slate', formal: 'sie', service: true, tags: 'invoice send payment billing' },
    (t) => [
      brand(t, 'plain', 'left'),
      copy(t, 'Dear {{contact.name|Sir or Madam}},\n\nthank you for your order. Your invoice {{event.invoice.number|}} is ready. You can view it there, download it as a PDF and – if set up – pay online straight away.', { title: 'Your invoice is ready', level: 1 }),
      action(t, 'View invoice', 'https://example.com/invoice', { align: 'left' }),
      copy(t, 'If you have questions about the invoice, just reply to this email.\n\nKind regards\n{{location.name}}'),
      foot(t, 'This email relates to your order with us.'),
    ],
  ),
  tpl(
    { key: 'rechnung-erinnerung', name: 'Friendly payment reminder', category: 'rechnung', description: 'Polite note about an open invoice – no blame, with a button (formal)', subject: 'Quick reminder: invoice {{event.invoice.number|}}', preheader: 'It may have been overlooked – no problem.', theme: 'ocean', formal: 'sie', service: true, tags: 'payment reminder open invoice overdue friendly' },
    (t) => [
      brand(t, 'plain', 'left'),
      copy(t, 'Dear {{contact.name|Sir or Madam}},\n\nwhile reviewing our accounts we noticed that invoice {{event.invoice.number|}} is still open. That can easily happen – it may simply have been overlooked.\n\nIf you have already paid, please disregard this message. Otherwise we would appreciate your payment in the next few days.', { title: 'A short reminder', level: 1 }),
      action(t, 'View and pay invoice', 'https://example.com/invoice', { align: 'left' }),
      copy(t, 'If anything is unclear, please get in touch.\n\nKind regards\n{{location.name}}'),
      foot(t, 'This email relates to an open invoice with us.'),
    ],
  ),
  tpl(
    { key: 'rechnung-mahnung', name: '1st chase notice', category: 'rechnung', description: 'Clear, factual chase with a deadline and room for questions (formal)', subject: 'Chase: invoice {{event.invoice.number|}} is overdue', preheader: 'Please settle the outstanding amount by the stated deadline.', theme: 'ember', formal: 'sie', service: true, tags: 'chase overdue deadline collections payment delay' },
    (t) => [
      brand(t, 'plain', 'left'),
      copy(t, 'Dear {{contact.name|Sir or Madam}},\n\nour payment reminder for invoice {{event.invoice.number|}} has not been answered; the amount remains open. We ask you to transfer it **within seven days**.\n\nIf your payment has crossed with this letter, thank you – please treat the matter as settled.', { title: 'Chase notice', level: 1 }),
      action(t, 'View invoice', 'https://example.com/invoice', { align: 'left' }),
      copy(t, 'If you have questions or would like to arrange instalments, please reply to this email.\n\nYours sincerely\n{{location.name}}'),
      foot(t, 'This email relates to an open invoice with us.'),
    ],
  ),
  tpl(
    { key: 'rechnung-bezahlt', name: 'Payment received', category: 'rechnung', description: 'Confirmation of payment with a short thank you (formal)', subject: 'Payment received – thank you', preheader: 'Your payment has arrived with us.', theme: 'forest', formal: 'sie', service: true, tags: 'payment received confirmation paid thank you receipt' },
    (t) => [
      brand(t, 'plain', 'left'),
      hero(t, { tone: 'soft', kicker: 'Payment received', title: 'Thank you!', text: 'Dear {{contact.name|Sir or Madam}}, your payment for invoice {{event.invoice.number|}} has arrived. Nothing further is needed.', align: 'left', padY: 32 }),
      copy(t, 'We look forward to continuing to work with you.\n\nKind regards\n{{location.name}}'),
      foot(t, 'This email relates to your payment with us.'),
    ],
  ),
];

export const FEIERTAGE: GalleryTemplate[] = [
  tpl(
    { key: 'feiertag-weihnachten', name: 'Merry Christmas', category: 'feiertage', description: 'Festive greeting with thanks and a note on holiday closure', subject: 'Merry Christmas from {{location.name}}', preheader: 'Thank you for a special year.', theme: 'festive', tags: 'christmas greeting advent year end holiday closure thanks' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Merry Christmas', title: 'Thank you for a special year', text: 'Hello {{contact.first_name|there}}, we wish you quiet days, good food and time with the people who matter to you.', padY: 52 }),
      copy(t, 'Our team is closed from 24 December to 1 January. From 2 January we are back for you.', { align: 'center' }),
      letter(t, 'Happy holidays and a good start to the new year\n{{location.name}}'),
      social(t),
      foot(t),
    ],
  ),
  tpl(
    { key: 'feiertag-neujahr', name: 'Happy New Year', category: 'feiertage', description: 'New Year greeting with a look back and anticipation for the year ahead', subject: 'Here’s to a good new year', preheader: 'Thank you for your trust – and here’s to everything ahead.', theme: 'night', tags: 'new year new year’s eve year change outlook review' },
    (t) => [
      brand(t, 'plain'),
      hero(t, { tone: 'deep', kicker: 'Happy New Year', title: 'Here’s to everything ahead', text: 'Hello {{contact.first_name|there}}, thank you for your trust over the past year. We look forward to the next twelve months with you.', padY: 52 }),
      cards(t, [{ title: 'What we have planned', text: 'New offers, shorter paths and a few surprises. You will hear first.', link: ['Learn more', 'https://example.com/outlook'] }], { tone: 'soft', cols: 2 }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'feiertag-ostern', name: 'Happy Easter', category: 'feiertage', description: 'Cheerful spring greeting with a small Easter offer', subject: 'Happy Easter!', preheader: 'A little greeting for the holiday.', theme: 'teal', tags: 'easter spring greeting easter offer holiday' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Happy Easter', title: 'Happy holidays, {{contact.first_name|there}}', text: 'We wish you a few relaxed days with sun, family and the odd surprise in the nest.', padY: 44 }),
      panel(t, [couponBlock(t, 'plain', 'EASTER10', 'A small thank you: 10% until Easter Monday.')], 'plain', 14),
      action(t, 'Go to the Easter offer', 'https://example.com/easter'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'feiertag-sommerpause', name: 'Summer break', category: 'feiertage', description: 'Note on holiday and availability – friendly and clear', subject: 'We are taking a summer break', preheader: 'From 4 to 22 August we are on holiday.', theme: 'ember', tags: 'summer break holiday closure availability vacation' },
    (t) => [
      brand(t),
      hero(t, { tone: 'accent', kicker: 'Summer break', title: 'We are stepping away for a bit', text: 'Hello {{contact.first_name|there}}, from 4 to 22 August we are soaking up the sun. From 25 August we are back for you.', padY: 44 }),
      facts(t, [['Away', '4 – 22 August'], ['Back', 'Monday, 25 August']], { tone: 'soft' }),
      copy(t, 'Urgent matter? Write to us – we will reply as soon as we can, at the latest after the break.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'feiertag-blackfriday', name: 'Black Friday', category: 'feiertage', description: 'Dark promotional design for Black Friday and Cyber Monday', subject: 'Black Friday: until Monday only', preheader: 'Our best prices of the year.', theme: 'night', tags: 'black friday cyber monday sale november' },
    (t) => [
      brand(t, 'plain'),
      hero(t, { tone: 'deep', kicker: 'Black Friday', title: 'The best prices of the year', text: 'Until Monday, 11:59 pm – on many of our bestsellers.', button: ['See the offers', 'https://example.com/blackfriday'], padY: 56 }),
      stats(t, [['−30%', 'on bestsellers'], ['−20%', 'on everything else'], ['4 days', 'to grab them']]),
      copy(t, 'Hello {{contact.first_name|there}}, do not wait too long – the most popular items usually sell out first.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'feiertag-oeffnungszeiten', name: 'Opening hours over the holidays', category: 'feiertage', description: 'Overview of changed opening hours – ideal for shops, practices, hospitality', subject: 'Our opening hours over the holidays', preheader: 'So you do not arrive to a closed door.', theme: 'slate', tags: 'opening hours holidays closed shop practice hospitality' },
    (t) => [
      brand(t),
      copy(t, 'Hello {{contact.first_name|there}}, around the holidays we keep special hours. Here is the overview.', { title: 'Changed opening hours', level: 1 }),
      facts(t, [['24 December', '9:00 am – 1:00 pm'], ['25 + 26 December', 'Closed'], ['27 – 30 December', '10:00 am – 4:00 pm'], ['31 December', '9:00 am – 1:00 pm']], { tone: 'soft' }),
      copy(t, 'From 2 January we are back to our usual hours.', { align: 'center' }),
      foot(t),
    ],
  ),
];
