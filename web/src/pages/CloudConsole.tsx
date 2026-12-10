import { useState } from 'react';
import { api, d, dt, money } from '../api';
import { Icon } from '../icons';
import { act, Badge, Empty, Field, Input, Modal, pressable, Select, Spinner, Stat, Tabs, Textarea, useLoad } from '../ui';
import { useSession } from '../session';
import { PHASE_TONE, REASONS } from './CloudKit';
import { CloudSettingsForm } from './CloudSettings';
import { Slot } from '../slots';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Agency → Cloud: the operator console of the hosted service. Numbers (MRR, churn, trial conversion), the customer list
 * with the actions the operator has (extend a trial, comp a plan, change a plan, open the account with the customer's
 * consent, delete), the settings of the service, the legal texts and signups that failed; abuse and the waitlist plug in as slots.
 */

const EVENTS: Record<string, string> = {
  provisioned: 'Konto angelegt',
  trial_started: 'Testphase gestartet',
  trial_converted: 'Testphase → Abo',
  trial_expired: 'Testphase abgelaufen',
  trial_extended: 'Trial period extended.',
  subscribed: 'Abo abgeschlossen',
  checkout_started: 'Checkout opened',
  payment_failed: 'Payment failed',
  payment_recovered: 'Zahlung nachgeholt',
  reactivated: 'Access restored',
  read_only: 'Read Only',
  canceled: 'Subscription ended',
  cancel_scheduled: 'Cancelled',
  cancel_undone: 'Cancellation withdrawn',
  plan_changed: 'Plan changed',
  comped: 'Tarif geschenkt',
  comp_ended: 'Geschenk ausgelaufen',
  deletion_scheduled: 'Deletion scheduled',
  deletion_undone: 'Deletion withdrawn',
  deleted: 'Deleted',
  export: 'Daten exportiert',
  support_consent: 'Support-Freigabe',
  support_open: 'Support opened',
  member_invited: 'Nutzer eingeladen',
  member_removed: 'Nutzer entfernt',
  client_created: 'Clients-Account angelegt',
  client_deleted: 'Clients-Account deleted',
  branding_changed: 'White-label changed',
  domain_changed: 'Domain changed',
  legal_accepted: 'Terms accepted',
  mail_failed: 'E-Mail fehlgeschlagen',
  provision_failed: 'Setup fehlgeschlagen',
  signup_blocked: 'Anmeldung blockiert',
  b2b_confirmed: 'Business confirmed',
  abuse_reported: 'Missbrauch gemeldet',
  abuse_sending_paused: 'Sending paused',
  abuse_sending_resumed: 'Versand wieder frei',
  abuse_sites_offline: 'Sites offline',
  abuse_sites_online: 'Put sites back online',
  abuse_suspended: 'Konto gesperrt',
  abuse_unsuspended: 'Sperre aufgehoben',
};
const PLANS: [string, string][] = [
  ['solo', 'Cloud Solo'],
  ['team', 'Cloud Team & Company'],
  ['agency', 'Cloud Agency'],
];
const PHASES: [string, string][] = [
  ['', 'All statuses'],
  ['trial', 'Testphase'],
  ['active', 'Active'],
  ['comped', 'Geschenkt'],
  ['past_due', 'Payment pending'],
  ['read_only', 'Read Only'],
  ['canceled', 'Cancelled'],
  ['deletion_scheduled', 'Deletion scheduled'],
];

const pct = (n: number | null | undefined) => (n === null || n === undefined ? '–' : `${String(n).replace('.', ',')} %`);

function Overview({ go }: { go: (t: string) => void }) {
  const o = useLoad(() => api.get('/api/cloud/console/overview'), []);
  const x = o.data;
  if (!x) return <Spinner />;
  const h = x.health;
  const checks: [boolean, string, string?][] = [
    [h.stripe_connected, 'Stripe is connected', 'Key under Agency → SaaS → Settings'],
    [h.webhook_set, 'Webhook-Secret ist hinterlegt', 'ohne Webhook entstehen keine Konten nach der Zahlung'],
    [h.signup_open, 'Anmeldung ist offen', 'Settings → Anmeldung'],
    [h.mail_ready, 'System-Mails are wirklich verschickt (Absender with SMTP or Mail-Dienst, not „nur speichern“)', 'Settings → Domain & Mail'],
    [!h.legal_open, 'Legal texts are fully filled in', `${h.legal_open} document(s) with open placeholders`],
    [!!h.cloud_domain, 'Cloud-Domain for <name>.domain gesetzt', 'optional – sonst pfadbasiert'],
    [!h.saas_signup_open, 'Die SaaS-Anmeldeseite (/signup) ist aus', 'in Cloud-Modus laufen Anmeldungen over /start'],
    [!!h.sites_domain, 'Custom domain for client websites set (PGHL_CLOUD_SITES_DOMAIN)', 'otherwise client websites are only reachable via their own verified domain – never under the login address'],
    [!!h.offsite_backup, 'Off-site-Backup ist eingerichtet', 'PGHL_BACKUP_S3_* and PGHL_BACKUP_KEY – Status under Agency → System'],
  ];
  return (
    <>
      <SortableGrid id="cloud-stats" className="stats" data-tour="cloud-stats">
        <Stat label="MRR" value={money(x.mrr_cents, x.currency)} sub={`ARR ${money(x.arr_cents, x.currency)}`} />
        <Stat label="Paying customers" value={x.paying} sub={`${x.total} accounts total, ${x.new_30d} new in 30 days`} />
        <Stat label="Trials" value={x.counts.trial} sub="No sales yet" />
        <Stat label="Trial → subscription" value={pct(x.trial.conversion_percent)} sub={`${x.trial.converted_90d} converted, ${x.trial.expired_90d} expired (90 days)`} />
        <Stat label="Churn (30 days)" value={pct(x.churn.rate_percent)} sub={`${x.churn.lost_30d} ended`} />
        <Stat label="Payment pending" value={x.counts.past_due + x.counts.read_only} sub={`${x.counts.read_only} of which read-only`} />
      </SortableGrid>
      <SortableGrid id="cloud.cards" className="grid2 saas-grid">
        <div className="card" data-tour="cloud-health">
          <h3 style={{ marginTop: 0 }}>Setup</h3>
          <ul className="cloud-checks">
            {checks.map(([ok, label, hint]) => (
              <li key={label} className={ok ? 'ok' : 'todo'}>
                <Icon name={ok ? 'ok' : 'pending'} size={18} />
                <div>
                  {label}
                  {!ok && hint && <div className="muted small">{hint}</div>}
                </div>
              </li>
            ))}
          </ul>
          <button className="btn secondary small" onClick={() => go('settings')}>
            Zu den Settings
          </button>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Clients je Tarif</h3>
          <div className="table-wrap">
<table className="t">
            <thead>
              <tr>
                <th>Tarif</th>
                <th>Konten</th>
                <th>MRR</th>
              </tr>
            </thead>
            <tbody>
              {x.plans.map((p: any) => (
                <tr key={p.key}>
                  <td>{p.name}</td>
                  <td>
                    {p.count}
                    {p.trialing ? <span className="muted small"> ({p.trialing} Test)</span> : null}
                  </td>
                  <td>{money(p.mrr_cents, x.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
</div>
          {x.failed_signups > 0 && (
            <p className="notice-warn" style={{ marginTop: 12 }}>
              {x.failed_signups} Anmeldung(en) mit Zahlung konnten nicht eingerichtet werden.{' '}
              <a href="#" onClick={(e) => (e.preventDefault(), go('signups'))}>
                Ansehen
              </a>
            </p>
          )}
        </div>
      </SortableGrid>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Letzte Ereignisse</h3>
        {x.events.length ? (
          <div className="table-wrap">
<table className="t">
            <tbody>
              {x.events.map((e: any) => (
                <tr key={e.id}>
                  <td className="nowrap muted">{dt(e.at)}</td>
                  <td>{e.tenant_name || <span className="muted">deleted account</span>}</td>
                  <td>{EVENTS[e.type] ?? e.type}</td>
                  <td className="muted small">{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
</div>
        ) : (
          <Empty>Nothing has happened yet.</Empty>
        )}
      </div>
    </>
  );
}

function TenantModal({ id, onClose, onChange }: { id: string; onClose: () => void; onChange: () => void }) {
  const session = useSession();
  const t = useLoad(() => api.get(`/api/cloud/console/tenants/${id}`), [id]);
  const [days, setDays] = useState('7');
  const [plan, setPlan] = useState('team');
  const [months, setMonths] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notes, setNotes] = useState<string | null>(null);
  const x = t.data;
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    if (await act(fn, ok)) {
      void t.reload();
      onChange();
    }
  };
  return (
    <Modal title={x ? x.name : 'Customer'} wide onClose={onClose}>
      {!x ? (
        <Spinner />
      ) : (
        <>
          <div className="row">
            <div className="grow">
              <p>
                <Badge tone={PHASE_TONE[x.phase] ?? 'gray'}>{x.phase_label}</Badge> {x.plan.name} · {x.plan.interval === 'year' ? 'yearly' : 'monthly'} · {x.billing === 'stripe' ? 'Stripe' : 'ohne Stripe'}
              </p>
              <p className="muted small">
                {x.email} · angelegt {d(x.created_at)}
                {x.trial_end && ` · Trial until ${d(x.trial_end)}`}
                {x.current_period_end && ` · Laufzeit bis ${d(x.current_period_end)}`}
                {x.deletion && ` · Deletion ${d(x.deletion.at)}`}
              </p>
              <p className="muted small">
                {x.users} Nutzer{x.entitlements.client_accounts ? `, ${x.clients} Clients-Accounts` : ''} · E-Mails {x.meters.emails.used.toLocaleString('de-DE')} · Support-Zugriff {x.support.active ? `bis ${d(x.support.until)}` : 'nicht freigegeben'}
              </p>
              {x.cancel_reason && (
                <p className="muted small">
                  Cancellation reason: {REASONS.find(([k]) => k === x.cancel_reason)?.[1] ?? x.cancel_reason}
                  {x.cancel_comment ? ` – „${x.cancel_comment}“` : ''}
                </p>
              )}
            </div>
          </div>
          <div className="actions" style={{ margin: '8px 0 14px' }}>
            <button
              className="btn"
              disabled={!x.support.active}
              title={x.support.active ? 'Open account in support' : 'The client has not granted support access'}
              onClick={async () => {
                const r = await act(() => api.post<{ location_id: string }>(`/api/cloud/console/tenants/${id}/open`, { reason: 'Support' }));
                if (r?.location_id) {
                  onClose();
                  session.switchLocation(r.location_id);
                }
              }}
            >
              <Icon name="eye" /> Open account
            </button>
          </div>
          <div className="grid2">
            <Field label="Extend trial (days)">
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Input value={days} onChange={setDays} />
                <button className="btn secondary" onClick={() => run(() => api.post(`/api/cloud/console/tenants/${id}/extend-trial`, { days: Number(days) }), 'Trial period extended.')}>
                  Extend
                </button>
              </div>
            </Field>
            <Field label="Change plan">
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Select value={plan} onChange={setPlan} options={PLANS} />
                <button className="btn secondary" onClick={() => run(() => api.post(`/api/cloud/console/tenants/${id}/plan`, { plan }), 'Plan changed')}>
                  Change
                </button>
              </div>
            </Field>
            <Field label="Tarif schenken (Monate, leer = unbefristet)">
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Input value={months} onChange={setMonths} placeholder="e.g. 3" />
                <button className="btn secondary" onClick={() => run(() => api.post(`/api/cloud/console/tenants/${id}/comp`, { plan, ...(months ? { months: Number(months) } : {}) }), 'Tarif geschenkt')}>
                  Schenken
                </button>
              </div>
            </Field>
            <Field label="Notiz (nur for dich)">
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Input value={notes ?? x.notes} onChange={setNotes} />
                <button className="btn secondary" disabled={notes === null} onClick={() => run(() => api.patch(`/api/cloud/console/tenants/${id}`, { notes }), 'Saved')}>
                  Save
                </button>
              </div>
            </Field>
          </div>
          <h4>Verlauf</h4>
          <div className="cloud-events">
            <div className="table-wrap">
<table className="t">
              <tbody>
                {x.events.map((e: any) => (
                  <tr key={e.id}>
                    <td className="nowrap muted">{dt(e.at)}</td>
                    <td>{EVENTS[e.type] ?? e.type}</td>
                    <td className="muted small">{e.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
</div>
          </div>
          <details style={{ marginTop: 14 }}>
            <summary>Delete account …</summary>
            <p className="muted small">Löscht alle Daten und Logins sofort und endgültig (der Kunde wird per E-Mail informiert, das Stripe-Abo ended).</p>
            <Field label={`Zur Bestätigung „${x.name}“ eintippen`}>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Input value={confirm} onChange={setConfirm} />
                <button
                  className="btn danger"
                  disabled={confirm !== x.name}
                  onClick={async () => {
                    if (await act(() => api.post(`/api/cloud/console/tenants/${id}/delete`, { confirm }), 'Deleted')) {
                      onChange();
                      onClose();
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </Field>
          </details>
        </>
      )}
    </Modal>
  );
}

function Customers() {
  const [q, setQ] = useState('');
  const [phase, setPhase] = useState('');
  const [plan, setPlan] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const list = useLoad(() => api.get(`/api/cloud/console/tenants?q=${encodeURIComponent(q)}&phase=${phase}&plan=${plan}&limit=200`), [q, phase, plan]);
  const x = list.data;
  return (
    <div className="card" data-tour="cloud-customers">
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div className="grow">
          <Field label="Search">
            <Input value={q} onChange={setQ} placeholder="Firma, E-Mail …" />
          </Field>
        </div>
        <div>
          <Field label="Status">
            <Select value={phase} onChange={setPhase} options={PHASES} />
          </Field>
        </div>
        <div>
          <Field label="Plan">
            <Select value={plan} onChange={setPlan} options={[['', 'Alle Tarife'], ...PLANS]} />
          </Field>
        </div>
        <a className="btn secondary" style={{ marginBottom: 12 }} href="/api/cloud/console/tenants.csv" download>
          <Icon name="csv" /> CSV
        </a>
      </div>
      {!x ? (
        <Spinner />
      ) : x.items.length ? (
        <div className="table-wrap">
<table className="t">
          <thead>
            <tr>
              <th>Firma</th>
              <th>Tarif</th>
              <th>Status</th>
              <th>MRR</th>
              <th>Testphase / Laufzeit</th>
              <th>Angelegt</th>
            </tr>
          </thead>
          <tbody>
            {x.items.map((r: any) => (
              <tr key={r.id} className="click" {...pressable(() => setOpen(r.id))}>
                <td>
                  {r.name}
                  <div className="muted small">{r.email}</div>
                </td>
                <td>
                  {r.plan_name}
                  <div className="muted small">{r.interval === 'year' ? 'yearly' : 'monthly'}</div>
                </td>
                <td>
                  <Badge tone={PHASE_TONE[r.phase] ?? 'gray'}>{r.phase_label}</Badge> {r.cancel_at_period_end && <Badge tone="yellow">cancelled</Badge>} {r.support && <Badge tone="purple">Support frei</Badge>}
                </td>
                <td className="nowrap">{r.mrr_cents ? money(r.mrr_cents) : '–'}</td>
                <td className="nowrap">{d(r.status === 'trialing' ? r.trial_end : r.current_period_end)}</td>
                <td className="nowrap">{d(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
</div>
      ) : (
        <Empty>Keine Clients gefunden.</Empty>
      )}
      {open && <TenantModal id={open} onClose={() => setOpen(null)} onChange={() => void list.reload()} />}
    </div>
  );
}

function Legal() {
  const l = useLoad(() => api.get<{ docs: { doc: string; title: string; version: number; body: string; open_placeholders: string[]; accepted: number; created_at: string }[] }>('/api/cloud/console/legal'), []);
  const [edit, setEdit] = useState<Record<string, string>>({});
  if (!l.data) return <Spinner />;
  return (
    <div data-tour="cloud-legal">
      <div className="notice-warn">
        Die Texte sind Vorlagen mit Platzhaltern und <strong>keine Rechtsberatung</strong>. Lass sie prüfen und trage deine Angaben unter Settings → Anbieter ein. Jede Änderung ist eine neue Version; Clients sehen sie als „bitte bestätigen“. Platzhalter: <code>{'{{operator.name}}'}</code>, <code>{'{{operator.address}}'}</code>, <code>{'{{customer.company}}'}</code>, <code>{'{{service}}'}</code>, <code>{'{{date}}'}</code>, <code>{'{{trial_days}}'}</code> …
      </div>
      {l.data.docs.map((x) => {
        const body = edit[x.doc] ?? x.body;
        return (
          <div className="card" key={x.doc}>
            <div className="saas-subtabs">
              <h3 style={{ marginTop: 0 }}>
                {x.title} <Badge>Version {x.version}</Badge> {x.open_placeholders.length > 0 && <Badge tone="yellow">{x.open_placeholders.length} Platzhalter offen</Badge>}
              </h3>
              <a href={`/cloud/legal/${x.doc}`} target="_blank" rel="noopener noreferrer">
                Seite ansehen
              </a>
            </div>
            {x.open_placeholders.length > 0 && <p className="muted small">Offen: {x.open_placeholders.map((p) => `{{${p}}}`).join(', ')}</p>}
            <Textarea value={body} onChange={(v) => setEdit({ ...edit, [x.doc]: v })} rows={12} className="mono" />
            <div className="actions" style={{ marginTop: 10 }}>
              <button
                className="btn"
                disabled={edit[x.doc] === undefined || edit[x.doc] === x.body}
                onClick={async () => {
                  if (await act(() => api.put(`/api/cloud/console/legal/${x.doc}`, { body: edit[x.doc] }), 'new Version veröffentlicht')) {
                    setEdit({ ...edit, [x.doc]: undefined as any });
                    void l.reload();
                  }
                }}
              >
                Publish as new version
              </button>
              <span className="muted small">{x.accepted} Clients haben diese Version confirmed</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Signups() {
  const s = useLoad(() => api.get<any[]>('/api/cloud/console/signups'), []);
  if (!s.data) return <Spinner />;
  return (
    <div className="card">
      <p className="muted small" style={{ marginTop: 0 }}>Offene Anmeldungen löscht das System nach 7 Tage, fehlgeschlagene nach 30 Tagen (Datenschutz).</p>
      {s.data.length ? (
        <div className="table-wrap">
<table className="t">
          <thead>
            <tr>
              <th>Wann</th>
              <th>Firma</th>
              <th>Tarif</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {s.data.map((r) => (
              <tr key={r.id}>
                <td className="nowrap">{dt(r.created_at)}</td>
                <td>
                  {r.company}
                  <div className="muted small">{r.email}</div>
                </td>
                <td>{r.plan_key}</td>
                <td>
                  <Badge tone={r.status === 'done' ? 'green' : r.status === 'failed' ? 'red' : 'gray'}>{r.status}</Badge>
                  {r.error && <div className="muted small">{r.error}</div>}
                </td>
                <td>
                  {r.status === 'failed' && (
                    <button className="btn small secondary" onClick={async () => (await act(() => api.post(`/api/cloud/console/signups/${r.id}/retry`, {}), 'Erneut versucht')) && s.reload()}>
                      Erneut einrichten
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
</div>
      ) : (
        <Empty>Keine Anmeldungen.</Empty>
      )}
    </div>
  );
}

export function CloudConsole() {
  // ?tab=waitlist (the admins' push notification about a new waitlist entry links there)
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'overview');
  return (
    <div className="cloud" data-tour="cloud-console">
      <div className="saas-subtabs">
        <Tabs
          tabs={[
            ['overview', 'Overview'],
            ['customers', 'Customers'],
            ['settings', 'Settings'],
            ['legal', 'Rechtliches'],
            ['signups', 'Anmeldungen'],
            ['abuse', 'Missbrauch'],
            ['waitlist', 'Warteliste'],
          ]}
          value={tab}
          onChange={setTab}
        />
        <div className="actions">
          <a className="btn small secondary" href="/cloud" target="_blank" rel="noopener noreferrer">
            Preisseite
          </a>
          <a className="btn small secondary" href="/start" target="_blank" rel="noopener noreferrer">
            Anmeldeseite
          </a>
        </div>
      </div>
      {tab === 'overview' && <Overview go={setTab} />}
      {tab === 'customers' && <Customers />}
      {tab === 'settings' && <CloudSettingsForm />}
      {tab === 'legal' && <Legal />}
      {tab === 'signups' && <Signups />}
      {tab === 'abuse' && <Slot name="cloud.abuse" />}
      {tab === 'waitlist' && <Slot name="cloud.waitlist" />}
    </div>
  );
}

