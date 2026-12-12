import { useEffect, useState } from 'react';
import { api, dt } from '../api';
import { Empty, Field, Input, Select, Spinner, act, confirmAsk, useLoad } from '../ui';
import { HygieneBox, AddressCheck, SettingsBox } from './DeliverabilityTools';
import { Kpi, LevelBadge, RateBar, de, pct } from './MarketingKit';
import { useT } from '../i18n';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Zustellbarkeit: where the sender stands (bounce, complaint and unsubscribe rates against their thresholds), the warm-up plan with its
 * daily caps for new senders, list hygiene and the address checks. Docs: docs/email-marketing.md.
 */

interface Thr {
  warn: number;
  critical: number;
  label: string;
}

const tone = (rate: number, t: Thr, few: boolean) => (few ? '' : rate >= t.critical ? 'critical' : rate >= t.warn ? 'warn' : '');

function Overview({ rep }: { rep: any }) {
  const t = useT('campaigns');
  const tot = rep.totals;
  const th: Record<string, Thr> = rep.thresholds;
  return (
    <div className="card mk-card" data-tour="mk-reputation">
      <div className="mk-actions" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{t('Reputation')}</h2>
        <LevelBadge level={tot.level} />
      </div>
      <p className="muted small mk-lead">
        {rep.sending_domain
          ? t('Based on the campaign emails of the last {days} days ({sent} sent, sender domain {domain}).', { days: rep.days, sent: de(tot.sent), domain: rep.sending_domain })
          : t('Based on the campaign emails of the last {days} days ({sent} sent).', { days: rep.days, sent: de(tot.sent) })}
      </p>
      {tot.sent === 0 ? (
        <p className="mk-note">{t('No campaign emails in this period yet. Once the first emails are out, you see here how well they arrive.')}</p>
      ) : (
        <>
          <SortableGrid id="deliverability.kpis" className="mk-kpis">
            <Kpi label={t('Shipped')} value={de(tot.sent)} />
            <RateBar label={t('Bounces')} rate={tot.rates.bounce} warn={th.bounce.warn} critical={th.bounce.critical} />
            <RateBar label={t('Spam complaints')} rate={tot.rates.complaint} warn={th.complaint.warn} critical={th.complaint.critical} />
            <RateBar label={t('Unsubscribes')} rate={tot.rates.unsubscribe} warn={th.unsubscribe.warn} critical={th.unsubscribe.critical} />
            <Kpi label={t('Opens (people)')} value={pct(tot.rates.open, 1)} sub={t('Clicks {pct}', { pct: pct(tot.rates.click, 1) })} />
          </SortableGrid>
          {tot.level === 'few' && <p className="mk-note">{t('Fewer than 100 emails sent so far – too few for a reliable assessment. The rates are estimates.')}</p>}
        </>
      )}
      {rep.warnings.map((w: any, i: number) => (
        <div key={i} className={`mk-note ${w.level === 'critical' ? 'bad' : 'warn'}`} role={w.level === 'critical' ? 'alert' : 'note'}>
          <strong>{w.text}</strong>
          <div className="small">{w.tip}</div>
        </div>
      ))}
      {tot.level === 'ok' && rep.warnings.length === 0 && <p className="mk-note ok">{t('All figures are below the thresholds. Keep it up.')}</p>}
      <p className="muted small" style={{ marginBottom: 0 }}>
        {t('Thresholds: bounces from {bw} warning, from {bc} critical · complaints from {cw} / {cc} · unsubscribes from {uw} / {uc}. Big providers like Gmail and Yahoo expect complaints below 0.3%.', {
          bw: pct(th.bounce.warn, 1),
          bc: pct(th.bounce.critical, 1),
          cw: pct(th.complaint.warn, 1),
          cc: pct(th.complaint.critical, 1),
          uw: pct(th.unsubscribe.warn, 1),
          uc: pct(th.unsubscribe.critical, 1),
        })}
      </p>
    </div>
  );
}

type Row = { key: string; label: string; sent: number; bounced: number; complained: number; unsubscribed: number; level: string; rates: Record<string, number>; sent_at?: string | null; from?: string };

function Tables({ rep }: { rep: any }) {
  const t = useT('campaigns');
  const [by, setBy] = useState<'campaign' | 'domain' | 'week'>('campaign');
  const th: Record<string, Thr> = rep.thresholds;
  const rows: Row[] = by === 'campaign' ? rep.by_campaign : by === 'domain' ? rep.by_domain : rep.by_week;
  const first = by === 'campaign' ? t('Campaign') : by === 'domain' ? t('Recipient domain') : t('Week');
  const cell = (r: Row, m: 'bounce' | 'complaint' | 'unsubscribe', count: number) => (
    <td className={`mk-r ${tone(r.rates[m], th[m], r.sent < 100)}`}>
      {pct(r.rates[m])} <span className="muted small">({de(count)})</span>
    </td>
  );
  return (
    <div className="card mk-card" data-tour="mk-reputation-tables">
      <h2>{t('Breakdown')}</h2>
      <div className="mk-sub" role="group" aria-label={t('Choose breakdown')}>
        {([['campaign', t('Per campaign')], ['domain', t('Per recipient domain')], ['week', t('Per week')]] as const).map(([k, l]) => (
          <button key={k} type="button" className={by === k ? 'on' : ''} onClick={() => setBy(k)}>
            {l}
          </button>
        ))}
      </div>
      {rows.length ? (
        <div className="mk-table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>{first}</th>
                <th>{t('Shipped')}</th>
                <th>{t('Bounces')}</th>
                <th>{t('Complaints')}</th>
                <th>{t('Unsubscribes')}</th>
                <th>{t('Opens')}</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>{by === 'week' ? t('Week from {date}', { date: r.from ?? '' }) : r.label}</td>
                  <td>{de(r.sent)}</td>
                  {cell(r, 'bounce', r.bounced)}
                  {cell(r, 'complaint', r.complained)}
                  {cell(r, 'unsubscribe', r.unsubscribed)}
                  <td>{pct(r.rates.open, 1)}</td>
                  <td>
                    <LevelBadge level={r.level} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{t('No data in the chosen period.')}</Empty>
      )}
      <p className="muted small" style={{ marginBottom: 0 }}>
        {t('Unsubscribes count towards the last campaign email the contact got in the 7 days before. Opens only count people, not mail programs in the background.')}
      </p>
    </div>
  );
}

function Warmup({ rep }: { rep: any }) {
  const t = useT('campaigns');
  const w = useLoad(() => api.get('/api/deliverability/warmup'), []);
  const [plan, setPlan] = useState('standard');
  const [domain, setDomain] = useState('');
  useEffect(() => {
    if (w.data?.configured) setDomain(w.data.domain ?? '');
    else if (!domain && rep?.sending_domain) setDomain(rep.sending_domain);
  }, [w.data?.configured, rep?.sending_domain]);
  if (!w.data) return <div className="card mk-card">{w.error ? <p className="muted">{w.error}</p> : <Spinner />}</div>;
  const d = w.data;
  const s = d.state;
  const plans: any[] = d.plans;
  const start = async (p: string) => {
    if (await act(() => api.post('/api/deliverability/warmup', { plan: p, domain }), t('Warm-up plan started'))) w.reload();
  };
  const put = async (body: any, ok: string) => {
    if (await act(() => api.put('/api/deliverability/warmup', body), ok)) w.reload();
  };
  return (
    <div className="card mk-card" data-tour="mk-warmup">
      <h2>{t('Warm-up plan')}</h2>
      <p className="muted small mk-lead">{t('A new sender domain has no reputation yet with Gmail, GMX and co. Sending to everyone at once lands in spam. The plan limits campaign emails per day and raises the limit daily; whatever does not fit goes out the next day.')}</p>
      {!d.configured ? (
        <>
          <div className="mk-pick" role="radiogroup" aria-label={t('Choose plan')}>
            {plans.map((p) => (
              <label key={p.key} className={plan === p.key ? 'on' : ''}>
                <input type="radio" name="mk-plan" checked={plan === p.key} onChange={() => setPlan(p.key)} />
                <span>
                  <strong>{p.label}</strong>
                  <div className="muted small">{p.text}</div>
                  <div className="mk-caps" aria-label={t('Daily limits of the first days')}>
                    {p.schedule.slice(0, 10).map((x: any) => (
                      <span key={x.day}>{t('Day {day}: {cap}', { day: x.day, cap: de(x.cap) })}</span>
                    ))}
                    <span>…</span>
                  </div>
                </span>
              </label>
            ))}
          </div>
          <Field label={t('Sender domain (just as a reminder, optional)')}>
            <Input value={domain} onChange={setDomain} placeholder={t('company.com')} />
          </Field>
          <button className="btn" onClick={() => start(plan)} data-tour="mk-warmup-start">
            {t('Start warm-up plan')}
          </button>
        </>
      ) : s ? (
        <>
          {s.done ? (
            <p className="mk-note ok">{t('Warmed up: the plan is complete and there is no daily limit any more. You can remove it.')}</p>
          ) : s.paused ? (
            <p className="mk-note warn">{t('Paused – no daily limit applies right now. “Resume” puts the plan back in force.')}</p>
          ) : (
            <>
              <SortableGrid id="deliverability.domain-kpis" className="mk-kpis">
                <Kpi label={t('Day {day} of {total}', { day: s.day, total: s.total_days })} value={t('{n} emails', { n: de(s.cap) })} sub={t('Limit for today')} />
                <Kpi label={t('Sent today')} value={de(s.sent_today)} />
                <Kpi label={t('Still possible today')} value={de(s.remaining)} />
              </SortableGrid>
              <div className="mk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={s.cap ?? 0} aria-valuenow={s.sent_today}>
                <div style={{ width: `${s.cap ? Math.min(100, (s.sent_today / s.cap) * 100) : 0}%` }} />
              </div>
              {s.reduced && <p className="mk-note bad">{t('The daily limit is halved because the figures of the last days are critical (see Reputation above). Fix the cause first, then it goes up again.')}</p>}
            </>
          )}
          {s.upcoming.length > 0 && (
            <div className="mk-caps" aria-label={t('Coming days')}>
              {s.upcoming.map((u: any) => (
                <span key={u.day}>{t('Day {day}: {cap}', { day: u.day, cap: u.cap === null ? t('unlimited') : de(u.cap) })}</span>
              ))}
            </div>
          )}
          <div className="mk-actions" style={{ marginTop: 12 }}>
            {!s.done && (
              <button className="btn secondary" onClick={() => put({ paused: !s.paused }, s.paused ? t('Plan running again') : t('Plan paused'))}>
                {s.paused ? t('Continue') : t('Pause')}
              </button>
            )}
            <Select value={d.plan} onChange={(p) => put({ plan: p }, t('Plan changed'))} options={plans.map((p) => [p.key, p.label] as [string, string])} />
            <button className="btn secondary" onClick={() => confirmAsk(t('Start the plan again from day 1?')) && start(d.plan)}>
              {t('Start again')}
            </button>
            <button className="btn ghost" onClick={async () => confirmAsk(t('End the warm-up plan? There will be no daily limit afterwards.')) && (await act(() => api.del('/api/deliverability/warmup'), t('Plan ended'))) && w.reload()}>
              {t('End plan')}
            </button>
          </div>
          <p className="muted small" style={{ marginBottom: 0 }}>
            {d.domain ? t('Started on {date} for {domain}.', { date: dt(d.started_at), domain: d.domain }) : t('Started on {date}.', { date: dt(d.started_at) })}{' '}
            {t('Contacts who opened emails recently go first – they are the best start for a good reputation.')}
          </p>
        </>
      ) : null}
    </div>
  );
}

export function Deliverability() {
  const t = useT('campaigns');
  const [days, setDays] = useState('90');
  const rep = useLoad(() => api.get(`/api/deliverability/reputation?days=${days}`), [days]);
  return (
    <div data-tour="deliverability-page">
      <div className="mk-actions" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <p className="muted mk-lead" style={{ margin: 0, flex: '1 1 320px' }}>
          {t('So that emails land in the inbox: keep an eye on the reputation, warm up new senders, keep the list clean and check addresses before sending.')}
        </p>
        <Select value={days} onChange={setDays} options={[['30', t('Last 30 days')], ['90', t('Last 90 days')], ['180', t('Last 180 days')], ['365', t('Last year')]]} />
      </div>
      {rep.data ? <Overview rep={rep.data} /> : <div className="card mk-card">{rep.error ? <p className="muted">{rep.error}</p> : <Spinner />}</div>}
      <Warmup rep={rep.data} />
      {rep.data && <Tables rep={rep.data} />}
      <HygieneBox />
      <AddressCheck />
      <SettingsBox />
    </div>
  );
}

