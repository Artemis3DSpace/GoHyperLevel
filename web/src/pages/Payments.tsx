import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { ShareButton } from '../ios/ShareButton';
import { api, d, money, moneyList, name } from '../api';
import { sumByCurrency } from '../format';
import { act, Badge, Check, CodeBox, confirmAsk, Empty, Field, Input, Link, Modal, navigate, PageHead, pressable, Select, Spinner, Tabs, Textarea, useLoad } from '../ui';
import { MoreFields } from '../areas/fields';
import { ProductBuyLink, StripeInvoiceBox, StripePaidBadge, StripeStatusBadge, useProductLinks, useStripePayments } from './Stripe';
import { fmtNumber, useT } from '../i18n';
import { AuditBox, CreditNoteModal, DocsBox, FinaliseModal, LegalFields, LockBar, PaymentModal, PaymentsBox, StateBadge, StornoModal, TYPE_LABEL, docTitleText, fromCents, numberLabel, toCents, useInvoiceSettings } from './InvoiceLegal';

/** The persisted status of a row that only carries it (children of a subscription template). */
const STATUS: Record<string, [string, any]> = { draft: ['Draft', 'gray'], sent: ['Open', 'yellow'], paid: ['Paid', 'green'], void: ['Cancelled', 'red'], accepted: ['Accepted', 'green'] };
/** The server's document titles (Rechnung, Gutschrift …) are German message ids of the invoices catalog too. */

const isOpen = (i: any) => i.state === 'open' || i.state === 'partially_paid';
/** 19 → "19", 7.5 → "7,5" (German) / "7.5" (English). */
const fmtRate = (n: number) => fmtNumber(Number(n) || 0, { maximumFractionDigits: 2 });

export function Invoices() {
  const t = useT('invoices');
  const [kind, setKind] = useState('invoice');
  const list = useLoad(() => (kind === 'subscriptions' ? Promise.resolve([]) : api.get<any[]>(`/api/invoices?kind=${kind}`)), [kind]);
  // Where each invoice lives in the books (Norman, Lexware …), filled in via MCP.
  const links = useLoad(() => api.get<any[]>('/api/invoice-links').catch(() => []), []);
  const linkOf = Object.fromEntries((links.data ?? []).map((l) => [l.invoice_id, l]));
  const stripePaid = useStripePayments();
  const rows = list.data ?? [];
  // per currency – 100 € and 100 $ are not 200 € (no exchange rates); a paid final invoice counts without its deducted partial invoices
  const openSum = moneyList(sumByCurrency(rows.filter(isOpen), (i) => i.open_cents));
  const paidSum = moneyList(sumByCurrency(rows.filter((i) => i.state === 'paid'), (i) => i.total_cents - (i.deducted_cents ?? 0)));
  return (
    <>
      <PageHead title={t('Invoices & quotes')} sub={kind === 'invoice' ? t('Open: {open} · Paid: {paid}', { open: openSum, paid: paidSum }) : undefined}>
        <StripeStatusBadge />
        {(kind === 'invoice' || kind === 'estimate') && (
          <button
            className="btn"
            data-tour="invoices-new"
            onClick={async () => {
              const r = await act(() => api.post<any>('/api/invoices', { kind: kind === 'estimate' ? 'estimate' : 'invoice', items: [{ name: t('Service'), qty: 1, price_cents: 0 }] }));
              if (r) navigate(`invoices/${r.id}`);
            }}
          >
            + {kind === 'estimate' ? t('Quote') : t('Invoice')}
          </button>
        )}
      </PageHead>
      <Tabs tabs={[['invoice', t('Invoices')], ['credit_note', t('Credit notes')], ['estimate', t('Quotes')], ['subscriptions', t('Subscriptions')]]} value={kind} onChange={setKind} />
      {kind === 'subscriptions' ? (
        <Subscriptions />
      ) : list.loading && !list.data ? (
        <Spinner />
      ) : rows.length ? (
        <div className="table-wrap" data-tour="invoices-list">
          <table className="t">
            <thead>
              <tr>
                <th>{t('No.')}</th>
                <th>{t('Customer')}</th>
                <th>{t('Amount')}</th>
                <th>{t('Status')}</th>
                <th>{t('Date')}</th>
                <th>{t('Due')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id} className="click" {...pressable(() => navigate(`invoices/${i.id}`))}>
                  <td>
                    <strong>{numberLabel(i)}</strong>
                    <div className="muted small">
                      {docTitleText(i.doc_title) !== 'Invoice' && docTitleText(i.doc_title) !== 'Offer' && docTitleText(i.doc_title) !== 'Quote' ? `${t(docTitleText(i.doc_title))}${i.title ? ' · ' : ''}` : ''}
                      {i.title}
                    </div>
                    {linkOf[i.id] && (
                      <div className="small" title={t('synced {date}', { date: d(linkOf[i.id].synced_at) })}>
                        <Badge tone="blue">
                          {linkOf[i.id].provider === 'norman' ? 'Norman' : linkOf[i.id].provider === 'lexware' ? 'Lexware' : linkOf[i.id].provider === 'sevdesk' ? 'sevDesk' : t('Accounting')} {linkOf[i.id].number}
                        </Badge>
                      </div>
                    )}
                  </td>
                  <td>{i.contact_id ? name(i) : '–'}</td>
                  <td>
                    {money(i.total_cents, i.currency)}
                    {i.state === 'partially_paid' && <div className="muted small">{t('{amount} open', { amount: money(i.open_cents, i.currency) })}</div>}
                  </td>
                  <td>
                    <StateBadge i={i} />
                    {/* calendar days in the sub-account's zone (server): the due day itself is not overdue yet */}
                    {i.days_overdue > 0 && <Badge tone="red">{t('Overdue')}</Badge>}
                    {i.recurring?.active && <Badge tone="purple">{t('Subscription')}</Badge>}
                    <StripePaidBadge p={stripePaid[i.id]} />
                  </td>
                  <td className="muted">{d(i.issued_at)}</td>
                  <td className="muted">{i.kind === 'invoice' ? d(i.due_at) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>
          {kind === 'credit_note'
            ? t('No credit notes yet. A credit note or cancellation invoice is created from a finalised invoice (buttons “Credit note” and “Cancel invoice”).')
            : kind === 'invoice'
              ? t('No invoices yet.')
              : t('No quotes yet.')}
        </Empty>
      )}
    </>
  );
}

/** `qty × price` in cents like the server (services/invoice-model.ts lineNet): integer maths, half away from zero – 1,15 × 29,90 is 34,39, not 34,38. */
const lineCents = (x: { qty: unknown; price_cents: unknown }): number => {
  const prod = Math.round(Number(x.qty) * 10000) * Math.round(Number(x.price_cents) || 0);
  return Math.sign(prod) * Math.floor((Math.abs(prod) + 5000) / 10000);
};
/** `net × rate %` in cents like the server's taxOf. */
const taxCents = (net: number, rate: number) => Math.sign(net) * Math.floor((Math.abs(net) * Math.round(rate * 100) + 5000) / 10000);

/** Net, VAT per rate and total for the screen. Rounded once per VAT rate (EN 16931); the server's numbers win after saving. */
function calc(items: any[], mode: string, how: string) {
  const net = lineCents;
  const groups = new Map<number, number>();
  for (const x of items) groups.set(mode === 'standard' ? Number(x.tax_rate) || 0 : 0, (groups.get(mode === 'standard' ? Number(x.tax_rate) || 0 : 0) ?? 0) + net(x));
  const sub = items.reduce((a, x) => a + net(x), 0);
  const tax =
    how === 'line' && mode === 'standard'
      ? items.reduce((a, x) => a + taxCents(net(x), Number(x.tax_rate) || 0), 0)
      : [...groups].reduce((a, [rate, n]) => a + taxCents(n, rate), 0);
  return { sub, tax, total: sub + tax, groups: [...groups].map(([rate, n]) => ({ rate, net: n, tax: taxCents(n, rate) })) };
}

/** One editor per document: moving on to another one (a credit note, a Storno, a converted quote) starts with fresh state, dialogs closed. */
export function InvoiceEditor({ id }: { id: string }) {
  return <InvoiceEditorFor key={id} id={id} />;
}

function InvoiceEditorFor({ id }: { id: string }) {
  const t = useT('invoices');
  const inv = useLoad(() => api.get<any>(`/api/invoices/${id}`), [id]);
  const cfg = useInvoiceSettings();
  const products = useLoad(() => api.get<any[]>('/api/products'), []);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [contact, setContact] = useState<any>();
  const [modal, setModal] = useState<'finalise' | 'send' | 'storno' | 'credit' | 'pay' | 'convert' | null>(null);
  const i = inv.data;
  useEffect(() => {
    if (i?.contact_id) api.get(`/api/contacts/${i.contact_id}`).then(setContact).catch(() => {});
  }, [i?.contact_id]);
  useEffect(() => {
    if (q.length < 2) return setFound([]);
    const timer = setTimeout(() => api.get(`/api/contacts?q=${encodeURIComponent(q)}&limit=6`).then((r) => setFound(r.contacts)), 200);
    return () => clearTimeout(timer);
  }, [q]);
  if (!i) return <Spinner />;

  const isQuote = i.kind === 'estimate';
  const isCredit = i.kind === 'credit_note';
  const sign = isCredit ? -1 : 1;
  // Content is frozen once the invoice is final (and when a quote was accepted or turned into an invoice, or a draft was discarded);
  // note, due date and payment link stay editable until the invoice is paid or cancelled.
  const frozen = !!i.locked || i.status === 'void' || (isQuote && (i.status === 'accepted' || (i.converted ?? []).length > 0));
  const metaLocked = i.status === 'paid' || i.status === 'void';
  const set = (patch: any) => inv.setData({ ...i, ...patch });
  const setItem = (n: number, patch: any) => set({ items: i.items.map((x: any, j: number) => (j === n ? { ...x, ...patch } : x)) });
  const mode = i.tax_mode ?? 'standard';
  const tot = calc(i.items, mode, i.calc ?? 'group');
  const draft = i.status === 'draft';
  const open = isOpen(i);
  const canMail = !!i.contact_id;

  const save = async () => {
    const meta = { notes: i.notes, due_at: i.due_at, payment_link: i.payment_link ?? '' };
    const body = frozen
      ? meta
      : {
          items: i.items,
          title: i.title,
          contact_id: i.contact_id,
          ...meta,
          ...(i.kind === 'invoice' ? { inv_type: i.inv_type, deduct_ids: i.deduct_ids, skonto_percent: i.skonto_percent ?? null, skonto_days: i.skonto_days ?? null } : {}),
          supply_from: i.supply_from || '',
          supply_to: i.supply_to || '',
          tax_mode: mode,
          tax_note: i.tax_note ?? '',
          buyer_vat_id: i.buyer_vat_id ?? '',
          leitweg_id: i.leitweg_id ?? '',
          buyer_ref: i.buyer_ref ?? '',
        };
    if (metaLocked) return i;
    const r = await act(() => api.patch<any>(`/api/invoices/${id}`, isCredit && !frozen ? { ...body, due_at: undefined } : body), t('Saved'));
    if (r) await inv.reload();
    return r;
  };
  const done = async () => {
    setModal(null);
    await inv.reload();
  };
  const sendDirect = async () => (await save()) && act(() => api.post(`/api/invoices/${id}/send`), t('Sent by email')).then(() => inv.reload());
  const setStatus = (status: string, ok: string) => act(() => api.patch(`/api/invoices/${id}`, { status }), ok).then((r) => r && inv.reload());

  return (
    <>
      <PageHead title={`${t(docTitleText(i.doc_title))} ${i.number}`.trim()} sub={<StateBadge i={i} />}>
        <Link to="invoices" className="btn secondary">
          ← {t('Overview')}
        </Link>
        {!metaLocked && (
          <button className="btn secondary" onClick={save}>
            {t('Save')}
          </button>
        )}
        {!draft && (
          <a className="btn secondary" href={i.url} target="_blank" rel="noreferrer">
            {t('View')} ↗
          </a>
        )}
        {!draft && i.url && <ShareButton url={i.url} title={`${isQuote ? t('Quote') : t('Invoice')} ${i.number}`} />}
        {draft && !isQuote && (
          <button className="btn secondary" data-tour="invoice-finalise" onClick={async () => (await save()) && setModal('finalise')}>
            <Icon name="lock" /> {t('Finalise')}
          </button>
        )}
        {draft && canMail && (
          <button className="btn" data-tour="invoice-send" onClick={async () => (isQuote ? sendDirect() : (await save()) && setModal('send'))}>
            <Icon name="send" /> {t('Send')}
          </button>
        )}
        {!isQuote && open && !isCredit && (
          <button className="btn" data-tour="invoice-pay" onClick={() => setModal('pay')}>
            ✓ {t('Record payment')}
          </button>
        )}
        {!draft && canMail && i.status !== 'void' && !isQuote && (
          <button className="btn secondary" onClick={sendDirect}>
            {t('Send again')}
          </button>
        )}
        {isQuote && i.status === 'sent' && (
          <button className="btn secondary" onClick={() => setStatus('accepted', t('Marked as accepted'))}>
            {t('Answered')}
          </button>
        )}
        {isQuote && (i.status === 'sent' || i.status === 'accepted') && (
          <button className="btn" onClick={() => setModal('convert')}>
            {t('Convert to invoice')}
          </button>
        )}
        {i.kind === 'invoice' && i.locked && i.status !== 'void' && (
          <>
            <button className="btn secondary" data-tour="invoice-credit" onClick={() => setModal('credit')}>
              {t('Credit note')}
            </button>
            <button className="btn ghost" data-tour="invoice-storno" onClick={() => setModal('storno')}>
              {t('Cancel invoice')}
            </button>
          </>
        )}
        {draft && (
          <button className="btn danger" onClick={async () => confirmAsk(isQuote ? t('Delete the quote?') : t('Delete the draft?')) && (await act(() => api.del(`/api/invoices/${id}`))) && navigate('invoices')}>
            {t('Delete')}
          </button>
        )}
        {isQuote && i.status === 'sent' && (
          <button className="btn ghost" onClick={() => confirmAsk(t('Discard the quote?')) && setStatus('void', t('Quote discarded'))}>
            {t('Discard')}
          </button>
        )}
      </PageHead>

      <LockBar inv={i} />
      {draft && i.ref && (
        <div className="card notice-card">
          {t('{title} for', { title: t(docTitleText(i.doc_title)) })} <Link to={`invoices/${i.ref.id}`}>{i.ref.number}</Link> – {t('Amounts are booked as a deduction (negative).')}
        </div>
      )}

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: '2 1 520px', minWidth: 0 }}>
          <div className="card">
            <Field label={t('Customer')} tour="invoice-customer">
              {contact && i.contact_id ? (
                <div>
                  <Link to={`contacts/${contact.id}`}>{contact.name}</Link> <span className="muted">{contact.email}</span>{' '}
                  {!frozen && (
                    <a href="#" onClick={(e) => (e.preventDefault(), set({ contact_id: null }), setContact(undefined))}>
                      {t('change')}
                    </a>
                  )}
                </div>
              ) : (
                <>
                  <Input value={q} onChange={setQ} placeholder={t('Search contacts…')} aria-label={t('Search contacts…')} disabled={frozen} />
                  {found.map((c) => (
                    <a key={c.id} href="#" style={{ display: 'block' }} onClick={(e) => (e.preventDefault(), set({ contact_id: c.id }), setQ(''))}>
                      {name(c)} <span className="muted">{c.email}</span>
                    </a>
                  ))}
                </>
              )}
            </Field>
            <Field label={t('Subject / title')} tour="invoice-title">
              <Input value={i.title} onChange={(v) => set({ title: v })} disabled={frozen} placeholder={t('e.g. website relaunch')} />
            </Field>
            <div className="table-wrap">
              <table className="t" data-tour="invoice-items">
                <thead>
                  <tr>
                    <th>{t('Item')}</th>
                    <th style={{ width: 80 }}>{t('Quantity')}</th>
                    <th style={{ width: 96 }}>{t('Unit')}</th>
                    <th style={{ width: 110 }}>{t('Price (€)')}</th>
                    {mode === 'standard' && <th style={{ width: 84 }}>{t('VAT %')}</th>}
                    <th style={{ width: 110, textAlign: 'right' }}>{t('Total')}</th>
                    <th style={{ width: 30 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {i.items.map((x: any, n: number) => (
                    <tr key={n}>
                      <td>
                        <Input value={x.name} onChange={(v) => setItem(n, { name: v })} disabled={frozen} aria-label={t('Item')} />
                        <Input value={x.description} onChange={(v) => setItem(n, { description: v })} disabled={frozen} placeholder={t('Description')} aria-label={t('Description')} style={{ marginTop: 4, fontSize: 12 }} />
                      </td>
                      <td>
                        <Input type="number" value={Math.abs(x.qty)} onChange={(v) => setItem(n, { qty: sign * Math.abs(Number(v)) })} disabled={frozen} aria-label={t('Quantity')} />
                      </td>
                      <td>
                        <Select value={x.unit ?? 'C62'} onChange={(v) => setItem(n, { unit: v })} aria={t('Unit')} options={(cfg.data?.units ?? [{ code: 'C62', label: 'pcs' }]).map((u: any) => [u.code, t(u.label)] as [string, string])} />
                      </td>
                      <td>
                        <PriceInput cents={x.price_cents} onChange={(c) => setItem(n, { price_cents: c })} disabled={frozen} />
                      </td>
                      {mode === 'standard' && (
                        <td>
                          <Input type="number" value={x.tax_rate} onChange={(v) => setItem(n, { tax_rate: Number(v) })} disabled={frozen} aria-label={t('VAT %')} />
                        </td>
                      )}
                      <td style={{ textAlign: 'right' }}>{money(lineCents(x), i.currency)}</td>
                      <td>
                        {!frozen && i.items.length > 1 && (
                          <button className="icon-btn" onClick={() => set({ items: i.items.filter((_: any, j: number) => j !== n) })} aria-label={t('Remove item')}>
                            ✕
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!frozen && (
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn small secondary" onClick={() => set({ items: [...i.items, { name: '', qty: sign, price_cents: 0, tax_rate: mode === 'standard' ? (i.items[0]?.tax_rate ?? 19) : 0 }] })}>
                  + {t('Item')}
                </button>
                {(products.data ?? []).length > 0 && (
                  <div style={{ width: 240 }}>
                    <Select
                      value=""
                      placeholder={`+ ${t('Insert product…')}`}
                      options={products.data!.map((p) => [p.id, `${p.name} (${money(p.price_cents)})`])}
                      onChange={(v) => {
                        const p = products.data!.find((x) => x.id === v);
                        if (p) set({ items: [...i.items, { name: p.name, description: p.description, qty: sign, price_cents: p.price_cents, tax_rate: mode === 'standard' ? (p.tax_rate ?? i.items[0]?.tax_rate ?? 19) : 0 }], payment_link: i.payment_link || p.payment_link });
                      }}
                    />
                  </div>
                )}
              </div>
            )}
            <table className="totals" style={{ marginLeft: 'auto', marginTop: 12, minWidth: 260 }}>
              <tbody>
                <tr>
                  <td>{mode === 'standard' ? t('Net') : t('Total')}</td>
                  <td style={{ textAlign: 'right' }}>{money(tot.sub, i.currency)}</td>
                </tr>
                {mode === 'standard' &&
                  tot.groups
                    .filter((g) => g.rate > 0 || g.tax !== 0)
                    .map((g) => (
                      <tr key={g.rate}>
                        <td>{t('VAT {rate} %', { rate: fmtRate(g.rate) })}</td>
                        <td style={{ textAlign: 'right' }}>{money(g.tax, i.currency)}</td>
                      </tr>
                    ))}
                <tr>
                  <td>
                    <strong>{t('Total')}</strong>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <strong>{money(tot.total, i.currency)}</strong>
                  </td>
                </tr>
                {i.deducted_cents > 0 && (
                  <tr>
                    <td>{t('less partial payments')}</td>
                    <td style={{ textAlign: 'right' }}>{money(-i.deducted_cents, i.currency)}</td>
                  </tr>
                )}
                {i.deducted_cents > 0 && (
                  <tr>
                    <td>
                      <strong>{t('Still to pay')}</strong>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <strong>{money(tot.total - i.deducted_cents, i.currency)}</strong>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {!isQuote && cfg.data && <LegalFields inv={i} set={set} frozen={frozen} settings={cfg.data} />}
          {(i.credit_notes ?? []).length > 0 && (
            <div className="card" style={{ marginTop: 12 }}>
              <h3 style={{ marginBottom: 8 }}>{t('Credit notes and cancellations')}</h3>
              <table className="t">
                <tbody>
                  {i.credit_notes.map((c: any) => (
                    <tr key={c.id} className="click" {...pressable(() => navigate(`invoices/${c.id}`))}>
                      <td>
                        <strong>{c.number || t('Draft')}</strong> <span className="muted small">{c.credit_type === 'storno' ? t('Cancellation invoice') : t('Credit note')}</span>
                      </td>
                      <td>{d(c.issued_at)}</td>
                      <td style={{ textAlign: 'right' }}>{money(c.total_cents, c.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {(i.converted ?? []).length > 0 && (
            <div className="card" style={{ marginTop: 12 }}>
              <h3 style={{ marginBottom: 8 }}>{t('From this quote')}</h3>
              <table className="t">
                <tbody>
                  {i.converted.map((c: any) => (
                    <tr key={c.id} className="click" {...pressable(() => navigate(`invoices/${c.id}`))}>
                      <td>
                        <strong>{c.number || t('Draft')}</strong> <span className="muted small">{t(TYPE_LABEL[c.inv_type] ?? 'Invoice')}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>{money(c.total_cents, c.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <div className="card" data-tour="invoice-side">
            {!isQuote && !isCredit && (
              <Field label={t('Due on')} hint={i.skonto ? t('Early payment discount: {percent} % if paid within {days} days', { percent: fmtRate(i.skonto.percent), days: i.skonto.days }) : undefined}>
                <Input type="date" value={i.due_at?.slice(0, 10)} onChange={(v) => set({ due_at: v ? new Date(v).toISOString() : null })} disabled={metaLocked} />
              </Field>
            )}
            <Field label={t('Notes on the document')}>
              <Textarea value={i.notes} onChange={(v) => set({ notes: v })} disabled={metaLocked} />
            </Field>
            {!isCredit && (
              <Field label={t('Online payment link (optional)')} hint={t('e.g. a Stripe Payment Link or PayPal.me – otherwise bank transfer (IBAN in settings)')}>
                <Input value={i.payment_link} onChange={(v) => set({ payment_link: v })} disabled={metaLocked} />
              </Field>
            )}
            {!draft && (
              <Field label={t('Customer link')}>
                <CodeBox text={i.url} />
              </Field>
            )}
            {i.paid_at && i.status === 'paid' && !isCredit && <p>{t('Paid on {date}', { date: d(i.paid_at) })}</p>}
            <StripeInvoiceBox inv={i} />
            {i.kind === 'invoice' && !i.parent_id && i.status !== 'void' && <RecurringBox inv={i} onSaved={() => inv.reload()} />}
            {i.parent_id && (
              <p className="muted small">
                {t('Created automatically from the subscription')} <Link to={`invoices/${i.parent_id}`}>{t('open')}</Link>
              </p>
            )}
          </div>
          <PaymentsBox inv={i} onChanged={() => inv.reload()} />
          <DocsBox inv={i} />
          <AuditBox inv={i} />
        </div>
      </div>

      {modal === 'finalise' && <FinaliseModal inv={i} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'send' && <FinaliseModal send email={contact?.email} inv={i} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'storno' && (
        <StornoModal
          inv={i}
          onClose={() => setModal(null)}
          onDone={(r) => {
            setModal(null);
            navigate(`invoices/${r.storno.id}`);
          }}
        />
      )}
      {modal === 'credit' && <CreditNoteModal inv={i} onClose={() => setModal(null)} />}
      {modal === 'pay' && <PaymentModal inv={i} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'convert' && <ConvertModal inv={i} onClose={() => setModal(null)} />}
    </>
  );
}

function ConvertModal({ inv, onClose }: { inv: any; onClose: () => void }) {
  const t = useT('invoices');
  const [type, setType] = useState('standard');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const r = await act(() => api.post<any>(`/api/invoices/${inv.id}/convert`, { inv_type: type }), t('Invoice created as a draft'));
    setBusy(false);
    if (r) navigate(`invoices/${r.id}`);
  };
  return (
    <Modal
      title={t('Convert quote {number} to an invoice', { number: inv.number })}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            {t('Cancel')}
          </button>
          <button className="btn" disabled={busy} onClick={go}>
            {t('Create invoice')}
          </button>
        </>
      }
    >
      <p style={{ marginTop: 0 }}>{t('Items, customer and tax treatment are taken from the quote; the invoice refers to the quote. You can still edit it before you finalise it. A quote can be converted several times (e.g. partial and final invoice).')}</p>
      <Field label={t('Type of invoice')}>
        <Select value={type} onChange={setType} options={[['standard', t('Invoice')], ['partial', t('Partial invoice')], ['final', t('Final invoice (deducts partial invoices)')]]} />
      </Field>
    </Modal>
  );
}

/** [interval, German label] – labels are message ids of the invoices catalog. */
const INTERVALS: [string, string][] = [
  ['week', 'weekly'],
  ['month', 'monthly'],
  ['quarter', 'quarterly'],
  ['year', 'yearly'],
];

function RecurringBox({ inv, onSaved }: { inv: any; onSaved: (r: any) => void }) {
  const t = useT('invoices');
  const r = inv.recurring;
  const intervalLabel = (k: string) => {
    const l = INTERVALS.find((x) => x[0] === k)?.[1];
    return l ? t(l) : k;
  };
  const [f, setF] = useState<any>(r ?? { interval: 'month', next_at: '', auto_send: true, end_at: '' });
  const save = async (next: any) => {
    const res = await act(() => api.patch(`/api/invoices/${inv.id}`, { recurring: next }), next ? t('Subscription saved') : t('Subscription ended'));
    if (res) onSaved(res);
  };
  return (
    <div className="card" style={{ background: 'var(--bg)', marginTop: 12 }} data-tour="invoice-recurring">
      <h3 style={{ marginBottom: 8 }}><Icon name="repeat" /> {t('Recurring (subscription)')}</h3>
      <p className="muted small" style={{ marginTop: 0 }}>{t('This invoice becomes a template: on each date a new invoice with its own number is created automatically.')}</p>
      <div className="grid2">
        <Field label={t('Interval')}>
          <Select value={f.interval} onChange={(v) => setF({ ...f, interval: v })} options={INTERVALS.map(([k, l]) => [k, t(l)] as [string, string])} />
        </Field>
        <Field label={t('Next invoice on')}>
          <Input type="date" value={f.next_at?.slice(0, 10)} onChange={(v) => setF({ ...f, next_at: v ? new Date(v + 'T08:00:00').toISOString() : '' })} />
        </Field>
        <Field label={t('Ends on (optional)')}>
          <Input type="date" value={f.end_at?.slice(0, 10)} onChange={(v) => setF({ ...f, end_at: v ? new Date(v + 'T23:59:00').toISOString() : '' })} />
        </Field>
      </div>
      <Check checked={f.auto_send !== false} onChange={(v) => setF({ ...f, auto_send: v })} label={t('Send to the customer by email automatically')} />
      <div className="actions" style={{ marginTop: 8 }}>
        <button className="btn small" disabled={!f.next_at} onClick={() => save({ ...f, active: true })}>
          {r ? t('Save subscription') : t('Start subscription')}
        </button>
        {r && (
          <button className="btn small ghost" onClick={() => confirmAsk(t('End the subscription? Existing invoices stay.')) && save(null)}>
            {t('End')}
          </button>
        )}
      </div>
      {r && <p className="small">{r.active ? t('Next invoice: {date} ({interval})', { date: d(r.next_at), interval: intervalLabel(r.interval) }) : t('Subscription ended.')}</p>}
      {inv.children?.length > 0 && (
        <table className="t" style={{ marginTop: 8 }}>
          <tbody>
            {inv.children.map((c: any) => (
              <tr key={c.id}>
                <td>
                  <Link to={`invoices/${c.id}`}>{c.number}</Link>
                </td>
                <td>{d(c.issued_at)}</td>
                <td>{money(c.total_cents, c.currency)}</td>
                <td>
                  <Badge tone={STATUS[c.status]?.[1]}>{STATUS[c.status] ? t(STATUS[c.status][0]) : c.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Subscriptions() {
  const t = useT('invoices');
  const list = useLoad(() => api.get<any[]>('/api/subscriptions'), []);
  const factor: Record<string, number> = { week: 52 / 12, month: 1, quarter: 1 / 3, year: 1 / 12 };
  const mrr = sumByCurrency((list.data ?? []).filter((s) => s.recurring.active), (s) => s.total_cents * (factor[s.recurring.interval] ?? 1));
  return list.data?.length ? (
    <>
      <p>
        {t('Recurring revenue:')} <strong>{t('{amount} / month', { amount: moneyList(mrr) })}</strong>
      </p>
      <div className="table-wrap">
        <table className="t">
          <thead>
            <tr>
              <th>{t('Customer')}</th>
              <th>{t('Service')}</th>
              <th>{t('Amount')}</th>
              <th>{t('Interval')}</th>
              <th>{t('Next')}</th>
              <th>{t('Created')}</th>
            </tr>
          </thead>
          <tbody>
            {list.data.map((s) => (
              <tr key={s.id} className="click" {...pressable(() => navigate(`invoices/${s.id}`))}>
                <td>{s.company || name(s)}</td>
                <td>{s.title || s.number}</td>
                <td>{money(s.total_cents, s.currency)}</td>
                <td>{(() => {
                  const l = INTERVALS.find((x) => x[0] === s.recurring.interval)?.[1];
                  return l ? t(l) : s.recurring.interval;
                })()}</td>
                <td>{s.recurring.active ? d(s.recurring.next_at) : <Badge>{t('ended')}</Badge>}</td>
                <td>{s.issued}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  ) : (
    <Empty>{t('No subscriptions yet. Open an invoice and start “Recurring” there – e.g. for website maintenance or hosting for your clients.')}</Empty>
  );
}

function PriceInput({ cents, onChange, disabled }: { cents: number; onChange: (c: number) => void; disabled?: boolean }) {
  const t = useT('invoices');
  const [v, setV] = useState(fromCents(cents));
  useEffect(() => setV(fromCents(cents)), [cents]);
  return <input value={v} disabled={disabled} inputMode="decimal" aria-label={t('Price (€)')} onChange={(e) => setV(e.target.value)} onBlur={() => onChange(toCents(v))} />;
}

export function Products() {
  const t = useT('invoices');
  const list = useLoad(() => api.get<any[]>('/api/products'), []);
  const buyLinks = useProductLinks();
  const [edit, setEdit] = useState<any>(null);
  const save = async () => {
    const body = { ...edit, price_cents: toCents(edit.price) };
    const r = await act(() => (edit.id ? api.patch(`/api/products/${edit.id}`, body) : api.post('/api/products', body)), t('Saved'));
    if (r) {
      setEdit(null);
      list.reload();
    }
  };
  return (
    <>
      <PageHead title={t('Products')} sub={t('Services and prices for invoices and quotes')}>
        <button className="btn" data-tour="products-new" onClick={() => setEdit({ name: '', price: '', tax_rate: '' })}>
          + {t('Product')}
        </button>
      </PageHead>
      {(list.data ?? []).length ? (
        <div className="table-wrap" data-tour="products-list">
          <table className="t">
            <thead>
              <tr>
                <th>{t('Name')}</th>
                <th>{t('Price')}</th>
                <th>{t('VAT')}</th>
                <th>{t('Interval')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.data!.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <div className="muted small">{p.description}</div>
                  </td>
                  <td>{money(p.price_cents, p.currency)}</td>
                  <td>{p.tax_rate ?? t('Default')}</td>
                  <td>{p.recurring === 'month' ? t('monthly') : p.recurring === 'year' ? t('yearly') : t('one-off')}</td>
                  <td className="actions">
                    <ProductBuyLink product={p} links={buyLinks} />
                    <button className="btn small secondary" onClick={() => setEdit({ ...p, price: fromCents(p.price_cents), tax_rate: p.tax_rate ?? '' })}>
                      {t('Edit')}
                    </button>
                    <button className="btn small ghost" onClick={() => confirmAsk(t('Delete?')) && act(() => api.del(`/api/products/${p.id}`)).then(list.reload)}>
                      {t('Delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{t('No products yet.')}</Empty>
      )}
      {edit && (
        <Modal title={t('Product')} onClose={() => setEdit(null)} footer={<button className="btn" onClick={save}>{t('Save')}</button>}>
          <Field label={t('Name')}>
            <Input value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
          </Field>
          <Field label={t('Description')}>
            <Textarea value={edit.description} onChange={(v) => setEdit({ ...edit, description: v })} />
          </Field>
          <div className="grid2">
            <Field label={t('Net price (€)')} tour="product-price">
              <Input value={edit.price} onChange={(v) => setEdit({ ...edit, price: v })} inputMode="decimal" />
            </Field>
            <Field label={t('Interval')} tour="product-interval">
              <Select value={edit.recurring ?? ''} onChange={(v) => setEdit({ ...edit, recurring: v })} options={[['', t('one-off')], ['month', t('monthly')], ['year', t('yearly')]]} />
            </Field>
          </div>
          <MoreFields id="product-editor" values={[edit.tax_rate, edit.payment_link]}>
            <Field label={t('VAT % (empty = standard)')}>
              <Input value={edit.tax_rate} onChange={(v) => setEdit({ ...edit, tax_rate: v })} />
            </Field>
            <Field label={t('Payment link (Stripe/PayPal, optional)')}>
              <Input value={edit.payment_link} onChange={(v) => setEdit({ ...edit, payment_link: v })} />
            </Field>
          </MoreFields>
        </Modal>
      )}
    </>
  );
}
