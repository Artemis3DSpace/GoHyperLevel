import { action, bullets, brand, cards, copy, couponBlock, facts, foot, hero, panel, quoteBlock, scaleBlock, stats, steps, tpl, type GalleryTemplate } from './mk-gallery-kit.js';

/** Template gallery, part 3: B2B & sales, Coach & consulting, Trades & services, E-commerce, Feedback & reactivation. */

export const B2B: GalleryTemplate[] = [
  tpl(
    { key: 'b2b-erstkontakt', name: 'First contact (short and personal)', category: 'b2b', description: 'Plain outreach without images, one concrete question at the end (formal)', subject: 'Quick question about {{contact.company|your company}}', preheader: 'Is this relevant for you? Two minutes to read.', theme: 'slate', formal: 'sie', tags: 'first contact acquisition cold outreach sales approach' },
    (t) => [
      copy(t, 'Dear {{contact.name|Sir or Madam}},\n\nI noticed that {{contact.company|your company}} is dealing with a similar topic where we have helped other firms in your industry: less effort in the day-to-day, more time for what matters.\n\nConcretely: one customer saved about six hours a week with this.\n\n**Would a short 15-minute conversation be of interest?** Just reply with “Yes” – I will then suggest two times.\n\nKind regards\n{{location.name}}', { padY: 30 }),
      foot(t, 'You receive this message as a business contact. If you do not want further messages, unsubscribe here.'),
    ],
  ),
  tpl(
    { key: 'b2b-fallstudie', name: 'Case study with results', category: 'b2b', description: 'One customer success in three figures, with a quote and link to the full story (formal)', subject: 'How a company in your industry saved 30% of time', preheader: 'A case study in three minutes.', theme: 'ocean', formal: 'sie', tags: 'case study reference customer success results' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Case study', title: '30% less effort in three months', text: 'Dear {{contact.name|Sir or Madam}}, this is how a mid-sized business simplified its processes.', align: 'left', padY: 44 }),
      stats(t, [['−30%', 'processing time'], ['+22%', 'satisfied customers'], ['3 mo.', 'to the result']]),
      panel(t, [quoteBlock(t, 'plain', 'We would not have thought it could go so quickly. Today nobody wants to go back to the old way.', 'Managing director, engineering firm')], 'plain', 16),
      action(t, 'Read the full case study', 'https://example.com/case-study', { align: 'left' }),
      foot(t, 'You receive this message as a business contact.'),
    ],
  ),
  tpl(
    { key: 'b2b-angebot-nachfassen', name: 'Follow up on a quote', category: 'b2b', description: 'Friendly check-in after a quote – no pressure, with a simple reply option (formal)', subject: 'Your quote: any questions left?', preheader: 'Just checking everything is clear.', theme: 'teal', formal: 'sie', tags: 'quote follow-up sales enquiry' },
    (t) => [
      copy(t, 'Dear {{contact.name|Sir or Madam}},\n\na few days ago we sent you our quote. I wanted to check briefly whether it arrived and whether any questions remain.\n\nThe easiest reply is one of these three:\n\n- **“Fits”** – then I will prepare the next steps.\n- **“Questions”** – then I will gladly call you.\n- **“Later”** – then I will follow up at the time you name.\n\nKind regards\n{{location.name}}', { padY: 28 }),
      foot(t, 'You receive this message because we prepared a quote for you.'),
    ],
  ),
  tpl(
    { key: 'b2b-terminanfrage', name: 'Meeting request with booking link', category: 'b2b', description: 'Short invitation to a conversation, book a time via link (formal)', subject: '15 minutes for a conversation?', preheader: 'Pick a time that suits you.', theme: 'violet', formal: 'sie', tags: 'meeting booking conversation calendar sales demo' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', title: '15 minutes that are worth it', text: 'Dear {{contact.name|Sir or Madam}}, in a short conversation we show what we can do for {{contact.company|your company}} – with no obligation.', button: ['Choose a time', 'https://example.com/booking'], align: 'left', padY: 38 }),
      bullets(t, ['Discuss your situation in five minutes', 'Concrete ideas for your case', 'Afterwards you decide at your own pace'], { title: 'How the conversation works', mark: '✓' }),
      foot(t, 'You receive this message as a business contact.'),
    ],
  ),
];

export const COACH: GalleryTemplate[] = [
  tpl(
    { key: 'coach-erstgespraech', name: 'Free intro call', category: 'coach', description: 'Invitation to meet with a three-step flow and booking button', subject: 'Let’s get to know each other – free and no obligation', preheader: '30 minutes that move you forward.', theme: 'berry', tags: 'coaching consulting intro call meet booking' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Free intro call', title: 'You do not have to figure it all out alone', text: 'Hello {{contact.first_name|there}}, in 30 minutes we clarify where you are, where you want to go – and whether I can support you along the way.', button: ['Book a call', 'https://example.com/intro'], padY: 40 }),
      steps(t, [['You pick a time', 'Online by video or by phone.'], ['We talk openly', 'You share, I listen and ask questions.'], ['You decide', 'No pressure – “No, thank you” is completely fine.']], { title: 'How it works' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'coach-impuls', name: 'Weekly prompt', category: 'coach', description: 'One thought, one small task – personal and calm in tone', subject: 'Your prompt for this week', preheader: 'A question that moves you forward.', theme: 'gold', tags: 'prompt weekly mindfulness task coach newsletter' },
    (t) => [
      brand(t),
      copy(t, '“What would you do today if you knew it would work?”', { title: 'Prompt of the week', level: 1, align: 'center', padY: 28 }),
      copy(t, 'Hello {{contact.first_name|there}},\n\ntake ten minutes today and write the answer down – unfiltered, without judging it. Often the next small step shows up there.\n\nIf you like, tell me what came up. I reply personally.\n\nWarmly\n{{location.name}}', { padY: 12 }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'coach-kundenstimme', name: 'Testimonial and offer', category: 'coach', description: 'A real experience as a quote, with the matching offer underneath', subject: 'What {{contact.first_name|others}} experienced with our support', preheader: 'One experience – and your opportunity.', theme: 'teal', tags: 'testimonial review experience reference offer' },
    (t) => [
      brand(t),
      panel(t, [quoteBlock(t, 'soft', 'For the first time I feel I am walking my own path. The conversations gave me clarity I would never have found alone.', 'Anna K., participant')], 'soft', 28),
      copy(t, 'If you want that too: my 12-week programme starts next month. There are only a few places so I can give everyone time.', { title: 'The next programme', align: 'center' }),
      action(t, 'More about the programme', 'https://example.com/programme'),
      foot(t),
    ],
  ),
];

export const HANDWERK: GalleryTemplate[] = [
  tpl(
    { key: 'handwerk-termin', name: 'Appointment confirmed', category: 'handwerk', description: 'Appointment confirmation with date, time and visit notes (formal)', subject: 'Your appointment at {{location.name}} is confirmed', preheader: 'All the details at a glance.', theme: 'ember', formal: 'sie', service: true, tags: 'trades appointment confirmation engineer visit travel' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Appointment confirmed', title: 'We are coming to you', text: 'Dear {{contact.name|Sir or Madam}}, glad we can help. Here are the details of your appointment.', align: 'left', padY: 34 }),
      facts(t, [['Date', 'Tuesday, 14 October'], ['Time', 'between 8:00 and 10:00 am'], ['Place', 'At your premises'], ['Contact', 'Our team phone']], { tone: 'plain' }),
      bullets(t, ['Please ensure clear access to the work area', 'Please secure pets during the visit', 'If we are delayed we will call you in good time'], { title: 'To prepare', mark: '•' }),
      foot(t, 'This email relates to your appointment with us.'),
    ],
  ),
  tpl(
    { key: 'handwerk-angebot', name: 'Your quote is ready', category: 'handwerk', description: 'Quote via link to view and accept – with validity and a note for questions (formal)', subject: 'Your quote from {{location.name}}', preheader: 'View and accept online.', theme: 'slate', formal: 'sie', service: true, tags: 'trades quote estimate accept online' },
    (t) => [
      brand(t, 'plain', 'left'),
      copy(t, 'Dear {{contact.name|Sir or Madam}},\n\nthank you for your enquiry. We have prepared your quote. You can view it online, save it as a PDF and accept it with one click.', { title: 'Your quote is ready', level: 1 }),
      facts(t, [['Valid until', '31 October'], ['Work start', 'by arrangement']], { tone: 'soft' }),
      action(t, 'View quote', 'https://example.com/quote', { align: 'left' }),
      copy(t, 'If you have questions or want to adjust something, just reply to this email.\n\nKind regards\n{{location.name}}'),
      foot(t, 'This email relates to your enquiry with us.'),
    ],
  ),
  tpl(
    { key: 'handwerk-wartung', name: 'Service is due', category: 'handwerk', description: 'Friendly reminder of the annual service with a booking link', subject: 'Time for the annual service', preheader: 'So everything keeps running reliably.', theme: 'forest', formal: 'sie', tags: 'service inspection annual heating reminder care' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Annual service', title: 'It is that time again', text: 'Dear {{contact.name|Sir or Madam}}, a year has passed since your last service. A regular check extends lifespan and prevents breakdowns.', button: ['Book a service appointment', 'https://example.com/service'], align: 'left', padY: 36 }),
      bullets(t, ['Check of all key parts', 'Cleaning and adjustment', 'Short report with recommendations'], { title: 'What is included', mark: '✓' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'handwerk-danke-bewertung', name: 'Thanks after the job', category: 'handwerk', description: 'Thanks and a friendly request for a review after completed work', subject: 'Thank you for your job – how satisfied were you?', preheader: 'Your opinion helps us and others.', theme: 'ocean', formal: 'sie', tags: 'thanks job review google rating completion follow-up' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', title: 'Thank you for your trust', text: 'Dear {{contact.name|Sir or Madam}}, the work is finished. We hope you are happy.', align: 'left', padY: 38 }),
      copy(t, 'If so, we would appreciate a short review. It takes a minute and helps others find us.', { align: 'center' }),
      action(t, 'Leave a review', 'https://example.com/review'),
      copy(t, 'Did something not go quite as it should? Please reply directly to this email – we will sort it out.', { align: 'center' }),
      foot(t),
    ],
  ),
];

export const ECOMMERCE: GalleryTemplate[] = [
  tpl(
    { key: 'shop-bestellung', name: 'Order confirmation', category: 'ecommerce', description: 'Thanks for the order with overview, delivery note and contact', subject: 'Thank you for your order', preheader: 'We have received it and are looking after it.', theme: 'ocean', service: true, tags: 'order confirmation shop purchase' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Order received', title: 'Thank you, {{contact.first_name|there}}!', text: 'We are carefully packing your order now. As soon as it is on its way, you will get another email.', padY: 36 }),
      facts(t, [['Delivery time', '2 – 4 working days'], ['Shipping', 'Free from £50']], { tone: 'plain' }),
      action(t, 'View order', 'https://example.com/account/orders'),
      copy(t, 'Questions about the order? Just reply to this email.', { align: 'center' }),
      foot(t, 'This email relates to your order with us.'),
    ],
  ),
  tpl(
    { key: 'shop-warenkorb-1', name: 'Cart: you left something behind', category: 'ecommerce', description: 'First reminder after an abandoned purchase – friendly, with a direct link', subject: 'You left something behind, {{contact.first_name|}}', preheader: 'Your cart is waiting for you.', theme: 'ocean', tags: 'cart abandoned reminder checkout forgotten' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Almost done', title: 'Your cart is waiting', text: 'Hello {{contact.first_name|there}}, you were about to order “{{event.product_name|your product}}”. One click continues where you left off.', button: ['Complete now', '{{event.recovery_url}}'], padY: 40 }),
      bullets(t, ['Secure payment', 'Ready to go right after purchase', 'Happy to help if you have questions'], { title: 'Good to know', mark: '✓' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'shop-warenkorb-2', name: 'Cart: still unsure?', category: 'ecommerce', description: 'Second reminder: clear objections and answer questions', subject: 'Still questions about “{{event.product_name|your order}}”?', preheader: 'We answer what is still holding you back.', theme: 'teal', tags: 'cart abandoned questions objections faq reminder second' },
    (t) => [
      brand(t),
      copy(t, 'Hello {{contact.first_name|there}}, maybe you still had a question before ordering. Here are answers to the most common ones.', { title: 'Still unsure?', level: 1 }),
      cards(t, [
        { title: 'Is it right for me?', text: 'Yes, if you want a simple solution. Reply briefly and we will advise you honestly.' },
        { title: 'What if it is not a fit?', text: 'You have 14 days to look it over in peace. No strings attached.' },
      ], { tone: 'soft' }),
      action(t, 'Back to my order', '{{event.recovery_url}}'),
      foot(t),
    ],
  ),
  tpl(
    { key: 'shop-warenkorb-3', name: 'Cart: last reminder', category: 'ecommerce', description: 'Third and final reminder – short, clear, no pressure', subject: 'Last reminder: “{{event.product_name|your product}}”', preheader: 'After this we leave you in peace.', theme: 'ember', tags: 'cart abandoned last reminder third' },
    (t) => [
      brand(t),
      hero(t, { tone: 'accent', title: 'This is our last reminder', text: 'Hello {{contact.first_name|there}}, we do not want to nag. So this is the last email about “{{event.product_name|your order}}”.', button: ['Order anyway', '{{event.recovery_url}}'], padY: 40 }),
      copy(t, 'If you are no longer interested, you do not need to do anything. All the best!', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'shop-versand', name: 'Your parcel is on its way', category: 'ecommerce', description: 'Shipping notice with tracking number and tracking link', subject: 'Your parcel is on its way', preheader: 'Track the delivery live.', theme: 'forest', service: true, tags: 'shipping tracking parcel delivery' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'On its way to you', title: 'Your parcel is on its way', text: 'Hello {{contact.first_name|there}}, your order has left our warehouse and should arrive in the next few days.', button: ['Track shipment', 'https://example.com/tracking'], padY: 38 }),
      facts(t, [['Expected delivery', '2 – 3 working days'], ['Tracking number', 'in the link above']], { tone: 'plain' }),
      foot(t, 'This email relates to your order with us.'),
    ],
  ),
  tpl(
    { key: 'shop-bewertung', name: 'How do you like your purchase?', category: 'ecommerce', description: 'Request for a product review a few days after delivery', subject: 'How do you like {{event.product_name|your purchase}}?', preheader: 'Your opinion helps others choose.', theme: 'berry', tags: 'review rating product review after purchase feedback stars' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', title: 'How do you like your purchase?', text: 'Hello {{contact.first_name|there}}, you have had your order for a few days. We would love to know how you like it.', button: ['Leave a review', 'https://example.com/review'], padY: 38 }),
      copy(t, 'Your review helps others decide – and helps us improve. It only takes a minute.', { align: 'center' }),
      copy(t, 'Something not as expected? Just reply to this email. We will find a solution.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'shop-nachfuellen', name: 'Time to refill', category: 'ecommerce', description: 'Reminder for consumables – just before they run out', subject: 'Running low? Reorder now', preheader: 'So you do not run out.', theme: 'gold', tags: 'reorder refill repurchase consumable subscription reminder' },
    (t) => [
      brand(t),
      hero(t, { tone: 'deep', kicker: 'Time for a top-up', title: 'Almost running low', text: 'Hello {{contact.first_name|there}}, from experience your last order lasts about four weeks. Now is a good moment to reorder.', button: ['Reorder', 'https://example.com/shop'], padY: 44 }),
      panel(t, [couponBlock(t, 'soft', 'REFILL5', '5% for regulars on every reorder.')], 'soft', 18),
      foot(t),
    ],
  ),
];

export const FEEDBACK: GalleryTemplate[] = [
  tpl(
    { key: 'feedback-empfehlung', name: 'How likely are you to recommend us?', category: 'feedback', description: 'NPS question with ten steps as links and room for open feedback', subject: 'One question: would you recommend us?', preheader: 'One answer, half a minute.', theme: 'violet', tags: 'nps recommend survey feedback satisfaction net promoter' },
    (t) => [
      brand(t),
      copy(t, 'Hello {{contact.first_name|there}}, how likely is it that you would recommend {{location.name}} to a friend or colleague?', { title: 'A short question', level: 1, align: 'center', padY: 28 }),
      panel(t, [scaleBlock(t, 0, 10, (n) => `https://example.com/nps?s=${n}`)], 'soft', 18),
      copy(t, '0 = not at all · 10 = definitely\n\nOne click is enough. Afterwards you can tell us what we can improve.', { align: 'center' }),
      foot(t),
    ],
  ),
  tpl(
    { key: 'reaktivierung-vermisst', name: 'We miss you', category: 'feedback', description: 'Reactivation for inactive contacts with a reason to come back', subject: 'We have missed you, {{contact.first_name|there}}', preheader: 'A lot has happened – come and see.', theme: 'ocean', tags: 'reactivation inactive miss win-back sunset' },
    (t) => [
      brand(t),
      hero(t, { tone: 'soft', kicker: 'Long time no hear', title: 'We have missed you', text: 'Hello {{contact.first_name|there}}, it has been a while. A lot has happened since – and we would love to show you what.', button: ['What’s new?', 'https://example.com/new'], padY: 40 }),
      panel(t, [couponBlock(t, 'plain', 'BACK10', 'A small welcome back: 10% on your next order.')], 'plain', 16),
      foot(t),
    ],
  ),
  tpl(
    { key: 'reaktivierung-bleibst-du', name: 'Are you staying with us?', category: 'feedback', description: 'Last email before removing inactive contacts – one click to stay', subject: 'Would you still like to hear from us?', preheader: 'One click – otherwise we take you off the list.', theme: 'slate', tags: 'confirm stay inactive list clean sunset unsubscribe last' },
    (t) => [
      brand(t),
      copy(t, 'Hello {{contact.first_name|there}},\n\nwe noticed you have not opened our emails for a while. That is completely fine – but we do not want to send messages that do not interest you.\n\n**If you still want to hear from us, please click the button briefly.** Otherwise we will take you off our list in the next few weeks.', { title: 'Are you staying with us?', level: 1, padY: 24 }),
      action(t, 'Yes, I want to stay', 'https://example.com/stay'),
      copy(t, 'You do not need to do anything if you no longer want to stay. Thank you for the time with us!', { align: 'center' }),
      foot(t),
    ],
  ),
];
