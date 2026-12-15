import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { Badge, CodeBox, Field, Input, Select, Spinner, act, confirmAsk, useLoad } from '../ui';
import { SignupLink } from '../referrals';

/**
 * Einstellungen → E-Mail & SMS: transactional email APIs (Resend, Postmark, Amazon SES, Brevo,
 * Mailgun) and SMS APIs (seven.io, Bird, Vonage, Plivo) as providers of the sub-account. The
 * fields come from the server (/api/settings/channels/mail|sms), secrets are never shown again.
 */

export const EMAIL_PROVIDER_OPTIONS: [string, string][] = [
  ['resend', 'Resend (API)'],
  ['postmark', 'Postmark (API)'],
  ['ses', 'Amazon SES (API)'],
  ['brevo', 'Brevo (API)'],
  ['mailgun', 'Mailgun (API)'],
];
export const SMS_PROVIDER_OPTIONS: [string, string][] = [
  ['seven', 'seven.io (Germany/EU)'],
  ['bird', 'Bird / MessageBird'],
  ['vonage', 'Vonage'],
  ['plivo', 'Plivo'],
];
export const isApiProvider = (kind: 'mail' | 'sms', p: string) => (kind === 'mail' ? EMAIL_PROVIDER_OPTIONS : SMS_PROVIDER_OPTIONS).some(([k]) => k === p);

const WEBHOOK_HINT: Record<string, string> = {
  resend: 'Resend → Webhooks → Add Endpoint: this address, events email.sent/delivered/bounced/complained/delivery_delayed/failed. Enter the signing secret above.',
  postmark: 'Postmark → Server → Webhooks: use this address for delivery, bounce and spam complaints. For incoming emails, enter the same address under ‘Inbound’ as the webhook.',
  ses: 'SES → Configuration set → Event destination “Amazon SNS” (Send, Delivery, Bounce, Complaint, Reject). Create an HTTPS subscription in the SNS topic with this address – it confirms automatically. Incoming: Receipt Rule with SNS Action (Base64 encoding) on a topic with the same address.',
  brevo: 'Brevo → Transactional → Settings → Webhooks: this address (delivered, hard/soft bounce, spam, blocked, unsubscribed). Incoming: Inbound parsing on the same address.',
  mailgun: 'Mailgun → Sending → Webhooks: this address for delivered, permanent/temporary failure, complained, unsubscribed. Incoming: Receiving → Route with forward("…this address").',
  seven: 'seven.io → Developers → Webhooks: this address for ‘SMS status’ (dlr) and ‘Incoming SMS’ (sms_mo).',
  bird: 'Bird → Developer → Webhooks: Subscribe to sms.outbound (Status) and sms.inbound using this address.',
  vonage: 'Vonage application → Messages: Inbound URL and Status URL = this address; ‘Signed webhooks’ with the Signature Secret.',
  plivo: 'Plivo → Messaging → Applications: Message URL = this address (POST). HyperLevel includes the status callback URL with every SMS.',
};

export function ProviderPanel({ kind, provider, onSaved }: { kind: 'mail' | 'sms'; provider: string; onSaved: (patch: Record<string, string>) => void }) {
  const s = useLoad(() => api.get(`/api/settings/channels/${kind}`), [kind]);
  const [f, setF] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const d = s.data?.providers?.[provider];
  useEffect(() => {
    if (!d) return;
    const from = s.data.from ?? {};
    setF({ ...d.config, ...(kind === 'mail' ? { fromName: from.fromName ?? '', fromEmail: from.fromEmail ?? '', replyTo: from.replyTo ?? '' } : {}) });
    setResult(undefined);
  }, [d?.provider, s.data]);
  if (!s.data) return s.error ? <p className="muted">{s.error}</p> : <Spinner />;
  if (!d) return null;
  const set = (k: string, v: string) => setF({ ...f, [k]: v });
  const save = async () => {
    const body: Record<string, any> = { ...f, activate: true };
    for (const sf of d.fields.secrets) if (!body[sf.key]) delete body[sf.key];
    const r = await act(() => api.put(`/api/settings/channels/${kind}/${provider}`, body), `${d.label} saved and active`);
    if (!r) return;
    onSaved(kind === 'mail' ? { provider, fromName: f.fromName ?? '', fromEmail: f.fromEmail ?? '', replyTo: f.replyTo ?? '' } : { provider });
    s.reload();
  };
  const test = async () => {
    try {
      const r = await api.post(`/api/settings/channels/${kind}/${provider}/test`);
      setResult({ ok: true, text: r.info });
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    }
  };
  return (
    <div className="provider-panel" data-tour={`provider-${kind}`}>
      <div className="row" style={{ alignItems: 'center', gap: 8 }}>
        <strong>{d.label}</strong>
        <SignupLink id={provider} />
        {d.configured ? <Badge tone="green">configured</Badge> : <Badge>incomplete</Badge>}
        {s.data.active === provider && <Badge tone="blue">active</Badge>}
      </div>
      <div className="grid2">
        {d.fields.secrets.map((x: any) => (
          <Field key={x.key} label={`${x.label}${x.optional ? ' (optional)' : ''}`}>
            <Input type="password" autoComplete="new-password" value={f[x.key] ?? ''} onChange={(v) => set(x.key, v)} placeholder={d.secrets_set[x.key] ? '•••••• saved' : x.hint ?? ''} />
          </Field>
        ))}
        {d.fields.config.map((x: any) => (
          <Field key={x.key} label={`${x.label}${x.optional ? ' (optional)' : ''}`}>
            {x.options ? <Select value={f[x.key] || x.options[0][0]} onChange={(v) => set(x.key, v)} options={x.options} /> : <Input value={f[x.key] ?? ''} onChange={(v) => set(x.key, v)} placeholder={x.hint ?? ''} />}
          </Field>
        ))}
        {kind === 'mail' && (
          <>
            <Field label="Sender name">
              <Input value={f.fromName ?? ''} onChange={(v) => set('fromName', v)} />
            </Field>
            <Field label="Sender email (verified with provider)">
              <Input value={f.fromEmail ?? ''} onChange={(v) => set('fromEmail', v)} placeholder="info@your-domain.com" />
            </Field>
            <Field label="Reply to (optional)">
              <Input value={f.replyTo ?? ''} onChange={(v) => set('replyTo', v)} />
            </Field>
          </>
        )}
      </div>
      {d.webhook_url ? (
        <Field label={kind === 'mail' ? (d.inbound ? 'Webhook for delivery reports and incoming emails' : 'Webhook for delivery reports') : 'Webhook for delivery reports and incoming SMS'} hint={<>{WEBHOOK_HINT[provider]} Verification: {d.signed}.</>}>
          <CodeBox text={d.webhook_url} />
        </Field>
      ) : (
        <p className="muted small">The webhook address appears after saving for the first time.</p>
      )}
      <div className="row">
        <button className="btn" onClick={save}>
          Save &amp; Activate
        </button>
        <button className="btn secondary" disabled={!d.configured} onClick={test}>
          Test connection
        </button>
        {d.configured && (
          <button className="btn ghost danger-text" onClick={async () => confirmAsk(`Delete ${d.label} credentials?`) && (await act(() => api.del(`/api/settings/channels/${kind}/${provider}`), 'Deleted')) && (s.reload(), s.data.active === provider && onSaved({ provider: 'log' }))}>
            Delete credentials
          </button>
        )}
      </div>
      {result && <div className={`meta-result ${result.ok ? 'ok' : 'err'}`}>{result.ok ? <Icon name="ok" size={14} /> : <Icon name="fail" size={14} />} {result.text}</div>}
      {(d.last_webhook_at || d.last_error) && (
        <p className="muted small">
          {d.last_webhook_at && <>Letzte Meldung: {dt(d.last_webhook_at)}. </>}
          {d.last_error && <span style={{ color: 'var(--red)' }}>{d.last_error}</span>}
        </p>
      )}
    </div>
  );
}
