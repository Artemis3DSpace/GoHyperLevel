import { randomInt } from 'node:crypto';
import type { App } from '../core/app.js';
import { HttpError, bad } from '../core/http.js';
import { centsToMoney, id, now } from '../core/util.js';

/**
 * Gift cards (docs/store.md#gift-cards): a code and a balance kept in an append-only ledger (issue, redeem, refund, adjust). A
 * payment holds the amount on the card first (gift_card_holds) – so two checkouts cannot spend the same balance – and commits it
 * when the payment is complete, or releases it when the payment lapses. Treated as multi-purpose vouchers: selling one is not yet a
 * taxable supply; VAT is due on what is bought with it (§ 3 (15) UStG).
 */

export interface GiftCard {
  id: string;
  location_id: string;
  code: string;
  initial_cents: number;
  balance_cents: number;
  currency: string;
  status: 'active' | 'disabled';
  expires_at: string | null;
  contact_id: string | null;
  recipient_name: string;
  recipient_email: string;
  message: string;
  source: string;
  order_id: string | null;
  note: string;
  created_at: string;
  updated_at: string;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** XXXX-XXXX-XXXX-XXXX from an alphabet without 0/O and 1/I (read aloud, typed from a printed card). */
export function newCode(): string {
  let s = '';
  for (let i = 0; i < 16; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s.match(/.{4}/g)!.join('-');
}
export const normCode = (v: unknown): string => {
  const raw = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 32);
  return raw.length === 16 ? raw.match(/.{4}/g)!.join('-') : raw;
};
export const maskCode = (code: string) => `••••-${code.slice(-4)}`;

/** A hold outlives every payment it waits for (a bank transfer through Mollie takes days); lapsed sessions release it earlier. */
const HOLD_MINUTES = 30 * 24 * 60;

export const cardById = async (app: App, locationId: string, cardId: string) => (await app.db.get<GiftCard>('SELECT * FROM gift_cards WHERE id = ? AND location_id = ?', cardId, locationId));
export const cardByCode = async (app: App, locationId: string, code: string) => (await app.db.get<GiftCard>('SELECT * FROM gift_cards WHERE location_id = ? AND code = ?', locationId, normCode(code)));
const held = async (app: App, cardId: string, except = '') => Number((await app.db.get<{ n: number }>('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM gift_card_holds WHERE card_id = ? AND expires_at > ? AND ref != ?', cardId, now(), except))?.n ?? 0);
const expired = (c: Pick<GiftCard, 'expires_at'>) => !!c.expires_at && c.expires_at < now();
/** What can still be spent: the balance minus what running checkouts hold. */
export const available = async (app: App, c: GiftCard, exceptRef = '') => Math.max(0, c.balance_cents - (await held(app, c.id, exceptRef)));

/** Writes a ledger line and keeps the card's balance in step (one transaction). */
export async function ledger(app: App, c: Pick<GiftCard, 'id' | 'location_id'>, kind: 'issue' | 'redeem' | 'refund' | 'adjust', amount: number, ref: { type?: string; id?: string; note?: string; by?: string | null } = {}) {
  await app.db.tx(async () => {
    await app.db.insert('gift_card_ledger', { id: id(), location_id: c.location_id, card_id: c.id, kind, amount_cents: Math.round(amount), ref_type: ref.type ?? '', ref_id: ref.id ?? '', note: String(ref.note ?? '').slice(0, 300), created_by: ref.by ?? null, created_at: now() });
    const sum = Number((await app.db.get<{ n: number }>('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM gift_card_ledger WHERE card_id = ?', c.id))?.n ?? 0);
    if (sum < 0) throw new HttpError(409, 'The gift card balance is not enough');
    await app.db.run('UPDATE gift_cards SET balance_cents = ?, updated_at = ? WHERE id = ?', sum, now(), c.id);
  });
}

/** Why a code cannot pay, or the card. */
export async function usable(app: App, locationId: string, code: string, currency?: string): Promise<GiftCard> {
  const c = code ? (await cardByCode(app, locationId, code)) : undefined;
  if (!c) throw bad('This gift card code does not exist');
  if (c.status !== 'active') throw bad('This gift card is blocked');
  if (expired(c)) throw bad('This gift card has expired');
  if (currency && c.currency !== currency) throw bad(`This gift card is only valid in ${c.currency}`);
  if ((await available(app, c)) <= 0) throw bad('This gift card has no balance left');
  return c;
}

/**
 * Holds up to `max` on the card for the payment `ref`. `minRest`: what is left to pay must be 0 or at least this (the providers'
 * minimum), so the hold is lowered a little when the rest would be smaller.
 */
export async function hold(app: App, locationId: string, code: string, max: number, ref: string, currency?: string, minRest = 0): Promise<{ card_id: string; amount: number }> {
  return (await app.db.tx(async () => {
    const c = (await usable(app, locationId, code, currency));
    let amount = Math.min((await available(app, c, ref)), Math.max(0, Math.round(max)));
    const rest = max - amount;
    if (rest > 0 && rest < minRest) amount = Math.max(0, max - minRest);
    if (amount <= 0) throw bad('This gift card cannot be redeemed for such a small amount');
    await app.db.run('DELETE FROM gift_card_holds WHERE ref = ?', ref);
    await app.db.insert('gift_card_holds', { ref, location_id: locationId, card_id: c.id, amount_cents: amount, expires_at: new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString(), created_at: now() });
    return { card_id: c.id, amount };
  }));
}

/** The payment `ref` is complete: what it held becomes a redemption in the ledger (idempotent – a second call finds no hold). */
export async function commit(app: App, ref: string, refType: string, refId: string): Promise<number> {
  return (await app.db.tx(async () => {
    const h = (await app.db.get<{ card_id: string; location_id: string; amount_cents: number }>('SELECT * FROM gift_card_holds WHERE ref = ?', ref));
    if (!h) return 0;
    await app.db.run('DELETE FROM gift_card_holds WHERE ref = ?', ref);
    // A hold that ran out still pays: the money was promised to this checkout (a balance spent meanwhile makes ledger() refuse).
    await ledger(app, { id: h.card_id, location_id: h.location_id }, 'redeem', -h.amount_cents, { type: refType, id: refId, note: `Payment ${ref}` });
    return h.amount_cents;
  }));
}

export const release = async (app: App, ref: string) => void (await app.db.run('DELETE FROM gift_card_holds WHERE ref = ?', ref));

/** Redeems right away (an invoice that exists already): hold + commit. Returns the amount taken. */
export async function redeem(app: App, locationId: string, code: string, max: number, refType: string, refId: string, currency?: string): Promise<{ card: GiftCard; amount: number }> {
  return (await app.db.tx(async () => {
    const ref = `direct-${id(12)}`;
    const h = (await hold(app, locationId, code, max, ref, currency));
    await commit(app, ref, refType, refId);
    return { card: (await cardById(app, locationId, h.card_id))!, amount: h.amount };
  }));
}

export interface IssueInput {
  amount_cents: number;
  currency?: string;
  expires_at?: string | null;
  contact_id?: string | null;
  recipient_name?: string;
  recipient_email?: string;
  message?: string;
  source?: string;
  order_id?: string | null;
  note?: string;
  code?: string;
  by?: string | null;
}

/** A new card with its first ledger line. */
export async function issue(app: App, locationId: string, o: IssueInput): Promise<GiftCard> {
  const amount = Math.round(o.amount_cents);
  if (!Number.isInteger(amount) || amount < 100 || amount > 1_000_000_00) throw bad('Amount: €1 to €1,000,000');
  const currency = /^[A-Z]{3}$/.test(o.currency ?? '') ? o.currency! : 'EUR';
  let code = o.code ? normCode(o.code) : '';
  if (code && !/^[A-Z0-9-]{6,32}$/.test(code)) throw bad('Code: 6 to 32 letters and digits');
  if (code && (await cardByCode(app, locationId, code))) throw bad('This code already exists');
  for (let i = 0; !code || (await cardByCode(app, locationId, code)); i++) code = newCode();
  const t = now();
  const card: GiftCard = {
    id: id(),
    location_id: locationId,
    code,
    initial_cents: amount,
    balance_cents: 0,
    currency,
    status: 'active',
    expires_at: o.expires_at ? new Date(o.expires_at).toISOString() : null,
    contact_id: o.contact_id ?? null,
    recipient_name: String(o.recipient_name ?? '').slice(0, 120),
    recipient_email: String(o.recipient_email ?? '').slice(0, 200),
    message: String(o.message ?? '').slice(0, 500),
    source: String(o.source ?? 'manual').slice(0, 40),
    order_id: o.order_id ?? null,
    note: String(o.note ?? '').slice(0, 300),
    created_at: t,
    updated_at: t,
  };
  await app.db.tx(async () => {
    await app.db.insert('gift_cards', card);
    await ledger(app, card, 'issue', amount, { type: o.order_id ? 'store_order' : 'manual', id: o.order_id ?? '', note: o.note ?? '', by: o.by ?? null });
  });
  return (await cardById(app, locationId, card.id))!;
}

/** The text of the mail with the code (buyer or recipient). */
export function giftMailText(c: GiftCard, shop: string, from = ''): { subject: string; body: string } {
  const value = centsToMoney(c.initial_cents, c.currency);
  const until = c.expires_at ? `\nValid until: ${new Date(c.expires_at).toLocaleDateString('en-GB', { timeZone: 'UTC' })}` : '';
  return {
    subject: `Your ${value} gift card from ${shop}`,
    body: `Hello${c.recipient_name ? ` ${c.recipient_name}` : ''},\n\n${from ? `${from} has sent you a gift card` : 'Here is your gift card'} worth ${value} for ${shop}.${c.message ? `\n\n“${c.message}”` : ''}\n\nGift card code: ${c.code}${until}\n\nYou can redeem it in the online store, on invoices and when booking appointments.\n\nKind regards\n${shop}`,
  };
}
