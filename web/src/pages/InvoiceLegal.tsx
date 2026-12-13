import { useState } from 'react';
import { Icon } from '../icons';
import { api, currentLocation, d, money } from '../api';
import { Badge, Check, Field, Input, Link, Modal, Select, Spinner, Textarea, act, confirmAsk, navigate, toast, useLoad } from '../ui';
import { useT } from '../i18n';

/**
 * The invoicing parts of the invoice screen that come with the GoBD rules: the lock banner, finalising, Storno, credit notes,
 * payments, the legal fields (service date, tax treatment, VAT ID, Leitweg-ID, Skonto, partial/final invoice), the downloads
 * (PDF, XRechnung) and the audit trail. German copy; every dialog is a Modal (✕ and Esc close it).
 */

export const toCents = (v: string) => Math.round(parseFloat(String(v).replace(',', '.')) * 100) || 0;
export const fromCents = (c: number) => (c / 100).toFixed(2);
const loc = () => encodeURIComponent(currentLocation());
const ymd = (iso?: string | null) => (iso ? String(iso).slice(0, 10) : '');

export const STATE_LABEL: Record<string, [string, 'gray' | 'green' | 'red' | 'blue' | 'yellow' | 'purple']> = {
  draft: ['Draft', 'gray'],
  open: ['Open', 'yellow'],
  partially_paid: ['Partly paid', 'blue'],
  paid: ['Paid', 'green'],
  cancelled: ['Cancelled', 'red'],
  credited: ['Credited', 'gray'],
  discarded: ['Discarded', 'gray'],
  accepted: ['Accepted', 'green'],
};

export const TYPE_LABEL: Record<string, string> = { standard: 'Invoice', partial: 'Partial invoice', final: 'Final invoice' };
export const DOC_TITLE_EN: Record<string, string> = {
  Rechnung: 'Invoice',
  Abschlagsrechnung: 'Partial invoice',
  Schlussrechnung: 'Final invoice',
  Stornorechnung: 'Cancellation invoice',
  'Gutschrift / Rechnungskorrektur': 'Credit note',
  'Rechnungskorrektur / Gutschrift': 'Credit note',
  Angebot: 'Quote',
};
export const docTitleText = (title?: string | null) => (title ? DOC_TITLE_EN[title] ?? title : '');

/** Invoice settings and the lists the editor needs (tax modes, units, ranges), loaded once per screen. */
export function useInvoiceSettings() {
  return useLoad(() => api.get<any>('/api/invoice-settings'), []);
}

// --- banner ----------------------------------------------------------------------------------------------------------------------------

export function LockBar({ inv }: { inv: any }) {
  const verify = async () => {
    const r = await act(() => api.get<any>(`/api/invoices/${inv.id}/verify`));
    if (r) toast(r.ok ? 'Unchanged ✓ – the checksum (SHA-256) matches' : `Warning: ${r.checks.filter((c: any) => !c.ok).map((c: any) => c.name).join(', ')} differs from the finalised version`);
  };
  if (inv.status === 'void' && !inv.locked) return <div className="card notice-card" data-tour="invoice-lock">This draft was discarded – no invoice number was ever assigned.</div>;
  if (!inv.locked) return null;
  return (
    <div className="card notice-card lockbar" data-tour="invoice-lock">
      <Icon name="lock" />
      <div>
        <strong>{docTitleText(inv.doc_title)} {inv.number} finalised</strong> on {d(inv.finalised_at)}
        {inv.doc_hash && <span className="muted mono"> · SHA-256 {String(inv.doc_hash).slice(0, 12)}…</span>}
        <div className="muted small">
          Line items, amounts and customer details are locked. Note text, due date and payment link remain editable.
          {inv.kind === 'invoice' && inv.status !== 'void' ? ' Corrections are only possible via a cancellation invoice or credit note.' : ''}
          {inv.status === 'void' && inv.storno_id && (
            <>
              {' '}
              Cancelled by <Link to={`invoices/${inv.storno_id}`}>cancellation invoice</Link>.
            </>
          )}
          {inv.state === 'credited' && ' Fully credited – the invoice is closed, the credit notes are listed alongside.'}
          {inv.ref && (
            <>
              {' '}
              Reference to <Link to={`invoices/${inv.ref.id}`}>{inv.ref.number}</Link>.
            </>
          )}
        </div>
      </div>
      <button className="btn small secondary" onClick={verify}>
        Verify checksum
      </button>
    </div>
  );
}

// --- finalising --------------------------------------------------------------------------------------------------------------------------

export function FinaliseModal({ inv, onClose, onDone, send, email }: { inv: any; onClose: () => void; onDone: (r: any) => void; send?: boolean; email?: string }) {
  const pre = useLoad(() => api.get<any>(`/api/invoices/${inv.id}/precheck`), [inv.id]);
  const [busy, setBusy] = useState(false);
  const p = pre.data;
  const blocked = !!p && (p.errors.length > 0 || (p.strict && p.warnings.length > 0));
  const go = async () => {
    setBusy(true);
    const r = await act(() => api.post<any>(send ? `/api/invoices/${inv.id}/send` : `/api/invoices/${inv.id}/finalise`, {}), send ? 'Finalised and sent' : 'Invoice finalised');
    setBusy(false);
    if (r) {
      if (r.warnings?.length) toast(`Note: ${r.warnings[0]}`);
      onDone(r);
    }
  };
  return (
    <Modal
      title={`${inv.kind === 'credit_note' ? 'Credit note' : 'Invoice'} ${send ? 'finalise and send' : 'finalise'}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" data-tour="invoice-finalise-go" disabled={busy || !p || blocked} onClick={go}>
            <Icon name={send ? 'send' : 'lock'} /> {send ? 'Finalise and send' : 'Finalise now'}
          </button>
        </>
      }
    >
      {!p ? (
        <Spinner />
      ) : (
        <>
          <p style={{ marginTop: 0 }}>
            When finalised, the {inv.kind === 'credit_note' ? 'credit note' : 'invoice'} receives its final number
            {p.next_number ? (
              <>
                {' '}
                (<strong>{p.next_number}</strong>)
              </>
            ) : null}{' '}
            – sequential and without gaps. {send && email ? <>It will then be emailed to <strong>{email}</strong>. </>: null}Afterwards:
          </p>
          <ul className="small" style={{ paddingLeft: 18 }}>
            <li>Line items, amounts, customer details and tax treatment are locked (only note text and due date remain editable).</li>
            <li>A checksum (SHA-256) and a snapshot record the state.</li>
            <li>Deletion is no longer possible – corrections can only be made with a cancellation invoice or credit note.</li>
          </ul>
          {p.errors.length > 0 && (
            <div className="notice-warn">
              <strong>Still missing:</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {p.errors.map((e: string) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          {p.warnings.length > 0 && (
            <div className="notice-warn">
              <strong>{p.strict ? 'Mandatory details missing (strict check enabled):' : 'Please check:'}</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {p.warnings.map((e: string) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <div className="small">You can add the sender address and tax number under Settings → Invoices.</div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

// --- Storno ------------------------------------------------------------------------------------------------------------------------------

export function StornoModal({ inv, onClose, onDone }: { inv: any; onClose: () => void; onDone: (r: any) => void }) {
  const [reason, setReason] = useState('');
  const [send, setSend] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const r = await act(() => api.post<any>(`/api/invoices/${inv.id}/storno`, { reason, send }), 'Cancellation invoice created');
    setBusy(false);
    if (r) {
      if (r.send_error) toast(`Cancellation invoice created, sending failed: ${r.send_error}`);
      onDone(r);
    }
  };
  return (
    <Modal
      title={`Cancel invoice ${inv.number}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn danger" disabled={busy} onClick={go}>
            Create cancellation invoice
          </button>
        </>
      }
    >
      <p style={{ marginTop: 0 }}>
        A <strong>cancellation invoice</strong> will be created with its own number, referencing {inv.number} and with reversed amounts ({money(-inv.total_cents, inv.currency)}). The invoice will then be marked as cancelled and the accounting entries reversed. This cannot be undone.
      </p>
      <Field label="Reason (shown on the document)">
        <Textarea value={reason} onChange={setReason} placeholder="e.g. Wrong recipient, service not rendered" />
      </Field>
      <Check checked={send} onChange={setSend} label="Send cancellation invoice to the customer by email immediately" />
      {inv.paid_cents > 0 && <p className="notice-warn">{money(inv.paid_cents, inv.currency)} has been paid on this invoice – please arrange the refund separately.</p>}
    </Modal>
  );
}

// --- credit note --------------------------------------------------------------------------------------------------------------------------

export function CreditNoteModal({ inv, onClose }: { inv: any; onClose: () => void }) {
  const left = inv.total_cents - (inv.credited_cents ?? 0);
  const [rows, setRows] = useState<any[]>(() => inv.items.map((x: any) => ({ ...x, price: fromCents(x.price_cents), take: false })));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const picked = rows.filter((r) => r.take);
  const net = picked.reduce((a, r) => a + Math.round(Number(r.qty) * toCents(r.price)), 0);
  const gross = picked.reduce((a, r) => a + Math.round(Number(r.qty) * toCents(r.price)) + Math.round((Math.round(Number(r.qty) * toCents(r.price)) * (inv.tax_mode === 'standard' ? Number(r.tax_rate) : 0)) / 100), 0);
  const set = (i: number, patch: any) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const go = async () => {
    setBusy(true);
    const items = picked.map((r) => ({ name: r.name, description: r.description, qty: Number(r.qty), unit: r.unit, price_cents: toCents(r.price), tax_rate: r.tax_rate }));
    const r = await act(() => api.post<any>(`/api/invoices/${inv.id}/credit-note`, { items, reason }), 'Credit note draft created');
    setBusy(false);
    if (r) navigate(`invoices/${r.id}`);
  };
  // with credit notes there is no Storno any more: the rest is credited as one more credit note (the server makes its lines)
  const rest = async () => {
    setBusy(true);
    const r = await act(() => api.post<any>(`/api/invoices/${inv.id}/credit-note`, { remainder: true, reason }), 'Credit note draft created');
    setBusy(false);
    if (r) {
      if (r.warnings?.length) toast(r.warnings[0]);
      navigate(`invoices/${r.id}`);
    }
  };
  return (
    <Modal
      wide
      title={`Credit note for ${inv.number}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          {(inv.credited_cents ?? 0) > 0 && left > 0 && (
            <button className="btn secondary" disabled={busy} onClick={rest}>
              Credit remaining amount
            </button>
          )}
          <button className="btn" disabled={busy || !picked.length || gross <= 0 || gross > left} onClick={go}>
            Create credit note draft
          </button>
        </>
      }
    >
      <p className="muted small" style={{ marginTop: 0 }}>
        Select the line items you want to credit and adjust quantity and price (enter positive values – the credit note applies them as a deduction). You can still edit the credit note before finalising it. Remaining creditable amount: {money(left, inv.currency)}.
      </p>
      <table className="t">
        <thead>
          <tr>
            <th style={{ width: 36 }}></th>
            <th>Line item</th>
            <th style={{ width: 90 }}>Qty</th>
            <th style={{ width: 120 }}>Net price (€)</th>
            <th style={{ width: 100, textAlign: 'right' }}>Net</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <input type="checkbox" checked={r.take} onChange={(e) => set(i, { take: e.target.checked })} aria-label="credit" />
              </td>
              <td>{r.name}</td>
              <td>
                <Input type="number" value={r.qty} onChange={(v) => set(i, { qty: v, take: true })} />
              </td>
              <td>
                <Input value={r.price} onChange={(v) => set(i, { price: v, take: true })} inputMode="decimal" />
              </td>
              <td style={{ textAlign: 'right' }}>{money(Math.round(Number(r.qty) * toCents(r.price)), inv.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ textAlign: 'right' }}>
        Credit note net {money(net, inv.currency)} · gross <strong>{money(gross, inv.currency)}</strong>
        {gross > left && <span className="error"> – exceeds remaining creditable amount</span>}
      </p>
      <Field label="Reason (shown on document)">
        <Input value={reason} onChange={setReason} placeholder="e.g. Goodwill, quantity discrepancy" />
      </Field>
    </Modal>
  );
}

// --- payments --------------------------------------------------------------------------------------------------------------------------------

export function PaymentModal({ inv, onClose, onDone }: { inv: any; onClose: () => void; onDone: (r: any) => void }) {
  const [amount, setAmount] = useState(fromCents(inv.open_cents));
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState('Transfer');
  const [note, setNote] = useState('');
  const [skonto, setSkonto] = useState(false);
  const [busy, setBusy] = useState(false);
  const hasSkonto = !!inv.skonto_percent && !!inv.skonto_days;
  const go = async () => {
    setBusy(true);
    const r = await act(() => api.post<any>(`/api/invoices/${inv.id}/payments`, { amount_cents: toCents(amount), paid_at: date ? `${date}T12:00:00.000Z` : undefined, method, note, skonto }), 'Payment recorded');
    setBusy(false);
    if (r) onDone(r);
  };
  return (
    <Modal
      title="Record payment"
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={busy || toCents(amount) <= 0} onClick={go}>
            ✓ Save payment
          </button>
        </>
      }
    >
      <p className="muted small" style={{ marginTop: 0 }}>
        Outstanding: <strong>{money(inv.open_cents, inv.currency)}</strong>. A smaller amount is recorded as a partial payment – the invoice remains “partially paid”.
      </p>
      <div className="grid2">
        <Field label="Amount (€)">
          <Input value={amount} onChange={setAmount} inputMode="decimal" />
        </Field>
        <Field label="Payment date">
          <Input type="date" value={date} onChange={setDate} />
        </Field>
        <Field label="Method">
          <Select value={method} onChange={setMethod} options={[['Transfer', 'Bank transfer'], ['Lastschrift', 'Direct debit'], ['Bar', 'Cash'], ['PayPal', 'PayPal'], ['Card', 'Card'], ['Verrechnung', 'Offset / credit']]} />
        </Field>
        <Field label="Note">
          <Input value={note} onChange={setNote} />
        </Field>
      </div>
      {hasSkonto && <Check checked={skonto} onChange={setSkonto} label={`Customer deducted early-payment discount (${inv.skonto_percent}% when paid within ${inv.skonto_days} days) – remainder counts as discount`} />}
    </Modal>
  );
}

export function PaymentsBox({ inv, onChanged }: { inv: any; onChanged: (r: any) => void }) {
  const rows: any[] = inv.payments ?? [];
  if (inv.kind !== 'invoice' || (!rows.length && !inv.paid_cents)) return null;
  const reverted = new Set(rows.filter((r) => r.kind === 'reversal').map((r) => r.reverses_id));
  return (
    <div className="stripe-box" data-tour="invoice-payments">
      <strong>
        <Icon name="card" /> Payments
      </strong>
      {rows.length === 0 && <p>Paid on {d(inv.paid_at)}.</p>}
      <table className="t" style={{ marginTop: 6 }}>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} style={reverted.has(r.id) ? { opacity: 0.55 } : undefined}>
              <td>{d(r.paid_at)}</td>
              <td>
                {r.kind === 'skonto' ? 'Early-payment discount' : r.kind === 'reversal' ? 'reversed' : r.method || 'Payment'}
                {r.note && r.kind !== 'reversal' ? <span className="muted"> · {r.note}</span> : null}
              </td>
              <td style={{ textAlign: 'right' }}>{money(r.amount_cents, inv.currency)}</td>
              <td style={{ width: 30 }}>
                {r.kind === 'payment' && !reverted.has(r.id) && inv.status !== 'void' && (
                  <button
                    className="icon-btn"
                    title="Reverse payment"
                    aria-label="Reverse payment"
                    onClick={async () => confirmAsk('Reverse payment? The invoice will become open again (the payment remains as a line in the log).') && onChanged(await act(() => api.post<any>(`/api/invoices/${inv.id}/payments/${r.id}/revert`, {}), 'Payment reversed'))}
                  >
                    ↺
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {inv.status === 'sent' && inv.open_cents > 0 && <p className="small">Still open: {money(inv.open_cents, inv.currency)}</p>}
    </div>
  );
}

// --- legal fields ---------------------------------------------------------------------------------------------------------------------------------

export function LegalFields({ inv, set, frozen, settings }: { inv: any; set: (patch: any) => void; frozen: boolean; settings: any }) {
  const modes: any[] = settings?.tax_modes ?? [];
  const mode = modes.find((m) => m.key === inv.tax_mode);
  const [vat, setVat] = useState<any>(null);
  const isInvoice = inv.kind === 'invoice';
  const candidates: any[] = inv.deduction_candidates ?? [];
  const checkVat = async () => {
    const r = await act(() => api.post<any>('/api/invoices/vat-check', { vat_id: inv.buyer_vat_id }));
    if (r) setVat(r);
  };
  return (
    <div className="card" style={{ marginTop: 12 }} data-tour="invoice-legal">
      <h3 style={{ marginBottom: 8 }}>Invoice details</h3>
      <fieldset disabled={frozen} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      {isInvoice && (
        <Field label="Type">
          <Select value={inv.inv_type ?? 'standard'} onChange={(v) => set({ inv_type: v, ...(v !== 'final' ? { deduct_ids: [] } : {}) })} options={[['standard', 'Invoice'], ['partial', 'Partial invoice'], ['final', 'Final invoice (deducts partial invoices)']]} />
        </Field>
      )}
      {inv.inv_type === 'final' && !frozen && (
        <Field label="Deduct partial invoices" hint="Only finalised partial invoices for this customer that have not yet been deducted in a final invoice.">
          {candidates.length ? (
            candidates.map((c) => (
              <Check
                key={c.id}
                checked={(inv.deduct_ids ?? []).includes(c.id)}
                onChange={(on) => set({ deduct_ids: on ? [...(inv.deduct_ids ?? []), c.id] : (inv.deduct_ids ?? []).filter((x: string) => x !== c.id) })}
                label={`${c.number} from ${d(c.issued_at)} · ${money(c.total_cents, c.currency)}`}
              />
            ))
          ) : (
            <span className="muted">No deductible partial invoices found.</span>
          )}
        </Field>
      )}
      {inv.inv_type === 'final' && frozen && (inv.deductions ?? []).length > 0 && (
        <p className="small">
          Deducted: {(inv.deductions as any[]).map((x) => `${x.number} (${money(x.total_cents, inv.currency)})`).join(', ')} · remaining due {money(inv.total_cents - inv.deducted_cents, inv.currency)}
        </p>
      )}
      <div className="grid2">
        <Field label="Supply date">
          <Input type="date" value={ymd(inv.supply_from)} onChange={(v) => set({ supply_from: v })} disabled={frozen} />
        </Field>
        <Field label="… to (supply period, optional)">
          <Input type="date" value={ymd(inv.supply_to)} onChange={(v) => set({ supply_to: v })} disabled={frozen} />
        </Field>
      </div>
      {!frozen && !inv.supply_from && <p className="muted small">If omitted, the invoice date applies as the supply date (shown as such on the invoice).</p>}
      {inv.kind === 'credit_note' ? (
        <p className="small" data-tour="invoice-taxmode">
          Tax treatment: <strong>{mode?.label ?? 'Standard taxation'}</strong> – inherited from the invoice; a credit note does not change it.
          {inv.tax_note ? <span className="muted"> {inv.tax_note}</span> : null}
        </p>
      ) : (
        <>
          <Field label="Tax treatment" tour="invoice-taxmode">
            <Select
              value={inv.tax_mode ?? 'standard'}
              onChange={(v) => {
                const m = modes.find((x) => x.key === v);
                set({ tax_mode: v, tax_note: m?.note ?? '', ...(v !== 'standard' ? { items: inv.items.map((x: any) => ({ ...x, tax_rate: 0 })) } : {}) });
              }}
              options={modes.map((m) => [m.key, m.label] as [string, string])}
            />
          </Field>
          {(inv.tax_mode ?? 'standard') !== 'standard' && (
            <Field label="Mandatory text on invoice" hint={mode?.needs_buyer_vat ? 'Mandatory – plus both your VAT ID and the customer’s VAT ID.' : 'Mandatory – without this notice the invoice is invalid.'}>
              <Textarea value={inv.tax_note} onChange={(v) => set({ tax_note: v })} disabled={frozen} />
            </Field>
          )}
        </>
      )}
      <div className="grid2">
        <Field label="Customer VAT ID" hint={mode?.needs_buyer_vat ? 'Mandatory for this tax treatment' : undefined}>
          <div style={{ display: 'flex', gap: 6 }}>
            <Input value={inv.buyer_vat_id} onChange={(v) => set({ buyer_vat_id: v })} disabled={frozen} placeholder="DE123456789" />
            {!frozen && inv.buyer_vat_id && (
              <button className="btn small secondary" type="button" onClick={checkVat}>
                Verify
              </button>
            )}
          </div>
        </Field>
        <Field label="Routing ID (authorities, B2G)" hint="for XRechnung to public-sector clients">
          <Input value={inv.leitweg_id} onChange={(v) => set({ leitweg_id: v })} disabled={frozen} placeholder="04011000-1234512345-35" />
        </Field>
        <Field label="Customer reference / PO number">
          <Input value={inv.buyer_ref} onChange={(v) => set({ buyer_ref: v })} disabled={frozen} />
        </Field>
        {isInvoice && (
          <Field label="Early-payment discount (% / days)">
            <div style={{ display: 'flex', gap: 6 }}>
              <Input value={inv.skonto_percent ?? ''} onChange={(v) => set({ skonto_percent: v === '' ? null : Number(v.replace(',', '.')), skonto_days: v === '' ? null : inv.skonto_days ?? 10 })} disabled={frozen} placeholder="2" />
              <Input value={inv.skonto_days ?? ''} onChange={(v) => set({ skonto_days: v === '' ? null : Number(v) })} disabled={frozen} placeholder="10 days" />
            </div>
          </Field>
        )}
      </div>
      {vat && (
        <p className="small" style={{ margin: '0 0 8px' }}>
          {vat.format_ok ? (
            <>
              <Badge tone="green">Format OK</Badge> {vat.vat_id}
              {vat.vies?.checked ? (
                <>
                  {' '}
                  · VIES: {vat.vies.valid ? <Badge tone="green">valid{vat.vies.name ? ` – ${vat.vies.name}` : ''}</Badge> : <Badge tone="red">unknown</Badge>}
                </>
              ) : vat.vies_enabled ? (
                <span className="muted"> · VIES unreachable</span>
              ) : (
                <span className="muted"> · VIES lookup can be enabled under Settings → Invoices</span>
              )}
            </>
          ) : (
            <>
              <Badge tone="red">invalid</Badge> {vat.reason}
            </>
          )}
        </p>
      )}
      </fieldset>
    </div>
  );
}

// --- downloads and the e-invoice ----------------------------------------------------------------------------------------------------------------------

export function DocsBox({ inv }: { inv: any }) {
  const [check, setCheck] = useState<any>(null);
  const isQuote = inv.kind === 'estimate';
  const base = `/api/invoices/${inv.id}`;
  const open = async (syntax: 'cii' | 'ubl') => {
    const r = await act(() => api.get<any>(`${base}/einvoice/check?syntax=${syntax}`));
    if (r) setCheck(r);
  };
  return (
    <div className="stripe-box" data-tour="invoice-docs">
      <strong>
        <Icon name="download" /> Documents
      </strong>
      <div className="actions" style={{ marginTop: 8 }}>
        <a className="btn small secondary" href={`${base}/pdf?download=1&locationId=${loc()}`} target="_blank" rel="noreferrer">
          PDF
        </a>
        {!isQuote && inv.locked && (
          <>
            <a className="btn small secondary" href={`${base}/xrechnung?download=1&syntax=cii&locationId=${loc()}`} title="UN/CEFACT CII – the format of ZUGFeRD and Factur-X">
              XRechnung (CII)
            </a>
            <a className="btn small secondary" href={`${base}/xrechnung?download=1&syntax=ubl&locationId=${loc()}`} title="UBL 2.1">
              XRechnung (UBL)
            </a>
            <a className="btn small secondary" href={`${base}/zugferd?download=1&locationId=${loc()}`} title="ZUGFeRD 2.3 / Factur-X: PDF with embedded e-invoice (EN 16931)">
              ZUGFeRD-PDF
            </a>
          </>
        )}
        {!isQuote && (
          <button className="btn small ghost" onClick={() => open('cii')}>
            Check e-invoice
          </button>
        )}
      </div>
      {!isQuote && !inv.locked && <p className="muted small">XRechnung and ZUGFeRD are available once finalised.</p>}
      {(inv.archive ?? []).length > 0 && (
        <p className="small muted" style={{ marginBottom: 0 }}>
          Archived (immutable, retention until {d(inv.archive[0].retention_until)}):{' '}
          {(inv.archive as any[]).map((a) => (
            <a key={a.id} href={`${base}/documents/${a.id}/download?locationId=${loc()}`} title={`SHA-256 ${a.sha256}`} style={{ marginRight: 8 }}>
              {a.kind === 'pdf' ? 'PDF' : a.kind === 'zugferd' ? 'ZUGFeRD' : a.kind === 'xrechnung-ubl' ? 'UBL' : 'CII'} {d(a.created_at)}
            </a>
          ))}
        </p>
      )}
      {check && (
        <Modal title="Check e-invoice" onClose={() => setCheck(null)}>
          {check.ready ? (
            <p>
              <Badge tone="green">ready</Badge> All mandatory fields are present; EN 16931 / XRechnung 3.0 rules (built-in check) are satisfied.
            </p>
          ) : (
            <p>
              <Badge tone="yellow">not ready yet</Badge> {check.final ? '' : 'The draft is locked first – this preview shows what would be missing.'}
            </p>
          )}
          {check.problems.length > 0 && (
            <>
              <strong>Missing:</strong>
              <ul>
                {check.problems.map((p: string) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
          {check.errors.length > 0 && (
            <>
              <strong>Rule violations:</strong>
              <ul>
                {check.errors.map((e: any) => (
                  <li key={e.rule + e.message}>
                    <code>{e.rule}</code> {e.message}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="muted small">This check covers the main rules (mandatory fields, totals, tax breakdown, codes) – it does not replace the official KoSIT validator before first live dispatch.</p>
        </Modal>
      )}
    </div>
  );
}

export function AuditBox({ inv }: { inv: any }) {
  const [open, setOpen] = useState(false);
  const log = useLoad(() => (open ? api.get<any[]>(`/api/invoices/${inv.id}/audit`) : Promise.resolve([] as any[])), [inv.id, open, inv.updated_at, inv.status]);
  return (
    <div className="stripe-box">
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setOpen(!open);
        }}
      >
        <strong>{open ? '▾' : '▸'} Audit log</strong>
      </a>
      {open && (
        <table className="t" style={{ marginTop: 6 }}>
          <tbody>
            {(log.data ?? []).map((a: any) => (
              <tr key={a.id}>
                <td className="muted small" style={{ whiteSpace: 'nowrap' }}>
                  {d(a.at)}
                </td>
                <td>
                  <span className="small">{ACTIONS[a.action] ?? a.action}</span>
                  {a.detail && <div className="muted small">{a.detail === 'Entwurf angelegt' ? 'Draft created' : a.detail}</div>}
                </td>
                <td className="muted small">{a.actor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const ACTIONS: Record<string, string> = {
  'invoice.created': 'created',
  'invoice.created_from_quote': 'created from quote',
  'invoice.finalised': 'finalised',
  'invoice.adopted': 'locked (adopted retroactively)',
  'invoice.migrated': 'finalised during update',
  'invoice.sent': 'sent',
  'invoice.send_failed': 'sending failed',
  'invoice.amended': 'changed',
  'invoice.cancelled': 'cancelled',
  'credit_note.created': 'credit note created',
  'payment.recorded': 'partial payment',
  'payment.completed': 'paid',
  'payment.reverted': 'payment reversed',
  'payment.mismatch': 'payment mismatch',
  'einvoice.generated': 'XRechnung created and archived',
  'einvoice.attach_skipped': 'XRechnung not attached',
  'draft.deleted': 'draft deleted',
  'draft.discarded': 'draft discarded',
  'quote.converted': 'converted to invoice',
  'quote.accepted': 'accepted',
  'quote.discarded': 'discarded',
};

// --- list helpers ------------------------------------------------------------------------------------------------------------------------------------------

export const numberLabel = (i: any) => (i.number ? i.number : 'Draft');

export function StateBadge({ i }: { i: any }) {
  // Shown in the invoice list and editor: translated with them (invoices catalog; STATE_LABEL's texts are its message ids).
  const t = useT('invoices');
  // a credit note is not "open" – it is final (its effect is the counter-booking)
  const [text, tone] = i.kind === 'credit_note' && i.state === 'open' ? (['Finalised', 'blue'] as const) : (STATE_LABEL[i.state] ?? [i.state, 'gray']);
  return <Badge tone={tone}>{t(text)}</Badge>;
}
