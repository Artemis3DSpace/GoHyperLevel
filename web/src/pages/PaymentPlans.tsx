import { useState } from 'react';
import { Icon } from '../icons';
import { api, d, dt, money } from '../api';
import { Check, Empty, Field, Input, Link, Modal, PageHead, Select, Spinner, Stat, Tabs, act, confirmAsk, useLoad } from '../ui';
import { ACCESS_LABEL, Callout, Facts, Item, Panel, Progress, StatusBadge, euroText, parseEuro } from './CreatorKit';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Ratenzahlung: payment plans on one-time products (the buyer picks "3 × 99 €" on the buy page; Stripe collects the instalments
 * and stops by itself) and the purchases with their progress. Docs: docs/payment-plans.md.
 */

const ON_DEFAULT: [string, string][] = [
  ['pause', 'Pause access (restored once paid)'],
  ['revoke', 'Revoke access'],
  ['keep', 'Keep access (notify only)'],
];
const FILTERS: [string, string][] = [
  ['', 'View All Purchases'],
  ['active', 'Active'],
  ['defaulted', 'Defaulted'],
  ['completed', 'Completed'],
  ['canceled', 'Ended'],
];

const every = (interval: string, n: number) => (interval === 'week' ? (n === 1 ? 'weekly' : `every ${n} weeks`) : n === 1 ? 'monthly' : n === 12 ? 'yearly' : `every ${n} months`);

function PlanDialog({ plan, products, productId, onClose, onSaved }: { plan?: any; products: any[]; productId?: string; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    product_id: plan?.product_id ?? productId ?? products[0]?.id ?? '',
    name: plan?.name ?? '',
    installments: String(plan?.installments ?? 3),
    interval: plan?.interval ?? 'month',
    interval_count: String(plan?.interval_count ?? 1),
    amount: euroText(plan?.amount_cents),
    first: euroText(plan?.first_amount_cents),
    on_default: plan?.on_default ?? 'pause',
    active: plan ? !!plan.active : true,
  });
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const amount = parseEuro(f.amount);
  const first = f.first.trim() ? parseEuro(f.first) : null;
  const n = Math.round(Number(f.installments));
  const count = Math.round(Number(f.interval_count));
  const prod = products.find((p) => p.id === f.product_id);
  const problem = !prod
    ? 'Please choose a product.'
    : !(n >= 2 && n <= 60)
      ? 'Instalments: 2 to 60.'
      : !(count >= 1 && count <= (f.interval === 'week' ? 52 : 12))
        ? f.interval === 'week' ? 'Interval: 1 to 52 weeks.' : 'Interval: 1 to 12 months.'
        : amount === null || amount < 50
          ? 'Instalment: at least €0.50.'
          : f.first.trim() && (first === null || first < 50)
            ? 'First instalment: at least €0.50 – or leave blank.'
            : '';
  const total = amount === null || !(n >= 2) ? null : (first ?? amount) + (n - 1) * amount;
  const price = prod ? Math.round(prod.price_cents * (1 + (Number(prod.tax_rate) || 0) / 100)) : null;
  const save = async () => {
    const body = { product_id: f.product_id, name: f.name, installments: n, interval: f.interval, interval_count: count, amount_cents: amount, first_amount_cents: first, on_default: f.on_default, active: f.active };
    const r = await act(() => (plan ? api.patch(`/api/payment-plans/${plan.id}`, body) : api.post('/api/payment-plans', body)), 'Plan saved');
    if (r) {
      onSaved();
      onClose();
    }
  };
  return (
    <Modal
      title={plan ? 'Edit payment plan' : 'New payment plan'}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={!!problem} onClick={save} data-tour="plan-save">
            Save
          </button>
        </>
      }
    >
      {plan && <Callout tone="info">Existing purchases keep the terms they were bought under. The change applies to new purchases.</Callout>}
      <Field label="Product *" hint="Payment plans are available for one-time products, not subscriptions.">
        <Select value={f.product_id} onChange={(v) => set({ product_id: v })} options={products.map((p) => [p.id, `${p.name} · ${money(p.price_cents, p.currency)}`] as [string, string])} />
      </Field>
      <Field label="Name (optional)" hint="Shown on the checkout page instead of the default description, e.g. “Pay in 3 easy instalments”.">
        <Input value={f.name} onChange={(v) => set({ name: v })} maxLength={120} />
      </Field>
      <div className="cr-form-row">
        <Field label="Number of instalments *">
          <Input type="number" min={2} max={60} value={f.installments} onChange={(v) => set({ installments: v })} />
        </Field>
        <Field label="Amount per instalment (gross) *">
          <Input inputMode="decimal" value={f.amount} onChange={(v) => set({ amount: v })} placeholder="99.00" />
        </Field>
      </div>
      <div className="cr-form-row">
        <Field label="Interval">
          <Input type="number" min={1} max={f.interval === 'week' ? 52 : 12} value={f.interval_count} onChange={(v) => set({ interval_count: v })} />
        </Field>
        <Field label="Unit">
          <Select value={f.interval} onChange={(v) => set({ interval: v })} options={[['month', 'Month(s)'], ['week', 'Week(s)']]} />
        </Field>
      </div>
      <Field label="Different first instalment (optional)" hint="e.g. a higher deposit. Empty = equal instalments.">
        <Input inputMode="decimal" value={f.first} onChange={(v) => set({ first: v })} placeholder="150.00" />
      </Field>
      <Field label="If an instalment cannot be collected">
        <Select value={f.on_default} onChange={(v) => set({ on_default: v })} options={ON_DEFAULT} />
      </Field>
      <Check checked={f.active} onChange={(v) => set({ active: v })} label="Offer on checkout page" />
      {problem ? (
        <p className="cr-err">{problem}</p>
      ) : (
        <Callout tone="info">
          <strong>
            {first && first !== amount ? `${money(first)} + ${n - 1} × ${money(amount!)}` : `${n} × ${money(amount!)}`} {every(f.interval, count)}
          </strong>{' '}
          · total {money(total!)}
          {price !== null && total !== null && total < price && <p className="small">Warning: the total is below the product price ({money(price)}).</p>}
          {price !== null && total !== null && total > price && <p className="small">The total is above the one-off price ({money(price)}) – an instalment surcharge. That is allowed, but must be clear on the purchase page.</p>}
        </Callout>
      )}
    </Modal>
  );
}

function PurchaseDialog({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data, reload } = useLoad(() => api.get(`/api/payment-plans/subscriptions/${id}`), [id]);
  if (!data)
    return (
      <Modal title="Instalment purchase" onClose={onClose}>
        <Spinner />
      </Modal>
    );
  const s = data;
  const toggle = async (on: boolean) => {
    if (await act(() => api.post(`/api/payment-plans/subscriptions/${id}/access`, { on }), on ? 'Access resumed' : 'Access paused')) {
      reload();
      onChanged();
    }
  };
  const cancel = async () => {
    if (!confirmAsk(`End the payment plan? Stripe will then collect no further instalments (paid so far: ${s.paid_count} of ${s.installments}).`)) return;
    if (await act(() => api.post(`/api/payment-plans/subscriptions/${id}/cancel`), 'Payment plan ended')) {
      reload();
      onChanged();
    }
  };
  const ended = s.status === 'completed' || s.status === 'canceled';
  return (
    <Modal
      title="Instalment purchase"
      wide
      onClose={onClose}
      footer={
        <>
          {s.contact_id && s.access === 'active' && s.status !== 'completed' && (
            <button className="btn secondary" onClick={() => toggle(false)}>
              Pause access
            </button>
          )}
          {s.contact_id && s.access !== 'active' && (
            <button className="btn secondary" onClick={() => toggle(true)}>
              Resume access
            </button>
          )}
          {!ended && (
            <button className="btn danger" onClick={cancel}>
              End plan
            </button>
          )}
        </>
      }
    >
      <Facts
        rows={[
          ['Contact', s.contact_id ? <Link to={`contacts/${s.contact_id}`}>{s.contact?.name || 'Open Contact'}</Link> : 'not assigned yet'],
          ['Product', s.product_name],
          ['Plan', s.label],
          ['Status', <StatusBadge key="s" status={s.status} />],
          ['Access', ACCESS_LABEL[s.access] ?? s.access],
          ['Paid', `${s.paid_count} of ${s.installments} instalments · ${money(s.paid_cents, s.currency)} of ${money(s.total_cents, s.currency)}`],
          ['Open', money(s.open_cents, s.currency)],
          ['Started', d(s.started_at)],
          ['Completed', s.completed_at ? d(s.completed_at) : ''],
          ['Failed attempts', s.failed_count ? `${s.failed_count} (last ${dt(s.last_failed_at)})` : ''],
          ['Reason', s.default_reason],
        ]}
      />
      <Progress value={s.paid_count} max={s.installments} label="Paid instalments" />
      <h4 style={{ margin: '18px 0 8px' }}>Paid instalments</h4>
      {s.payments.length ? (
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Instalment</th>
                <th>Amount</th>
                <th>Paid on</th>
                <th>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {s.payments.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.number}</td>
                  <td>{money(p.amount_cents, s.currency)}</td>
                  <td>{dt(p.paid_at)}</td>
                  <td>{p.invoice_id ? <Link to={`invoices/${p.invoice_id}`}>Open invoice</Link> : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">No instalments paid yet.</p>
      )}
      {s.jobs.some((j: any) => j.status !== 'done') && (
        <Callout tone="warn">
          <strong>Pending background tasks</strong>
          <ul>
            {s.jobs
              .filter((j: any) => j.status !== 'done')
              .map((j: any, i: number) => (
                <li key={i}>
                  {j.kind === 'cancel_at' ? 'Set end after the last instalment in Stripe' : j.kind} – attempt {j.attempts}, next {dt(j.next_at)}
                  {j.error ? ` (${j.error})` : ''}
                </li>
              ))}
          </ul>
        </Callout>
      )}
    </Modal>
  );
}

export function PaymentPlans({ tab: tabParam }: { tab?: string }) {
  const [tab, setTab] = useState(tabParam === 'plans' ? 'plans' : 'purchases');
  const stripe = useLoad(() => api.get('/api/stripe'), []);
  const products = useLoad(() => api.get<any[]>('/api/products'), []);
  const plans = useLoad(() => api.get<any[]>('/api/payment-plans'), []);
  const [status, setStatus] = useState('');
  const subs = useLoad(() => api.get<any[]>(`/api/payment-plans/subscriptions${status ? `?status=${status}` : ''}`), [status]);
  const all = useLoad(() => api.get<any[]>('/api/payment-plans/subscriptions?limit=500'), []);
  const [editing, setEditing] = useState<{ plan?: any; productId?: string } | null>(null);
  const [open, setOpen] = useState('');
  const oneTime = (products.data ?? []).filter((p) => !p.recurring);
  const count = (s: string) => (all.data ?? []).filter((x) => x.status === s).length;
  const openCents = (all.data ?? []).filter((x) => x.status === 'active' || x.status === 'defaulted').reduce((a, x) => a + (x.open_cents || 0), 0);
  const refresh = () => {
    plans.reload();
    subs.reload();
    all.reload();
  };
  const remove = async (p: any) => {
    if (!confirmAsk(`Delete plan “${p.name || p.label}”? Existing purchases continue under their original terms.`)) return;
    if (await act(() => api.del(`/api/payment-plans/${p.id}`), 'Plan deleted')) refresh();
  };
  const byProduct = oneTime.map((p) => ({ product: p, plans: (plans.data ?? []).filter((x) => x.product_id === p.id) }));

  return (
    <div className="cr cr-plans">
      <PageHead title="Payment plans" sub="Customers pay in instalments – Stripe collects each instalment and stops after the last one. Access follows payment.">
        <button className="btn" data-tour="plans-new" disabled={!oneTime.length} onClick={() => setEditing({})}>
          <Icon name="repeat" /> New payment plan
        </button>
      </PageHead>
      {stripe.data && !stripe.data.connected && (
        <Callout tone="warn" tour="plans-stripe">
          <strong>Stripe is not connected yet.</strong> Instalments run through Stripe subscriptions – add your key under <Link to="settings/stripe">Settings → Stripe</Link> and set up the webhook (see guide).
        </Callout>
      )}
      <SortableGrid id="plans-stats" className="stats" data-tour="plans-stats">
        <Stat label="Active purchases" value={count('active')} />
        <Stat label="Defaulted" value={count('defaulted')} sub={count('defaulted') ? 'resolve payment' : undefined} />
        <Stat label="Completed" value={count('completed')} />
        <Stat label="Outstanding (active + defaulted)" value={money(openCents)} />
      </SortableGrid>
      <Tabs
        tabs={[
          ['purchases', `Purchases${all.data ? ` (${all.data.length})` : ''}`],
          ['plans', 'Blueprints'],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'purchases' && (
        <Panel title="Instalment purchases" sub="Who has paid how far? One click shows the paid instalments." wide tour="plans-purchases" actions={<Select value={status} onChange={setStatus} aria="Status" options={FILTERS} />}>
          {subs.loading && !subs.data ? (
            <Spinner />
          ) : subs.data?.length ? (
            <div className="cr-list">
              {subs.data.map((s) => (
                <Item
                  key={s.id}
                  tone={s.status === 'defaulted' ? 'bad' : s.status === 'completed' ? 'ok' : undefined}
                  onClick={() => setOpen(s.id)}
                  side={
                    <>
                      <StatusBadge status={s.status} />
                      {s.access !== 'active' && <span className="badge yellow">{ACCESS_LABEL[s.access]}</span>}
                    </>
                  }
                >
                  <strong>{s.contact?.name || 'Contact pending'}</strong> · {s.product_name}
                  <div className="cr-sub">
                    {s.label} · {s.paid_count} of {s.installments} instalments paid ({money(s.paid_cents, s.currency)}) · since {d(s.started_at)}
                  </div>
                  <Progress value={s.paid_count} max={s.installments} label="Paid instalments" />
                </Item>
              ))}
            </div>
          ) : (
            <Empty>{status ? 'No purchases with this status.' : 'No instalment purchases yet. Create a plan – it then appears on the product purchase page.'}</Empty>
          )}
        </Panel>
      )}
      {tab === 'plans' && (
        <div className="cr-panels" data-tour="plans-list">
          {!oneTime.length && !products.loading && (
            <Panel title="No one-off product yet" wide>
              <Empty action={<Link to="products" className="btn">Go to products</Link>}>Instalments are available for products with a one-off price. Create one first.</Empty>
            </Panel>
          )}
          {byProduct.map(({ product, plans: list }) => (
            <Panel
              key={product.id}
              title={product.name}
              sub={`One-off price ${money(product.price_cents, product.currency)}${product.tax_rate ? ` + ${product.tax_rate}% VAT` : ''}`}
              actions={
                <button className="btn small secondary" onClick={() => setEditing({ productId: product.id })}>
                  + Plan
                </button>
              }
            >
              {list.length ? (
                <div className="cr-list">
                  {list.map((p) => (
                    <Item
                      key={p.id}
                      onClick={() => setEditing({ plan: p })}
                      side={
                        <>
                          {!p.active && <span className="badge gray">off</span>}
                          <button
                            className="btn small ghost danger-text"
                            onClick={(e) => {
                              e.stopPropagation();
                              void remove(p);
                            }}
                          >
                            Delete
                          </button>
                        </>
                      }
                    >
                      <strong>{p.name || p.label}</strong>
                      <div className="cr-sub">
                        {p.name ? `${p.label} · ` : ''}total {money(p.total_cents, p.currency)} · {p.running} active · {p.completed} completed · {p.defaulted} defaulted
                      </div>
                    </Item>
                  ))}
                </div>
              ) : (
                <p className="muted">No plan yet – customers pay one-off.</p>
              )}
            </Panel>
          ))}
        </div>
      )}
      {editing && <PlanDialog plan={editing.plan} productId={editing.productId} products={oneTime} onClose={() => setEditing(null)} onSaved={refresh} />}
      {open && <PurchaseDialog id={open} onClose={() => setOpen('')} onChanged={refresh} />}
    </div>
  );
}
