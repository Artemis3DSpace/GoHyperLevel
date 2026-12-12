import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api, d, dt, money } from '../api';
import { Badge, Check, Copy, Empty, Field, Input, Link, Modal, PageHead, Select, Spinner, Stat, Tabs, Textarea, act, confirmAsk, useLoad } from '../ui';
import { Callout, Facts, Fold, Item, Panel, StatusBadge, euroText, parseEuro } from './CreatorKit';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Collections: failed subscription and instalment payments (cases, reminders with a link to the billing page, access pause),
 * overdue invoices (payment reminder, 1st and 2nd notice with fees and default interest, approval or automatic) and the
 * billing page customers use to update their card. Docs: docs/dunning.md (API module name).
 */

const numList = (s: string) => [...new Set(s.split(/[\s,;]+/).map((x) => Number(x)).filter((x) => Number.isFinite(x) && x >= 0))].sort((a, b) => a - b);
const listText = (a: number[] | undefined) => (a ?? []).join(', ');

// --- cases of failed subscription payments -------------------------------------------------------------------------------------

function CaseDialog({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data, reload } = useLoad(() => api.get(`/api/dunning/cases/${id}`), [id]);
  if (!data)
    return (
      <Modal title="Payment failure" onClose={onClose}>
        <Spinner />
      </Modal>
    );
  const c = data;
  const run = async (path: string, ok: string, body: any = {}) => {
    if (await act(() => api.post(`/api/dunning/cases/${id}/${path}`, body), ok)) {
      reload();
      onChanged();
    }
  };
  const live = c.status === 'open' || c.status === 'failed';
  return (
    <Modal
      title="Payment failure"
      wide
      onClose={onClose}
      footer={
        live ? (
          <>
            <button className="btn secondary" onClick={() => run('remind', 'Reminder sent')} data-tour="case-remind">
              Send reminder
            </button>
            {c.stripe_invoice && (
              <button className="btn secondary" onClick={() => run('retry', 'Payment retried')}>
                Retry payment now
              </button>
            )}
            {c.contact?.id && c.product_id && (
              <button className="btn secondary" onClick={() => run('access', c.access_paused ? 'Access resumed' : 'Access paused', { on: !!c.access_paused })}>
                {c.access_paused ? 'Resume access' : 'Pause access'}
              </button>
            )}
            <button
              className="btn secondary"
              onClick={() => {
                const reason = window.prompt('Why are you closing this case? (e.g. “paid by bank transfer”)', '');
                if (reason !== null) void run('close', 'Case closed', { reason });
              }}
            >
              Close case
            </button>
          </>
        ) : undefined
      }
    >
      <Facts
        rows={[
          ['Contact', c.contact?.id ? <Link to={`contacts/${c.contact.id}`}>{c.contact.name || 'Open Contact'}</Link> : 'Unassigned'],
          ['Product', c.product_name],
          ['Amount', money(c.amount_cents, c.currency)],
          ['Status', <StatusBadge key="s" status={c.status} />],
          ['Attempts', c.attempts],
          ['First failure', dt(c.first_failed_at)],
          ['Next attempt', c.next_attempt_at ? dt(c.next_attempt_at) : ''],
          ['Access', c.access_paused ? 'paused' : 'active'],
          ['Reason', c.reason],
          ['Paid again', c.recovered_at ? dt(c.recovered_at) : ''],
          ['Closed', c.closed_reason],
        ]}
      />
      <h4 style={{ margin: '16px 0 8px' }}>History</h4>
      <div className="cr-list">
        {c.events.map((e: any, i: number) => (
          <Item key={i}>
            <strong>{EVENT_LABEL[e.kind] ?? e.kind}</strong> <span className="muted small">{dt(e.at)}</span>
            {e.detail && <div className="cr-sub">{e.detail}</div>}
          </Item>
        ))}
        {!c.events.length && <p className="muted">No entries yet.</p>}
      </div>
    </Modal>
  );
}
const EVENT_LABEL: Record<string, string> = { opened: 'Case opened', failed: 'Payment failed', reminder: 'Reminder sent', retry: 'Retried', final: 'Permanently failed', recovered: 'Paid again', closed: 'Closed', access_off: 'Access paused', access_on: 'Access resumed', card_updated: 'Card updated' };

function BillingLinkDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [pick, setPick] = useState<any>(null);
  const [link, setLink] = useState<{ url: string; expires_at: string; sent?: string } | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) return setFound([]);
    const t = setTimeout(() => api.get(`/api/contacts?q=${encodeURIComponent(q.trim())}&limit=6`).then((r) => setFound(r.contacts ?? r ?? [])).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q]);
  const make = async (send?: 'email' | 'sms') => {
    const r = await act(() => api.post('/api/dunning/billing-link', { contact_id: pick.id, ...(send ? { send } : {}) }), send ? 'Sent' : undefined);
    if (r) setLink(r);
  };
  return (
    <Modal title="Billing management link" onClose={onClose}>
      <p className="cr-hint">The link opens a page where the person can manage payment method, invoices and subscription themselves — no login. It applies only to this person and expires.</p>
      {!pick ? (
        <>
          <Field label="Find contact">
            <Input value={q} onChange={setQ} placeholder="Name or email" autoFocus />
          </Field>
          <div className="cr-list">
            {found.map((c: any) => (
              <Item key={c.id} onClick={() => setPick(c)}>
                <strong>{[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email}</strong>
                <div className="cr-sub">{c.email}</div>
              </Item>
            ))}
          </div>
        </>
      ) : (
        <>
          <Item side={<button className="btn small secondary" onClick={() => (setPick(null), setLink(null))}>Change</button>}>
            <strong>{[pick.first_name, pick.last_name].filter(Boolean).join(' ') || pick.email}</strong>
            <div className="cr-sub">{pick.email}</div>
          </Item>
          <div className="actions" style={{ margin: '12px 0' }}>
            <button className="btn" onClick={() => make()}>
              Create link
            </button>
            <button className="btn secondary" onClick={() => make('email')} disabled={!pick.email}>
              Send by email
            </button>
            <button className="btn secondary" onClick={() => make('sms')} disabled={!pick.phone}>
              Send by SMS
            </button>
          </div>
          {link && (
            <Callout tone="info">
              <p>
                <span className="cr-code">{link.url}</span> <Copy text={link.url} />
              </p>
              <p className="small muted">Valid until {d(link.expires_at)}.{link.sent ? ` Sent via ${link.sent === 'email' ? 'Email' : 'SMS'}.` : ''}</p>
            </Callout>
          )}
        </>
      )}
    </Modal>
  );
}

function CasesTab({ overview, reloadOverview }: { overview: any; reloadOverview: () => void }) {
  const [status, setStatus] = useState('live');
  const cases = useLoad(() => api.get<any[]>('/api/dunning/cases?limit=200'), []);
  const [open, setOpen] = useState('');
  const [linking, setLinking] = useState(false);
  const list = (cases.data ?? []).filter((c) => (status === 'live' ? c.status === 'open' || c.status === 'failed' : status === 'all' ? true : c.status === status));
  const o = overview?.cases;
  return (
    <>
      <SortableGrid id="dunning-stats" className="stats" data-tour="dunning-stats">
        <Stat label="Open cases" value={o?.open ?? '–'} sub="Stripe is still retrying" />
        <Stat label="Permanently failed" value={o?.failed ?? '–'} sub={o?.failed ? 'Access paused per settings' : undefined} />
        <Stat label="Revenue at risk" value={o ? money(o.at_risk_cents) : '–'} />
        <Stat label="Recovered in 30 days" value={o ? `${o.recovered_30d} · ${money(o.recovered_cents)}` : '–'} />
      </SortableGrid>
      {overview && !overview.stripe.connected && (
        <Callout tone="warn">
          <strong>Stripe is not connected.</strong> Without the Stripe webhook, collections cannot see failed payments. Connect Stripe under <Link to="settings/stripe">Settings → Stripe</Link>; the required events are listed in the guide.
        </Callout>
      )}
      {overview && overview.stripe.connected && !overview.settings.sub_enabled && <Callout tone="warn">Subscription-payment collections is turned off (Settings tab).</Callout>}
      <Panel
        title="Failed payments for subscriptions and instalments"
        sub="Who has not paid? Each case gets reminders with a link so the person can update their card themselves."
        wide
        tour="dunning-cases"
        actions={
          <>
            <Select value={status} onChange={setStatus} options={[['live', 'Open and failed'], ['recovered', 'Paid again'], ['closed', 'Closed'], ['all', 'All']]} />
            <button className="btn secondary" data-tour="dunning-link" onClick={() => setLinking(true)}>
              <Icon name="link" /> Create billing link
            </button>
          </>
        }
      >
        {cases.loading && !cases.data ? (
          <Spinner />
        ) : list.length ? (
          <div className="cr-list">
            {list.map((c) => (
              <Item
                key={c.id}
                tone={c.status === 'failed' ? 'bad' : c.status === 'open' ? 'warn' : c.status === 'recovered' ? 'ok' : undefined}
                onClick={() => setOpen(c.id)}
                side={
                  <>
                    <StatusBadge status={c.status} />
                    {c.access_paused && <Badge tone="yellow">Access paused</Badge>}
                  </>
                }
              >
                <strong>{c.contact?.name || 'Unknown contact'}</strong> · {c.product_name || 'Subscription'} · {money(c.amount_cents, c.currency)}
                <div className="cr-sub">
                  Since {d(c.first_failed_at)} · {c.attempts} attempt{c.attempts === 1 ? '' : 's'}
                  {c.next_attempt_at ? ` · next ${dt(c.next_attempt_at)}` : ''}
                  {c.reason ? ` · ${c.reason}` : ''}
                </div>
              </Item>
            ))}
          </div>
        ) : (
          <Empty>{status === 'live' ? 'No open failed payments — good.' : 'No cases in this view.'}</Empty>
        )}
      </Panel>
      {open && <CaseDialog id={open} onClose={() => setOpen('')} onChanged={() => (cases.reload(), reloadOverview())} />}
      {linking && <BillingLinkDialog onClose={() => setLinking(false)} />}
    </>
  );
}

// --- overdue invoices ----------------------------------------------------------------------------------------------------------

function NoticeDialog({ notice, onClose, onChanged }: { notice: any; onClose: () => void; onChanged: () => void }) {
  const [subject, setSubject] = useState(notice.subject);
  const [body, setBody] = useState(notice.body);
  const live = notice.status === 'pending' || notice.status === 'failed';
  const dirty = subject !== notice.subject || body !== notice.body;
  const done = (ok: string) => () => {
    onChanged();
    onClose();
    return ok;
  };
  const send = async () => {
    if (dirty && !(await act(() => api.patch(`/api/dunning/notices/${notice.id}`, { subject, body })))) return;
    if (await act(() => api.post(`/api/dunning/notices/${notice.id}/send`), 'Reminder sent')) done('')();
  };
  return (
    <Modal
      title={`${notice.label} · Invoice ${notice.invoice_number}`}
      wide
      onClose={onClose}
      footer={
        <>
          <a className="btn secondary" href={notice.pdf_url} target="_blank" rel="noreferrer">
            View PDF
          </a>
          {live && (
            <>
              <button className="btn secondary" onClick={async () => (await act(() => api.post(`/api/dunning/notices/${notice.id}/dismiss`), 'Discarded')) && done('')()}>
                Discard
              </button>
              <button className="btn" data-tour="notice-send" onClick={send}>
                {dirty ? 'Save and send' : 'Send now'}
              </button>
            </>
          )}
          {notice.status === 'sent' && (
            <button className="btn secondary" onClick={async () => confirmAsk('Send the same reminder again?') && (await act(() => api.post(`/api/dunning/notices/${notice.id}/resend`), 'Sent again')) && done('')()}>
              Send again
            </button>
          )}
        </>
      }
    >
      <Facts
        rows={[
          ['Contact', notice.contact?.name],
          ['Status', <StatusBadge key="s" status={notice.status} />],
          ['Invoice', money(notice.principal_cents, notice.currency)],
          ['Prior reminder fees', notice.prior_fee_cents ? money(notice.prior_fee_cents, notice.currency) : ''],
          ['Late Fee', notice.fee_cents ? money(notice.fee_cents, notice.currency) : ''],
          ['Default interest', notice.interest_cents ? `${money(notice.interest_cents, notice.currency)} (${String(notice.interest_rate).replace('.', ',')} % p. a.)` : ''],
          ['Flat fee (§ 288 (5) BGB)', notice.flat_fee_cents ? money(notice.flat_fee_cents, notice.currency) : ''],
          ['Total', <strong key="t">{money(notice.total_cents, notice.currency)}</strong>],
          ['Payment deadline', notice.deadline_at ? d(notice.deadline_at) : ''],
          ['Days Overdue', notice.days_overdue],
          ['Sent', notice.sent_at ? dt(notice.sent_at) : ''],
          ['Error', notice.error],
        ]}
      />
      <Field label="Subject">
        <Input value={subject} onChange={setSubject} disabled={!live} maxLength={300} />
      </Field>
      <Field label="Text" hint="Amounts and deadline appear in the PDF; you may edit the text.">
        <Textarea value={body} onChange={setBody} disabled={!live} rows={12} />
      </Field>
    </Modal>
  );
}

function InvoicesTab({ overview, reloadOverview, goSettings }: { overview: any; reloadOverview: () => void; goSettings: () => void }) {
  const pending = useLoad(() => api.get<any[]>('/api/dunning/notices?status=pending&limit=100'), []);
  const sent = useLoad(() => api.get<any[]>('/api/dunning/notices?status=sent&limit=30'), []);
  const invoices = useLoad(() => api.get<any[]>('/api/dunning/invoices'), []);
  const [open, setOpen] = useState<any>(null);
  const [preview, setPreview] = useState<{ due: any[] } | null>(null);
  const mode = overview?.settings.invoice_mode ?? 'off';
  const refresh = () => {
    pending.reload();
    sent.reload();
    invoices.reload();
    reloadOverview();
  };
  const check = async () => {
    const r = await act(() => api.post('/api/dunning/run', { dry_run: true }));
    if (r) setPreview(r);
  };
  const prepare = async (inv: any, now: boolean) => {
    if (now && !confirmAsk(`Send the next reminder for invoice ${inv.number} to ${inv.contact.name} now?`)) return;
    if (await act(() => api.post(`/api/dunning/invoices/${inv.id}/notice`, { send: now }), now ? 'Reminder sent' : 'Draft ready for approval')) refresh();
  };
  const hold = async (inv: any, on: boolean) => {
    const reason = on ? window.prompt('Reason for the reminder hold (e.g. “payment arrangement”)', '') : '';
    if (reason === null) return;
    if (await act(() => api.post(`/api/dunning/invoices/${inv.id}/hold`, { on, reason }), on ? 'Reminder hold set' : 'Reminder hold lifted')) refresh();
  };
  return (
    <>
      <Callout tone={mode === 'off' ? 'warn' : 'info'} tour="dunning-mode">
        {mode === 'off' && (
          <>
            <strong>Invoice collections is off.</strong> It sends nothing until you turn it on — first with approval, later automatically if you prefer.{' '}
          </>
        )}
        {mode === 'approval' && (
          <>
            <strong>With approval:</strong> Due reminders wait here until you review and send them.{' '}
          </>
        )}
        {mode === 'auto' && (
          <>
            <strong>Automatic:</strong> Due reminders go out immediately. A reminder hold per invoice is possible.{' '}
          </>
        )}
        <button className="btn small secondary" onClick={goSettings}>
          Settings
        </button>{' '}
        <button className="btn small secondary" onClick={check} data-tour="dunning-check">
          Review now (dry run)
        </button>
      </Callout>
      <div className="cr-panels two">
        <Panel title="Awaiting approval" sub="Check amounts, edit the text, send or discard." tour="dunning-approval">
          {pending.data?.length ? (
            <div className="cr-list">
              {pending.data.map((n) => (
                <Item key={n.id} tone="warn" onClick={() => setOpen(n)} side={<strong>{money(n.total_cents, n.currency)}</strong>}>
                  <strong>{n.label}</strong> · Invoice {n.invoice_number}
                  <div className="cr-sub">
                    {n.contact?.name} · {n.days_overdue} days overdue
                  </div>
                </Item>
              ))}
            </div>
          ) : (
            <Empty>Nothing awaiting approval.</Empty>
          )}
        </Panel>
        <Panel title="Overdue invoices" sub="Open invoices past their due date." tour="dunning-invoices">
          {invoices.data?.length ? (
            <div className="cr-list">
              {invoices.data.map((inv) => (
                <Item
                  key={inv.id}
                  tone={inv.held ? undefined : inv.level >= 2 ? 'bad' : 'warn'}
                  side={
                    <>
                      {inv.held ? (
                        <button className="btn small secondary" onClick={() => hold(inv, false)}>
                          Lift reminder hold
                        </button>
                      ) : (
                        <>
                          {inv.next_label && inv.last_status !== 'pending' && (
                            <button className="btn small secondary" onClick={() => prepare(inv, false)}>
                              Draft: {inv.next_label}
                            </button>
                          )}
                          {inv.next_label && inv.last_status !== 'pending' && (
                            <button className="btn small" onClick={() => prepare(inv, true)}>
                              Send now
                            </button>
                          )}
                          <button className="btn small secondary" onClick={() => hold(inv, true)}>
                            Reminder hold
                          </button>
                        </>
                      )}
                    </>
                  }
                >
                  <strong>{inv.number}</strong> · {inv.contact.name} · {money(inv.total_cents, inv.currency)}
                  <div className="cr-sub">
                    {inv.days_overdue} days overdue ·{' '}
                    {inv.last_status === 'pending'
                      ? `${inv.level_label} awaiting approval`
                      : `Stage: ${inv.level_label}${inv.next_label ? ` · next ${inv.next_label} (${money(inv.next_total_cents, inv.currency)})` : ' · all stages complete'}`}
                    {inv.held ? ' · Reminder hold' : ''}
                  </div>
                </Item>
              ))}
            </div>
          ) : (
            <Empty>No overdue invoices.</Empty>
          )}
        </Panel>
        <Panel title="Recently sent" wide>
          {sent.data?.length ? (
            <div className="cr-list">
              {sent.data.map((n) => (
                <Item key={n.id} onClick={() => setOpen(n)} side={<StatusBadge status={n.status} />}>
                  <strong>{n.label}</strong> · Invoice {n.invoice_number} · {n.contact?.name}
                  <div className="cr-sub">
                    {dt(n.sent_at)} · {money(n.total_cents, n.currency)}
                  </div>
                </Item>
              ))}
            </div>
          ) : (
            <Empty>No reminders sent yet.</Empty>
          )}
        </Panel>
      </div>
      {open && <NoticeDialog notice={open} onClose={() => setOpen(null)} onChanged={refresh} />}
      {preview && (
        <Modal title="Dry run" onClose={() => setPreview(null)}>
          <p className="cr-hint">This is how collections would work now — nothing was sent or created.</p>
          {preview.due.length ? (
            <div className="cr-list">
              {preview.due.map((n: any) => (
                <Item key={n.invoice_id} tone={n.held ? undefined : 'warn'}>
                  <strong>{n.label}</strong> · Invoice {n.number}
                  <div className="cr-sub">
                    {n.days_overdue} days overdue · {money(n.total_cents ?? 0)}
                    {n.held ? ' · Reminder hold – skipped' : ''}
                  </div>
                </Item>
              ))}
            </div>
          ) : (
            <Empty>No reminder is due right now.</Empty>
          )}
        </Modal>
      )}
    </>
  );
}

// --- the billing page: what customers may do ----------------------------------------------------------------------------------

function BillingTab() {
  const products = useLoad(() => api.get<any[]>('/api/dunning/products'), []);
  const [linking, setLinking] = useState(false);
  const save = async (p: any, patch: any) => {
    if (await act(() => api.put(`/api/dunning/products/${p.id}`, patch), 'Saved')) products.reload();
  };
  return (
    <>
      <Callout tone="info" tour="billing-intro">
        Customers manage their subscription on a dedicated page: change payment method, view invoices, pause, cancel or switch plan — no login, via a personal link. The link appears in collection emails, in the member area (“My subscription”), and from you at the click of a button. Here you set per subscription what is allowed.{' '}
        <button className="btn small secondary" onClick={() => setLinking(true)}>
          Create link
        </button>
      </Callout>
      <Panel title="Subscriptions and what customers may do" wide tour="billing-products">
        {products.loading && !products.data ? (
          <Spinner />
        ) : products.data?.length ? (
          <div className="cr-list">
            {products.data.map((p) => (
              <Item key={p.id}>
                <strong>{p.name}</strong> <span className="muted">· {money(p.price_cents, p.currency)} / {p.recurring === 'year' ? 'Year' : 'Month'}</span>
                <div className="cr-form-row" style={{ marginTop: 10 }}>
                  <Check checked={p.allow_cancel} onChange={(v) => save(p, { allow_cancel: v })} label="Cancellation allowed" />
                  <Check checked={p.allow_pause} onChange={(v) => save(p, { allow_pause: v })} label="Pause allowed" />
                  <Field label="Cancellation takes effect">
                    <Select value={p.cancel_mode} onChange={(v) => save(p, { cancel_mode: v })} options={[['period_end', 'At the end of the paid period'], ['now', 'Immediately']]} />
                  </Field>
                </div>
                {products.data!.length > 1 && (
                  <Field label="Allow plan changes to" hint="Only other active subscriptions in the same currency.">
                    <div className="cr-chips">
                      {products.data!
                        .filter((x) => x.id !== p.id && x.currency === p.currency)
                        .map((x) => {
                          const on = p.switch_to.includes(x.id);
                          return (
                            <button key={x.id} type="button" className="cr-chip" aria-pressed={on} style={on ? { background: 'var(--brand-soft)', borderColor: 'var(--brand)' } : undefined} onClick={() => save(p, { switch_to: on ? p.switch_to.filter((y: string) => y !== x.id) : [...p.switch_to, x.id] })}>
                              {on ? '✓ ' : ''}
                              {x.name}
                            </button>
                          );
                        })}
                    </div>
                  </Field>
                )}
              </Item>
            ))}
          </div>
        ) : (
          <Empty action={<Link to="products" className="btn">Go to products</Link>}>No subscription product yet. Create a product with monthly or yearly payment.</Empty>
        )}
      </Panel>
      {linking && <BillingLinkDialog onClose={() => setLinking(false)} />}
    </>
  );
}

// --- settings -----------------------------------------------------------------------------------------------------------------------

function SettingsTab() {
  const { data, reload } = useLoad(() => api.get('/api/dunning/settings'), []);
  const [s, setS] = useState<any>(null);
  useEffect(() => {
    if (data) setS(JSON.parse(JSON.stringify(data.settings)));
  }, [data]);
  if (!s) return <Spinner />;
  const sub = s.sub;
  const inv = s.inv;
  const setSub = (p: any) => setS({ ...s, sub: { ...sub, ...p } });
  const setInv = (p: any) => setS({ ...s, inv: { ...inv, ...p } });
  const setLevel = (i: number, p: any) => setInv({ levels: inv.levels.map((l: any, j: number) => (j === i ? { ...l, ...p } : l)) });
  const save = async () => {
    const r = await act(() => api.put('/api/dunning/settings', s), 'Settings saved');
    if (r) {
      setS(r.settings);
      reload();
    }
  };
  const reset = (part: 'sub' | 'inv') => confirmAsk('Reset to defaults?') && setS({ ...s, [part]: JSON.parse(JSON.stringify(data.defaults[part])) });
  return (
    <>
      <div className="cr-panels two">
        <Panel title="Subscription and installment payments" sub="What happens when a payment fails." tour="dunning-settings-sub" actions={<button className="btn small secondary" onClick={() => reset('sub')}>Defaults</button>}>
          <Check checked={sub.enabled} onChange={(v) => setSub({ enabled: v })} label="Collections for subscription payments enabled" />
          <Field label="Repeated collection attempts" hint={sub.retry_mode === 'stripe' ? 'Stripe retries itself (Smart Retries). Set count and window in the Stripe Dashboard under Settings → Subscriptions and emails → Failed payments.' : 'HyperLevel retries the open invoice itself on the days you set. Then turn off Stripe retries.'}>
            <Select value={sub.retry_mode} onChange={(v) => setSub({ retry_mode: v })} options={[['stripe', 'Stripe (Smart Retries)'], ['own', 'HyperLevel (custom days)']]} />
          </Field>
          {sub.retry_mode === 'own' && (
            <Field label="Retries on day … after the failure" hint="Numbers separated by commas, e.g. 1, 3, 5, 7">
              <Input value={listText(sub.retry_days)} onChange={(v) => setSub({ retry_days: numList(v) })} />
            </Field>
          )}
          <Field label="Reminders on day … (0 = immediately)" hint="Email with the link to billing management. Numbers separated by commas, e.g. 0, 3, 7">
            <Input value={listText(sub.reminder_days)} onChange={(v) => setSub({ reminder_days: numList(v) })} />
          </Field>
          <Check checked={sub.send_sms} onChange={(v) => setSub({ send_sms: v })} label="Also remind by SMS" />
          <div className="cr-form-row">
            <Field label="Pause access after … days" hint="0 = only when Stripe gives up">
              <Input type="number" min={0} max={90} value={sub.final_after_days} onChange={(v) => setSub({ final_after_days: Math.max(0, Number(v) || 0) })} />
            </Field>
            <Field label="When permanently failed">
              <Select value={sub.access_on_final} onChange={(v) => setSub({ access_on_final: v })} options={[['pause', 'Pause access'], ['keep', 'Keep access']]} />
            </Field>
          </div>
          <Check checked={sub.cancel_on_final} onChange={(v) => setSub({ cancel_on_final: v })} label="Also cancel the subscription in Stripe" />
          <div className="cr-form-row">
            <Field label="Update card via">
              <Select value={sub.billing_method} onChange={(v) => setSub({ billing_method: v })} options={[['setup', 'HyperLevel page + Stripe Checkout'], ['portal', 'Stripe customer portal']]} />
            </Field>
            <Field label="Link valid (days)">
              <Input type="number" min={1} max={90} value={sub.link_days} onChange={(v) => setSub({ link_days: Math.max(1, Number(v) || 30) })} />
            </Field>
          </div>
          <Fold title="Email and SMS copy">
            <p className="cr-hint">Placeholders: {'{{dunning.url}}'}, {'{{dunning.amount}}'}, {'{{dunning.product}}'}, {'{{dunning.days_left}}'}, {'{{contact.first_name|}}'}, {'{{location.name}}'}</p>
            {(
              [
                ['email', 'First message'],
                ['reminder', 'Reminder'],
                ['final', 'Access paused'],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <Field label={`${label}: Subject`}>
                  <Input value={sub[`${k}_subject`]} onChange={(v) => setSub({ [`${k}_subject`]: v })} maxLength={300} />
                </Field>
                <Field label={`${label}: Text`}>
                  <Textarea value={sub[`${k}_body`]} onChange={(v) => setSub({ [`${k}_body`]: v })} rows={7} />
                </Field>
              </div>
            ))}
            <Field label="SMS text">
              <Textarea value={sub.sms_body} onChange={(v) => setSub({ sms_body: v })} rows={3} />
            </Field>
          </Fold>
        </Panel>
        <Panel title="Invoices: reminders and collections" sub="Stages, fees and default interest for overdue invoices." tour="dunning-settings-inv" actions={<button className="btn small secondary" onClick={() => reset('inv')}>Defaults</button>}>
          <Field label="Operations" hint="Start with approval: nothing goes out until you have seen it.">
            <Select value={inv.mode} onChange={(v) => setInv({ mode: v })} options={[['off', 'Off'], ['approval', 'With approval'], ['auto', 'Send automatically']]} />
          </Field>
          <div className="cr-form-row">
            <Field label="Minimum gap between notices (days)">
              <Input type="number" min={1} max={60} value={inv.min_gap_days} onChange={(v) => setInv({ min_gap_days: Math.max(1, Number(v) || 7) })} />
            </Field>
            <Field label="Only invoices from (€)" hint="Skip small amounts — counts the still-open amount">
              <Input inputMode="decimal" value={euroText(inv.min_amount_cents)} onChange={(v) => setInv({ min_amount_cents: parseEuro(v) ?? 0 })} />
            </Field>
          </div>
          <Check checked={inv.sms} onChange={(v) => setInv({ sms: v })} label="Also notify by SMS" />
          <h4 style={{ margin: '14px 0 8px' }}>Stages</h4>
          {inv.levels.map((l: any, i: number) => (
            <Fold key={l.key} title={`${i + 1}. ${l.label} – ${l.days} days after due date${l.fee_cents ? `, ${money(l.fee_cents)} fee` : ''}`}>
              <Field label="Name">
                <Input value={l.label} onChange={(v) => setLevel(i, { label: v })} maxLength={80} />
              </Field>
              <div className="cr-form-row">
                <Field label="Days after due date">
                  <Input type="number" min={1} max={365} value={l.days} onChange={(v) => setLevel(i, { days: Math.max(1, Number(v) || 1) })} />
                </Field>
                <Field label="Late fee (€)">
                  <Input inputMode="decimal" value={euroText(l.fee_cents)} onChange={(v) => setLevel(i, { fee_cents: parseEuro(v) ?? 0 })} />
                </Field>
                <Field label="Payment deadline (days)">
                  <Input type="number" min={1} max={60} value={l.deadline_days} onChange={(v) => setLevel(i, { deadline_days: Math.max(1, Number(v) || 7) })} />
                </Field>
              </div>
              <Field label="Subject">
                <Input value={l.subject} onChange={(v) => setLevel(i, { subject: v })} maxLength={300} />
              </Field>
              <Field label="Text" hint="Placeholders: {{invoice.number}}, {{invoice.total}}, {{invoice.due}}, {{invoice.url}}, {{notice.total}}, {{notice.fee}}, {{notice.prior_fees}}, {{notice.fees}}, {{notice.deadline}}, {{notice.pdf_url}}">
                <Textarea value={l.body} onChange={(v) => setLevel(i, { body: v })} rows={9} />
              </Field>
            </Fold>
          ))}
          <Check checked={inv.carry_fees !== false} onChange={(v) => setInv({ carry_fees: v })} label="Claim prior reminder fees in later notices" />
          <p className="muted small" style={{ margin: '2px 0 0 24px' }}>The 2nd reminder then lists any unpaid fee from the 1st and claims it too. Turn off if each stage’s fee already includes the sum to date.</p>
          <h4 style={{ margin: '14px 0 8px' }}>Default interest (§ 288 BGB)</h4>
          <Check checked={inv.interest.enabled} onChange={(v) => setInv({ interest: { ...inv.interest, enabled: v } })} label="Calculate default interest" />
          {inv.interest.enabled && (
            <>
              <div className="cr-form-row">
                <Field label="Base rate (% p. a.)" hint="Bundesbank — changes on 1 January and 1 July. Keep this up to date.">
                  <Input inputMode="decimal" value={String(inv.interest.base_rate).replace('.', ',')} onChange={(v) => setInv({ interest: { ...inv.interest, base_rate: Number(v.replace(',', '.')) || 0 } })} />
                </Field>
                <Field label="Consumer uplift (%)" hint="Statutory 5">
                  <Input inputMode="decimal" value={String(inv.interest.b2c_margin).replace('.', ',')} onChange={(v) => setInv({ interest: { ...inv.interest, b2c_margin: Number(v.replace(',', '.')) || 0 } })} />
                </Field>
                <Field label="Business uplift (%)" hint="Statutory 9">
                  <Input inputMode="decimal" value={String(inv.interest.b2b_margin).replace('.', ',')} onChange={(v) => setInv({ interest: { ...inv.interest, b2b_margin: Number(v.replace(',', '.')) || 0 } })} />
                </Field>
              </div>
              <div className="cr-form-row">
                <Field label="Customer treated as">
                  <Select value={inv.interest.customer_type} onChange={(v) => setInv({ interest: { ...inv.interest, customer_type: v } })} options={[['auto', 'Automatic (company on contact = business)'], ['b2c', 'Always consumer'], ['b2b', 'Always business']]} />
                </Field>
                <Field label="Interest from stage">
                  <Select value={String(inv.interest.from_level)} onChange={(v) => setInv({ interest: { ...inv.interest, from_level: Number(v) } })} options={inv.levels.map((l: any, i: number) => [String(i + 1), `${i + 1}. ${l.label}`] as [string, string])} />
                </Field>
              </div>
              <div className="cr-form-row">
                <Field label="Flat fee for businesses (€)" hint="§ 288 (5) BGB: €40, businesses only">
                  <Input inputMode="decimal" value={euroText(inv.b2b_flat_fee_cents)} onChange={(v) => setInv({ b2b_flat_fee_cents: parseEuro(v) ?? 0 })} />
                </Field>
                <Field label="Flat fee from stage">
                  <Select value={String(inv.flat_fee_from_level)} onChange={(v) => setInv({ flat_fee_from_level: Number(v) })} options={inv.levels.map((l: any, i: number) => [String(i + 1), `${i + 1}. ${l.label}`] as [string, string])} />
                </Field>
              </div>
            </>
          )}
          <Callout tone="warn">This is not legal advice. Fees and interest must match the contract; for consumers, late fees are only permitted at the level of actual costs.</Callout>
        </Panel>
      </div>
      <div className="actions" style={{ marginTop: 14 }}>
        <button className="btn" data-tour="dunning-save" onClick={save}>
          Save settings
        </button>
      </div>
    </>
  );
}

export function Collections({ tab: tabParam }: { tab?: string }) {
  const [tab, setTab] = useState(['cases', 'invoices', 'billing', 'settings'].includes(tabParam ?? '') ? tabParam! : 'cases');
  const overview = useLoad(() => api.get('/api/dunning/overview'), []);
  const pending = overview.data?.notices.pending ?? 0;
  // Canonical UI route is /app/collections (legacy /app/dunning still loads this page).
  useEffect(() => {
    if (!location.pathname.startsWith('/app/dunning')) return;
    const rest = location.pathname.replace(/^\/app\/dunning\/?/, '') || (tabParam ? tabParam : '');
    history.replaceState(null, '', `/app/collections${rest ? `/${rest}` : ''}${location.search}`);
    window.dispatchEvent(new Event('pghl:nav'));
  }, [tabParam]);
  return (
    <div className="cr cr-collections">
      <PageHead title="Collections" sub="Catch failed subscription and instalment payments, follow up on overdue invoices politely and in a compliant way — and let customers manage their own subscription.">
        <Link to="payment-plans" className="btn secondary">
          Payment plans
        </Link>
      </PageHead>
      <Tabs
        tabs={[
          ['cases', 'Failed payments'],
          ['invoices', `Invoices${pending ? ` (${pending})` : ''}`],
          ['billing', 'Billing portal'],
          ['settings', 'Settings'],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'cases' && <CasesTab overview={overview.data} reloadOverview={overview.reload} />}
      {tab === 'invoices' && <InvoicesTab overview={overview.data} reloadOverview={overview.reload} goSettings={() => setTab('settings')} />}
      {tab === 'billing' && <BillingTab />}
      {tab === 'settings' && <SettingsTab />}
    </div>
  );
}
