import { useState } from 'react';
import { api, currentLocation, dt, money } from '../api';
import { useT } from '../i18n';
import { Copy, Empty, Link, Select, Spinner, Stat, useLoad } from '../ui';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Online-Shop → Abgebrochen (modules/store-extras.ts, docs/store.md#abandoned-carts): carts with an e-mail address and no paid order,
 * their value and the link that restores the cart; the reminder itself is the workflow trigger checkout.abandoned. The batch link
 * prints the packing slips of every paid order that still has to go out.
 */
export function ShopAbandoned() {
  const t = useT('parity');
  const [days, setDays] = useState('30');
  const list = useLoad(() => api.get<any>(`/api/store/abandoned?days=${days}`), [days]);
  return (
    <>
      <div className="row shop-filter" style={{ alignItems: 'center' }}>
        <Select
          value={days}
          onChange={setDays}
          aria={t('Period')}
          options={[
            ['7', t('Last 7 days')],
            ['30', t('Last 30 days')],
            ['90', t('Last 90 days')],
          ]}
        />
        <a className="btn small secondary" href={`/api/store/packing-slips?open=1&locationId=${currentLocation()}`} target="_blank" rel="noreferrer">
          {t('Packing slips of all open orders')}
        </a>
      </div>
      {!list.data ? (
        <Spinner />
      ) : !list.data.count ? (
        <Empty>{t('No abandoned carts in this period.')}</Empty>
      ) : (
        <>
          <SortableGrid id="shop-abandoned.stats" className="shop-stats">
            <Stat label={t('Abandoned carts')} value={list.data.count} />
            <Stat label={t('Value (net)')} value={money(list.data.value_cents, list.data.currency)} />
          </SortableGrid>
          <div className="card shop-scroll">
            <table className="t">
              <thead>
                <tr>
                  <th>{t('Last')}</th>
                  <th>{t('Contact')}</th>
                  <th>{t('Items')}</th>
                  <th className="num">{t('Value')}</th>
                  <th>{t('Reminded')}</th>
                  <th>{t('Link to the cart')}</th>
                </tr>
              </thead>
              <tbody>
                {list.data.carts.map((c: any) => (
                  <tr key={c.id}>
                    <td className="muted">{dt(c.updated_at)}</td>
                    <td>{c.contact_id ? <Link to={`contacts/${c.contact_id}`}>{c.contact_name || c.email}</Link> : c.email}</td>
                    <td className="small">{c.items.map((i: any) => `${i.qty} × ${i.name}`).join(', ')}</td>
                    <td className="num">{money(c.value_cents, list.data.currency)}</td>
                    <td>{c.reminded ? t('Yes') : t('No')}</td>
                    <td>
                      <Copy text={c.recovery_url} label={t('Copy')} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
