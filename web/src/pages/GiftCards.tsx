import { useState } from 'react';
import { api, dt, money } from '../api';
import { useT, type TFn } from '../i18n';
import { Badge, Check, Empty, Field, Input, Modal, PageHead, Select, Spinner, Stat, Textarea, act, confirmAsk, useLoad } from '../ui';
import { Slot } from '../slots';
import { parseCents } from './Shop';
import './shop.css';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Gutscheine (docs/store.md#gift-cards): cards with a code and a balance ledger – issue by hand (and mail the code), look up a code,
 * redeem at the counter, correct a balance, switch a card off. Sold cards come from the online store. Redeemed in the store checkout,
 * on invoices and in booking payments.
 */

const TONE: Record<string, 'gray' | 'green' | 'red' | 'yellow'> = { active: 'green', used: 'gray', expired: 'yellow', disabled: 'red' };
const stateLabel = (t: TFn, s: string) => ({ active: t('Active'), used: t('Used up'), expired: t('Expired'), disabled: t('Blocked') })[s] ?? s;
const kindLabel = (t: TFn, k: string) => ({ issue: t('Issued'), redeem: t('Redeemed'), refund: t('Refunded'), adjust: t('Correction') })[k] ?? k;
const sourceLabel = (t: TFn, s: string) => ({ manual: t('by hand'), store: t('Online store') })[s] ?? s;

function NewCard({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const t = useT('store');
  const [f, setF] = useState({ amount: '50,00', recipient_name: '', recipient_email: '', message: '', expires_at: '', note: '', send: true });
  const set = (k: keyof typeof f) => (v: string | boolean) => setF({ ...f, [k]: v });
  const cents = parseCents(f.amount);
  const save = async () => {
    const r = await act(() => api.post('/api/gift-cards', { amount_cents: cents, recipient_name: f.recipient_name, recipient_email: f.recipient_email, message: f.message, expires_at: f.expires_at || null, note: f.note, send: f.send && !!f.recipient_email }), t('Gift card issued'));
    if (r) onSaved();
  };
  return (
    <Modal title={t('Issue gift card')} onClose={onClose} footer={<button className="btn" onClick={save} disabled={!cents || cents < 100}>{t('Issue')}</button>}>
      <div className="row">
        <Field label={t('Amount (€)')}>
          <Input value={f.amount} onChange={set('amount')} inputMode="decimal" autoFocus />
        </Field>
        <Field label={t('Valid until (optional)')}>
          <Input type="date" value={f.expires_at} onChange={set('expires_at')} />
        </Field>
      </div>
      <div className="row">
        <Field label={t('For (name)')}>
          <Input value={f.recipient_name} onChange={set('recipient_name')} />
        </Field>
        <Field label={t('Recipient’s e-mail')}>
          <Input type="email" value={f.recipient_email} onChange={set('recipient_email')} />
        </Field>
      </div>
      <Field label={t('Message (in the e-mail)')}>
        <Textarea value={f.message} onChange={set('message')} rows={2} />
      </Field>
      <Field label={t('Internal note')}>
        <Input value={f.note} onChange={set('note')} />
      </Field>
      <Check checked={f.send && !!f.recipient_email} onChange={set('send')} label={t('Send the code by e-mail')} />
      <p className="muted small">{t('Gift cards count as multi-purpose vouchers: VAT arises only when they are redeemed (§ 3 (15) UStG).')}</p>
    </Modal>
  );
}

function CardModal({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const t = useT('store');
  const c = useLoad(() => api.get<any>(`/api/gift-cards/${id}`), [id]);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [sign, setSign] = useState('-');
  const d = c.data;
  const done = () => (c.reload(), onChanged());
  const adjust = async () => {
    const cents = parseCents(amount);
    if (!cents) return;
    if (await act(() => api.post(`/api/gift-cards/${id}/adjust`, { amount_cents: sign === '-' ? -cents : cents, note }), t('Balance corrected'))) {
      setAmount('');
      setNote('');
      done();
    }
  };
  return (
    <Modal title={d ? d.code : t('Gift card')} onClose={onClose} wide>
      {!d ? (
        <Spinner />
      ) : (
        <>
          <p>
            <Badge tone={TONE[d.state]}>{stateLabel(t, d.state)}</Badge> <strong>{money(d.balance_cents, d.currency)}</strong> <span className="muted">{t('of {amount}', { amount: money(d.initial_cents, d.currency) })}</span>
            {d.available_cents < d.balance_cents && <span className="muted small"> · {t('{amount} held by running payments', { amount: money(d.balance_cents - d.available_cents, d.currency) })}</span>}
          </p>
          <p className="muted small">
            {sourceLabel(t, d.source)} · {dt(d.created_at)}
            {d.expires_at ? ` · ${t('valid until {date}', { date: new Date(d.expires_at).toLocaleDateString() })}` : ` · ${t('no expiry')}`}
            {d.contact_name ? ` · ${d.contact_name}` : ''}
            {d.recipient_email ? ` · ${t('for {who}', { who: d.recipient_name || d.recipient_email })}` : ''}
          </p>
          <table className="t">
            <thead>
              <tr>
                <th>{t('Date')}</th>
                <th>{t('Entry')}</th>
                <th>{t('Reference')}</th>
                <th className="num">{t('Amount')}</th>
              </tr>
            </thead>
            <tbody>
              {d.ledger.map((l: any) => (
                <tr key={l.id}>
                  <td>{dt(l.created_at)}</td>
                  <td>{kindLabel(t, l.kind)}</td>
                  <td className="muted small">{l.note || l.ref_type}</td>
                  <td className="num">{money(l.amount_cents, d.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <section className="card">
            <h4>{t('Correct balance')}</h4>
            <div className="row">
              <Field label={t('Direction')}>
                <Select value={sign} onChange={setSign} options={[['-', t('deduct')], ['+', t('top up')]]} />
              </Field>
              <Field label={t('Amount (€)')}>
                <Input value={amount} onChange={setAmount} inputMode="decimal" />
              </Field>
              <Field label={t('Reason')}>
                <Input value={note} onChange={setNote} placeholder={t('e.g. redeemed in the shop')} />
              </Field>
            </div>
            <button className="btn secondary" onClick={adjust} disabled={!parseCents(amount) || !note.trim()}>
              {t('Book')}
            </button>
          </section>
          <div className="row shop-actions">
            <button className="btn secondary" onClick={() => act(() => api.post(`/api/gift-cards/${id}/send`, {}), t('E-mail sent'))}>
              {t('Send code again')}
            </button>
            {d.status === 'active' ? (
              <button className="btn danger" onClick={async () => confirmAsk(t('Block the gift card? It can no longer be redeemed.')) && (await act(() => api.patch(`/api/gift-cards/${id}`, { status: 'disabled' }), t('Blocked'))) && done()}>
                {t('Block')}
              </button>
            ) : (
              <button className="btn secondary" onClick={async () => (await act(() => api.patch(`/api/gift-cards/${id}`, { status: 'active' }), t('Unblocked'))) && done()}>
                {t('Unblock')}
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

export function GiftCards() {
  const t = useT('store');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState('');
  const [adding, setAdding] = useState(false);
  const qs = new URLSearchParams({ ...(status ? { status } : {}), ...(q.trim() ? { q: q.trim() } : {}) }).toString();
  const list = useLoad(() => api.get<any>(`/api/gift-cards${qs ? `?${qs}` : ''}`), [qs]);
  return (
    <div className="shop">
      <PageHead title={t('Gift cards')} sub={t('Gift cards with a code and a balance – redeemable in the online store, on invoices and in bookings.')}>
        <button className="btn" onClick={() => setAdding(true)}>
          {t('Issue gift card')}
        </button>
      </PageHead>
      {list.data && (
        <SortableGrid id="gift-cards.stats" className="shop-stats">
          <Stat label={t('Gift cards')} value={list.data.count} />
          <Stat label={t('Outstanding balance')} value={money(list.data.outstanding_cents)} sub={t('not redeemed yet – a liability on the balance sheet')} />
        </SortableGrid>
      )}
      <div className="row shop-filter">
        <Select value={status} onChange={setStatus} aria={t('Filters')} options={[['', t('All')], ['active', t('Active')], ['used', t('Used up')], ['disabled', t('Blocked')]]} />
        <div className="grow">
          <Input value={q} onChange={setQ} placeholder={t('Search: code, name, e-mail')} aria-label={t('Search gift cards')} />
        </div>
      </div>
      {!list.data ? (
        <Spinner />
      ) : !list.data.cards.length ? (
        <Empty>{t('No gift cards yet. Issue one by hand or sell gift cards in the online store (product type “Gift card”).')}</Empty>
      ) : (
        <div className="card shop-scroll">
          <table className="t">
            <thead>
              <tr>
                <th>{t('Code')}</th>
                <th>{t('Status')}</th>
                <th className="num">{t('Balance')}</th>
                <th className="num">{t('Value')}</th>
                <th>{t('For')}</th>
                <th>{t('Valid until')}</th>
                <th>{t('Source')}</th>
              </tr>
            </thead>
            <tbody>
              {list.data.cards.map((c: any) => (
                <tr key={c.id} className="click" tabIndex={0} onClick={() => setOpen(c.id)} onKeyDown={(e) => e.key === 'Enter' && setOpen(c.id)}>
                  <td className="strong shop-code">{c.code}</td>
                  <td>
                    <Badge tone={TONE[c.state]}>{stateLabel(t, c.state)}</Badge>
                  </td>
                  <td className="num">{money(c.balance_cents, c.currency)}</td>
                  <td className="num">{money(c.initial_cents, c.currency)}</td>
                  <td>{c.recipient_name || c.contact_name || c.recipient_email || '–'}</td>
                  <td>{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : '–'}</td>
                  <td className="small">{sourceLabel(t, c.source)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Slot name="giftcards.panel" />
      {adding && <NewCard onClose={() => setAdding(false)} onSaved={() => (setAdding(false), list.reload())} />}
      {open && <CardModal id={open} onClose={() => setOpen('')} onChanged={list.reload} />}
    </div>
  );
}
