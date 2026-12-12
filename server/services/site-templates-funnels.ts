import {
  benefits,
  btn,
  calendarBlock,
  card,
  col,
  collectionBlock,
  contact,
  ctaBand,
  faq,
  formBlock,
  h,
  heroCenter,
  heroSplit,
  legalPages,
  p,
  productBlock,
  row,
  section,
  stats,
  steps,
  testimonials,
  twoCols,
  type SiteTemplate,
  type TemplatePage,
} from './site-templates-kit.js';

/**
 * Template gallery, part 2: funnels and campaign pages – lead magnet, webinar, course sales page, event, link in bio, newsletter,
 * podcast, product launch, video sales letter, application and call booking. Funnels have no navigation (nothing leads away from the
 * goal), only the legal links in the footer. After the form the visitor goes to the "Thank you" page (set when the template is applied).
 */

const thanks = (title: string, text: string, extra: ReturnType<typeof p>[] = []): TemplatePage => ({
  name: 'Thank you',
  slug: 'thank-you',
  seo: { title: `${title} – {{firma}}`, noindex: true },
  blocks: [heroCenter({ title, lead: text, pad: 96, bg: 'token:surface' }), ...(extra.length ? [section(row([col(12, extra)]), { width: 'narrow', pad_y: 32 })] : [])],
});
const footer = { text: '© {{firma}}' };

export const FUNNEL_TEMPLATES: SiteTemplate[] = [
  // ------------------------------------------------------------------------------------------------------------ Lead magnet
  {
    id: 'leadmagnet',
    name: 'Lead magnet (checklist / e-book)',
    category: 'Lead funnel',
    kind: 'funnel',
    description: 'Opt-in page with a clear benefit and a form – then the thank-you page. For a PDF, checklist, template or mini course.',
    tags: ['Opt-in', 'Checklist', 'Email list'],
    tokens: { colors: { brand: '#2563eb', accent: '#f59e0b', surface: '#eff6ff' }, fonts: { heading: 'modern', body: 'modern' }, radius: { sm: 8, md: 14, lg: 24 } },
    footer,
    needs: ['form'],
    form: 'optin',
    thanks: 'thank-you',
    legal: ['imprint', 'privacy'],
    pages: [
      {
        name: 'Opt-in',
        slug: 'start',
        seo: { title: 'Free: the checklist from {{firma}}', description: 'Sign up and get the checklist by email straight away.' },
        blocks: [
          heroSplit({ eyebrow: 'Free download', title: 'The 10-point checklist to get started', lead: 'Everything on one page: what you really need, in which order, and which mistakes you can skip.', aside: [formBlock('Get it free', {})], bg: 'token:surface', note: 'No spam. You can unsubscribe any time.' }),
          benefits('What you get', [['✅', 'Clear roadmap', 'Ten steps that build on each other.'], ['⏱️', 'Time saved', 'You no longer hunt for what to do first.'], ['🎯', 'Typical mistakes', 'I show you where most people stumble.']]),
          testimonials('What others say', [['Finally a plan that does not overwhelm.', 'Sabine K.'], ['Short, concrete, ready to use.', 'Markus T.']], { bg: 'token:surface' }),
        ],
      },
      thanks('Thank you – check your inbox!', 'The checklist is on its way. If nothing arrives in a few minutes, check your spam folder.', [p('**Tip:** Add our sender address to your contacts so you do not miss it.', { align: 'center' })]),
      ...legalPages(),
    ],
  },

  // --------------------------------------------------------------------------------------------------------------- Webinar
  {
    id: 'webinar',
    name: 'Webinar funnel',
    category: 'Events & webinars',
    kind: 'funnel',
    description: 'Registration with countdown, confirmation page and replay with an offer – for live and evergreen webinars.',
    tags: ['Webinar', 'Registration', 'Countdown', 'Replay'],
    tokens: { colors: { brand: '#6d28d9', accent: '#f59e0b', surface: '#f5f3ff' }, fonts: { heading: 'geometric', body: 'modern' }, radius: { sm: 8, md: 14, lg: 24 } },
    footer,
    needs: ['form', 'product'],
    form: 'registration',
    thanks: 'bestaetigung',
    legal: ['imprint', 'privacy', 'cancellation'],
    pages: [
      {
        name: 'Registration',
        slug: 'sign-in',
        seo: { title: 'Free live webinar – {{firma}}', description: 'In 60 minutes we show you step by step how it works. Register free now.' },
        blocks: [
          heroSplit({ eyebrow: 'Live webinar · free', title: 'Your first result in 60 minutes', lead: 'We show you live how to get started in three steps – with Q&A at the end. You get the recording by email.', aside: [card([{ type: 'countdown', until: '{{in7days}}', align: 'center', padding: 0 }, p('**Next date:** in 7 days, 19:00', { align: 'center' }), formBlock('Save my place', {})], { bg: 'token:bg', shadow: 'lg' })], bg: 'token:surface' }),
          benefits('What you will learn', [['1️⃣', 'The foundation', 'What really matters – and what you can leave out.'], ['2️⃣', 'The plan', 'A step-by-step guide you can use straight away.'], ['3️⃣', 'The pitfalls', 'Typical mistakes and how to avoid them.']]),
          section(row([col(12, [h('Your host', 2), p('I have helped people do exactly this for years. In the webinar I share my best methods and answer your questions live.')])]), { width: 'narrow', bg: 'token:surface' }),
          ctaBand('Your place is waiting', 'Places are limited – register now.', ['Register now', 'page:sign-in']),
        ],
      },
      {
        name: 'Confirmation',
        slug: 'bestaetigung',
        seo: { title: 'You are in – {{firma}}', noindex: true },
        blocks: [heroCenter({ title: 'You are in! 🎉', lead: 'We have emailed you the webinar link. Add the date to your calendar now.', bg: 'token:surface', pad: 80 }), section(row([col(12, [{ type: 'countdown', until: '{{in7days}}', align: 'center', padding: 0 }, p('**How to prepare:** Note two questions that matter to you, and keep a pen ready.', { align: 'center' })])]), { width: 'narrow', pad_y: 40 })],
      },
      {
        name: 'Replay & offer',
        slug: 'replay',
        seo: { title: 'Webinar recording – {{firma}}', noindex: true },
        blocks: [
          heroCenter({ title: 'The recording', lead: 'Watch the webinar again at your own pace.', pad: 56 }),
          section(row([col(12, [{ type: 'video', url: '', title: 'Webinar recording' }])]), { width: 'normal', pad_y: 8 }),
          section(row([col(12, [h('Your next step', 2, { align: 'center' }), productBlock({ heading: '', badge: 'Only until the end of the week' })])]), { width: 'narrow', bg: 'token:surface' }),
        ],
      },
      ...legalPages(true),
    ],
  },

  // ------------------------------------------------------------------------------------------------------------ Course sales
  {
    id: 'kurs-verkauf',
    name: 'Course sales',
    category: 'Sales & courses',
    kind: 'funnel',
    description: 'Long sales page for online courses and programmes with outline, testimonials, price, guarantee, FAQ – and thank-you page.',
    tags: ['Online course', 'Sales page', 'Checkout', 'Cancellation'],
    tokens: { colors: { brand: '#1d4ed8', accent: '#f59e0b', surface: '#eff6ff' }, fonts: { heading: 'modern', body: 'modern' }, radius: { sm: 8, md: 14, lg: 24 } },
    footer,
    needs: ['product'],
    legal: ['imprint', 'privacy', 'cancellation'],
    pages: [
      {
        name: 'Sales page',
        slug: 'kurs',
        seo: { title: '{{firma}} – the online course that gets you there', description: 'Step by step to the result: video lessons, templates and a community. 30-day money-back guarantee.' },
        blocks: [
          heroCenter({ eyebrow: 'Online course', title: 'Your first result in 6 weeks', lead: 'Video lessons, templates and a community that backs you – for anyone tired of figuring it out alone.', primary: ['Start now', '#angebot'], secondary: ['See the outline', '#inhalt'], bg: 'token:surface', pad: 104, width: 'normal', note: '✔ Instant access   ✔ 30-day money-back   ✔ Lifetime access' }),
          benefits('Sound familiar?', [['😵', 'Too much info', 'You have watched a lot – but there is no red thread.'], ['⏳', 'No time', 'You need a path that fits real life.'], ['🤷', 'Unsure', 'You do not know if you are doing it right.']], { bg: 'token:bg' }),
          section(row([col(12, [{ type: 'steps', heading: 'What the course covers', anchor: 'inhalt', padding: 0, align: 'center', items: [{ title: 'Week 1: Foundation', text: 'Goal, audience, offer – clearly framed.' }, { title: 'Weeks 2–3: Build', text: 'Put every building block in place.' }, { title: 'Weeks 4–5: Polish', text: 'Test, improve, avoid mistakes.' }, { title: 'Week 6: Launch', text: 'Launch plan and your first customers.' }] }])]), { bg: 'token:surface' }),
          stats([['350+', 'participants'], ['4.8/5', 'rating'], ['6 weeks', 'to the result']]),
          testimonials('What participants say', [['In two weeks I got further than in the whole year before.', 'Sabine K.'], ['Clearly structured and ready to use.', 'Markus T.'], ['The community kept me going.', 'Julia R.']], { bg: 'token:surface' }),
          section(row([col(12, [h('Your offer', 2, { align: 'center' }), productBlock({ highlight: true, badge: 'Popular', button_text: 'Go to checkout' })])]), { width: 'narrow', anchor: 'angebot' }),
          section(row([col(12, [h('30-day money-back guarantee', 2, { align: 'center' }), p('Try the course for 30 days. If it is not for you, write to us – we refund the price. Your statutory cancellation rights stay intact.', { align: 'center' })])]), { width: 'narrow', bg: 'token:surface' }),
          faq([['Who is the course for?', 'Anyone who wants a structured start – no prior knowledge needed.'], ['How long do I have access?', 'Unlimited. New content is free.'], ['How much time do I need?', 'Plan 2–3 hours a week.'], ['Do you invoice, and is instalment payment available?', 'Yes – you get an invoice with VAT shown; pay by card or SEPA.']]),
        ],
      },
      thanks('Thank you for your order!', 'Your payment has arrived. Access details and your invoice will follow by email in a few minutes.', [p('**Next steps**\n\n1. Open the email and confirm access\n\n2. Start with lesson 1\n\n3. Introduce yourself in the community', { align: 'center' })]),
      ...legalPages(true),
    ],
  },

  // ---------------------------------------------------------------------------------------------------------------- Event
  {
    id: 'event',
    name: 'Event & conference',
    category: 'Events & webinars',
    kind: 'funnel',
    description: 'Landing page for conferences, workshops and meetups with programme, speakers, tickets and FAQ.',
    tags: ['Event', 'Tickets', 'Programme', 'Countdown'],
    tokens: { colors: { brand: '#c2410c', accent: '#0f172a', surface: '#fff7ed' }, fonts: { heading: 'geometric', body: 'modern' }, radius: { sm: 8, md: 14, lg: 24 }, scale: { base: 17, ratio: 1.32 } },
    footer,
    needs: ['product'],
    legal: ['imprint', 'privacy', 'cancellation'],
    pages: [
      {
        name: 'Event',
        slug: 'event',
        seo: { title: '{{firma}} – the event of the year', description: 'A day of ideas, practice and connection. Get your ticket now.' },
        blocks: [
          heroCenter({ eyebrow: 'Conference · in person & online', title: 'One day. Many ideas. Real connections.', lead: 'Practical talks, workshops and networking time – for anyone who wants to move their topic forward.', primary: ['Get ticket', '#tickets'], secondary: ['See programme', '#programm'], bg: '#0f172a', pad: 120, width: 'normal' }),
          section(row([col(12, [{ type: 'countdown', until: '{{in30days}}', align: 'center', padding: 0 }])]), { pad_y: 32 }),
          stats([['12', 'speakers'], ['300', 'attendees'], ['6', 'workshops'], ['1', 'day of exchange']], { bg: 'token:surface' }),
          section(row([col(12, [{ type: 'steps', heading: 'The programme', anchor: 'programm', align: 'center', padding: 0, items: [{ title: '09:00 · Arrival', text: 'Coffee, registration, first chats.' }, { title: '10:00 · Keynote', text: 'The big look ahead.' }, { title: '11:30 · Workshops', text: 'Six practical sessions to choose from.' }, { title: '14:00 · Panel & exchange', text: 'Discussion with the audience.' }] }])]), { pad_y: 72 }),
          benefits('What to look forward to', [['🎤', 'Strong talks', 'From practice, without the hard sell.'], ['🛠️', 'Workshops', 'Small groups, immediately usable.'], ['🤝', 'Network', 'Meet people who share your topic.']], { bg: 'token:surface' }),
          section(row([col(12, [h('Tickets', 2, { align: 'center' }), productBlock({ highlight: true, badge: 'Early bird' })])]), { width: 'narrow', anchor: 'tickets' }),
          faq([['Where is the event?', 'The exact address and travel tips are in your ticket email.'], ['Can I transfer my ticket?', 'Yes, free of charge up to 7 days before – just write to us.'], ['Is there a recording?', 'Yes – all attendees get the talk recordings.']], 'Questions and answers', { bg: 'token:surface' }),
        ],
      },
      thanks('Your ticket is secured!', 'We have emailed your confirmation and ticket. See you soon!'),
      ...legalPages(true),
    ],
  },

  // ---------------------------------------------------------------------------------------------------------- Link in bio
  {
    id: 'link-in-bio',
    name: 'Link in bio',
    category: 'Personal',
    kind: 'funnel',
    description: 'One page for Instagram, TikTok and YouTube: photo, short text and your key links as large buttons.',
    tags: ['Social media', 'Links', 'Creator'],
    tokens: { colors: { brand: '#111827', accent: '#ec4899', bg: '#f8fafc', surface: '#e2e8f0' }, fonts: { heading: 'rounded', body: 'rounded' }, radius: { sm: 12, md: 999, lg: 28 } },
    footer,
    needs: [],
    legal: ['imprint', 'privacy'],
    pages: [
      {
        name: 'Links',
        slug: 'links',
        seo: { title: '{{firma}} – all links', description: 'Everything in one place.' },
        layout: {},
        blocks: [
          section(
            row([
              col(12, [
                h('{{firma}}', 1, { align: 'center' }),
                p('In short: I help you get more from everyday life. Here are my most important links.', { align: 'center', color: 'token:muted' }),
                btn('📘 Get the free guide', '#', { align: 'center' }),
                btn('🎥 Watch the latest video', '#', { align: 'center' }),
                btn('📅 Book a free call', '#', { align: 'center' }),
                btn('🛒 Go to the shop', '#', { align: 'center' }),
                btn('✉️ Subscribe to the newsletter', '#', { align: 'center' }),
              ]),
            ]),
            { width: 'narrow', pad_y: 56 },
          ),
        ],
      },
      ...legalPages(),
    ],
  },

  // ----------------------------------------------------------------------------------------------------------- Newsletter
  {
    id: 'newsletter',
    name: 'Newsletter signup',
    category: 'Lead funnel',
    kind: 'funnel',
    description: 'Signup page for your newsletter with benefits, sample topics and confirmation (double opt-in).',
    tags: ['Newsletter', 'Opt-in', 'Creator'],
    tokens: { colors: { brand: '#0f766e', accent: '#f59e0b', surface: '#f0fdfa' }, fonts: { heading: 'serif', body: 'humanist' }, radius: { sm: 8, md: 14, lg: 24 } },
    footer,
    needs: ['form'],
    form: 'optin',
    thanks: 'thank-you',
    legal: ['imprint', 'privacy'],
    pages: [
      {
        name: 'Signup',
        slug: 'newsletter',
        seo: { title: 'Newsletter – {{firma}}', description: 'Once a week: ideas, practical tips and links that move you forward.' },
        blocks: [
          heroSplit({ eyebrow: 'Every Thursday', title: 'A newsletter you actually open', lead: 'Once a week: one idea, one practical tip and three links worth your time. Readable in five minutes.', aside: [formBlock('Subscribe free', {})], bg: 'token:surface', note: 'Unsubscribe in one click. Your data stays with us.' }),
          benefits('What to expect', [['💡', 'One idea', 'A thought that stretches how you think.'], ['🛠️', 'One tip', 'Ready to use – no prior knowledge.'], ['🔗', 'Three links', 'The best of the web, hand-picked.']]),
          testimonials('Reader voices', [['The only newsletter I never delete unread.', 'Sabine K.'], ['Short, smart, useful.', 'Markus T.']], { bg: 'token:surface' }),
        ],
      },
      thanks('Almost done!', 'We have sent you an email. Click the confirmation link so you never miss an issue.'),
      ...legalPages(),
    ],
  },

  // ----------------------------------------------------------------------------------------------------------------- Podcast
  {
    id: 'podcast',
    name: 'Podcast',
    category: 'Personal',
    kind: 'website',
    description: 'Page for your podcast: episode list, subscribe buttons, about the show and guest enquiry.',
    tags: ['Podcast', 'Episodes', 'Subscribe'],
    tokens: { colors: { brand: '#9333ea', accent: '#f97316', surface: '#faf5ff' }, fonts: { heading: 'rounded', body: 'modern' }, radius: { sm: 10, md: 16, lg: 28 } },
    header: { cta_text: 'Subscribe to the podcast', cta_url: 'home', sticky: true },
    menu: [['Episodes', 'home'], ['About the podcast', 'about'], ['Be a guest', 'gast']],
    footer: { text: '© {{firma}}' },
    needs: ['form'],
    form: 'contact',
    collections: [{ preset: 'projects', name: 'Episodes', slug: 'folgen', singular: 'Episode', samples: true }],
    legal: ['imprint', 'privacy'],
    search: true,
    pages: [
      {
        name: 'Episodes',
        slug: 'home',
        seo: { title: '{{firma}} – the podcast', description: 'Conversations that stick: new episodes every two weeks.' },
        blocks: [
          heroCenter({ eyebrow: 'New episode every 2 weeks', title: 'Conversations that stick', lead: 'We talk with people who move things – honestly, concretely and without fluff.', primary: ['Listen on Spotify', '#'], secondary: ['Listen on Apple Podcasts', '#'], bg: 'token:surface', pad: 96 }),
          section(row([col(12, [h('Latest episodes', 2, { align: 'center' }), collectionBlock('projects', { limit: 6, layout: 'list', columns: 1 })])]), { width: 'wide' }),
          ctaBand('Never miss an episode', 'Subscribe in your favourite app.', ['Subscribe now', '#'], { style: 'dark' }),
        ],
      },
      { name: 'About the podcast', slug: 'about', seo: { title: 'About the podcast – {{firma}}' }, blocks: [twoCols([h('What it is about', 1), p('We introduce people who go their own way, and ask about the decisions behind it.\n\nEach episode is about 40 minutes – ideal for the commute.')], [card([h('Your host', 3), p('A short introduction of the host goes here.')], { shadow: 'md' })], { pad_y: 80 }, [7, 5])] },
      { name: 'Be a guest', slug: 'gast', seo: { title: 'Be a guest – {{firma}}' }, blocks: [contact('Got a story?', 'Tell us what you would like to talk about. We reply within a week.', formBlock('Your pitch'))] },
      ...legalPages(),
    ],
  },

  // -------------------------------------------------------------------------------------------------------- Product launch
  {
    id: 'produkt-launch',
    name: 'Product launch',
    category: 'Sales & courses',
    kind: 'funnel',
    description: 'Landing page for a product launch with countdown, benefits, price, FAQ and thank-you page.',
    tags: ['Launch', 'Countdown', 'Product', 'Checkout'],
    tokens: { colors: { brand: '#047857', accent: '#f59e0b', surface: '#ecfdf5' }, fonts: { heading: 'modern', body: 'modern' }, radius: { sm: 8, md: 14, lg: 24 } },
    footer,
    needs: ['product'],
    legal: ['imprint', 'privacy', 'cancellation'],
    pages: [
      {
        name: 'Landing page',
        slug: 'launch',
        seo: { title: '{{firma}} – new now: the product you have been waiting for', description: 'Launch pricing for a limited time.' },
        blocks: [
          heroSplit({ eyebrow: 'New now', title: 'The product you have been waiting for', lead: 'Simple, thoughtful and ready to use. Lock in the launch price – for a short time only.', primary: ['Get it now', '#angebot'], secondary: ['See benefits', '#vorteile'], bg: 'token:surface', aside: [card([{ type: 'countdown', until: '{{in7days}}', align: 'center', padding: 0 }, p('Launch price ends in …', { align: 'center' })], { bg: 'token:bg', shadow: 'lg' })] }),
          section(row([col(12, [{ type: 'features', heading: 'Why it is worth it', anchor: 'vorteile', align: 'center', padding: 0, items: [{ icon: '⚡', title: 'Ready straight away', text: 'Unpack, plug in, go.' }, { icon: '🧠', title: 'Thought through', text: 'Built with feedback from 200+ tests.' }, { icon: '🌱', title: 'Sustainable', text: 'Durable, repairable and fairly made.' }] }])]), {}),
          testimonials('Early voices', [['I should have had this sooner.', 'Sabine K.'], ['It just works.', 'Markus T.'], ['Great value.', 'Julia R.']], { bg: 'token:surface' }),
          section(row([col(12, [h('Your offer', 2, { align: 'center' }), productBlock({ highlight: true, badge: 'Launch price' })])]), { width: 'narrow', anchor: 'angebot' }),
          faq([['When do I get delivery or access?', 'Digital products right after payment; physical within 3–5 working days.'], ['Can I return it?', 'Yes – you have 14 days cancellation rights. See the cancellation policy.'], ['Which payment methods?', 'Card, SEPA direct debit, Apple Pay and Google Pay.']], 'Frequently asked questions', { bg: 'token:surface' }),
        ],
      },
      thanks('Thank you for your order!', 'We have emailed your confirmation. Everything else is in that message.'),
      ...legalPages(true),
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------- VSL
  {
    id: 'vsl',
    name: 'Video sales letter',
    category: 'Sales & courses',
    kind: 'funnel',
    description: 'One page, one video, one offer: headline, video, button – ideal for consulting, coaching and digital products.',
    tags: ['Video', 'Sales', 'Coaching'],
    tokens: { colors: { brand: '#ef4444', accent: '#facc15', bg: '#0b1020', text: '#f8fafc', muted: '#cbd5e1', surface: '#151b32', line: '#2a3358', success: '#34d399', danger: '#f87171' }, fonts: { heading: 'geometric', body: 'modern' }, radius: { sm: 8, md: 14, lg: 22 } },
    footer,
    needs: ['product'],
    legal: ['imprint', 'privacy', 'cancellation'],
    pages: [
      {
        name: 'Video',
        slug: 'video',
        seo: { title: 'Watch the video first – {{firma}}' },
        blocks: [
          heroCenter({ eyebrow: 'Important: watch the video', title: 'How you get your first result in 30 days', lead: 'Watch the short video – then you will know if my offer is a fit.', pad: 56, width: 'narrow' }),
          section(row([col(12, [{ type: 'video', url: '', title: 'Video: how it works' }])]), { width: 'normal', pad_y: 8 }),
          section(row([col(12, [{ type: 'button', text: 'Yes, I want to start', url: '#angebot', align: 'center' }, p('Less than 3 minutes to decide.', { align: 'center', color: 'token:muted' })])]), { pad_y: 24 }),
          testimonials('Results', [['After four weeks I had my first three customers.', 'Sabine K.'], ['The guidance was clearer than ever.', 'Markus T.'], ['I wish I had started sooner.', 'Julia R.']]),
          section(row([col(12, [productBlock({ highlight: true })])]), { width: 'narrow', anchor: 'angebot' }),
        ],
      },
      thanks('Welcome aboard!', 'Your order is in. All details arrive by email.'),
      ...legalPages(true),
    ],
  },

  // -------------------------------------------------------------------------------------------------------- Booking funnel
  {
    id: 'termin-funnel',
    name: 'Application & booking funnel',
    category: 'Lead funnel',
    kind: 'funnel',
    description: 'For higher-priced consulting and coaching: prospects apply, book a call and land on the confirmation page.',
    tags: ['Application', 'Strategy call', 'Booking', 'High ticket'],
    tokens: { colors: { brand: '#0f172a', accent: '#d97706', surface: '#f1f5f9' }, fonts: { heading: 'serif', body: 'modern' }, radius: { sm: 6, md: 10, lg: 18 } },
    footer,
    needs: ['form', 'calendar'],
    form: 'application',
    thanks: 'appointment',
    legal: ['imprint', 'privacy'],
    pages: [
      {
        name: 'Application',
        slug: 'application',
        seo: { title: 'Apply for a strategy call – {{firma}}' },
        blocks: [
          heroSplit({ eyebrow: 'Personal support · limited places', title: 'Your path to the next level', lead: 'I work intensively with a small number of clients. Apply for a free strategy call – if it is a fit, we discuss working together.', aside: [formBlock('Apply now', {})], bg: 'token:surface', note: 'We only reply when it is a real fit. Your details stay confidential.' }),
          steps('How it works', [['Apply', 'You answer a few questions about your plans.'], ['Pick a time', 'Straight after, you choose a call slot.'], ['Strategy call', '45 minutes: where you are and next steps.']], { bg: 'token:bg' }),
          testimonials('Client results', [['That call gave me more clarity in 45 minutes than a year on my own.', 'Sabine K.'], ['Direct, respectful, concrete.', 'Markus T.']], { bg: 'token:surface' }),
        ],
      },
      { name: 'Appointment', slug: 'appointment', seo: { title: 'Choose your time – {{firma}}', noindex: true }, blocks: [heroCenter({ title: 'Thank you for applying!', lead: 'Now pick a time for your strategy call.', bg: 'token:surface', pad: 56 }), section(row([col(12, [calendarBlock({ title: 'Book strategy call' })])]), { pad_y: 16, width: 'wide' })] },
      thanks('Your appointment is set', 'You will get a confirmation with all details by email. See you soon!'),
      ...legalPages(),
    ],
  },
];
