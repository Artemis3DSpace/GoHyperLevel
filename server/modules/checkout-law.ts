import type { App, Module } from '../core/app.js';
import { HttpError, bad, num, str, type Ctx } from '../core/http.js';
import { sealSettings } from '../core/secrets.js';
import { escapeHtml } from '../core/template.js';
import { id, now } from '../core/util.js';
import { logActivity } from '../services/contacts.js';
import { ensureText, metaOf } from '../services/consent.js';
import { sendToContact } from '../services/messaging.js';

/**
 * Checkout rules for sales to consumers in Germany, on the buy page (/buy/<product>) through its hooks (buyPageHtml, buyCheckout):
 *  - Button-Lösung (§ 312j Abs. 3 BGB): the order button says "zahlungspflichtig bestellen";
 *  - the AGB box (only once an AGB address is set – the server refuses an order without it) and the link to the Widerrufsbelehrung;
 *  - for digital content (§ 356 Abs. 5 BGB) or services (§ 356 Abs. 4 BGB) the box that asks for the start before the end of the
 *    withdrawal period and acknowledges the loss of the right of withdrawal;
 *  - what was shown and accepted is kept with the order (text versions, time, IP network, browser fingerprint), put into Stripe's
 *    metadata, and a confirmation mail with the Widerrufsbelehrung follows the purchase (the information on a durable medium).
 * Settings are per sub-account (settings.checkout_law); the page and the wording are in German.
 */

export type ContentType = 'none' | 'digital' | 'service' | 'physical';

export interface LawSettings {
  enabled: boolean;
  button_text: string;
  /** Address of the AGB; empty = no AGB box. */
  terms_url: string;
  /** Sale type for the whole sub-account: decides the waiver box. */
  content_type: ContentType;
  /** Per product (by id) overrides of content_type. */
  products: Record<string, ContentType>;
  /** Address of the Widerrufsbelehrung; empty = the generated one hosted by the app (when the company data exists). */
  withdrawal_url: string;
  /** The "Order Confirmation" mail with the Widerrufsbelehrung after a purchase through the buy page. */
  confirmation_mail: boolean;
}

export const DEFAULT_BUTTON = 'Order with obligation to pay';
export const DEFAULT_LAW: LawSettings = { enabled: true, button_text: DEFAULT_BUTTON, terms_url: '', content_type: 'none', products: {}, withdrawal_url: '', confirmation_mail: true };

const TYPES: ContentType[] = ['none', 'digital', 'service', 'physical'];
const url = (v: unknown) => (/^https?:\/\/[^\s"'<>]{3,500}$/i.test(String(v ?? '').trim()) ? String(v).trim() : '');

/** The button has to name the payment obligation unmistakably (§ 312j Abs. 3 BGB): "zahlungspflichtig/kostenpflichtig" or English equivalent + order verb. */
export const buttonOk = (t: string) =>
  (/(zahlungs|kosten)pflichtig/i.test(t) && /(bestell|kauf|abonnier|buch|abschlie|bezahl)/i.test(t)) ||
  (/(obligation to pay|payable|pay)/i.test(t) && /(order|buy|subscribe|book|purchase|complete)/i.test(t));

export function cleanLaw(raw: unknown): LawSettings {
  const r: any = raw && typeof raw === 'object' ? raw : {};
  const products: Record<string, ContentType> = {};
  if (r.products && typeof r.products === 'object') for (const [k, v] of Object.entries(r.products)) if (/^[\w-]{1,40}$/.test(k) && TYPES.includes(v as ContentType)) products[k] = v as ContentType;
  const button = typeof r.button_text === 'string' ? r.button_text.trim().slice(0, 60) : '';
  return {
    enabled: r.enabled !== false,
    button_text: button && buttonOk(button) ? button : DEFAULT_BUTTON,
    terms_url: url(r.terms_url),
    content_type: TYPES.includes(r.content_type) ? r.content_type : 'none',
    products,
    withdrawal_url: url(r.withdrawal_url),
    confirmation_mail: r.confirmation_mail !== false,
  };
}

export const termsLabel = (href: string) => `I have read and accept the <a href="${escapeHtml(href)}" target="_blank" rel="noopener">Terms &amp; Conditions</a>.`;
export const termsPlain = 'I have read and accept the Terms & Conditions.';

/** The wording of the box that asks for the start before the end of the withdrawal period (§ 356 Abs. 4 / 5 BGB). */
export function waiverText(kind: 'digital' | 'service', company: string): string {
  const who = company.trim() || 'the provider';
  return kind === 'digital'
    ? `I expressly agree that ${who} begins performance of the contract (provision of digital content) before the withdrawal period expires. I am aware that I lose my right of withdrawal upon commencement of performance.`
    : `I expressly request that ${who} begins performance of the service before the withdrawal period expires. I am aware that my right of withdrawal expires upon full performance of the contract and that I must pay a reasonable amount for services rendered if I withdraw after performance has begun.`;
}

export const checkoutLawModule: Module = {
  name: 'checkout-law',
  migrations: [
    [
      '001-acceptances',
      `
      CREATE TABLE checkout_acceptances (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        product_id TEXT, session_id TEXT, invoice_id TEXT,
        contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL, email TEXT NOT NULL DEFAULT '',
        terms_url TEXT NOT NULL DEFAULT '', terms_text_id TEXT, terms_version INTEGER,
        waiver_kind TEXT NOT NULL DEFAULT '', waiver_text_id TEXT, waiver_version INTEGER,
        withdrawal_url TEXT NOT NULL DEFAULT '', button_text TEXT NOT NULL DEFAULT '',
        ip_net TEXT NOT NULL DEFAULT '', ua_digest TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
      );
      CREATE INDEX checkout_acceptances_loc ON checkout_acceptances(location_id, created_at);
      CREATE INDEX checkout_acceptances_session ON checkout_acceptances(session_id);
      `,
    ],
  ],
  register(app: App) {
    const { db, router } = app;

    const lawOf = async (locationId: string): Promise<LawSettings> => cleanLaw((await app.location(locationId))?.settings.checkout_law);
    const typeOf = (s: LawSettings, productId: string): ContentType => s.products[productId] ?? s.content_type;
    const links = async (locationId: string, s: LawSettings) => {
      const profile = (await app.services.legalTexts?.profile?.(locationId));
      const hosted = !!profile?.company && (!!profile.email || !!profile.street);
      const host = (kind: string) => (hosted ? (app.services.legalTexts.hostedUrl(locationId, kind) as string) : '');
      return { withdrawal: s.withdrawal_url || host('widerruf'), privacy: host('datenschutz'), imprint: host('impressum') };
    };

    // The label of the order button (stripe.ts asks): only the button text, nothing else changes without settings.
    app.services.buyButtonLabel = async (p: { location_id: string }) => {
      const s = (await lawOf(p.location_id));
      return s.enabled ? s.button_text : undefined;
    };

    // --- the boxes and links on the buy page ----------------------------------------------------------------------------
    app.services.buyPageHtml = [
      ...(app.services.buyPageHtml ?? []),
      async (_ctx: Ctx, p: any) => {
        const s = (await lawOf(p.location_id));
        if (!s.enabled) return '';
        const loc = (await app.location(p.location_id));
        const type = typeOf(s, p.id);
        const l = await links(p.location_id, s);
        const rows: string[] = [];
        if (s.terms_url) rows.push(`<label class="check"><input type="checkbox" name="law_terms" value="1" required> <span>${termsLabel(s.terms_url)}</span></label>`);
        if (type === 'digital' || type === 'service') rows.push(`<label class="check" style="margin-top:8px"><input type="checkbox" name="law_waiver" value="1" required> <span>${escapeHtml(waiverText(type, loc?.name ?? ''))}</span></label>`);
        const small = !!loc?.settings.invoices?.small_business;
        const info = [
          l.withdrawal ? `Informationen zum <a href="${escapeHtml(l.withdrawal)}" target="_blank" rel="noopener">Widerrufsrecht</a>` : '',
          l.privacy ? `<a href="${escapeHtml(l.privacy)}" target="_blank" rel="noopener">Datenschutz</a>` : '',
          l.imprint ? `<a href="${escapeHtml(l.imprint)}" target="_blank" rel="noopener">Impressum</a>` : '',
        ].filter(Boolean);
        const vat = small ? 'In accordance with Section 19 of the German Value Added Tax Act (UStG), no value added tax is charged.' : 'All prices include VAT.';
        const ship = type === 'physical' ? ' Plus any delivery charges.' : type === 'digital' || type === 'service' ? ' No delivery charges.' : '';
        return `<div class="pghl-law" style="margin:14px 0;font-size:14px">${rows.join('')}<p class="muted" style="font-size:12px;margin:10px 0 0">${escapeHtml(vat)}${escapeHtml(ship)}${info.length ? ` ${info.join(' · ')}` : ''}</p></div>`;
      },
    ];

    // --- the order: refuse without the boxes, remember what was accepted ----------------------------------------------------
    const ticked = (v: unknown) => v === '1' || v === 'on' || v === 'ja' || v === true;
    app.services.buyCheckout = [
      ...(app.services.buyCheckout ?? []),
      async (ctx: Ctx, o: { product: any; params: Record<string, any>; meta: Record<string, any> }) => {
        const s = (await lawOf(o.product.location_id));
        if (!s.enabled) return;
        const loc = (await app.location(o.product.location_id));
        const type = typeOf(s, o.product.id);
        const body = ctx.body ?? {};
        if (s.terms_url && !ticked(body.law_terms)) throw new Error('Please confirm that you have read and accept the Terms and Conditions.');
        const waiver = type === 'digital' || type === 'service' ? type : '';
        if (waiver && !ticked(body.law_waiver)) throw new Error(waiver === 'digital' ? 'Please confirm that you agree to the immediate provision of the digital content and to the expiry of your right of withdrawal.' : 'Please confirm the start of the service before the end of the withdrawal period.');
        if (!s.terms_url && !waiver) return;
        const loc2 = o.product.location_id as string;
        const terms = s.terms_url ? (await ensureText(app, loc2, 'checkout:terms', termsPlain)) : null;
        const w = waiver ? (await ensureText(app, loc2, `checkout:waiver:${waiver}`, waiverText(waiver, loc?.name ?? ''))) : null;
        const meta = metaOf(ctx);
        const row = {
          id: id(),
          location_id: loc2,
          product_id: o.product.id,
          email: String(body.email ?? '').slice(0, 200),
          terms_url: s.terms_url,
          terms_text_id: terms?.id ?? null,
          terms_version: terms?.version ?? null,
          waiver_kind: waiver,
          waiver_text_id: w?.id ?? null,
          waiver_version: w?.version ?? null,
          withdrawal_url: (await links(loc2, s)).withdrawal,
          button_text: s.button_text,
          ip_net: meta.ip_net,
          ua_digest: meta.ua_digest,
          created_at: now(),
        };
        await db.insert('checkout_acceptances', row);
        // Into Stripe's metadata (comes back with the webhook) – flags and versions, not personal data.
        Object.assign(o.meta, { law_id: row.id, law_terms: terms ? `v${terms.version}` : '', law_waiver: w ? `${waiver}:v${w.version}` : '' });
      },
    ];

    // --- after the purchase: link the proof to the order and the contact, send the confirmation ---------------------------
    app.events.on('product.purchased', async (e) => {
      const d = e.data ?? {};
      const lawId = String(d.metadata?.law_id ?? '');
      if (!lawId) return;
      const row = (await db.get<any>('SELECT * FROM checkout_acceptances WHERE id = ? AND location_id = ?', lawId, e.locationId));
      if (!row) return;
      const buyer = d.contactId ? (await db.get<{ email: string }>('SELECT email FROM contacts WHERE id = ? AND location_id = ?', d.contactId, e.locationId)) : undefined;
      await db.run('UPDATE checkout_acceptances SET session_id = ?, invoice_id = ?, contact_id = ?, email = ? WHERE id = ?', d.sessionId ?? null, d.invoiceId ?? null, d.contactId ?? null, buyer?.email || row.email, row.id);
      if (!d.contactId) return;
      const parts = [row.terms_version ? `AGB (Version ${row.terms_version})` : '', row.waiver_kind ? `${row.waiver_kind === 'digital' ? 'Zustimmung zur sofortigen Bereitstellung / Verzicht auf das Widerrufsrecht' : 'Beginn der Dienstleistung vor Ablauf der Widerrufsfrist'} (Version ${row.waiver_version})` : ''].filter(Boolean);
      await logActivity(app, e.locationId, d.contactId, 'checkout.accepted', `Bei der Bestellung bestätigt: ${parts.join(', ')}`, { acceptance_id: row.id, session_id: d.sessionId });
      const s = (await lawOf(e.locationId));
      if (!s.confirmation_mail) return;
      const loc = (await app.location(e.locationId));
      const l = await links(e.locationId, s);
      const lines = [
        `Hello {{contact.first_name|}},`,
        '',
        `vielen Dank für deine Bestellung von „${String(d.product?.name ?? 'deinem Produkt')}“ bei ${loc?.name ?? ''}. Hier die Bestätigung zu deinem Vertrag:`,
        '',
        ...(row.terms_url ? [`- Terms and Conditions: ${row.terms_url} (accepted when placing the order)`] : []),
        ...(l.withdrawal ? [`- Cancellation policy and model cancellation form: ${l.withdrawal}`] : []),
        ...(row.waiver_kind ? [`- ${waiverText(row.waiver_kind, loc?.name ?? '')}`, '  (as expressly confirmed at the time of ordering)'] : []),
        '',
        'Please keep this email.',
        '',
        'Best regards',
        `${loc?.name ?? ''}`,
      ];
      try {
        await sendToContact(app, e.locationId, { contactId: d.contactId, channel: 'email', subject: `Bestätigung deiner Bestellung bei ${loc?.name ?? ''}`.slice(0, 200), body: lines.join('\n').replace('{{contact.first_name|}}', ''), source: 'Order Confirmation', ignoreDnd: true, purpose: 'transactional' });
      } catch (err) {
        console.error('[checkout-law] Confirmation:', (err as Error).message);
      }
    });

    // Erasure: the proof stays with the order (accounting / defence of claims), the person's own traces go.
    app.services.privacyErase = [
      ...(app.services.privacyErase ?? []),
      async (_app: App, loc: string, contact: { id: string }) => void (await db.run(`UPDATE checkout_acceptances SET email = '', ip_net = '', ua_digest = '' WHERE contact_id = ? AND location_id = ?`, contact.id, loc)),
    ];

    // --- API -----------------------------------------------------------------------------------------------------------------
    const writable = (ctx: Ctx) => {
      if (ctx.scope === 'read') throw new HttpError(403, 'This key is read-only');
    };
    router.get('/api/checkout-law/settings', 'location', async (ctx) => {
      const s = (await lawOf(ctx.locationId));
      return { settings: s, defaults: DEFAULT_LAW, links: await links(ctx.locationId, s), waiver: { digital: waiverText('digital', (await app.location(ctx.locationId))?.name ?? ''), service: waiverText('service', (await app.location(ctx.locationId))?.name ?? '') }, terms_text: termsPlain, products: (await db.all('SELECT id, name FROM products WHERE location_id = ? AND active = 1 ORDER BY name LIMIT 200', ctx.locationId)) };
    });
    router.put('/api/checkout-law/settings', 'location', async (ctx) => {
      writable(ctx);
      const b = ctx.body ?? {};
      if (b.button_text !== undefined && String(b.button_text).trim() && !buttonOk(String(b.button_text))) throw bad('The button must clearly state the obligation to pay, e.g. ‘Place an order subject to payment’ (Section 312j of the German Civil Code (BGB))');
      if (b.terms_url !== undefined && String(b.terms_url).trim() && !url(b.terms_url)) throw bad('Address of the Terms and Conditions: a full https address');
      if (b.withdrawal_url !== undefined && String(b.withdrawal_url).trim() && !url(b.withdrawal_url)) throw bad('Address of the cancellation policy: a full https address');
      const loc = (await app.location(ctx.locationId))!;
      const next = cleanLaw({ ...(await lawOf(ctx.locationId)), ...b, products: b.products !== undefined ? b.products : (await lawOf(ctx.locationId)).products });
      await db.run('UPDATE locations SET settings = ? WHERE id = ?', JSON.stringify(sealSettings(app, { ...loc.settings, checkout_law: next }).value), ctx.locationId);
      return { settings: next };
    });
    router.get('/api/checkout-law/acceptances', 'location', async (ctx) =>
      (await db.all(
        `SELECT a.id, a.product_id, a.session_id, a.invoice_id, a.contact_id, a.email, a.terms_version, a.waiver_kind, a.waiver_version, a.ip_net, a.created_at, p.name AS product_name
         FROM checkout_acceptances a LEFT JOIN products p ON p.id = a.product_id WHERE a.location_id = ? ORDER BY a.created_at DESC LIMIT ?`,
        ctx.locationId,
        Math.min(Math.max(num(ctx.query.get('limit'), 100), 1), 500),
      )),
    );
    void str;
  },
};
