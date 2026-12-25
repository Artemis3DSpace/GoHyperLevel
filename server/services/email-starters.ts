import { DEFAULT_SETTINGS, newBlock, newSection, type EmailDesign, type EmailSettings, type Section } from './email-render.js';

/** Starter designs for the email builder (shared by the editor and GET /api/email-builder/starters). */

const design = (sections: Section[], settings: Partial<EmailSettings> = {}): EmailDesign => ({ version: 1, settings: { ...DEFAULT_SETTINGS, ...settings }, sections });
const footer = () => newSection(1, [[newBlock('footer')]]);
const logo = () => newSection(1, [[newBlock('heading', { text: '{{location.name}}', level: 3 }, { align: 'center', paddingY: 20 })]]);

export interface Starter {
  key: string;
  name: string;
  description: string;
  subject: string;
  build: () => EmailDesign;
}

export const STARTERS: Starter[] = [
  {
    key: 'newsletter',
    name: 'Newsletter',
    description: 'Cover image, introduction, two articles side by side, social media links',
    subject: 'News from {{location.name}}',
    build: () =>
      design(
        [
          logo(),
          newSection(1, [[newBlock('image', { alt: 'Cover image' }, { paddingX: 0, paddingY: 0 })]]),
          newSection(1, [
            [
              newBlock('heading', { text: 'What’s new in {{location.name}}', level: 1 }),
              newBlock('text', { text: 'Hello {{contact.first_name|you}},\n\nHere are the key updates from the past few weeks – in a nutshell.' }),
            ],
          ]),
          newSection(2, [
            [newBlock('image', { alt: 'Post 1' }), newBlock('heading', { text: 'Post one', level: 3 }), newBlock('text', { text: 'A couple of sentences on the subject. [Read more](https://example.com)' })],
            [newBlock('image', { alt: 'Post 2' }), newBlock('heading', { text: 'Post two', level: 3 }), newBlock('text', { text: 'A couple of sentences on the subject. [Read more](https://example.com)' })],
          ]),
          newSection(1, [[newBlock('divider'), newBlock('social')]]),
          footer(),
        ],
      ),
  },
  {
    key: 'offer',
    name: 'Offer',
    description: 'Large discount notice with a button and countdown text',
    subject: '{{contact.first_name|Hello}}, until Sunday only: 20 per cent off',
    build: () => {
      const hero = newSection(1, [
        [
          newBlock('heading', { text: '20 % auf alles', level: 1 }, { align: 'center', color: '#ffffff', fontSize: 36, paddingY: 24 }),
          newBlock('text', { text: 'Valid until Sunday only – use the code **HERBST20** at checkout.' }, { align: 'center', color: '#e0e7ff' }),
          newBlock('button', { label: 'Save now', href: 'https://example.com/shop', background: '#f59e0b', textColor: '#111827' }, { align: 'center', paddingY: 20 }),
        ],
      ]);
      hero.style = { background: '#1e3a8a', paddingY: 24, paddingX: 0 };
      return design([
        logo(),
        hero,
        newSection(1, [[newBlock('text', { text: 'Hello {{contact.first_name|you}},\n\nAs a thank you for your loyalty, you’ll get 20 per cent off our entire range this week. The offer is valid until Sunday at 11.59 pm.' })]]),
        newSection(3, [
          [newBlock('heading', { text: '✓ Free delivery', level: 3 }, { align: 'center', fontSize: 15 })],
          [newBlock('heading', { text: '✓ 30-day returns policy', level: 3 }, { align: 'center', fontSize: 15 })],
          [newBlock('heading', { text: '✓ Personal advice', level: 3 }, { align: 'center', fontSize: 15 })],
        ]),
        footer(),
      ]);
    },
  },
  {
    key: 'event',
    name: 'Event invitation',
    description: 'Invitation showing ‘When’ and ‘Where’ in two columns, with a registration button',
    subject: 'Invitation: Our summer party on 12 July',
    build: () =>
      design(
        [
          logo(),
          newSection(1, [
            [
              newBlock('image', { alt: 'Event-Bild' }, { paddingX: 0, paddingY: 0 }),
              newBlock('heading', { text: 'You’re invited!', level: 1 }, { align: 'center', paddingY: 20 }),
              newBlock('text', { text: 'Hello {{contact.first_name|you}},\n\nWe’re having a party – and you’re warmly invited. Look forward to good conversation, music and food.' }, { align: 'center' }),
            ],
          ]),
          newSection(2, [
            [newBlock('heading', { text: 'When', level: 3 }, { align: 'center' }), newBlock('text', { text: 'Saturday, 12 July\n4.00 pm – 10.00 pm' }, { align: 'center' })],
            [newBlock('heading', { text: 'Wo', level: 3 }, { align: 'center' }), newBlock('text', { text: '{{location.name}}\n{{location.address|Adresse folgt}}' }, { align: 'center' })],
          ]),
          newSection(1, [[newBlock('button', { label: 'Sign up now', href: 'https://example.com/registration' }, { align: 'center', paddingY: 20 }), newBlock('text', { text: 'Please let us know by 1 July.' }, { align: 'center', color: '#6b7280', fontSize: 14 })]]),
          footer(),
        ],
        { background: '#fef3c7' },
      ),
  },
  {
    key: 'review',
    name: 'Review request',
    description: 'A quick request for a Google review, with a large button',
    subject: 'What was it like at {{location.name}}?',
    build: () =>
      design([
        logo(),
        newSection(1, [
          [
            newBlock('heading', { text: 'How satisfied were you?', level: 1 }, { align: 'center', paddingY: 20 }),
            newBlock('text', { text: 'Hello {{contact.first_name|you}},\n\nThank you for your trust! Your honest review helps us and others – it only takes 30 seconds.' }, { align: 'center' }),
            newBlock('heading', { text: '★★★★★', level: 2 }, { align: 'center', color: '#f59e0b', fontSize: 32 }),
            newBlock('button', { label: 'Rate now', href: 'https://' }, { align: 'center', paddingY: 16 }),
            newBlock('text', { text: 'Did something go wrong? Just reply to this email – we’ll sort it out.' }, { align: 'center', color: '#6b7280', fontSize: 14 }),
          ],
        ]),
        footer(),
      ]),
  },
  {
    key: 'welcome',
    name: 'Welcome',
    description: 'Welcoming new contacts with three next steps',
    subject: 'Welcome to {{location.name}}, {{contact.first_name|great to have you here}}!',
    build: () =>
      design([
        logo(),
        newSection(1, [
          [
            newBlock('heading', { text: 'Welcome aboard, {{contact.first_name|du}}!', level: 1 }),
            newBlock('text', { text: 'It’s great to have you here. Here’s what to do next:\n\n1. Complete your profile\n2. Book an appointment for an introductory chat\n3. Read our newsletter – featuring practical tips' }),
            newBlock('button', { label: 'Book an appointment', href: 'https://example.com/appointment' }, { align: 'left' }),
            newBlock('text', { text: 'Any questions? Just reply to this email.\n\nKind regards,\n{{location.name}}' }),
          ],
        ]),
        footer(),
      ]),
  },
  {
    key: 'letter',
    name: 'A simple letter',
    description: 'Text only, like a personal email',
    subject: 'A quick question, {{contact.first_name|}}',
    build: () =>
      design(
        [
          newSection(1, [[newBlock('text', { text: 'Hello {{contact.first_name|you}},\n\nI just wanted to get in touch personally for a moment …\n\nBest regards,\n{{location.name}}' }, { paddingY: 24 })]]),
          newSection(1, [[newBlock('footer', { text: '' }, { align: 'left' })]]),
        ],
        { background: '#ffffff' },
      ),
  },
];
