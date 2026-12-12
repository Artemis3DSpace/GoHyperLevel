import { action, bullets, brand, cards, copy, couponBlock, figureBlock, foot, hero, letter, line, panel, social, stats, steps, tpl, type GalleryTemplate } from './mk-gallery-kit.js';

/** Template gallery, part 1: Newsletter, Offer & discount, Welcome. Copy in UK English; links are placeholders to replace in the designer. */

export const NEWSLETTER: GalleryTemplate[] = [
  tpl(
    { key: 'newsletter-klassisch', name: 'Classic newsletter', category: 'newsletter', description: 'Headline, two articles side by side and a button to read more', subject: 'News from {{location.name}}', preheader: 'The essentials from the last few weeks – short and clear.', theme: 'ocean', tags: 'monthly news articles blog' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Newsletter', title: 'What’s new at {{location.name}}', text: 'Hello {{contact.first_name|there}}, here are the most important updates from the last few weeks – short and clear.', button: ['Read all articles', 'https://example.com/blog'], padY: 36 }),
      cards(t, [
        { title: 'Article one', text: 'Two or three sentences on what it is about and why it is worth your time.', link: ['Read more', 'https://example.com/article-1'] },
        { title: 'Article two', text: 'Another topic from our day-to-day – honest, practical and jargon-free.', link: ['Read more', 'https://example.com/article-2'] },
      ]),
      letter(t, 'Until next time\n{{location.name}}'),
      social(t),
      foot(t),
    ],
  ),
  tpl(
    { key: 'newsletter-magazin', name: 'Magazine newsletter', category: 'newsletter', description: 'Large headline and three short pieces in columns – for blog and editorial', subject: 'New in the magazine: {{location.name}}', preheader: 'Three stories you should not miss.', theme: 'gold', tags: 'magazine editorial blog article' },
    (t) => [
      brand(t, 'plain'),
      hero(t, { tone: 'deep', kicker: 'Issue of the month', title: 'A story we could not put down', text: 'How a small start became a big topic – and what we learnt along the way.', button: ['Read the story', 'https://example.com/magazine/feature'], align: 'left', padY: 48 }),
      cards(t, [
        { title: 'Behind the scenes', text: 'A look at our team’s day-to-day.', link: ['Read', 'https://example.com/magazine/1'] },
        { title: 'Practical tip', text: 'Done in five minutes, useful for a long time.', link: ['Read', 'https://example.com/magazine/2'] },
        { title: 'From the community', text: 'What readers have written to us.', link: ['Read', 'https://example.com/magazine/3'] },
      ], { cols: 3, title: 'Also in this issue' }),
      line(t),
      copy(t, 'Got a topic we should cover? Just reply to this email.', { align: 'center' }),
      social(t),
      foot(t),
    ],
  ),
  tpl(
    { key: 'newsletter-kompakt', name: 'Compact: the essentials in three points', category: 'newsletter', description: 'Short newsletter with three numbered points – read in a minute', subject: 'Three things that matter this week', preheader: 'Read in a minute.', theme: 'teal', tags: 'short weekly overview list' },
    (t) => [
      brand(t, 'plain', 'left'),
      copy(t, 'Hello {{contact.first_name|there}}, the essentials of this week at a glance:', { title: 'Short & sweet', level: 1 }),
      steps(t, [
        ['New in the range', 'One sentence that sparks curiosity – and a link that takes you straight there. [Learn more](https://example.com/new)'],
        ['Save the date', 'Thursday, 6 pm: our open Q&A. [Reserve a spot](https://example.com/booking)'],
        ['Tip of the week', 'A small practical trick that saves time. [See the tip](https://example.com/tip)'],
      ], { tone: 'soft', title: 'The three points' }),
      letter(t, 'Until next week\n{{location.name}}'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'newsletter-rueckblick', name: 'Monthly review with numbers', category: 'newsletter', description: 'Three key figures, one highlight and an outlook – builds trust', subject: 'Our {{location.name}} month in numbers', preheader: 'What we achieved – and what comes next.', theme: 'violet', tags: 'review numbers year-in-review balance transparency' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Review', title: 'That was our month', text: 'Hello {{contact.first_name|there}}, thank you for being with us. Here is what came together.', align: 'center', padY: 40 }),
      stats(t, [['128', 'new customers'], ['4.9', 'stars in reviews'], ['36', 'projects delivered']]),
      copy(t, 'Our highlight was moving into the new spaces. More room, more light – and finally a meeting table everyone can sit at.', { title: 'Highlight of the month' }),
      cards(t, [{ title: 'What comes next', text: 'Next month we launch a new offer. You will hear about it first.', link: ['Join the waiting list', 'https://example.com/waitlist'] }], { tone: 'soft', cols: 2 }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'newsletter-tipp', name: 'Tip of the week (personal)', category: 'newsletter', description: 'Like a personal letter: one tip, one story, one link', subject: 'A tip I often pass on', preheader: 'Short, practical, no sales pressure.', theme: 'slate', tags: 'letter personal advice weekly simple' },
    (t) => [
      copy(t, 'Hello {{contact.first_name|there}},\n\nin conversations with our customers one question comes up again and again: “Where do I start?” My answer is almost always the same.\n\n**Start with whatever costs you the most time.** Not with whatever sounds most exciting. Write down for a week where your time goes – and tackle exactly that first.\n\nIf you like, see how others solved it here: [View examples](https://example.com/examples)\n\nBest regards\n{{location.name}}', { padY: 28 }),
      foot(t, 'You receive this email because you signed up for our newsletter.'),
    ],
  ),
  tpl(
    { key: 'newsletter-neuheiten', name: 'Product news', category: 'newsletter', description: 'Two new products or services with a button and a note on availability', subject: 'New at {{location.name}}: what we have for you', preheader: 'Two new arrivals you see first.', theme: 'ember', tags: 'news products launch new introduction' },
    (t) => [
      brand(t),
      hero(t, { tone: 'accent', kicker: 'Just arrived', title: 'Fresh for you', text: 'Two new arrivals we are glad to show you first.', padY: 36 }),
      cards(t, [
        { title: 'New arrival one', text: 'What it is, what you need it for and what makes it special – in two sentences.', link: ['View', 'https://example.com/new-1'] },
        { title: 'New arrival two', text: 'A second idea that pairs well with it. Available now.', link: ['View', 'https://example.com/new-2'] },
      ]),
      action(t, 'Discover all new arrivals', 'https://example.com/new', { note: 'While stocks last.' }),
      letter(t, 'Enjoy\n{{location.name}}'),
      foot(t),
    ],
  ),
];

export const ANGEBOT: GalleryTemplate[] = [
  tpl(
    { key: 'angebot-rabatt', name: 'Discount promotion', category: 'angebot', description: 'Large discount line, code and button – for time-limited offers', subject: '{{contact.first_name|Hello}}, 20% off until Sunday only', preheader: 'Use code AUTUMN20 at checkout.', theme: 'ember', tags: 'discount sale offer percent voucher autumn' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Until Sunday only', title: '20% off everything', text: 'As a thank you for your loyalty: save this week across our whole range.', button: ['Save now', 'https://example.com/shop'], padY: 44 }),
      panel(t, [couponBlock(t, 'soft', 'AUTUMN20', 'Enter at checkout – valid until Sunday, 11:59 pm.')], 'soft', 18),
      bullets(t, ['Free shipping from £50', '30-day returns', 'Personal advice by phone'], { title: 'Your advantage', mark: '✓' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'angebot-flash', name: 'Flash sale (24 hours)', category: 'angebot', description: 'Dark, urgent design for short promotions with a large number', subject: '24 hours only: up to 40% off', preheader: 'By this time tomorrow it is over.', theme: 'night', tags: 'flash sale 24 hours urgent countdown' },
    (t) => [
      brand(t, 'plain'),
      hero(t, { tone: 'deep', kicker: 'Today only', title: 'Up to 40% off', text: 'Our most popular products – at sale prices for 24 hours.', button: ['Go to the sale', 'https://example.com/flash'], padY: 48 }),
      panel(t, [figureBlock(t, 'soft', 'Sale ends', 'tomorrow, 10:00 am', 'After that normal prices apply again.')], 'soft', 22),
      copy(t, 'Hello {{contact.first_name|there}}, act fast to secure the favourites. Once they are gone, they are gone.', { align: 'center' }),
      action(t, 'Grab it now', 'https://example.com/flash'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'angebot-paket', name: 'Package prices compared', category: 'angebot', description: 'Three packages side by side – Basic, Plus and Premium with price', subject: 'Which package is right for you?', preheader: 'Three packages, one clear price.', theme: 'violet', tags: 'packages prices compare plans subscription price list' },
    (t) => [
      brand(t),
      copy(t, 'Hello {{contact.first_name|there}}, we have bundled our services into three packages – so you get exactly what you need.', { title: 'Three packages. One clear price.', level: 1, align: 'center' }),
      stats(t, [['£49', 'Basic – the quick start'], ['£99', 'Plus – for those who want more'], ['£199', 'Premium – fully looked after']], { tone: 'soft' }),
      bullets(t, ['All packages cancellable monthly', 'Setup always included', 'Switch between packages any time'], { title: 'For every package', mark: '✓' }),
      action(t, 'Compare packages', 'https://example.com/packages'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'angebot-vip', name: 'Exclusive for regular customers', category: 'angebot', description: 'Personal thank you with early access and an extra discount', subject: 'Early for you: our regulars offer', preheader: 'You see it before everyone else.', theme: 'gold', tags: 'vip regulars loyalty exclusive early thank you' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Regulars only', title: 'You matter to us, {{contact.first_name|valued customer}}', text: 'That is why you get our new offer 48 hours early – plus 15% on top.', button: ['Preview early', 'https://example.com/vip'], padY: 48 }),
      panel(t, [couponBlock(t, 'soft', 'THANKS15', 'Valid on your next purchase, once per customer.')], 'soft', 18),
      copy(t, 'Thank you for your trust. Without customers like you, {{location.name}} would not exist.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'angebot-gutschein', name: 'Gift voucher', category: 'angebot', description: 'Voucher box with code and redemption note – also works as a birthday greeting', subject: 'A little gift for you', preheader: 'Your personal voucher is waiting.', theme: 'berry', tags: 'voucher gift birthday code' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'A gift', title: 'For you, {{contact.first_name|from us}}', text: 'Because you matter to us, we are giving you £10 off your next purchase.', padY: 36 }),
      panel(t, [couponBlock(t, 'plain', 'GIFT10', 'Redeemable until the end of the month.')], 'plain', 16),
      steps(t, [['Copy the code', 'Select the code above and copy it.'], ['Shop', 'Pick what you like.'], ['Enter the code', 'Enter it at the till or in your basket.']], { title: 'How to redeem it' }),
      action(t, 'Redeem now', 'https://example.com/shop'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'angebot-letzte-chance', name: 'Last chance', category: 'angebot', description: 'Reminder on the last day of a promotion – short, clear, with one button', subject: 'Today is the last day', preheader: 'After that the normal price applies again.', theme: 'ember', tags: 'last chance ends today reminder deadline' },
    (t) => [
      brand(t),
      hero(t, { tone: 'accent', kicker: 'Our offer ends today', title: 'Last chance', text: 'Hello {{contact.first_name|there}}, your advantage applies until midnight only.', button: ['Secure it now', 'https://example.com/offer'], padY: 44 }),
      copy(t, 'Still deciding? Now is the moment. If you have questions, just reply to this email – we are happy to help.', { align: 'center' }),
      foot(t),
    ],
  ),
];

export const WILLKOMMEN: GalleryTemplate[] = [
  tpl(
    { key: 'willkommen-klassisch', name: 'Welcome in three steps', category: 'willkommen', description: 'A warm welcome and three steps to get started', subject: 'Welcome to {{location.name}}, {{contact.first_name|great to have you}}!', preheader: 'Here is what happens next.', theme: 'ocean', tags: 'welcome start signup new customer onboarding' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Great to have you', title: 'Welcome, {{contact.first_name|there}}!', text: 'We look forward to working with you. Here is how to settle in:', padY: 44 }),
      steps(t, [['Complete your profile', 'Two minutes so we can get to know you better.'], ['Book an intro call', 'We take time for your questions.'], ['Read the newsletter', 'Practical tips, once a month.']], { title: 'Your start in three steps' }),
      action(t, 'Book a time', 'https://example.com/booking'),
      letter(t, 'Questions? Just reply to this email.\n\nBest regards\n{{location.name}}'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'willkommen-tag1', name: 'Onboarding day 1: the essentials first', category: 'willkommen', description: 'Checklist for the first day with a clear next step', subject: 'Your first day: three things, then you are ready', preheader: 'A short checklist to get started.', theme: 'teal', tags: 'onboarding checklist first day setup software' },
    (t) => [
      brand(t, 'plain', 'left'),
      copy(t, 'Hello {{contact.first_name|there}}, glad you have started. To see results quickly, three steps today are enough.', { title: 'Your first day', level: 1 }),
      bullets(t, ['Open access and set your password', 'Enter your company (two minutes)', 'Upload your first contact list'], { tone: 'soft', title: 'Checklist for today', mark: '☐' }),
      action(t, 'Get started now', 'https://example.com/start', { align: 'left' }),
      copy(t, 'Stuck? Just reply to this email – a real person reads it.'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'willkommen-geschenk', name: 'Welcome gift', category: 'willkommen', description: 'Discount code for the first order after newsletter sign-up', subject: 'Welcome! Your starter gift', preheader: '10% off your first order.', theme: 'forest', tags: 'welcome discount first order newsletter signup code' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Thanks for signing up', title: 'Welcome to {{location.name}}', text: 'As a thank you, you get 10% off your first order.', padY: 36 }),
      panel(t, [couponBlock(t, 'plain', 'WELCOME10', 'Valid on your first order.')], 'plain', 14),
      action(t, 'Browse now', 'https://example.com/shop'),
      copy(t, 'You will hear from us about twice a month – with news, tips and the occasional offer. Unsubscribe any time with one click.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'willkommen-brief', name: 'Personal letter from the founder', category: 'willkommen', description: 'Simple, personal greeting without images – feels handwritten', subject: 'Great to have you here', preheader: 'A few personal words to start.', theme: 'slate', tags: 'letter personal founder owner honest simple' },
    (t) => [
      copy(t, 'Hello {{contact.first_name|there}},\n\nI am delighted you chose {{location.name}}. I started this company because I was often frustrated by awkward solutions – and I want things to be simpler with us.\n\nSo one request: if something does not work, is unclear or is missing, write to me directly. I read every reply myself.\n\nWarmly\n{{location.name}}', { padY: 32 }),
      foot(t, 'You receive this email because you signed up with us.'),
    ],
  ),
  tpl(
    { key: 'willkommen-erwartung', name: 'Sign-up confirmed: what to expect', category: 'willkommen', description: 'After newsletter sign-up: what, how often, and how to unsubscribe', subject: 'You are in – here is what comes from us', preheader: 'Quickly explained: content, cadence, unsubscribe.', theme: 'berry', tags: 'signup newsletter confirmation expectations cadence' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', title: 'Thanks for signing up', text: 'Hello {{contact.first_name|there}}, you are now on our newsletter. Here is what to expect:', padY: 32 }),
      cards(t, [
        { title: 'What', text: 'Practical tips, news and the occasional offer.' },
        { title: 'How often', text: 'About twice a month – never more than is useful.' },
        { title: 'Unsubscribe', text: 'Any time with one click at the end of every email.' },
      ], { cols: 3 }),
      action(t, 'Browse the website', 'https://example.com'),
      foot(t),
    ],
  ),
];
