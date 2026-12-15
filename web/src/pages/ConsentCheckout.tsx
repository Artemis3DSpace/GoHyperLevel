import { useEffect, useState } from 'react';
import { api, dt } from '../api';
import { Badge, Check, Empty, Field, Input, Select, Spinner, act, useLoad } from '../ui';
import { LegalNotice } from './ConsentKit';

/** Settings → Einwilligung & Recht → Checkout: the German rules for the buy page (button, AGB box, Widerruf, waiver) and the stored proof. */

const TYPES: [string, string][] = [
  ['none', 'No withdrawal notice (e.g. B2B or free)'],
  ['digital', 'Digital content – waiver of withdrawal via checkbox'],
  ['service', 'Service – request immediate performance via checkbox'],
  ['physical', 'Physical goods with shipping – 14 days withdrawal, no checkbox'],
];
const KIND: Record<string, string> = { digital: 'Digital content', service: 'Service' };

export function CheckoutLaw() {
  const { data, reload } = useLoad(() => api.get('/api/checkout-law/settings'), []);
  const list = useLoad(() => api.get<any[]>('/api/checkout-law/acceptances?limit=100'), []);
  const [s, setS] = useState<any>();
  useEffect(() => {
    if (data) setS(data.settings);
  }, [data]);
  if (!s) return <Spinner />;
  const set = (patch: any) => setS({ ...s, ...patch });
  const save = async () => {
    const r = await act(() => api.put('/api/checkout-law/settings', s), 'Saved');
    if (r) (setS(r.settings), void reload());
  };
  const productType = (id: string) => s.products[id] ?? '';
  const setProduct = (id: string, v: string) => {
    const next = { ...s.products };
    if (v) next[id] = v;
    else delete next[id];
    set({ products: next });
  };
  return (
    <>
      <LegalNotice />
      <div className="card" data-tour="law-settings">
        <h2>Checkout compliance rules</h2>
        <p className="muted">
          For checkout pages (/buy) and payment links: the order button states the payment obligation, terms &amp; conditions are accepted via required checkbox, and for digital content and services immediate performance before the withdrawal period ends is expressly confirmed. Both are saved with timestamp, text version and truncated IP on the order.
        </p>
        <Check checked={s.enabled} onChange={(v) => set({ enabled: v })} label={<strong>Apply rules on checkout pages</strong>} tour="law-enabled" />
        <div className="grid2">
          <Field label="Order button text" hint="Must contain ‘payable’ / ‘with obligation to pay’ wording.">
            <Input value={s.button_text} onChange={(v) => set({ button_text: v })} />
          </Field>
          <Field label="Terms &amp; Conditions URL" hint="Leave blank: no T&amp;Cs checkbox.">
            <Input value={s.terms_url} onChange={(v) => set({ terms_url: v })} placeholder="https://…" />
          </Field>
          <Field label="Withdrawal policy URL" hint={data.links.withdrawal ? `Leave blank: ${data.links.withdrawal}` : 'Leave blank: once company details are entered under “Legal texts”, checkout links to the hosted policy.'}>
            <Input value={s.withdrawal_url} onChange={(v) => set({ withdrawal_url: v })} placeholder="https://…" />
          </Field>
          <Field label="Default for products">
            <Select value={s.content_type} onChange={(v) => set({ content_type: v })} options={TYPES} />
          </Field>
        </div>
        <Check checked={s.confirmation_mail} onChange={(v) => set({ confirmation_mail: v })} label="Send confirmation email with T&amp;Cs / withdrawal details after purchase (durable medium)" />
        <p className="muted small">
          Waiver checkbox wording (digital content): “{data.waiver.digital}”
        </p>
        <p className="muted small">
          VAT notice on the page follows the invoice settings (“small-business VAT scheme” under § 19 UStG or “incl. statutory VAT”).
        </p>
      </div>

      {data.products.length > 0 && (
        <div className="card" data-tour="law-products">
          <h3>Override per product</h3>
          <div className="table-wrap">
            <table className="t">
              <thead><tr><th>Product</th><th>Type</th></tr></thead>
              <tbody>
                {data.products.map((p: any) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td><Select value={productType(p.id)} onChange={(v) => setProduct(p.id, v)} options={TYPES} placeholder="Same as default" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p><button className="btn" onClick={save} data-tour="law-save">Save</button></p>

      <div className="card" data-tour="law-acceptances">
        <h3>Saved acceptances</h3>
        {!list.data?.length ? (
          <Empty>No orders with acceptance yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="t">
              <thead><tr><th>When</th><th>Product</th><th>Email</th><th>T&amp;Cs</th><th>Withdrawal waiver</th></tr></thead>
              <tbody>
                {list.data.map((a) => (
                  <tr key={a.id}>
                    <td className="small" style={{ whiteSpace: 'nowrap' }}>{dt(a.created_at)}</td>
                    <td>{a.product_name || '–'}</td>
                    <td className="small">{a.email || '–'}</td>
                    <td>{a.terms_version ? <Badge tone="green">V{a.terms_version}</Badge> : <Badge>–</Badge>}</td>
                    <td>{a.waiver_kind ? <Badge tone="green">{KIND[a.waiver_kind] ?? a.waiver_kind}</Badge> : <Badge>–</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
