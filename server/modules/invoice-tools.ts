import type { Module } from '../core/app.js';
import type { Tool } from './mcp.js';

/**
 * MCP tools for the GoBD invoicing (finalise, cancel with a Stornorechnung, credit notes, payments, XRechnung): thin relays onto
 * the invoice routes, so rights, rules (409 on frozen invoices) and the audit trail are the same as in the app.
 * The existing tools ghl_list_invoices / ghl_link_invoice live in invoice-links.ts.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const ID = { invoice_id: { type: 'string', description: 'Invoice ID (from ghl_list_invoices)' } };
const ITEM = {
  type: 'object',
  properties: { name: { type: 'string' }, description: { type: 'string' }, qty: { type: 'number' }, price_cents: { type: 'integer', description: 'Netto je Einheit in Cent' }, tax_rate: { type: 'number', description: 'VAT as a percentage (0% for small businesses/reverse charge)' } },
  required: ['name', 'price_cents'],
  additionalProperties: false,
};
const path = (id: string, tail = '') => `/api/invoices/${encodeURIComponent(id)}${tail}`;

const TOOLS: Tool[] = [
  {
    name: 'ghl_invoice_finalise',
    title: 'Set the invoice',
    description:
      'Locks an invoice draft (GoBD): assigns the next sequential number without gaps, locks items, amounts and customer data, and saves a snapshot + SHA-256. Afterwards, only the reference text and due date can be changed; corrections can only be made via a cancellation invoice (ghl_invoice_cancel). Checks mandatory details (e.g. reverse charge requires both VAT numbers and the reference text). Optional invoice_date (ISO).',
    inputSchema: { type: 'object', properties: { ...LOC, ...ID, invoice_date: { type: 'string', description: 'Rechnungsdatum (ISO); Standard: heute' } }, required: ['invoice_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (call, a) => call.api('POST', path(a.invoice_id, '/finalise'), { location: a.location_id, body: a.invoice_date ? { issued_at: a.invoice_date } : {} }),
  },
  {
    name: 'ghl_invoice_cancel',
    title: 'Cancel an invoice (cancellation invoice)',
    description:
      'Cancels a finalised invoice: creates a credit note with its own number, a reference to the invoice and negative amounts; the invoice counts as cancelled and the books are reversed. Irreversible – an invoice is never "reset". Drafts are deleted instead. If credit notes already exist for the invoice, the cancellation is rejected (it would refund more than the invoice is worth) – then use ghl_invoice_credit_note with remainder=true. Optional reason (shown on the document).',
    inputSchema: { type: 'object', properties: { ...LOC, ...ID, reason: { type: 'string', description: 'Reason for cancellation (max. 300 characters)' } }, required: ['invoice_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    run: (call, a) => call.api('POST', path(a.invoice_id, '/storno'), { location: a.location_id, body: { reason: a.reason } }),
  },
  {
    name: 'ghl_invoice_credit_note',
    title: 'Gutschrift / Rechnungskorrektur erstellen',
    description:
      'Creates a partial credit note (invoice correction) for a finalised invoice. Enter items as positive values (quantity × net price, the amount to credit) – stored as negative, with a reference to the invoice. Default: draft; with finalise=true it is finalised immediately (number, posting). The total of all credit notes must not exceed the invoice. remainder=true instead of items: "credit the remaining amount" – per tax rate, whatever has not yet been credited (this settles the remainder of an invoice with credit notes; a cancellation is then no longer possible).',
    inputSchema: {
      type: 'object',
      properties: {
        ...LOC,
        ...ID,
        items: { type: 'array', items: ITEM, minItems: 1 },
        remainder: { type: 'boolean', description: 'Credit the entire remaining amount that has not yet been credited (instead of items)' },
        reason: { type: 'string' },
        finalise: { type: 'boolean', description: 'Gleich festschreiben (Standard: nein, Entwurf)' },
      },
      required: ['invoice_id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    klassFor: (a) => (a.finalise ? 'sensitive' : 'write'),
    run: async (call, a) => {
      const draft = await call.api('POST', path(a.invoice_id, '/credit-note'), { location: a.location_id, body: a.remainder ? { remainder: true, reason: a.reason } : { items: a.items, reason: a.reason } });
      return a.finalise ? call.api('POST', path(draft.id, '/finalise'), { location: a.location_id, body: {} }) : draft;
    },
  },
  {
    name: 'ghl_invoice_record_payment',
    title: 'Record a payment (including partial payments)',
    description: 'Records a payment received on a finalised invoice. Without amount_cents, the open amount is paid. Partial payments leave the invoice "partially paid"; at 0 open it is paid (invoice.paid). skonto=true: the customer deducted a discount – the rest up to the open amount counts as the discount (only within the period and up to the agreed percentage).',
    inputSchema: { type: 'object', properties: { ...LOC, ...ID, amount_cents: { type: 'integer' }, paid_at: { type: 'string', description: 'ISO payment date' }, method: { type: 'string' }, note: { type: 'string' }, skonto: { type: 'boolean' } }, required: ['invoice_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (call, a) => {
      const { location_id, invoice_id, ...body } = a;
      return call.api('POST', path(invoice_id, '/payments'), { location: location_id, body });
    },
  },
  {
    name: 'ghl_invoice_xrechnung',
    title: 'Generate an XRechnung (e-invoice)',
    description:
      'Generates the XRechnung 3.0 (EN 16931) version of a standardised invoice or credit note in XML – using the cii syntax (UN/CEFACT, standard) or UBL (UBL 2.1) – checks it against its own EN 16931 rules and archives it in an unalterable format (SHA-256, retention period 8 years). If any details are missing (e.g. sender’s telephone number, IBAN, customer’s address/email), a clear error message is displayed. This is no substitute for the official KoSIT validator prior to the first production dispatch.',
    inputSchema: { type: 'object', properties: { ...LOC, ...ID, syntax: { type: 'string', enum: ['cii', 'ubl'] } }, required: ['invoice_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `${path(a.invoice_id, '/xrechnung')}?format=json&syntax=${a.syntax === 'ubl' ? 'ubl' : 'cii'}`, { location: a.location_id }),
  },
  {
    name: 'ghl_quote_to_invoice',
    title: 'Convert quote to invoice',
    description: 'Converts a sent or accepted quotation into a draft invoice with a reference to the quotation (items, customer and notes are carried over). inv_type: standard, partial (partial invoice) or final (final invoice). The draft does not yet have a number – ghl_invoice_finalise assigns one to it.',
    inputSchema: { type: 'object', properties: { ...LOC, quote_id: { type: 'string' }, inv_type: { type: 'string', enum: ['standard', 'partial', 'final'] } }, required: ['quote_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (call, a) => call.api('POST', path(a.quote_id, '/convert'), { location: a.location_id, body: { inv_type: a.inv_type } }),
  },
];

export const invoiceToolsModule: Module = {
  name: 'invoice-tools',
  register(app) {
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];
  },
};
