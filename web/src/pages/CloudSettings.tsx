import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { Check, Field, Input, Select, Spinner, Textarea, act, toast, useLoad } from '../ui';

/**
 * Agency → Cloud → Settings: everything the operator decides about the hosted service – prices and trial, fair use,
 * what happens after a failed payment, Stripe, signup protection, domain and mail, the provider's own details. One form,
 * one save button; the server checks every value and answers with German messages.
 */

type Metric = 'emails' | 'sms' | 'ai';
const PLANS: [string, string][] = [
  ['solo', 'Solo'],
  ['team', 'Team'],
  ['agency', 'Agency'],
];
const FAIR: [string, string, string][] = [
  ['emails', 'Emails per month', 'per sub-account'],
  ['sms', 'SMS per month included', '0 = at cost price only'],
  ['ai', 'AI calls per month included', 'with your key – own keys are unlimited'],
  ['storage_mb', 'Media storage in MB', 'per sub-account'],
];
const METRICS: [Metric, string][] = [
  ['emails', 'Email'],
  ['sms', 'SMS'],
  ['ai', 'KI-Aufruf'],
];
const WEBHOOK_EVENTS = ['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'customer.subscription.trial_will_end', 'invoice.finalized', 'invoice.paid', 'invoice.payment_failed'];
const OPERATOR: [string, string][] = [
  ['name', 'Company / Name'],
  ['representative', 'Vertretungsberechtigt'],
  ['street', 'Street and house number'],
  ['zip_city', 'Postcode and city'],
  ['country', 'Country'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['vat_id', 'USt-IdNr.'],
  ['register', 'Handelsregister'],
  ['hosting', 'Hosting-Anbieter and Serverstandort'],
];

const euro = (cents: number) => (cents / 100).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const toCents = (v: string) => Math.round(Number(String(v).replace(/\s/g, '').replace(',', '.')) * 100);

/** The form state: every value as the text the person typed, converted on save. */
function toForm(s: any) {
  return {
    signup_open: !!s.signup_open,
    trial_days: String(s.trial_days),
    card_required: !!s.card_required,
    yearly_discount_percent: String(s.yearly_discount_percent),
    price_note: s.price_note as string,
    prices: Object.fromEntries(PLANS.map(([k]) => [k, euro(s.prices[k])])) as Record<string, string>,
    fair_use: Object.fromEntries(PLANS.map(([k]) => [k, Object.fromEntries(FAIR.map(([m]) => [m, s.fair_use[k][m] === null ? '' : String(s.fair_use[k][m])]))])) as Record<string, Record<string, string>>,
    overage: { ...s.overage } as Record<string, string>,
    unit_cost: Object.fromEntries(METRICS.map(([m]) => [m, String(s.unit_cost[m]).replace('.', ',')])) as Record<string, string>,
    markup_percent: String(s.markup_percent),
    grace_days: String(s.grace_days),
    retention_days: String(s.retention_days),
    deletion_notice_days: String(s.deletion_notice_days),
    self_delete_days: String(s.self_delete_days),
    stripe_tax: !!s.stripe_tax,
    tax_id_collection: !!s.tax_id_collection,
    b2b_only: !!s.b2b_only,
    block_disposable: !!s.block_disposable,
    extra_blocked_domains: (s.extra_blocked_domains as string[]).join('\n'),
    signups_per_ip_hour: String(s.signups_per_ip_hour),
    cloud_domain: s.cloud_domain as string,
    mail_location_id: s.mail_location_id as string,
    default_snapshot_id: s.default_snapshot_id as string,
    status_url: s.status_url as string,
    docs_url: s.docs_url as string,
    support_email: s.support_email as string,
    agency_max_clients: String(s.agency_max_clients),
    operator: { ...s.operator } as Record<string, string>,
  };
}
type Form = ReturnType<typeof toForm>;

function body(f: Form) {
  return {
    ...f,
    prices: Object.fromEntries(PLANS.map(([k]) => [k, toCents(f.prices[k])])),
    unit_cost: Object.fromEntries(METRICS.map(([m]) => [m, f.unit_cost[m]])),
    fair_use: f.fair_use,
  };
}

export function CloudSettingsForm() {
  const s = useLoad(() => api.get<any>('/api/cloud/console/settings'), []);
  const [f, setF] = useState<Form | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (s.data && !dirty) setF(toForm(s.data));
  }, [s.data]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s.data || !f) return <Spinner />;
  const der = s.data.derived;
  const set = (patch: Partial<Form>) => {
    setF({ ...f, ...patch });
    setDirty(true);
  };
  const text = (k: keyof Form) => (v: string) => set({ [k]: v } as Partial<Form>);
  const flag = (k: keyof Form) => (v: boolean) => set({ [k]: v } as Partial<Form>);
  const save = async () => {
    setBusy(true);
    const r = await act(() => api.put<any>('/api/cloud/console/settings', body(f)), 'Saved');
    setBusy(false);
    if (r) {
      setDirty(false);
      setF(toForm(r));
      void s.reload();
    }
  };
  const preview = (k: string) => {
    const m = toCents(f.prices[k]);
    const disc = Number(f.yearly_discount_percent) || 0;
    if (!Number.isFinite(m) || m <= 0) return '–';
    const y = Math.round((m * 12 * (1 - disc / 100)) / 100);
    return `${euro(m)} € per month · ${y.toLocaleString('de-DE')} € per year (${euro(Math.round((y * 100) / 12))} € per month)`;
  };
  const copy = (t: string) => {
    void navigator.clipboard?.writeText(t).then(() => toast('Copied'), () => undefined);
  };

  return (
    <div className="cloud-settings" data-tour="cloud-settings">
      <div className="card" data-tour="cloud-prices">
        <h3 style={{ marginTop: 0 }}>Prices and trial period</h3>
        <p className="muted small">
          All features are included in every plan, with no per-user fee. Prices are in euros per month; if you change them, they only apply to new subscriptions – existing ones stay on their Stripe price until the customer switches plans.
        </p>
        <div className="grid3">
          {PLANS.map(([k, label]) => (
            <Field key={k} label={`Cloud ${label} (€ per month)`} hint={preview(k)}>
              <Input value={f.prices[k]} onChange={(v) => set({ prices: { ...f.prices, [k]: v } })} inputMode="decimal" />
            </Field>
          ))}
        </div>
        <div className="grid3">
          <Field label="Discount for annual payment (%)">
            <Input value={f.yearly_discount_percent} onChange={text('yearly_discount_percent')} inputMode="numeric" />
          </Field>
          <Field label="Trial period (days, 0 = none)">
            <Input value={f.trial_days} onChange={text('trial_days')} inputMode="numeric" />
          </Field>
          <Field label="Prices on the page">
            <Select
              value={f.price_note}
              onChange={text('price_note')}
              options={[
                ['net', 'excl. VAT'],
                ['gross', 'incl. VAT'],
                ['none', 'No note'],
              ]}
            />
          </Field>
        </div>
        <Check checked={f.card_required} onChange={flag('card_required')} label="Require payment details at sign-up (otherwise the trial starts without a card and the account becomes read-only afterwards)" />
        <Check checked={f.signup_open} onChange={flag('signup_open')} label="Allow new sign-ups" />
        <Field label="Client accounts on the Agency plan (0 = unlimited)" hint="Fair use: an agency’s client accounts are intended for its own clients, not for reselling the software.">
          <Input value={f.agency_max_clients} onChange={text('agency_max_clients')} inputMode="numeric" />
        </Field>
      </div>

      <div className="card" data-tour="cloud-fairuse">
        <h3 style={{ marginTop: 0 }}>Fair Use</h3>
        <p className="muted small">
          Limits to prevent misuse, no feature restrictions – clients can view their usage clearly within their Cloud account. Leaving a field blank means unlimited. There are no limits on contacts, users (except Solo) or features.
        </p>
        <div className="table-wrap">
          <table className="t cloud-fair">
            <thead>
              <tr>
                <th>Grenze</th>
                {PLANS.map(([k, label]) => (
                  <th key={k}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FAIR.map(([m, label, hint]) => (
                <tr key={m}>
                  <td>
                    {label}
                    <div className="muted small">{hint}</div>
                  </td>
                  {PLANS.map(([k, pl]) => (
                    <td key={k}>
                      <Input aria-label={`${label}, ${pl}`} value={f.fair_use[k][m]} onChange={(v) => set({ fair_use: { ...f.fair_use, [k]: { ...f.fair_use[k], [m]: v } } })} inputMode="numeric" placeholder="unlimited" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4>If the Grenze erremet is</h4>
        <div className="grid3">
          {METRICS.map(([m, label]) => (
            <div key={m}>
              <Field label={label}>
                <Select
                  value={f.overage[m]}
                  onChange={(v) => set({ overage: { ...f.overage, [m]: v } })}
                  options={[
                    ['block', 'Sperren and Note zeigen'],
                    ['bill', 'Pass on at cost price'],
                  ]}
                />
              </Field>
              <Field label={`Your cost per ${label} (pence)`}>
                <Input value={f.unit_cost[m]} onChange={(v) => set({ unit_cost: { ...f.unit_cost, [m]: v } })} inputMode="decimal" />
              </Field>
            </div>
          ))}
        </div>
        <Field label="Aufschlag pointing to the Nextberechnung (%)">
          <Input value={f.markup_percent} onChange={text('markup_percent')} inputMode="decimal" />
        </Field>
      </div>

      <div className="card" data-tour="cloud-dunning">
        <h3 style={{ marginTop: 0 }}>Payment failure and deletion</h3>
        <p className="muted small">Payment failed → Note and emails → Grace period → Account set to read-only → Export offered and deletion cancelled → Permanently deleted. Exporting is possible right up until the very end.</p>
        <div className="grid2">
          <Field label="Grace period until read-only (days)">
            <Input value={f.grace_days} onChange={text('grace_days')} inputMode="numeric" />
          </Field>
          <Field label="Read-only until deletion notice (days)">
            <Input value={f.retention_days} onChange={text('retention_days')} inputMode="numeric" />
          </Field>
          <Field label="From deletion notice until deletion (days)">
            <Input value={f.deletion_notice_days} onChange={text('deletion_notice_days')} inputMode="numeric" />
          </Field>
          <Field label="Deletion at the client’s request after (days)">
            <Input value={f.self_delete_days} onChange={text('self_delete_days')} inputMode="numeric" />
          </Field>
        </div>
        <p className="muted small" style={{ marginBottom: 0 }}>
          Example: Payment fails → read-only after {f.grace_days || '0'} days → deletion notice after another {f.retention_days || '0'} days → deleted {f.deletion_notice_days || '0'} days later ({(Number(f.grace_days) || 0) + (Number(f.retention_days) || 0) + (Number(f.deletion_notice_days) || 0)} days total after the first failure).
        </p>
      </div>

      <div className="card" data-tour="cloud-stripe">
        <h3 style={{ marginTop: 0 }}>
          Stripe {der.stripe_connected ? <span className="cloud-ok">connected</span> : <span className="cloud-todo">not connected</span>}
        </h3>
        <p className="muted small">
          Enter the secret key and the webhook secret under Agency → SaaS → Settings, or set them as environment variables (<code>PGHL_CLOUD_STRIPE_SECRET_KEY</code>, <code>PGHL_CLOUD_STRIPE_WEBHOOK_SECRET</code>). HyperLevel sets the prices itself via Stripe – you don’t need to prepare any products.
        </p>
        <Field label="Webhook address in Stripe">
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <code className="cloud-url grow">{der.webhook_url}</code>
            <button className="btn secondary small" onClick={() => copy(der.webhook_url)}>
              <Icon name="copy" /> Copy
            </button>
          </div>
        </Field>
        <p className="muted small">
          Events: {WEBHOOK_EVENTS.map((e, i) => (
            <span key={e}>
              <code>{e}</code>
              {i < WEBHOOK_EVENTS.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
        <Check checked={f.stripe_tax} onChange={flag('stripe_tax')} label="Stripe Tax calculates VAT automatically (enable this in Stripe under ‘Tax’)" />
        <Check checked={f.tax_id_collection} onChange={flag('tax_id_collection')} label="Check VAT registration number (reverse charge for business customers in other EU countries)" />
        <Check checked={f.b2b_only} onChange={flag('b2b_only')} label="Business only (B2B): require company name and VAT ID at sign-up or confirmation ‘I am ordering as a business’ – the T&Cs template states ‘B2B only’" />
      </div>

      <div className="card" data-tour="cloud-protect">
        <h3 style={{ marginTop: 0 }}>Abuse protection</h3>
        <p className="muted small">Without CAPTCHA: hidden field, minimum completion time, rate limit per address, and email confirmation.</p>
        <div className="grid2">
          <Field label="Registrations per hour and address">
            <Input value={f.signups_per_ip_hour} onChange={text('signups_per_ip_hour')} inputMode="numeric" />
          </Field>
        </div>
        <Check checked={f.block_disposable} onChange={flag('block_disposable')} label="Reject disposable email addresses" />
        <Field label="Additional blocked domains" hint="One per line, e.g. disposable-mail.example">
          <Textarea value={f.extra_blocked_domains} onChange={text('extra_blocked_domains')} rows={3} />
        </Field>
        <Field label="Sign-in with Google" hint={der.google_ready ? 'Active. Redirect URI for the Google Console:' : 'Not set up yet – configure Google sign-in under Settings → Sign-in (SSO) first. Redirect URI:'}>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <code className="cloud-url grow">{der.google_redirect_uri}</code>
            <button className="btn secondary small" onClick={() => copy(der.google_redirect_uri)}>
              <Icon name="copy" /> Copy
            </button>
          </div>
        </Field>
      </div>

      <div className="card" data-tour="cloud-domain">
        <h3 style={{ marginTop: 0 }}>Domain, sender and initial content</h3>
        <div className="grid2">
          <Field label="Cloud domain" hint="Optional: Clients receive <name> and <domain>. To do this, set the DNS entry *.<domain> on this server – with the Caddy profile, each certificate is automatically applied on the first request. Leave blank = everyone logs in via the main address.">
            <Input value={f.cloud_domain} onChange={text('cloud_domain')} placeholder="cloud.example.com" />
          </Field>
          <Field label="System email sender" hint="Confirmation, welcome and payment emails are sent from this sub-account.">
            <Select value={f.mail_location_id} onChange={text('mail_location_id')} options={[['', 'Automatic'], ...(der.locations as { id: string; name: string }[]).map((l) => [l.id, l.name] as [string, string])]} />
          </Field>
          <Field label="Initial content for new accounts" hint="A snapshot with your templates. Empty = default pipeline and templates.">
            <Select value={f.default_snapshot_id} onChange={text('default_snapshot_id')} options={[['', 'Default'], ...(der.snapshots as { id: string; name: string }[]).map((l) => [l.id, l.name] as [string, string])]} />
          </Field>
          <Field label="Support email">
            <Input value={f.support_email} onChange={text('support_email')} type="email" />
          </Field>
          <Field label="Status page">
            <Input value={f.status_url} onChange={text('status_url')} placeholder="https://status.example.com" />
          </Field>
          <Field label="Self-hosting guide (€0)">
            <Input value={f.docs_url} onChange={text('docs_url')} placeholder="https://github.com/…" />
          </Field>
        </div>
      </div>

      <div className="card" data-tour="cloud-operator">
        <h3 style={{ marginTop: 0 }}>Provider</h3>
        <p className="muted small">These details fill the placeholders in the Terms &amp; Conditions, DPA, Privacy Policy and Legal Notice (Legal tab).</p>
        <div className="grid2">
          {OPERATOR.map(([k, label]) => (
            <Field key={k} label={label}>
              <Input value={f.operator[k]} onChange={(v) => set({ operator: { ...f.operator, [k]: v } })} />
            </Field>
          ))}
        </div>
      </div>

      <div className="cloud-savebar">
        <span className="muted small">{dirty ? 'Unsaved changes' : 'All saved'}</span>
        <button className="btn" disabled={!dirty || busy} onClick={save}>
          Save
        </button>
      </div>
    </div>
  );
}
