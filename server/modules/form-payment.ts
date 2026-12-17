import type { Module } from '../core/app.js';
import { parseJson } from '../core/db.js';
import { logActivity } from '../services/contacts.js';
import { openToken } from '../services/creator-kit.js';
import { registerTriggers } from '../services/wfx-kit.js';

/**
 * The payment field of a form (docs/forms.md): the form stores its answers, then sends the visitor to the existing buy page of the product
 * (Stripe Checkout, invoice, tag, product.purchased – nothing of that is rebuilt here). The link carries a signed token for the submission, the
 * buy page passes it into the Checkout Session's metadata, and when the purchase is confirmed the submission turns "bezahlt".
 */

export const formPaymentModule: Module = {
  name: 'form-payment',
  register(app) {
    const { db } = app;
    registerTriggers(app, [
      {
        type: 'form.scored',
        label: 'Form scored (points / outcome)',
        category: 'marketing',
        summary: 'Someone submitted a form with points, variables or outcomes.',
        doc: '{{event.values.score}} is the score, {{event.ending.title}} is the result displayed, and {{event.ending.tag}} is the tag for the result. Suitable for “Quiz result → Set tag → relevant email”.',
        fields: [{ key: 'form_id', label: 'For form (ID) only', type: 'text' }, { key: 'tag', label: 'Only when outcome has tag', type: 'text' }],
        sample: { formId: 'f1', submissionId: 's1', values: { score: 18 }, ending: { title: 'Pro', tag: 'quiz:pro' } },
        keywords: 'form quiz points score outcome lead qualification formular',
      },
      {
        type: 'form.paid',
        label: 'Form paid',
        category: 'payments',
        summary: 'Payment for a form (payment field) has been received by Stripe.',
        doc: '{{event.amount_cents}} is the amount in cents, {{event.productId}} the paid product, {{event.submissionId}} the submission.',
        fields: [{ key: 'form_id', label: 'For form (ID) only', type: 'text' }, { key: 'product_id', label: 'For product (ID) only', type: 'text' }],
        sample: { formId: 'f1', submissionId: 's1', productId: 'p1', invoiceId: 'i1', amount_cents: 4900 },
        keywords: 'form paid payment stripe registration order formular bezahlt',
      },
    ]);
    const filters = (app.services.workflowTriggerFilters ?? {}) as Record<string, (c: Record<string, any>, d: Record<string, any>) => boolean>;
    filters['form.scored'] = (c, d) => (!c.form_id || c.form_id === d.formId) && (!c.tag || c.tag === d.ending?.tag);
    filters['form.paid'] = (c, d) => (!c.form_id || c.form_id === d.formId) && (!c.product_id || c.product_id === d.productId);
    app.services.workflowTriggerFilters = filters;

    /** The pending submission a token points at, if it is one of this product's. */
    const pending = async (token: unknown, product: { id: string; location_id: string }) => {
      const t = openToken<{ s: string; l: string }>(app, 'fs', token);
      if (!t || t.l !== product.location_id) return undefined;
      const sub = parseJson((await db.get<any>('SELECT * FROM form_submissions WHERE id = ? AND location_id = ?', t.s, product.location_id)), ['meta', 'data']);
      return sub?.meta?.payment?.status === 'pending' && sub.meta.payment.product_id === product.id ? sub : undefined;
    };

    // The buy page carries the token on in a hidden field …
    app.services.buyPageHtml = [
      ...((app.services.buyPageHtml as unknown[] | undefined) ?? []),
      async (ctx: { query: URLSearchParams }, product: { id: string; location_id: string }) => {
        const token = ctx.query.get('fs');
        return token && (await pending(token, product)) ? `<input type="hidden" name="_fs" value="${token.replace(/[^A-Za-z0-9._-]/g, '')}">` : '';
      },
    ];
    // … and the checkout session remembers which submission it is for.
    app.services.buyCheckout = [
      ...((app.services.buyCheckout as unknown[] | undefined) ?? []),
      async (ctx: { body?: any }, o: { product: { id: string; location_id: string }; meta: Record<string, any> }) => {
        const token = ctx.body?._fs;
        const sub = token ? (await pending(token, o.product)) : undefined;
        if (sub) o.meta.form_submission = sub.id;
      },
    ];

    app.events.on('product.purchased', async (e) => {
      const { contactId, productId, invoiceId } = e.data;
      let sub = e.data.metadata?.form_submission
        ? parseJson((await db.get<any>('SELECT * FROM form_submissions WHERE id = ? AND location_id = ?', String(e.data.metadata.form_submission), e.locationId)), ['meta', 'data'])
        : undefined;
      // Without the token (the buyer opened the buy page another way): the newest open submission of this contact for this product.
      if (!sub && contactId && productId) {
        sub = (await db
          .all<any>(`SELECT * FROM form_submissions WHERE location_id = ? AND contact_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 20`, e.locationId, contactId, new Date(Date.now() - 7 * 864e5).toISOString()))
          .map((r) => parseJson(r, ['meta', 'data']))
          .find((r) => r.meta?.payment?.status === 'pending' && r.meta.payment.product_id === productId);
      }
      const pay = sub?.meta?.payment;
      if (!sub || !pay || pay.status !== 'pending' || pay.product_id !== productId) return;
      const meta = { ...sub.meta, payment: { ...pay, status: 'paid', paid_at: new Date().toISOString(), invoice_id: invoiceId ?? null } };
      await db.run('UPDATE form_submissions SET meta = ? WHERE id = ?', JSON.stringify(meta), sub.id);
      const answers = { ...sub.data };
      for (const [k, v] of Object.entries(answers)) if (typeof v === 'string' && v.endsWith('(Zahlung offen)')) answers[k] = v.replace('(Zahlung offen)', '(bezahlt)');
      await db.run('UPDATE form_submissions SET data = ? WHERE id = ?', JSON.stringify(answers), sub.id);
      const cid = sub.contact_id ?? contactId;
      if (cid) await logActivity(app, e.locationId, cid, 'form.paid', `Formular-Bestellung bezahlt: ${pay.product}`);
      app.events.emit(e.locationId, 'form.paid', { contactId: cid ?? null, formId: sub.form_id, submissionId: sub.id, productId, invoiceId: invoiceId ?? null, amount_cents: pay.amount_cents });
    });
  },
};
