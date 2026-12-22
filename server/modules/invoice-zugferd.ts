import type { App, Module } from '../core/app.js';
import { bad, type RawResult } from '../core/http.js';
import { actorOf, invAudit, mustInvoice, type Actor, type Inv } from '../services/invoice-flow.js';
import { archiveFile } from '../services/invoice-render.js';
import { zugferdOf, type ZugferdOut } from '../services/invoice-zugferd.js';
import { FX_PROFILES, isFxProfile, type FxProfile } from '../services/zugferd-pdf.js';
import type { Tool } from './mcp.js';

/**
 * ZUGFeRD 2.3 / Factur-X 1.07 for the GoBD invoicing: the download route next to the XRechnung (archived immutably like it),
 * the MCP tool ghl_invoice_zugferd, and – when the sub-account sets `invoices.attach_zugferd` – the hybrid PDF instead of
 * the plain PDF in the invoice mail (through app.services.invoiceMailPdf, which payments.ts asks before it renders the PDF).
 */

const profileOf = (v: string | null): FxProfile => {
  if (!v) return 'en16931';
  if (!isFxProfile(v)) throw bad('Profile: en16931 or xrechnung');
  return v;
};

/** Writes the file into the invoice archive (identical bytes once) and notes it in the invoice trail. */
async function archive(app: App, inv: Inv, out: ZugferdOut, actor: Actor) {
  const doc = (await archiveFile(app, inv, 'zugferd', { name: out.filename, mime: 'application/pdf', data: out.pdf }, actor));
  if (!doc.duplicate) await invAudit(app, inv.location_id, inv.id, 'zugferd.generated', `ZUGFeRD 2.3 / Factur-X ${FX_PROFILES[out.profile].conformance} · SHA-256 ${doc.sha256.slice(0, 16)}… · Aufbewahrung bis ${doc.retention_until}`, actor);
  return doc;
}

const TOOL: Tool = {
  name: 'ghl_invoice_zugferd',
  title: 'Generate a ZUGFeRD invoice (PDF with XML)',
  description:
    'Creates the ZUGFeRD 2.3 / Factur-X 1.07 for a finalised invoice or credit note: the invoice PDF with embedded CII XML (factur-x.xml, profile EN 16931; profile xrechnung embeds the XRechnung as xrechnung.xml), validates the XML against its own EN 16931 rules and archives the file immutably (SHA-256, 8 years). Response: file name, checksum, the embedded XML and the download path; include_pdf=true also returns the PDF as Base64. If details are missing (e.g. the sender\'s phone number, IBAN), you get a clear error message.',
  inputSchema: {
    type: 'object',
    properties: {
      location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' },
      invoice_id: { type: 'string', description: 'Invoice ID (from ghl_list_invoices)' },
      profile: { type: 'string', enum: ['en16931', 'xrechnung'], description: 'Standard: en16931' },
      include_pdf: { type: 'boolean', description: 'Include PDF as Base64 (default: no)' },
    },
    required: ['invoice_id'],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  run: (call, a) => call.api('GET', `/api/invoices/${encodeURIComponent(a.invoice_id)}/zugferd?format=json&profile=${a.profile === 'xrechnung' ? 'xrechnung' : 'en16931'}${a.include_pdf ? '&include_pdf=1' : ''}`, { location: a.location_id }),
};

export const invoiceZugferdModule: Module = {
  name: 'invoice-zugferd',
  register(app) {
    app.router.get('/api/invoices/:id/zugferd', 'location', async (ctx) => {
      const inv = (await mustInvoice(app, ctx.locationId, ctx.params.id));
      const profile = profileOf(ctx.query.get('profile'));
      const out = (await zugferdOf(app, inv, profile));
      const doc = (await archive(app, inv, out, actorOf(ctx)));
      if (ctx.query.get('format') === 'json') {
        return {
          filename: out.filename,
          profile,
          conformance: FX_PROFILES[profile].conformance,
          embedded: out.embedded,
          xml: out.xml,
          sha256: doc.sha256,
          size: out.pdf.length,
          retention_until: doc.retention_until,
          download: `/api/invoices/${inv.id}/zugferd?profile=${profile}&download=1`,
          validation: { valid: out.validation.valid, errors: out.validation.errors, warnings: out.validation.warnings },
          ...(ctx.query.get('include_pdf') === '1' ? { pdf_base64: out.pdf.toString('base64') } : {}),
        };
      }
      const res: RawResult = {
        __raw: true,
        status: 200,
        headers: { 'content-type': 'application/pdf', 'content-disposition': `${ctx.query.get('download') === '1' ? 'attachment' : 'inline'}; filename="${out.filename}"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
        body: out.pdf,
      };
      return res;
    });

    // The invoice mail: the hybrid PDF instead of the plain one when the setting (or the send request) asks for it.
    // A configured default falls back to the plain PDF when the e-invoice cannot be made; an explicit request refuses.
    app.services.invoiceMailPdf = async (inv: Inv, o: { actor: Actor; wanted?: boolean }): Promise<{ pdf: Buffer; filename: string } | null> => {
      const cfg = (await app.location(inv.location_id))?.settings.invoices ?? {};
      if (!(o.wanted ?? !!cfg.attach_zugferd) || inv.kind === 'estimate' || !inv.finalised_at) return null;
      try {
        const out = (await zugferdOf(app, inv, 'en16931'));
        await archive(app, inv, out, o.actor);
        return { pdf: out.pdf, filename: out.filename };
      } catch (e) {
        if (o.wanted) throw e;
        await invAudit(app, inv.location_id, inv.id, 'zugferd.attach_skipped', (e as Error).message.slice(0, 300), o.actor);
        return null;
      }
    };

    app.services.mcpTools = [...(app.services.mcpTools ?? []), TOOL];
  },
};
