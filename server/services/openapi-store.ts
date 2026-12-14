import type { RouteDoc } from './openapi.js';

/** OpenAPI entries of the online store, gift cards and payment providers (docs/store.md, docs/payment-providers.md) – spread into ROUTE_DOCS. */

const S = 'Online shop';
const G = 'Gift cards';
const P = 'Payment providers';
const str = (description?: string, extra: Record<string, unknown> = {}) => ({ type: 'string', ...(description ? { description } : {}), ...extra });
const int = (description?: string) => ({ type: 'integer', ...(description ? { description } : {}) });
const bool = (description?: string) => ({ type: 'boolean', ...(description ? { description } : {}) });
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const arr = (items: unknown) => ({ type: 'array', items });
const q = (name: string, description: string) => ({ name, in: 'query' as const, description, schema: { type: 'string' } });
const rate = obj({ id: str(), name: str(), type: str(undefined, { enum: ['flat', 'weight'] }), price_cents: int('gross'), tiers: arr(obj({ up_to_g: int(), price_cents: int() })), countries: arr(str('ISO code')), free_over_cents: int(), delivery: str() });

export const STORE_DOCS: RouteDoc[] = [
  { method: 'get', path: '/api/store/settings', tag: S, summary: 'Shop settings with checkout link, payment methods and figures' },
  {
    method: 'put',
    path: '/api/store/settings',
    tag: S,
    summary: 'Shop on/off, name, slug, delivery countries, shipping rates (flat/by weight), order prefix, abandoned cart, voucher validity',
    body: obj({ enabled: bool(), name: str(), slug: str(), countries: arr(str()), shipping: arr(rate), order_prefix: str(), terms_required: bool(), abandon_minutes: int(), gift_valid_months: int('0 = unlimited'), notify_email: str(), checkout_note: str() }),
  },
  { method: 'get', path: '/api/store/products', tag: S, summary: 'Products with shop fields, variants (SKUs) and stock' },
  {
    method: 'put',
    path: '/api/store/products/{id}',
    tag: S,
    summary: 'Shop fields of a product',
    body: obj({ published: bool(), slug: str(), kind: str(undefined, { enum: ['physical', 'digital', 'gift_card'] }), images: arr(str()), weight_g: int(), collection_ids: arr(str()), variant_prices: obj({}), position: int(), allow_backorder: bool() }),
  },
  { method: 'get', path: '/api/store/collections', tag: S, summary: 'Collections' },
  { method: 'post', path: '/api/store/collections', tag: S, summary: 'Create collection', body: obj({ name: str(), slug: str(), description: str(), position: int() }, ['name']) },
  { method: 'patch', path: '/api/store/collections/{id}', tag: S, summary: 'Update collection', body: obj({ name: str(), slug: str(), description: str(), position: int() }) },
  { method: 'delete', path: '/api/store/collections/{id}', tag: S, summary: 'Delete collection (products remain)' },
  { method: 'get', path: '/api/store/orders', tag: S, summary: 'Orders', query: [q('status', 'pending | paid | cancelled | refunded'), q('fulfilment', 'open | unfulfilled | processing | shipped | delivered | cancelled'), q('q', 'Order number, email, name, tracking number'), q('limit', 'max 500')] },
  { method: 'get', path: '/api/store/orders/{id}', tag: S, summary: 'Order with payment, invoice and sold gift cards' },
  { method: 'patch', path: '/api/store/orders/{id}', tag: S, summary: 'Shipping status, carrier, tracking number (shipped → email to buyer, trigger store.order_shipped)', body: obj({ fulfilment: str(undefined, { enum: ['processing', 'shipped', 'delivered', 'cancelled'] }), carrier: str(), tracking_number: str(), tracking_url: str(), note: str(), notify: bool() }) },
  { method: 'post', path: '/api/store/orders/{id}/refund', tag: S, summary: 'Refund via payment provider (without amount: all, voucher portion back to gift card)', body: obj({ amount_cents: int() }) },
  { method: 'post', path: '/api/store/orders/{id}/resend', tag: S, summary: 'Resend order confirmation with invoice' },
  { method: 'get', path: '/api/gift-cards', tag: G, summary: 'Gift cards', query: [q('q', 'Code, name, email'), q('status', 'active | used | disabled')] },
  { method: 'post', path: '/api/gift-cards', tag: G, summary: 'Issue gift card (optional by email)', body: obj({ amount_cents: int(), currency: str(), expires_at: str(), contact_id: str(), recipient_name: str(), recipient_email: str(), message: str(), note: str(), code: str('empty = random'), send: bool() }, ['amount_cents']) },
  { method: 'get', path: '/api/gift-cards/{id}', tag: G, summary: 'Gift card with ledger and holds' },
  { method: 'patch', path: '/api/gift-cards/{id}', tag: G, summary: 'Block/unblock, expiry, recipient, note', body: obj({ status: str(undefined, { enum: ['active', 'disabled'] }), expires_at: str(), recipient_name: str(), recipient_email: str(), note: str() }) },
  { method: 'post', path: '/api/gift-cards/{id}/adjust', tag: G, summary: 'Correct balance (new ledger line)', body: obj({ amount_cents: int('positive = top up, negative = deduct'), note: str() }, ['amount_cents', 'note']) },
  { method: 'post', path: '/api/gift-cards/{id}/send', tag: G, summary: 'Send the code again by email' },
  { method: 'post', path: '/api/gift-cards/check', tag: G, summary: 'Look up a code (balance, validity)', body: obj({ code: str() }, ['code']) },
  { method: 'post', path: '/api/gift-cards/redeem', tag: G, summary: 'Redeem by hand – with invoice_id as a “Gift card” payment on the invoice', body: obj({ code: str(), amount_cents: int(), invoice_id: str(), note: str() }, ['code']) },
  { method: 'get', path: '/api/pay/providers', tag: P, summary: 'Payment providers (Stripe, PayPal, Mollie): connected, payment methods, webhook URL – without secrets' },
  { method: 'put', path: '/api/pay/providers/{id}', tag: P, summary: 'Connect PayPal or Mollie (verified with provider, stored encrypted)', body: obj({ client_id: str('PayPal'), client_secret: str('PayPal'), webhook_id: str('PayPal'), mode: str('PayPal: sandbox | live'), pay_later: bool('PayPal'), api_key: str('Mollie'), methods: arr(str('Mollie')) }) },
  { method: 'delete', path: '/api/pay/providers/{id}', tag: P, summary: 'Disconnect payment provider' },
  { method: 'post', path: '/api/pay/providers/{id}/test', tag: P, summary: 'Verify credentials' },
  { method: 'get', path: '/api/pay/sessions', tag: P, summary: 'Payments via registry', query: [q('purpose', 'invoice | product | store_order | teamcal_hold'), q('ref_id', 'Reference ID'), q('status', 'open | pending | paid | failed | expired | cancelled | refunded'), q('provider', 'stripe | paypal | mollie | giftcard')] },
  { method: 'get', path: '/api/pay/sessions/{id}', tag: P, summary: 'Single payment' },
  { method: 'post', path: '/api/pay/sessions/{id}/refund', tag: P, summary: 'Refund via provider (full or amount_cents)', body: obj({ amount_cents: int() }) },
];
