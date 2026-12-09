import { useState } from 'react';
import { api } from '../api';
import { useT } from '../i18n';
import { Badge, Check, Copy, Field, Input, Select, act, confirmAsk, useLoad } from '../ui';
import { MoreFields } from '../areas/fields';
import './shop.css';

/**
 * PayPal and Mollie next to Stripe (docs/payment-providers.md) – the fill of the slot `settings.payments` under Einstellungen → Stripe:
 * credentials per sub-account (checked with the provider on save, stored sealed, never shown again), webhook address, Pay Later,
 * Mollie's methods.
 */

const KEEP = '••••••';

function PayPalCard({ p, onSaved }: { p: any; onSaved: () => void }) {
  const t = useT('store');
  const [f, setF] = useState({ client_id: p.ready ? KEEP : '', client_secret: p.ready ? KEEP : '', webhook_id: p.webhook_set ? KEEP : '', mode: p.options.mode ?? 'sandbox', pay_later: p.options.pay_later !== false });
  const set = (k: keyof typeof f) => (v: string | boolean) => setF({ ...f, [k]: v });
  const save = async () => (await act(() => api.put('/api/pay/providers/paypal', f), t('PayPal saved and checked'))) && onSaved();
  return (
    <section className="card pay-card" data-tour="pay-paypal">
      <h3>
        {p.label} {p.ready ? <Badge tone="green">{t('connected')}</Badge> : <Badge>{t('not set up')}</Badge>}
      </h3>
      <p className="muted small">{t('Orders API v2: PayPal balance, card and – for eligible buyers – “Pay Later” and instalments. Credentials from developer.paypal.com → Apps & Credentials.')}</p>
      <div className="row">
        <Field label={t('Client ID')}>
          <Input value={f.client_id} onChange={set('client_id')} spellCheck={false} autoComplete="off" />
        </Field>
        <Field label={t('Secret')}>
          <Input value={f.client_secret} onChange={set('client_secret')} type="password" autoComplete="new-password" />
        </Field>
      </div>
      <div className="row">
        <Field label={t('Environment')}>
          <Select value={f.mode} onChange={set('mode')} options={[['sandbox', t('Sandbox (test)')], ['live', t('Live')]]} />
        </Field>
      </div>
      <MoreFields id="pay-paypal" values={[p.ready && !p.webhook_set, p.options.pay_later === false]}>
        <Field label={t('Webhook ID')} hint={t('Create a webhook with this address, events: {events}', { events: p.events.join(', ') })}>
          <Input value={f.webhook_id} onChange={set('webhook_id')} spellCheck={false} />
        </Field>
        <Field label={t('Webhook address')}>
          <Copy text={p.webhook_url} />
        </Field>
        <Check checked={f.pay_later} onChange={set('pay_later')} label={t('Offer “Pay Later” with PayPal')} />
      </MoreFields>
      <div className="row shop-actions">
        <button className="btn" onClick={save}>
          {t('Save and check')}
        </button>
        {p.ready && (
          <button className="btn ghost" onClick={async () => confirmAsk(t('Disconnect PayPal? The credentials are deleted.')) && (await act(() => api.del('/api/pay/providers/paypal'), t('Disconnected'))) && onSaved()}>
            {t('Disconnect')}
          </button>
        )}
      </div>
    </section>
  );
}

function MollieCard({ p, methods, onSaved }: { p: any; methods: { id: string; label: string }[]; onSaved: () => void }) {
  const t = useT('store');
  const [key, setKey] = useState(p.ready ? KEEP : '');
  const [chosen, setChosen] = useState<string[]>(p.options.methods ?? []);
  const toggle = (id: string) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
  const save = async () => (await act(() => api.put('/api/pay/providers/mollie', { api_key: key, methods: chosen }), t('Mollie saved and checked'))) && onSaved();
  return (
    <section className="card pay-card" data-tour="pay-mollie">
      <h3>
        {p.label} {p.ready ? <Badge tone="green">{t('connected')}</Badge> : <Badge>{t('not set up')}</Badge>}
      </h3>
      <p className="muted small">{t('Payments API: iDEAL, SEPA bank transfer, cards, Klarna, Bancontact … – popular in the DACH region and the Netherlands. The API key (test_… or live_…) is in the Mollie dashboard under Developers.')}</p>
      <Field label={t('API key')}>
        <Input value={key} onChange={setKey} type="password" autoComplete="new-password" />
      </Field>
      <MoreFields id="pay-mollie" values={[p.options.methods]}>
      <Field label={t('Payment methods (none chosen = all that are active in the Mollie dashboard)')}>
        <div className="opt-toggle">
          {methods.map((m) => (
            <button type="button" key={m.id} className={chosen.includes(m.id) ? 'on' : ''} aria-pressed={chosen.includes(m.id)} onClick={() => toggle(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
      </Field>
      <p className="muted small">{t('Mollie reports payments to {url} – HyperLevel sends the address with every payment, there is nothing to enter.', { url: p.webhook_url })}</p>
      </MoreFields>
      <div className="row shop-actions">
        <button className="btn" onClick={save} disabled={!key}>
          {t('Save and check')}
        </button>
        {p.ready && (
          <button className="btn ghost" onClick={async () => confirmAsk(t('Disconnect Mollie? The API key is deleted.')) && (await act(() => api.del('/api/pay/providers/mollie'), t('Disconnected'))) && onSaved()}>
            {t('Disconnect')}
          </button>
        )}
      </div>
    </section>
  );
}

export function PayProviders() {
  const t = useT('store');
  const s = useLoad(() => api.get<any>('/api/pay/providers'), []);
  if (!s.data) return null;
  const by = (id: string) => s.data.providers.find((p: any) => p.id === id);
  return (
    <div className="pay-providers">
      <h2>{t('More payment providers')}</h2>
      <p className="muted">{t('Invoices, buy links, bookings and the online store offer every connected provider. Gift cards can be redeemed on the pay page.')}</p>
      <PayPalCard key={`pp-${by('paypal').ready}`} p={by('paypal')} onSaved={s.reload} />
      <MollieCard key={`mo-${by('mollie').ready}`} p={by('mollie')} methods={s.data.mollie_methods} onSaved={s.reload} />
    </div>
  );
}
