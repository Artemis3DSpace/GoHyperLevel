import { useEffect, useState } from 'react';
import { api, dt, money } from '../api';
import { Icon } from '../icons';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, act, confirmAsk, useLoad } from '../ui';

/**
 * Apps → Accounting: live sync with Lexware Office or sevDesk. Connect with the API key (sealed on the server, never shown
 * again), choose the mapping, test the connection; finalised invoices and credit notes go over by themselves, payments come
 * back every two hours. Queue with retry and the error log below. Server: modules/books-sync.ts, docs/integrations.md.
 */

type Json = Record<string, any>;
type Provider = 'lexware' | 'sevdesk';

const STATUS: Record<string, [string, 'gray' | 'green' | 'red' | 'blue' | 'yellow']> = {
  pending: ['waiting', 'blue'],
  running: ['running', 'blue'],
  retry: ['retry scheduled', 'yellow'],
  done: ['transferred', 'green'],
  failed: ['Error', 'red'],
  skipped: ['skipped', 'gray'],
};
const BLURB: Record<Provider, string> = {
  lexware:
    'Every finalised invoice is booked in Lexware Office as a receipt – with your invoice number, customer, one line per tax rate and your PDF. Lexware does not create a second invoice.',
  sevdesk:
    'Every finalised invoice is created in sevDesk with your number, customer and all line items and marked as sent (without actually sending it). Credit notes become sevDesk credit notes.',
};

export function BooksSync() {
  const st = useLoad(() => api.get<Json>('/api/books-sync'), []);
  const jobs = useLoad(() => api.get<Json[]>('/api/books-sync/jobs?limit=50'), []);
  const log = useLoad(() => api.get<Json[]>('/api/books-sync/log?limit=50'), []);
  const [edit, setEdit] = useState<Provider | null>(null);
  const [backfill, setBackfill] = useState(false);
  const [busy, setBusy] = useState('');
  const reload = () => (st.reload(), jobs.reload(), log.reload());
  const run = async (key: string, fn: () => Promise<any>, ok?: string) => {
    setBusy(key);
    const r = await act(fn, ok);
    setBusy('');
    reload();
    return r;
  };
  if (st.error) return <Empty>{st.error}</Empty>;
  if (!st.data) return <Spinner />;
  const s = st.data;
  const active: Provider | '' = s.connected ? s.provider : '';
  const counts: Json = s.counts ?? {};
  return (
    <div className="books" data-tour="books-sync">
      <p className="muted">
        Invoices stay in HyperLevel – your accounting package receives them automatically: finalised invoices and credit notes go across immediately, incoming payments come back and are recorded here as payments. The API key is stored encrypted and never shown again.
      </p>
      <div className="books-providers">
        {(s.providers as Json[]).map((p) => {
          const on = active === p.key;
          const other = !!active && !on;
          return (
            <div className="card books-provider" key={p.key} data-tour={`books-${p.key}`}>
              <div className="books-head">
                <span className="integ-ico">
                  <Icon name="invoices" size={18} />
                </span>
                <strong>{p.name}</strong>
                {on ? (
                  <Badge tone={!s.enabled ? 'gray' : s.last_test_ok === false || counts.failed ? 'red' : 'green'}>
                    {!s.enabled ? 'paused' : s.last_test_ok === false ? 'Test failed' : counts.failed ? `${counts.failed} errors` : 'connected'}
                  </Badge>
                ) : (
                  <Badge>not connected</Badge>
                )}
              </div>
              <p className="small">{BLURB[p.key as Provider]}</p>
              {on && s.last_test_at && (
                <p className="muted small">
                  Last test {dt(s.last_test_at)}: {s.last_test_result}
                </p>
              )}
              {on && s.last_pull_at && <p className="muted small">Payments last reconciled {dt(s.last_pull_at)}</p>}
              <div className="books-actions">
                <button className={on ? 'btn secondary' : 'btn'} disabled={other} title={other ? 'Another programme is already connected' : undefined} onClick={() => setEdit(p.key)}>
                  {on ? 'Settings' : 'Connect'}
                </button>
                {on && (
                  <>
                    <button className="btn secondary" disabled={!!busy} onClick={() => run('test', () => api.post('/api/books-sync/test'), 'Connection OK')}>
                      Test connection
                    </button>
                    <button className="btn secondary" disabled={!!busy || !s.options.pull_payments} onClick={() => run('pull', () => api.post('/api/books-sync/pull'), 'Payments reconciled')}>
                      <Icon name="refresh" /> Reconcile payments
                    </button>
                    <button className="btn secondary" disabled={!!busy} onClick={() => setBackfill(true)}>
                      Transfer older invoices
                    </button>
                    <button
                      className="btn ghost"
                      disabled={!!busy}
                      onClick={() =>
                        confirmAsk(`${p.name} disconnect? Documents already transferred stay there; new ones will no longer go across.`) &&
                        run('del', () => api.del('/api/books-sync'), 'Disconnected')
                      }
                    >
                      Disconnect
                    </button>
                  </>
                )}
              </div>
              <p className="muted small">
                {p.key_help}{' '}
                <a href={p.docs} target="_blank" rel="noreferrer noopener">
                  API docs ↗
                </a>
              </p>
            </div>
          );
        })}
      </div>

      {active && (
        <div className="card" data-tour="books-queue">
          <div className="books-head">
            <h2 style={{ margin: 0 }}>Transfers</h2>
            <span className="muted small">
              {counts.done ?? 0} transferred · {(counts.pending ?? 0) + (counts.running ?? 0) + (counts.retry ?? 0)} in progress · {counts.failed ?? 0} errors
            </span>
          </div>
          {!jobs.data ? (
            <Spinner />
          ) : !jobs.data.length ? (
            <p className="muted">Nothing transferred yet – the next finalised invoice goes across automatically.</p>
          ) : (
            <div className="table-wrap">
              <table className="t">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Note</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {jobs.data.map((j) => (
                    <tr key={j.id}>
                      <td>
                        {j.kind === 'credit_note' ? 'Credit note' : 'Invoice'} {j.number}
                        <div className="muted small">{dt(j.created_at)}</div>
                      </td>
                      <td>{money(j.total_cents, j.currency)}</td>
                      <td>
                        <Badge tone={STATUS[j.status]?.[1] ?? 'gray'}>{STATUS[j.status]?.[0] ?? j.status}</Badge>
                        {j.status === 'retry' && <div className="muted small">next attempt {dt(j.next_at)}</div>}
                      </td>
                      <td className="small">{j.last_error || (j.remote_id ? `ID ${j.remote_id}` : '')}</td>
                      <td>
                        {['failed', 'retry', 'skipped'].includes(j.status) && (
                          <button className="btn secondary" disabled={!!busy} onClick={() => run(`retry-${j.id}`, () => api.post(`/api/books-sync/jobs/${j.id}/retry`), 'Retry started')}>
                            Try again
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {active && (
        <div className="card" data-tour="books-log">
          <h2>Log</h2>
          {!log.data?.length ? (
            <p className="muted">No entries yet.</p>
          ) : (
            <ul className="books-log">
              {log.data.map((l) => (
                <li key={l.id} className={l.level === 'error' ? 'err' : ''}>
                  <span className="muted small">{dt(l.created_at)}</span> <Badge tone={l.level === 'error' ? 'red' : 'gray'}>{l.level === 'error' ? 'Error' : 'Info'}</Badge> {l.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {edit && <ConnectModal provider={edit} state={s} onClose={() => setEdit(null)} onSaved={reload} />}
      {backfill && <BackfillModal onClose={() => setBackfill(false)} onDone={reload} />}
    </div>
  );
}

function ConnectModal({ provider, state, onClose, onSaved }: { provider: Provider; state: Json; onClose: () => void; onSaved: () => void }) {
  const def = (state.providers as Json[]).find((p) => p.key === provider)!;
  const same = state.provider === provider && state.connected;
  const [key, setKey] = useState('');
  const [o, setO] = useState<Json>(same ? state.options : { ...state.options, contact_match: 'auto' });
  const [enabled, setEnabled] = useState<boolean>(same ? state.enabled : true);
  const [busy, setBusy] = useState(false);
  useEffect(() => setKey(''), [provider]);
  const set = (k: string, v: unknown) => setO({ ...o, [k]: v });
  const save = async (test: boolean) => {
    setBusy(true);
    const r = await act(() => api.put('/api/books-sync', { provider, enabled, options: o, ...(key ? { api_key: key } : {}) }), test ? undefined : 'Saved');
    if (r && test) await act(() => api.post('/api/books-sync/test'), 'Connection OK');
    setBusy(false);
    onSaved();
    if (r) onClose();
  };
  return (
    <Modal
      title={`Connect ${def.name}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn secondary" disabled={busy || (!same && !key)} onClick={() => save(false)}>
            Save
          </button>
          <button className="btn" disabled={busy || (!same && !key)} onClick={() => save(true)}>
            Save & test
          </button>
        </>
      }
    >
      <div className="books-form" data-tour="books-connect">
        <Field label={def.key_label} hint={def.key_help}>
          <Input type="password" autoComplete="off" value={key} onChange={setKey} placeholder={same ? `•••••••• saved (${state.hint})` : 'Paste key'} />
        </Field>
        <Check checked={enabled} onChange={setEnabled} label="Transfer automatically (off = paused, nothing goes across)" />
        <h4>Mapping</h4>
        <div className="grid2">
          <Field label="Customer in accounting" hint="Only the saved link, then customer number, then email – otherwise the customer is created.">
            <Select
              value={o.contact_match}
              onChange={(v) => set('contact_match', v)}
              options={provider === 'lexware' ? [['auto', 'Match or create customers'], ['collective', 'Collective customer (no customer data)']] : [['auto', 'Match or create customers']]}
            />
          </Field>
          <Field label="Custom field with the customer number" hint="Key of the custom contact field (migration fills customer_number)">
            <Input value={o.customer_number_field} onChange={(v) => set('customer_number_field', v)} placeholder="customer_number" />
          </Field>
          {provider === 'lexware' && (
            <Field label="Posting category (ID)" hint="Default: income. Other IDs come from GET /v1/posting-categories.">
              <Input value={o.category_id} onChange={(v) => set('category_id', v)} />
            </Field>
          )}
          {provider === 'sevdesk' && (
            <>
              <Field label="Contact person (sevDesk user ID)" hint="Blank = set automatically on test">
                <Input value={o.sev_user_id} onChange={(v) => set('sev_user_id', v)} />
              </Field>
              <Field label="Unit for line items (ID)" hint="1 = piece">
                <Input value={o.unity_id} onChange={(v) => set('unity_id', v)} />
              </Field>
            </>
          )}
        </div>
        <Check checked={!!o.push_credit_notes} onChange={(v) => set('push_credit_notes', v)} label="Transfer credit notes and cancellation invoices" />
        <Check checked={!!o.pull_payments} onChange={(v) => set('pull_payments', v)} label="Pull incoming payments back and record them here as payments (every 2 hours)" />
        {provider === 'lexware' && <Check checked={!!o.attach_pdf} onChange={(v) => set('attach_pdf', v)} label="Attach the invoice PDF to the receipt" />}
        {provider === 'sevdesk' && <Check checked={!!o.mark_sent} onChange={(v) => set('mark_sent', v)} label="Mark as sent in sevDesk (nothing is actually sent)" />}
        <p className="muted small">Only finalised documents are transferred – never twice: each invoice has exactly one job, and the invoice number is looked up before creating.</p>
      </div>
    </Modal>
  );
}

function BackfillModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [since, setSince] = useState(`${new Date().getFullYear()}-01-01`);
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      title="Transfer older invoices"
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn"
            disabled={busy || !/^\d{4}-\d\d-\d\d$/.test(since)}
            onClick={async () => {
              setBusy(true);
              const r = await act(() => api.post<Json>('/api/books-sync/backfill', { since }));
              setBusy(false);
              if (r) {
                onDone();
                onClose();
              }
            }}
          >
            Transfer
          </button>
        </>
      }
    >
      <Field label="Invoice date from" hint="Finalised invoices from this date that are not linked anywhere yet (at most 200 at once).">
        <Input type="date" value={since} onChange={setSince} />
      </Field>
    </Modal>
  );
}
