import { render } from '../core/template.js';
import { renderEmailHtml, renderEmailText, type EmailDesign } from './email-render.js';
import { ANGEBOT, NEWSLETTER, WILLKOMMEN } from './mk-gallery-a.js';
import { EVENT, FEIERTAGE, KURS, RECHNUNG, WEBINAR } from './mk-gallery-b.js';
import { B2B, COACH, ECOMMERCE, FEEDBACK, HANDWERK } from './mk-gallery-c.js';
import type { CategoryKey, GalleryTemplate } from './mk-gallery-kit.js';

/**
 * The template gallery: finished, responsive UK English e-mail designs in the email builder's own format (so every block can be
 * edited in the designer), sorted by occasion, with search and a preview filled with sample data. The designs themselves are
 * built in mk-gallery-a/b/c.ts from the parts in mk-gallery-kit.ts.
 */

export const CATEGORIES: { key: CategoryKey; label: string; description: string }[] = [
  { key: 'newsletter', label: 'Newsletter', description: 'Regular mail to your list' },
  { key: 'angebot', label: 'Offer & discount', description: 'Promotions, vouchers, special prices' },
  { key: 'willkommen', label: 'Welcome', description: 'The first impression after signing up' },
  { key: 'event', label: 'Event & invitation', description: 'Invitations, reminders, thank-you emails' },
  { key: 'webinar', label: 'Webinar', description: 'From invite through to follow-up' },
  { key: 'kurs', label: 'Course & training', description: 'Start, access, motivation, certificate' },
  { key: 'rechnung', label: 'Invoice & payment', description: 'Send, reminder, chase, confirmation' },
  { key: 'feiertage', label: 'Holidays & season', description: 'Greetings, opening hours, promotion days' },
  { key: 'b2b', label: 'B2B & sales', description: 'Outreach, case study, follow-up' },
  { key: 'coach', label: 'Coach & consulting', description: 'Intro calls, prompts, testimonials' },
  { key: 'handwerk', label: 'Trades & services', description: 'Appointment, quote, service, review' },
  { key: 'ecommerce', label: 'E-commerce', description: 'Order, cart, shipping, repurchase' },
  { key: 'feedback', label: 'Feedback & reactivation', description: 'Surveys and win-back' },
];

export const TEMPLATES: GalleryTemplate[] = [...NEWSLETTER, ...ANGEBOT, ...WILLKOMMEN, ...EVENT, ...WEBINAR, ...KURS, ...RECHNUNG, ...FEIERTAGE, ...B2B, ...COACH, ...HANDWERK, ...ECOMMERCE, ...FEEDBACK];

export const templateByKey = (key: string): GalleryTemplate | undefined => TEMPLATES.find((t) => t.key === key);
export const categoryLabel = (key: string) => CATEGORIES.find((c) => c.key === key)?.label ?? key;

/** Lower case without accents, ß → ss: "Grüße" finds "gruesse" and "grusse" alike. */
export const fold = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
const loose = (s: string) => fold(s).replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');

/** Templates matching all words of `q` (in name, description, search words, category, subject), best matches first; optionally one category. */
export function searchTemplates(q = '', category = ''): GalleryTemplate[] {
  const words = loose(q).split(/\s+/).filter(Boolean);
  const scored = TEMPLATES.filter((t) => !category || t.category === category).map((t) => {
    const name = loose(t.name);
    const rest = loose(`${t.description} ${t.tags} ${categoryLabel(t.category)} ${t.subject}`);
    let score = 0;
    for (const w of words) {
      if (name.includes(w)) score += 3;
      else if (rest.includes(w)) score += 1;
      else return { t, score: -1 };
    }
    return { t, score };
  });
  return scored.filter((x) => x.score >= 0).sort((a, b) => b.score - a.score).map((x) => x.t);
}

export interface TemplateMeta {
  key: string;
  name: string;
  category: CategoryKey;
  category_label: string;
  description: string;
  subject: string;
  preheader: string;
  formal: 'du' | 'sie';
  service: boolean;
  theme: string;
}

export const metaOf = (t: GalleryTemplate): TemplateMeta => ({ key: t.key, name: t.name, category: t.category, category_label: categoryLabel(t.category), description: t.description, subject: t.subject, preheader: t.preheader, formal: t.formal, service: t.service, theme: t.theme });

/** Merge fields for previews: a sample contact, the company, and the data a workflow trigger would bring. */
export const sampleVars = (location: { name?: string; address?: string } = {}) => ({
  contact: { first_name: 'Alex', last_name: 'Taylor', name: 'Alex Taylor', full_name: 'Alex Taylor', email: 'alex@example.com', company: 'Example Ltd' },
  location: { name: location.name || 'Example Ltd', address: location.address || '1 High Street, London SW1A 1AA' },
  event: { product_name: 'Online course', recovery_url: 'https://example.com/buy/online-course', invoice: { number: 'INV-2026-1001' } },
});

/** The finished HTML and text of a template with sample data (for the preview, never sent). */
export function preview(design: EmailDesign, location?: { name?: string; address?: string }, title = ''): { html: string; text: string } {
  const vars = sampleVars(location);
  return { html: render(renderEmailHtml(design, { title }), vars, { escape: true }), text: render(renderEmailText(design), vars) };
}

/**
 * The steps of the recipe "Abandoned cart series": three e-mails (the designs of the E-Commerce templates), waiting times, and a goal
 * after each wait that ends the series as soon as the contact bought the product (the purchase takes the tag away).
 */
export function ABANDONED_STEPS(): { type: string; [k: string]: unknown }[] {
  const mail = (key: string) => {
    const t = templateByKey(key)!;
    return { type: 'send_email', subject: t.subject, design: t.build() };
  };
  const bought = { type: 'goal', conditions: [{ field: 'tag', op: 'not_has', value: 'warenkorbabbruch' }] };
  return [mail('shop-warenkorb-1'), { type: 'wait', amount: 2, unit: 'days' }, bought, mail('shop-warenkorb-2'), { type: 'wait', amount: 3, unit: 'days' }, { ...bought }, mail('shop-warenkorb-3'), { type: 'remove_tag', tags: ['warenkorbabbruch'] }];
}
