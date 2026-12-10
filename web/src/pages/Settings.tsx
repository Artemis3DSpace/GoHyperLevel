import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { useSession } from '../session';
import { PermissionPicker } from './PermissionPicker';
import { AiSettings } from './AiAssistant';
import { MetaSettings } from './MetaChannels';
import { MoreChannelSettings } from './ChannelSettings';
import { EMAIL_PROVIDER_OPTIONS, ProviderPanel, SMS_PROVIDER_OPTIONS, isApiProvider } from './ChannelProviders';
import { IosAppCard } from '../ios/IosAppCard';
import { PushSettings } from './PushSettings';
import { AppDevices } from './MobileApp';
import { StripeSettings } from './Stripe';
import { Slot } from '../slots';
import { TelephonySettings } from './Calls';
import { BrowserPhoneSettings } from './Phone';
import { VoiceAiSettings } from './VoiceAi';
import { GoogleReviewSettings } from './GoogleReviews';
import { GoogleBusinessSettings } from './GoogleBusiness';
import { CalendarConnections } from './OAuthConnect';
import { SignInMethods } from './SignInMethods';
import { Badge, Check, CodeBox, Empty, Field, Input, Link, Modal, PageHead, Select, Spinner, Textarea, act, confirmAsk, navigate, toast, useLoad } from '../ui';
import { LearnLink } from '../tour/learn';
import { SubscriptionSettings } from './SaasBilling';
import { InvoiceSettings } from './InvoiceSettings';
import { useAppInfo } from '../demo';
import { HelpdeskSettings } from './HelpdeskSettings';
import { RestHooksPanel } from './RestHooks';
import { HubSpotImport } from './HubSpotImport';
import { AiTools } from './AiTools';
import { AiConnections } from './AiConnections';
import { SignupLink } from '../referrals';
import { TagSettings } from './TagMeta';
import { QrButton } from '../QrCode';
import { MailboxSettings, MailboxTransportPanel } from './Mailboxes';
import { Appearance } from '../theme/Appearance';
import { PageSuspense, lazyPages } from '../lazy';
import { UmzugPointer } from './UmzugPointer';
import { fmtDateTime, tr, useT } from '../i18n';
import { LanguageField } from '../i18n/LanguageMenu';
import { MoreFields, ProOnly, SimpleOnly } from '../areas/fields';
import { SettingsTabs } from '../areas/SettingsTabs';
import { SetupChecklist } from '../areas/SetupChecklist';
import { FieldCleanup } from './FieldCleanup';

const { VoiceSettingsPage } = lazyPages(() => import('./Voice'), 'VoiceSettingsPage');
const { UmzugAssistent } = lazyPages(() => import('./UmzugAssistent'), 'UmzugAssistent');
const { UmzugZustellung } = lazyPages(() => import('./UmzugZustellung'), 'UmzugZustellung');
const { TeamInboxSettings } = lazyPages(() => import('./TeamInboxSettings'), 'TeamInboxSettings');
const { CogneeSettings } = lazyPages(() => import('./CogneeSettings'), 'CogneeSettings');
const { ConsentSettings } = lazyPages(() => import('./Consent'), 'ConsentSettings');
const { CloudAccount } = lazyPages(() => import('./Cloud'), 'CloudAccount');
const { CustomValuesSettings } = lazyPages(() => import('./CustomValues'), 'CustomValuesSettings');

function useLocationSettings() {
  const loc = useLoad(() => api.get('/api/location'), []);
  const save = async (patch: any) => {
    const r = await act(() => api.patch('/api/location', patch), tr('settings')('Saved'));
    if (r) loc.setData(r);
  };
  return { loc, save };
}

function Company() {
  const t = useT('settings');
  const { loc, save } = useLocationSettings();
  const session = useSession();
  const [l, setL] = useState<any>();
  useEffect(() => setL(loc.data), [loc.data]);
  if (!l) return <Spinner />;
  return (
    <div className="card" style={{ maxWidth: 720 }} data-tour="settings-company">
      <div className="grid2">
        <Field label={t('Company name')}>
          <Input value={l.name} onChange={(v) => setL({ ...l, name: v })} />
        </Field>
        <Field label={t('Time zone')}>
          <Input value={l.timezone} onChange={(v) => setL({ ...l, timezone: v })} />
        </Field>
        <Field label={t('Email (receives team notifications)')}>
          <Input value={l.email} onChange={(v) => setL({ ...l, email: v })} />
        </Field>
        <Field label={t('Phone')}>
          <Input value={l.phone} onChange={(v) => setL({ ...l, phone: v })} />
        </Field>
      </div>
      <Field label={t('Address (legal notice, invoices, email footer)')}>
        <Textarea value={l.address} onChange={(v) => setL({ ...l, address: v })} rows={3} />
      </Field>
      <MoreFields id="settings-company" values={[l.website, l.logo_url]}>
        <div className="grid2">
          <Field label={t('Website')}>
            <Input value={l.website} onChange={(v) => setL({ ...l, website: v })} />
          </Field>
          <Field label={t('Logo URL')}>
            <Input value={l.logo_url} onChange={(v) => setL({ ...l, logo_url: v })} />
          </Field>
        </div>
      </MoreFields>
      <button className="btn" onClick={() => save({ name: l.name, timezone: l.timezone, email: l.email, phone: l.phone, website: l.website, logo_url: l.logo_url, address: l.address }).then(session.reload)}>
        {t('Save')}
      </button>
    </div>
  );
}

function EmailSms() {
  const t = useT('settings');
  const { loc, save } = useLocationSettings();
  const [s, setS] = useState<any>();
  const [to, setTo] = useState('');
  const inbound = useLoad(() => api.get('/api/settings/inbound'), []);
  useEffect(() => setS(loc.data?.settings), [loc.data]);
  if (!s) return <Spinner />;
  const e = s.email ?? { provider: 'log' };
  const m = s.sms ?? { provider: 'log' };
  const setE = (p: any) => setS({ ...s, email: { ...e, ...p } });
  const setM = (p: any) => setS({ ...s, sms: { ...m, ...p } });
  return (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      <div className="card" style={{ flex: '1 1 380px' }} data-tour="settings-email">
        <h2><Icon name="email" size={18} /> {t('Sending email')}</h2>
        <Field label={t('Provider')}>
          <Select value={e.provider} onChange={(v) => setE({ provider: v })} options={[['log', t('Only save (test, nothing is sent)')], ['smtp', t('SMTP (your own mailbox)')], ['mailbox', t('Connected mailbox (Gmail / Outlook)')], ...EMAIL_PROVIDER_OPTIONS]} />
        </Field>
        {e.provider === 'smtp' && (
          <>
            <p className="muted small">{t('Free with the mailbox you already have: Hostinger mail (smtp.hostinger.com:465), Gmail (smtp.gmail.com:587 + app password), Brevo free (300/day)…')}</p>
            <div className="grid2">
              <Field label={t('SMTP server')}>
                <Input value={e.host} onChange={(v) => setE({ host: v })} placeholder="smtp.hostinger.com" />
              </Field>
              <Field label={t('Sender email')}>
                <Input value={e.fromEmail} onChange={(v) => setE({ fromEmail: v })} placeholder={t('= user')} />
              </Field>
              <Field label={t('User')}>
                <Input value={e.user} onChange={(v) => setE({ user: v })} autoComplete="off" />
              </Field>
              <Field label={t('Password')}>
                <Input type="password" value={e.pass} onChange={(v) => setE({ pass: v })} autoComplete="new-password" />
              </Field>
            </div>
            <MoreFields id="settings-smtp" values={[e.port, e.fromName, e.replyTo]}>
              <div className="grid2">
                <Field label={t('Port')} hint={t('empty = 587')}>
                  <Input value={e.port} onChange={(v) => setE({ port: v })} placeholder="465" />
                </Field>
                <Field label={t('Sender name')}>
                  <Input value={e.fromName} onChange={(v) => setE({ fromName: v })} />
                </Field>
              </div>
              <Field label={t('Reply to (optional)')}>
                <Input value={e.replyTo} onChange={(v) => setE({ replyTo: v })} />
              </Field>
            </MoreFields>
          </>
        )}
        {e.provider === 'mailbox' && <MailboxTransportPanel value={e.mailbox_id ?? ''} onChange={(v) => setE({ mailbox_id: v })} />}
        {isApiProvider('mail', e.provider) && <ProviderPanel kind="mail" provider={e.provider} onSaved={(p) => setE(p)} />}
        <MoreFields id="settings-email-tracking" label={t('Track opens and clicks')} values={[e.tracking === false, e.track_opens === false, e.track_business_opens === false]}>
          <Check checked={e.tracking !== false} onChange={(v) => setE({ tracking: v })} label={t('Track opens and clicks (tracking pixel + redirect links)')} />
          {e.tracking !== false && (
            <>
              <Check checked={e.track_opens !== false} onChange={(v) => setE({ track_opens: v })} label={t('Track opens (add a tracking pixel)')} />
              {e.track_opens !== false && (
                <Check checked={e.track_business_opens !== false} onChange={(v) => setE({ track_business_opens: v })} label={t('Track opens of business emails')} />
              )}
              <p className="muted small">{t('Without the pixel clicks stay measurable. Business emails: invoices, quotes, payment reminders, appointment and SEPA emails; bot and proxy requests never count.')}</p>
            </>
          )}
        </MoreFields>
      </div>
      <div className="card" style={{ flex: '1 1 380px' }} data-tour="settings-sms">
        <h2><Icon name="sms" size={18} /> {t('Sending SMS')}</h2>
        <Field label={t('Provider')}>
          <Select
            value={m.provider}
            onChange={(v) => setM({ provider: v })}
            options={[
              ['log', t('Only save (test, nothing is sent)')],
              ['http', t('HTTP gateway (e.g. your own Android phone, free)')],
              ['twilio', t('Twilio (paid per SMS)')],
              ...SMS_PROVIDER_OPTIONS,
            ]}
          />
        </Field>
        {m.provider === 'http' && (
          <>
            <p className="muted small">
              {t('Free option: the app “SMS Gateway for Android” (sms-gate.app) on an old phone – URL e.g. https://api.sms-gate.app/3rdparty/v1/message with the user/password from the app.')}
            </p>
            <Field label={t('URL')}>
              <Input value={m.url} onChange={(v) => setM({ url: v })} />
            </Field>
            <div className="grid2">
              <Field label={t('User (basic auth)')}>
                <Input value={m.user} onChange={(v) => setM({ user: v })} />
              </Field>
              <Field label={t('Password')}>
                <Input type="password" value={m.pass} onChange={(v) => setM({ pass: v })} />
              </Field>
            </div>
            <MoreFields id="settings-sms-http" values={[m.bodyTemplate]}>
              <Field label={t('JSON body ({{to}}, {{body}})')}>
                <Input className="mono" value={m.bodyTemplate} onChange={(v) => setM({ bodyTemplate: v })} placeholder='{"phoneNumbers":["{{to}}"],"message":"{{body}}"}' />
              </Field>
            </MoreFields>
          </>
        )}
        {m.provider === 'twilio' && (
          <>
            <SignupLink id="twilio" />
            <Field label={t('Account SID')}>
              <Input value={m.accountSid} onChange={(v) => setM({ accountSid: v })} />
            </Field>
            <Field label={t('Auth token')}>
              <Input type="password" value={m.authToken} onChange={(v) => setM({ authToken: v })} />
            </Field>
            <Field label={t('Sender number')}>
              <Input value={m.from} onChange={(v) => setM({ from: v })} placeholder="+49…" />
            </Field>
          </>
        )}
        {isApiProvider('sms', m.provider) && <ProviderPanel kind="sms" provider={m.provider} onSaved={(p) => setM(p)} />}
      </div>
      <div className="card" style={{ flex: '1 1 100%' }}>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <button className="btn" onClick={() => save({ settings: { email: s.email, sms: s.sms } })}>
            {t('Save')}
          </button>
          <div style={{ width: 240 }}>
            <Input value={to} onChange={setTo} placeholder={t('Test to an email or +44…')} aria-label={t('Test to an email or +44…')} />
          </div>
          <button className="btn secondary" disabled={!to} onClick={() => act(() => api.post('/api/settings/test-message', { to, channel: to.includes('@') ? 'email' : 'sms' })).then((r) => r && toast(r.status === 'logged' ? t('Only saved – the provider “Only save” is active') : t('Test sent ✓')))}>
            {t('Send test')}
          </button>
        </div>
        <hr />
        <h2 data-tour="settings-inbound">{t('Incoming messages')}</h2>
        <p className="muted">{t('For replies via an SMS gateway or mail forwarding (e.g. Cloudflare, ImprovMX) – they land in Conversations.')}</p>
        {inbound.data && (
          <MoreFields id="settings-inbound" label={t('Show addresses')}>
            <Field label={t('SMS webhook')}>
              <CodeBox text={inbound.data.sms} />
            </Field>
            <Field label={t('Email webhook (JSON: from, subject, text)')}>
              <CodeBox text={inbound.data.email} />
            </Field>
          </MoreFields>
        )}
      </div>
    </div>
  );
}

function ReviewSettings() {
  const t = useT('settings');
  const { loc, save } = useLocationSettings();
  const [s, setS] = useState<any>();
  useEffect(() => setS(loc.data?.settings?.reviews ?? {}), [loc.data]);
  if (!s) return <Spinner />;
  return (
    <div className="card" style={{ maxWidth: 720 }} data-tour="review-settings">
      <Field label={t('Public review profile')} hint={t('Google: Business Profile → “Ask for reviews” → copy the link')}>
        <Input value={s.public_url} onChange={(v) => setS({ ...s, public_url: v })} placeholder="https://g.page/r/…/review" />
      </Field>
      {s.public_url && (
        <p style={{ marginTop: -4 }}>
          <QrButton url={s.public_url} title={t('Review link')} label={t('QR code for the review link')} />
        </p>
      )}
      <Field label={t('Forward from how many stars?')}>
        <Select value={String(s.threshold ?? 4)} onChange={(v) => setS({ ...s, threshold: Number(v) })} options={['3', '4', '5']} />
      </Field>
      <MoreFields id="settings-reviews" label={t('Text of the request')} values={[s.subject, s.message]}>
        <Field label={t('Subject')}>
          <Input value={s.subject} onChange={(v) => setS({ ...s, subject: v })} placeholder={t('How was it at {{location.name}}?')} />
        </Field>
        <Field label={t('Message ({{review.url}} = review link)')}>
          <Textarea value={s.message} onChange={(v) => setS({ ...s, message: v })} rows={6} placeholder={t('Hi {{contact.first_name|there}}, …{{review.url}}')} />
        </Field>
      </MoreFields>
      <button className="btn" onClick={() => save({ settings: { reviews: s } })}>
        {t('Save')}
      </button>
    </div>
  );
}

function LiveChat() {
  const t = useT('settings');
  const { loc, save } = useLocationSettings();
  const info = useLoad(() => api.get<any>('/api/livechat'), []);
  const [s, setS] = useState<any>();
  useEffect(() => setS(loc.data?.settings?.chat ?? {}), [loc.data]);
  if (!s || !info.data) return <Spinner />;
  const d = info.data;
  return (
    <div className="card" style={{ maxWidth: 720 }} data-tour="settings-chat">
      <Check checked={s.enabled ?? false} onChange={(v) => setS({ ...s, enabled: v })} label={t('Offer live chat on websites')} />
      <Field label={t('Title')}>
        <Input value={s.title ?? d.title} onChange={(v) => setS({ ...s, title: v })} />
      </Field>
      <Field label={t('Greeting')}>
        <Input value={s.greeting ?? d.greeting} onChange={(v) => setS({ ...s, greeting: v })} />
      </Field>
      <MoreFields id="settings-chat" values={[s.color, s.ask_email !== undefined && s.ask_email !== d.ask_email]}>
        <Field label={t('Colour')}>
          <input type="color" value={s.color ?? d.color} onChange={(e) => setS({ ...s, color: e.target.value })} aria-label={t('Colour')} />
        </Field>
        <Check checked={s.ask_email ?? d.ask_email} onChange={(v) => setS({ ...s, ask_email: v })} label={t('Ask for name and email before the first message')} />
      </MoreFields>
      <p>
        <button className="btn" onClick={() => save({ settings: { chat: s } })}>
          {t('Save')}
        </button>
      </p>
      <Field tour="settings-chat-embed" label={t('Embed code for any website (before </body>)')} hint={t('For your own funnels, the “Show live chat” box in the funnel settings is enough. Messages land in Conversations.')}>
        <CodeBox text={d.embed} />
      </Field>
    </div>
  );
}

function CustomFields() {
  const t = useT('settings');
  const list = useLoad(() => api.get<any[]>('/api/custom-fields'), []);
  const [f, setF] = useState({ label: '', type: 'text', options: '' });
  return (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      <div className="card" style={{ flex: '2 1 420px' }} data-tour="settings-fields">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>{t('Custom fields')}</h2>
          <Link to="properties">{t('All properties (companies, deals, objects, groups) →')}</Link>
        </div>
        <div className="row">
          <div className="grow">
            <Input value={f.label} onChange={(v) => setF({ ...f, label: v })} placeholder={t('e.g. budget')} aria-label={t('Field name')} />
          </div>
          <div style={{ width: 150 }}>
            <Select value={f.type} onChange={(v) => setF({ ...f, type: v })} aria={t('Field type')} options={[['text', t('Text')], ['textarea', t('Multi-line')], ['number', t('Number')], ['date', t('Date')], ['select', t('Choice')], ['checkbox', t('Checkbox')], ['url', t('URL')]]} />
          </div>
          <button className="btn" aria-label={t('Create field')} disabled={!f.label} onClick={() => act(() => api.post('/api/custom-fields', { ...f, options: f.options.split(',').map((o) => o.trim()).filter(Boolean) })).then(() => (setF({ label: '', type: 'text', options: '' }), list.reload()))}>
            +
          </button>
        </div>
        {f.type === 'select' && <Input value={f.options} onChange={(v) => setF({ ...f, options: v })} placeholder={t('Options, separated by commas')} aria-label={t('Options, separated by commas')} />}
        <table className="t" style={{ marginTop: 10 }}>
          <tbody>
            {(list.data ?? []).map((x) => (
              <tr key={x.id}>
                <td>{x.label}</td>
                <td className="mono">{`{{contact.custom.${x.key}}}`}</td>
                <td>{x.type}</td>
                <td>
                  <button className="icon-btn" onClick={() => confirmAsk(t('Delete the field? The values stay stored on the contact.')) && act(() => api.del(`/api/custom-fields/${x.id}`)).then(list.reload)} aria-label={t('Delete')}>
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <FieldCleanup onDone={() => void list.reload()} />
      </div>
      <TagSettings />
    </div>
  );
}

function Team() {
  const t = useT('settings');
  const session = useSession();
  const users = useLoad(() => api.get<any[]>('/api/users'), []);
  const [edit, setEdit] = useState<any>(null);
  const save = async () => {
    const r = await act(() => (edit.id ? api.patch(`/api/users/${edit.id}`, edit) : api.post('/api/users', edit)), t('Saved'));
    if (r) {
      setEdit(null);
      users.reload();
    }
  };
  return (
    <>
      <p>
        <button className="btn" data-tour="team-new" onClick={() => setEdit({ email: '', name: '', password: '', role: 'member', locations: [session.locationId] })}>
          + {t('User')}
        </button>
      </p>
      <div className="table-wrap" data-tour="team-list">
        <table className="t">
          <tbody>
            {(users.data ?? []).map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                  <div className="muted small">{u.email}</div>
                </td>
                <td>
                  <Badge tone={u.role === 'admin' ? 'purple' : 'gray'}>{u.role === 'admin' ? t('Admin') : t('Member')}</Badge> {u.totp_enabled && <Badge tone="green">2FA</Badge>}
                </td>
                <td className="muted small">{u.role === 'admin' ? t('all sub-accounts') : session.locations.filter((l) => u.locations.includes(l.id)).map((l) => l.name).join(', ')}</td>
                <td className="actions">
                  <button className="btn small secondary" onClick={() => setEdit({ ...u, password: '' })}>
                    {t('Edit')}
                  </button>
                  {u.totp_enabled && u.id !== session.user.id && (
                    <button className="btn small ghost" title={t('In case the phone is lost')} onClick={() => confirmAsk(t('Reset 2FA for {name}?', { name: u.name })) && act(() => api.post(`/api/users/${u.id}/2fa/reset`), t('2FA reset')).then(users.reload)}>
                      {t('Reset 2FA')}
                    </button>
                  )}
                  {u.id !== session.user.id && (
                    <button className="btn small ghost" onClick={() => confirmAsk(t('Delete this user?')) && act(() => api.del(`/api/users/${u.id}`)).then(users.reload)}>
                      {t('Delete')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal title={edit.id ? t('Edit user') : t('New user')} onClose={() => setEdit(null)} footer={<button className="btn" onClick={save}>{t('Save')}</button>}>
          {!edit.id && (
            <Field label={t('Email')}>
              <Input value={edit.email} onChange={(v) => setEdit({ ...edit, email: v })} />
            </Field>
          )}
          <Field label={t('Name')}>
            <Input value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
          </Field>
          <Field label={edit.id ? t('New password (empty = unchanged)') : t('Password')}>
            <Input type="password" value={edit.password} onChange={(v) => setEdit({ ...edit, password: v })} autoComplete="new-password" />
          </Field>
          <Field label={t('Role')} tour="team-role">
            <Select value={edit.role} onChange={(v) => setEdit({ ...edit, role: v })} options={[['member', t('Member')], ['admin', t('Admin (everything)')]]} />
          </Field>
          {edit.role === 'member' && (
            <Field label={t('Access to')}>
              {session.locations.map((l) => (
                <Check key={l.id} checked={edit.locations.includes(l.id)} onChange={(v) => setEdit({ ...edit, locations: v ? [...edit.locations, l.id] : edit.locations.filter((x: string) => x !== l.id) })} label={l.name} />
              ))}
            </Field>
          )}
          {edit.role === 'member' && (
            <MoreFields id="settings-team-areas" label={t('Limit areas')} values={[edit.permissions]}>
              <Field label={t('Areas')} tour="team-areas">
                <PermissionPicker value={edit.permissions ?? null} onChange={(v) => setEdit({ ...edit, permissions: v })} />
              </Field>
            </MoreFields>
          )}
        </Modal>
      )}
    </>
  );
}

function Locations() {
  const t = useT('settings');
  const session = useSession();
  const [n, setN] = useState('');
  return (
    <div className="card" style={{ maxWidth: 640 }} data-tour="settings-locations">
      <p className="muted">{t('Sub-accounts are separate companies/clients with their own contacts, calendars and settings – like in GHL. Unlimited, free.')}</p>
      {session.locations.map((l) => (
        <div key={l.id} className="row" style={{ justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
          <span>
            {l.name} {l.id === session.locationId && <Badge tone="blue">{t('active')}</Badge>}
          </span>
          <span className="actions">
            {l.id !== session.locationId && (
              <button className="btn small secondary" onClick={() => session.switchLocation(l.id)}>
                {t('Switch')}
              </button>
            )}
            {session.locations.length > 1 && (
              <button className="btn small ghost" onClick={async () => confirmAsk(t('Delete “{name}” with ALL its data?', { name: l.name })) && (await act(() => api.del(`/api/locations/${l.id}`))) && session.reload()}>
                {t('Delete')}
              </button>
            )}
          </span>
        </div>
      ))}
      <Backups />
      <div className="row" style={{ marginTop: 12 }}>
        <div className="grow">
          <Input value={n} onChange={setN} placeholder={t('New sub-account')} aria-label={t('New sub-account')} />
        </div>
        <button className="btn" disabled={!n} onClick={() => act(() => api.post('/api/locations', { name: n }), t('Created')).then(() => (setN(''), session.reload()))}>
          {t('Create')}
        </button>
      </div>
    </div>
  );
}

function Backups() {
  const t = useT('settings');
  const list = useLoad(() => api.get('/api/admin/backups'), []);
  return (
    <div style={{ marginTop: 16 }} data-tour="backups">
      <h3>{t('Backups')}</h3>
      <p className="muted small">
        {list.data?.enabled ? t('Automatically every day, the last 14 are kept.') : t('Automatic backups are off (PGHL_BACKUPS=0).')} {t('Uploads (images) are in the data folder as well.')}
      </p>
      <div className="actions">
        <a className="btn secondary small" href="/api/admin/backup">
          ⬇ {t('Download now')}
        </a>
        <button className="btn secondary small" onClick={() => act(() => api.post('/api/admin/backups'), t('Backup created')).then(list.reload)}>
          {t('Create a backup on the server')}
        </button>
      </div>
      {(list.data?.backups ?? []).slice(0, 14).map((b: any) => (
        <div key={b.name} className="row small" style={{ justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--line)' }}>
          <span>
            {fmtDateTime(b.at)} · {(b.size / 1024 / 1024).toFixed(1)} MB
          </span>
          <a href={`/api/admin/backups/${b.name}`}>{t('download')}</a>
        </div>
      ))}
    </div>
  );
}

function ApiAndHooks() {
  const t = useT('settings');
  const keys = useLoad(() => api.get<any[]>('/api/api-keys'), []);
  const people = useLoad(() => api.get<{ id: string; name: string; email: string }[]>('/api/location-users'), []);
  const hooks = useLoad(() => api.get<any[]>('/api/webhooks'), []);
  const [newKey, setNewKey] = useState('');
  const [keyUser, setKeyUser] = useState('');
  const [keyRead, setKeyRead] = useState(false);
  const [url, setUrl] = useState('');
  return (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      <div className="card" style={{ flex: '1 1 380px' }} data-tour="settings-apikeys">
        <h2>{t('API key')}</h2>
        <p className="muted small">
          {t('For Zapier/Make/n8n or your own scripts:')} {/* i18n-ignore (an HTTP header) */}
          <code>Authorization: Bearer pghl_…</code> {t('against')} <code>/api/contacts</code>, <code>/api/opportunities</code> {t('etc.')}
        </p>
        <p className="muted small">{t('For AI agents: bind the key to a team user – the agent then only gets that user’s areas, and the audit log shows its name.')}</p>
        <div className="row">
          <select value={keyUser} onChange={(e) => setKeyUser(e.target.value)} aria-label={t('Key permissions')}>
            <option value="">{t('Whole sub-account')}</option>
            {(people.data ?? []).map((u) => (
              <option key={u.id} value={u.id}>{t('as {name}', { name: u.name })}</option>
            ))}
          </select>
          <Check checked={keyRead} onChange={setKeyRead} label={t('read only')} />
          <button className="btn" onClick={async () => { const r = await act(() => api.post('/api/api-keys', { name: prompt(t('Name of the key'), t('Integration')) ?? 'API', user_id: keyUser || undefined, scope: keyRead ? 'read' : 'write' })); if (r) { setNewKey(r.key); keys.reload(); } }}>
            + {t('Key')}
          </button>
        </div>
        {newKey && (
          <div style={{ marginTop: 10 }}>
            <p>{t('Visible only now – copy it:')}</p>
            <CodeBox text={newKey} />
          </div>
        )}
        {(keys.data ?? []).map((k) => (
          <div key={k.id} className="row" style={{ justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <span>
              {k.name} <span className="mono muted">{k.prefix}…</span>
              <div className="muted small">
                {k.user_name ? t('permissions of {name}', { name: k.user_name }) : t('whole sub-account')}{k.scope === 'read' ? ` · ${t('read only')}` : ''} · {t('last used: {date}', { date: dt(k.last_used_at) })}
              </div>
            </span>
            <button className="btn small ghost" onClick={() => confirmAsk(t('Revoke this key?')) && act(() => api.del(`/api/api-keys/${k.id}`)).then(keys.reload)}>
              {t('Revoke')}
            </button>
          </div>
        ))}
      </div>
      <div className="card" style={{ flex: '1 1 380px' }} data-tour="settings-webhooks">
        <h2>{t('Outgoing webhooks')}</h2>
        <p className="muted small">
          {t('Every event (contact.created, form.submitted, appointment.booked …) as a JSON POST to your address.')}
          <ProOnly> {t('Signature: header x-pghl-signature = sha256(secret + body).')}</ProOnly>
        </p>
        <div className="row">
          <div className="grow">
            <Input value={url} onChange={setUrl} placeholder="https://…" aria-label={t('Webhook URL')} />
          </div>
          <button className="btn" aria-label={t('Create webhook')} disabled={!url} onClick={() => act(() => api.post('/api/webhooks', { url })).then(() => (setUrl(''), hooks.reload()))}>
            +
          </button>
        </div>
        {(hooks.data ?? []).map((h) => (
          <div key={h.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="mono">{h.url}</span>
              <button className="btn small ghost" onClick={() => act(() => api.del(`/api/webhooks/${h.id}`)).then(hooks.reload)}>
                {t('Remove')}
              </button>
            </div>
            <div className="muted small">
              {t('Secret:')} <span className="mono">{h.secret}</span> · {h.last_status ?? t('not called yet')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GhlImport() {
  const t = useT('settings');
  const [token, setToken] = useState('');
  const [probe, setProbe] = useState<any>();
  const [ghlLoc, setGhlLoc] = useState('');
  const [manualLoc, setManualLoc] = useState('');
  const [job, setJob] = useState<any>();
  useEffect(() => {
    if (!job || job.status !== 'running') return;
    const timer = setInterval(async () => setJob(await api.get(`/api/import/jobs/${job.id}`)), 1500);
    return () => clearInterval(timer);
  }, [job?.id, job?.status]);
  const locId = ghlLoc || manualLoc;
  const companyId = probe?.locations.find((l: any) => l.id === locId)?.companyId;
  return (
    <div className="card" style={{ maxWidth: 760 }} data-tour="settings-import">
      <h2>{t('Move over from GoHighLevel')}</h2>
      <p className="muted">
        {t('Fetches contacts (with tags & custom fields), pipelines, opportunities, calendars and appointments from GHL into the current sub-account. Can run several times – it updates instead of duplicating. The token is not stored.')}
      </p>
      <ol className="muted small">
        <li>{t('In GHL, in the sub-account (not the agency): Settings → Private Integrations → “New integration”.')}</li>
        {/* i18n-ignore (scope names) */}
        <li>{t('Tick the scopes:')} contacts.readonly, locations.readonly, locations/customFields.readonly, locations/tags.readonly, opportunities.readonly, calendars.readonly, calendars/events.readonly.</li>
        <li>{t('Paste the token (pit-…) here.')}</li>
      </ol>
      <Field label={t('GHL private integration token')}>
        <Input type="password" value={token} onChange={setToken} placeholder="pit-…" autoComplete="off" />
      </Field>
      <button className="btn secondary" disabled={!token} onClick={async () => setProbe(await act(() => api.post('/api/import/ghl/probe', { token, ghl_location_id: manualLoc })))}>
        {t('Check connection')}
      </button>
      {probe && (
        <div style={{ marginTop: 14 }}>
          {probe.locations.length > 0 ? (
            <Field label={t('GHL sub-account')}>
              <Select value={ghlLoc} onChange={setGhlLoc} placeholder={t('choose…')} options={probe.locations.map((l: any) => [l.id, `${l.name} (${l.id})`])} />
            </Field>
          ) : (
            <Field label={t('GHL location ID (from the GHL URL: /location/<ID>/…)')}>
              <Input value={manualLoc} onChange={setManualLoc} />
            </Field>
          )}
          <table className="t">
            <tbody>
              {Object.entries(probe.scopes).map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{v === true ? <Badge tone="green">OK</Badge> : <span className="small" style={{ color: 'var(--red)' }}>{String(v)}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {Object.values(probe.scopes).some((v) => v !== true) && <p className="muted small">{t('Missing scopes → add them to the token in GHL or use a sub-account token. Missing parts are skipped.')}</p>}
          <p>
            <button className="btn" disabled={!locId || job?.status === 'running'} onClick={async () => setJob(await act(() => api.post('/api/import/ghl', { token, ghl_location_id: locId, company_id: companyId }).then((r) => api.get(`/api/import/jobs/${r.id}`))))}>
              {t('Start import')}
            </button>
          </p>
        </div>
      )}
      {job && (
        <div className="card" style={{ background: 'var(--bg)' }}>
          <strong>
            {job.status === 'running' ? `${t('Running…')} (${job.progress.part}${job.progress.total ? `: ${job.progress.done}/${job.progress.total}` : ''})` : job.status === 'done' ? t('Done ✅') : t('Error: {error}', { error: job.error })}
          </strong>
          <pre className="mono" style={{ whiteSpace: 'pre-wrap' }}>{job.progress.log.join('\n')}</pre>
          {job.status === 'done' && (
            <button className="btn small" onClick={() => navigate('contacts')}>
              {t('Go to contacts')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Devices() {
  const t = useT('settings');
  const list = useLoad(() => api.get<any[]>('/api/me/sessions'), []);
  const label = (ua: string) => {
    if (!ua) return t('Unknown device');
    const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : t('Device');
    const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : t('Browser');
    return t('{browser} on {os}', { browser: br, os });
  };
  if (!list.data) return <Spinner />;
  return (
    <>
      <h2 data-tour="account-devices">{t('Signed-in devices')}</h2>
      {list.data.map((s) => (
        <div key={s.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div>
            {label(s.user_agent)} {s.current && <Badge tone="green">{t('this device')}</Badge>}
            <div className="muted small">
              {t('since {date}', { date: dt(s.created_at) })}
              {s.ip ? ` · ${s.ip}` : ''}
            </div>
          </div>
          {!s.current && (
            <button className="btn small ghost" onClick={async () => (await act(() => api.del(`/api/me/sessions/${s.id}`), t('Signed out'))) && list.reload()}>
              {t('Sign out')}
            </button>
          )}
        </div>
      ))}
      {list.data.length > 1 && (
        <button className="btn small secondary" onClick={async () => (await act(() => api.post('/api/me/sessions/revoke-others'), t('Other devices signed out'))) && list.reload()}>
          {t('Sign out all others')}
        </button>
      )}
    </>
  );
}

export function TwoFactor({ onChange }: { onChange?: () => void } = {}) {
  const t = useT('settings');
  const st = useLoad(() => api.get<any>('/api/me/2fa'), []);
  const [setup, setSetup] = useState<any>(null);
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  if (!st.data) return <Spinner />;
  return (
    <>
      <h2 data-tour="account-2fa">
        {t('Two-factor sign-in')} {st.data.enabled ? <Badge tone="green">{t('active')}</Badge> : <Badge>{t('off')}</Badge>}
      </h2>
      {codes && (
        <div className="card" style={{ background: 'var(--bg)' }}>
          <strong>{t('Backup codes – keep them somewhere safe now!')}</strong>
          <p className="muted small">{t('Each code works once, in case your phone is lost.')}</p>
          <CodeBox text={codes.join('  ')} />
        </div>
      )}
      {!st.data.enabled && !setup && (
        <>
          <p className="muted">{t('Protects your account with a code from an app (Google Authenticator, Authy, 1Password …).')}</p>
          <button className="btn" onClick={async () => setSetup(await act(() => api.post('/api/me/2fa/setup')))}>
            {t('Set up 2FA')}
          </button>
        </>
      )}
      {!st.data.enabled && setup && (
        <>
          <p>{t('1. Scan the QR code with the authenticator app:')}</p>
          <img src={setup.qr} alt={t('QR code')} width={180} height={180} style={{ background: '#fff', borderRadius: 8 }} />
          <p className="muted small">
            {t('Or enter it manually:')} <code>{setup.secret}</code>
          </p>
          <Field label={t('2. Enter the 6-digit code shown')}>
            <Input value={code} onChange={setCode} inputMode="numeric" autoComplete="one-time-code" />
          </Field>
          <button
            className="btn"
            onClick={async () => {
              const r = await act(() => api.post('/api/me/2fa/enable', { code }), t('2FA is on'));
              if (r) {
                setCodes(r.backup_codes);
                setSetup(null);
                setCode('');
                st.reload();
                onChange?.();
              }
            }}
          >
            {t('Turn on')}
          </button>
        </>
      )}
      {st.data.enabled && (
        <>
          <p className="muted small">{t.plural(st.data.backup_left, { one: '{n} Backup-Code übrig.', other: '{n} backup codes left.' })}</p>
          <Field label={t('Current code (to change)')}>
            <Input value={code} onChange={setCode} inputMode="numeric" />
          </Field>
          <Field label={t('Password (only to turn it off)')}>
            <Input type="password" value={pw} onChange={setPw} autoComplete="current-password" />
          </Field>
          <div className="actions">
            <button
              className="btn secondary"
              onClick={async () => {
                const r = await act(() => api.post('/api/me/2fa/backup-codes', { code }));
                if (r) (setCodes(r.backup_codes), setCode(''), st.reload());
              }}
            >
              {t('New backup codes')}
            </button>
            <button
              className="btn danger"
              onClick={async () => {
                if (!confirmAsk(t('Really turn off two-factor sign-in?'))) return;
                const r = await act(() => api.post('/api/me/2fa/disable', { code, password: pw }), t('2FA turned off'));
                if (r) (setCode(''), setPw(''), setCodes(null), st.reload());
              }}
            >
              {t('Turn off')}
            </button>
          </div>
        </>
      )}
    </>
  );
}

function Account() {
  const t = useT('settings');
  const [p, setP] = useState({ current: '', next: '' });
  return (
    <>
    <div className="card" style={{ maxWidth: 480 }}>
      <LanguageField />
    </div>
    <div className="card" style={{ maxWidth: 900 }} data-tour="calendar-connections">
      <CalendarConnections />
    </div>
    <div className="card" style={{ maxWidth: 480 }} data-tour="account-password">
      <h2>{t('Change password')}</h2>
      <Field label={t('Current password')}>
        <Input type="password" value={p.current} onChange={(v) => setP({ ...p, current: v })} autoComplete="current-password" />
      </Field>
      <Field label={t('New password')}>
        <Input type="password" value={p.next} onChange={(v) => setP({ ...p, next: v })} autoComplete="new-password" />
      </Field>
      <button className="btn" onClick={() => act(() => api.post('/api/me/password', p), t('Password changed')).then(() => setP({ current: '', next: '' }))}>
        {t('Change')}
      </button>
      <hr />
      <SignInMethods />
      <hr />
      <TwoFactor />
      <hr />
      <Devices />
      <hr />
      <MoreFields id="settings-account-apps" label={t('Phone app and push notifications')}>
        <AppDevices />
        <hr />
        <IosAppCard />
        <hr />
        <PushSettings />
      </MoreFields>
    </div>
    </>
  );
}

export function Settings({ tab: rawTab = 'company' }: { tab?: string }) {
  const t = useT('settings');
  const session = useSession();
  const admin = session.user.role === 'admin';
  // Hosted cloud mode: "Subscription & billing" becomes the cloud account (plan, team, data, deletion); settings/cloud is its address.
  const cloud = !!useAppInfo()?.cloud?.enabled;
  useEffect(() => {
    if (rawTab === 'umzug') navigate('settings/switch-over');
  }, [rawTab]);
  const tab = cloud && rawTab === 'cloud' ? 'subscription' : rawTab === 'umzug' ? 'switch-over' : rawTab;
  const tabs: [string, string][] = [
    ['company', t('Company')],
    ['messaging', t('Email & SMS')],
    ['deliverability', t('Email deliverability')],
    ['channels', t('Channels')],
    ['more-channels', t('More channels')],
    ['telephony', t('Telephony')],
    ['billing', t('Invoices')],
    ['stripe', t('Stripe & payments')],
    ['reviews', t('Reviews')],
    ['chat', t('Live chat')],
    ['ai', t('AI assistant')],
    ['ai-tools', t('AI tools')],
    ['helpdesk', t('Service')],
    ['inbox', t('Team inbox')],
    ['fields', t('Fields & tags')],
    ['custom-values', t('Custom values')],
    ['consent', t('Consent & legal')],
    ['api', t('API & webhooks')],
    ['ai-providers', t('AI providers (BYOK)')],
    ['voice', t('Voice')],
    ['memory', t('Memory')],
    ['import', t('Import')],
    ['switch-over', t('Switch over')],
    ...(admin ? ([['team', t('Team')], ['locations', t('Sub-accounts')]] as [string, string][]) : []),
    ...(session.saas?.plan ? ([['subscription', cloud ? t('Cloud account') : t('Subscription & billing')]] as [string, string][]) : []),
    ['appearance', t('Appearance')],
    ['account', t('My account')],
  ];
  return (
    <>
      <PageHead title={t('Settings')}>
        <LearnLink label="learn" />
      </PageHead>
      <SettingsTabs tabs={tabs} value={tab} onChange={(t) => navigate(`settings/${t}`)} />
      {tab === 'company' && (
        <>
          <SimpleOnly>
            <SetupChecklist />
          </SimpleOnly>
          <Company />
        </>
      )}
      {tab === 'messaging' && (
        <>
          <EmailSms />
          <UmzugPointer kind="deliverability" />
          <MailboxSettings />
        </>
      )}
      {tab === 'channels' && (
        <>
          <MetaSettings />
          <Slot name="channels.meta" />
        </>
      )}
      {tab === 'more-channels' && <MoreChannelSettings />}
      {tab === 'telephony' && (
        <>
          <TelephonySettings />
          <Slot name="telephony.settings" />
          <BrowserPhoneSettings />
          <VoiceAiSettings />
          <Slot name="voiceai.panel" />
        </>
      )}
      {tab === 'billing' && <InvoiceSettings />}
      {tab === 'stripe' && (
        <>
          <StripeSettings />
          <Slot name="settings.payments" />
        </>
      )}
      {tab === 'reviews' && (
        <>
          <ReviewSettings />
          <GoogleBusinessSettings />
          <GoogleReviewSettings />
        </>
      )}
      {tab === 'chat' && <LiveChat />}
      {tab === 'ai' && <AiSettings />}
      {tab === 'ai-tools' && <AiTools />}
      {tab === 'helpdesk' && <HelpdeskSettings />}
      {tab === 'inbox' && <TeamInboxSettings />}
      {tab === 'fields' && <CustomFields />}
      {tab === 'custom-values' && (
        <PageSuspense>
          <CustomValuesSettings />
        </PageSuspense>
      )}
      {tab === 'consent' && (
        <PageSuspense>
          <ConsentSettings />
        </PageSuspense>
      )}
      {tab === 'api' && (
        <>
          <ApiAndHooks />
          <RestHooksPanel />
        </>
      )}
      {tab === 'import' && (
        <>
          <UmzugPointer kind="umzug" />
          <HubSpotImport />
          <GhlImport />
        </>
      )}
      {(tab === 'switch-over' || tab === 'umzug') && (
        <PageSuspense>
          <UmzugAssistent embedded />
        </PageSuspense>
      )}
      {tab === 'deliverability' && (
        <PageSuspense>
          <UmzugZustellung embedded />
        </PageSuspense>
      )}
      {tab === 'team' && admin && (
        <>
          <Team />
          <Slot name="settings.team" />
        </>
      )}
      {tab === 'locations' && admin && <Locations />}
      {tab === 'subscription' &&
        (cloud ? (
          <PageSuspense>
            <CloudAccount fallback={<SubscriptionSettings />} />
          </PageSuspense>
        ) : (
          <SubscriptionSettings />
        ))}
      {tab === 'appearance' && <Appearance />}
      {tab === 'account' && <Account />}
      {tab === 'ai-providers' && <AiConnections />}
      {tab === 'voice' && <VoiceSettingsPage />}
      {tab === 'memory' && (
        <PageSuspense>
          <CogneeSettings />
        </PageSuspense>
      )}
      {!tabs.some(([k]) => k === tab) && <Empty>{t('Unknown area.')}</Empty>}
    </>
  );
}
