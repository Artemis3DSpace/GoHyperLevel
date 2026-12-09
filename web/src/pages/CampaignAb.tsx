import { api, dt } from '../api';
import { Badge, Check, Field, Input, Link, Select, act, confirmAsk } from '../ui';
import { EmailDesignField } from './EmailBuilder';
import { Sel, de, euro, pctPlain } from './MarketingKit';
import { useT, type TFn } from '../i18n';

/**
 * A/B test and follow-up to non-openers inside the campaign editor (docs/email-marketing.md): the setup while the campaign is a draft,
 * the results view while and after it runs, and the "send again to everybody who did not open" card.
 */

const KEYS = ['A', 'B', 'C', 'D'];
// German labels (message ids of the campaigns catalog), shown through t()
const METRICS: [string, string][] = [['opens', 'Opens (people)'], ['clicks', 'Clicks'], ['revenue', 'Revenue (paid invoices)']];
const SHORT: Record<string, string> = { opens: 'Opens', clicks: 'Clicks', revenue: 'Revenue' };
const WAIT: [string, string][] = [['1', '1 hour'], ['2', '2 hours'], ['4', '4 hours'], ['8', '8 hours'], ['12', '12 hours'], ['24', '24 hours'], ['48', '2 days'], ['72', '3 days'], ['168', '7 days']];
const AFTER: [string, string][] = [['24', 'after 1 day'], ['48', 'after 2 days'], ['72', 'after 3 days'], ['96', 'after 4 days'], ['168', 'after 7 days'], ['336', 'after 14 days']];

const withOption = (opts: [string, string][], value: number, label: (n: number) => string): [string, string][] => (opts.some(([v]) => v === String(value)) ? opts : [...opts, [String(value), label(value)]]);
const translated = (opts: [string, string][], t: TFn): [string, string][] => opts.map(([k, l]) => [k, t(l)]);

type Variant = { key: string; subject?: string; sender_name?: string; design?: any; body?: string };

export const newAb = () => ({ enabled: true, variants: [{ key: 'A' }, { key: 'B', subject: '', sender_name: '' }], test_percent: 20, metric: 'opens', wait_hours: 24 });

/** The setup of a test on a draft: variants (subject, optionally sender name and content), test share, measure, waiting time. */
export function AbSetup({ data, set, locked }: { data: any; set: (patch: any) => void; locked: boolean }) {
  const t = useT('campaigns');
  const ab = data.ab?.enabled ? data.ab : null;
  const reach: number | undefined = data.audience;
  const setVariant = (i: number, patch: Partial<Variant>) => set({ ab: { ...ab, variants: ab.variants.map((v: Variant, j: number) => (j === i ? { ...v, ...patch } : v)) } });
  const perVariant = ab ? Math.round(ab.test_percent / ab.variants.length * 10) / 10 : 0;
  return (
    <div className="card mk-card" data-tour="campaign-ab">
      <div className="mk-actions" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{t('A/B test')}</h2>
        <Check checked={!!ab} onChange={(v) => set({ ab: v ? newAb() : null })} label={t('Test subject or content')} tour="campaign-ab-toggle" />
      </div>
      {!ab ? (
        <p className="muted small mk-lead" style={{ marginTop: 6 }}>
          {t('Send two or more variants to a small share of the recipients. After the waiting time the rest automatically gets the variant that did best.')}
        </p>
      ) : (
        <>
          <div className="mk-variants">
            {ab.variants.map((v: Variant, i: number) => (
              <div key={v.key} className="mk-variant">
                <div className="mk-variant-head">
                  <span>
                    <span className="mk-key">{v.key}</span> <strong>{i === 0 ? t('Original') : t('Variant {key}', { key: v.key })}</strong>
                  </span>
                  {i > 1 && !locked && (
                    <button type="button" className="mk-x" aria-label={t('Remove variant {key}', { key: v.key })} onClick={() => set({ ab: { ...ab, variants: ab.variants.filter((_: Variant, j: number) => j !== i).map((x: Variant, j: number) => ({ ...x, key: KEYS[j] })) } })}>
                      ✕
                    </button>
                  )}
                </div>
                {i === 0 ? (
                  <p className="muted small" style={{ margin: 0 }}>
                    {t('Subject, sender name and content of the campaign (left). Subject:')} <strong>{data.subject || '–'}</strong>
                  </p>
                ) : (
                  <>
                    <div className="grid2">
                      <Field label={t('Subject')}>
                        <Input value={v.subject ?? ''} onChange={(x) => setVariant(i, { subject: x })} disabled={locked} placeholder={data.subject} maxLength={300} />
                      </Field>
                      <Field label={t('Sender name (optional)')}>
                        <Input value={v.sender_name ?? ''} onChange={(x) => setVariant(i, { sender_name: x })} disabled={locked} placeholder={data.sender_name || t('as in the campaign')} maxLength={100} />
                      </Field>
                    </div>
                    <div className="field">
                      <span>{t('Content')}</span>
                      {v.design ? (
                        <EmailDesignField
                          design={v.design}
                          subject={v.subject || data.subject}
                          mode="campaign"
                          disabled={locked}
                          onChange={(r) => setVariant(i, { design: r.design })}
                          onRemove={() => setVariant(i, { design: undefined, body: undefined })}
                        />
                      ) : (
                        <div className="mk-actions">
                          <span className="muted small">{t('as in the campaign')}</span>
                          {!locked && (
                            <button type="button" className="btn secondary small" onClick={() => setVariant(i, { design: data.design ? JSON.parse(JSON.stringify(data.design)) : { sections: [] } })} disabled={!data.design}>
                              {t('Design its own content')}
                            </button>
                          )}
                          {!data.design && <span className="muted small">{t('(design the campaign in the designer first)')}</span>}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          {!locked && ab.variants.length < 4 && (
            <button type="button" className="btn secondary" onClick={() => set({ ab: { ...ab, variants: [...ab.variants, { key: KEYS[ab.variants.length], subject: '', sender_name: '' }] } })}>
              {t('+ Variant {key}', { key: KEYS[ab.variants.length] })}
            </button>
          )}
          <div className="mk-grid3" style={{ marginTop: 12 }}>
            <Field label={t('Test group (5–50% of the recipients)')} hint={reach ? t('About {pct} per variant ({n} people)', { pct: pctPlain(perVariant), n: de(Math.floor((reach * ab.test_percent) / 100 / ab.variants.length)) }) : t('About {pct} per variant', { pct: pctPlain(perVariant) })}>
              <Input type="number" min={5} max={50} value={ab.test_percent} disabled={locked} onChange={(x) => set({ ab: { ...ab, test_percent: Number(x) } })} />
            </Field>
            <Field label={t('Winner by')}>
              <Sel value={ab.metric} disabled={locked} onChange={(x) => set({ ab: { ...ab, metric: x } })} options={translated(METRICS, t)} />
            </Field>
            <Field label={t('Waiting time until the decision')}>
              <Select value={String(ab.wait_hours)} onChange={(x) => set({ ab: { ...ab, wait_hours: Number(x) } })} options={withOption(translated(WAIT, t), ab.wait_hours, (n) => t.plural(n, { other: '{n} hours' }))} />
            </Field>
          </div>
          <p className="mk-note">
            {howItRuns(t, { pct: pctPlain(ab.test_percent, 0), wait: ab.wait_hours % 24 === 0 ? t.plural(ab.wait_hours / 24, { one: '{n} day', other: '{n} days' }) : t.plural(ab.wait_hours, { one: '{n} hour', other: '{n} hours' }) }, ab.metric)}{' '}
            {t('Mail programs that load images in the background (Apple Mail, Gmail proxy) do not count. Without data the original goes out.')}
          </p>
          {reach !== undefined && reach < ab.variants.length * 10 && <p className="mk-note warn">{t('With only {n} recipients a test says little. Each variant needs at least 2 recipients, otherwise it is sent without a test.', { n: de(reach) })}</p>}
        </>
      )}
    </div>
  );
}

/** "So läuft es: …" – one sentence per measure, so each language can phrase it on its own. */
function howItRuns(t: TFn, vars: { pct: string; wait: string }, metric: string): string {
  if (metric === 'opens') return t('How it works: {pct} of the recipients get the variants in equal parts. After {wait}, the variant with the most opens goes to everyone else automatically.', vars);
  if (metric === 'clicks') return t('How it works: {pct} of the recipients get the variants in equal parts. After {wait}, the variant with the most clicks goes to everyone else automatically.', vars);
  if (metric === 'revenue') return t('How it works: {pct} of the recipients get the variants in equal parts. After {wait}, the variant with the most revenue goes to everyone else automatically.', vars);
  return t('How it works: {pct} of the recipients get the variants in equal parts. After {wait}, the variant with the most {metric} goes to everyone else automatically.', { ...vars, metric: SHORT[metric] ?? metric });
}

const VERDICT: Record<string, string> = { control: 'Original', too_early: 'too early', better: 'clearly better than A', worse: 'worse than A', no_difference: 'no clear difference' };

/** Results of a running or finished test; while it waits, the winner can be chosen by hand. */
export function AbResults({ data, reload }: { data: any; reload: () => void }) {
  const t = useT('campaigns');
  const r = data.ab_results;
  if (!r) return null;
  const waiting = data.status === 'testing' && r.phase === 'waiting';
  const choose = async (key?: string) => {
    const ask = key ? t('Send variant {key} to the remaining {n} recipients now?', { key, n: de(r.held) }) : t('Pick the winner automatically now and send it to everyone else?');
    if (!confirmAsk(ask)) return;
    if (await act(() => api.post(`/api/campaigns/${data.id}/ab/winner`, key ? { key } : {}), t('Winner chosen – the rest is being sent'))) reload();
  };
  const measure = (v: any) => (r.metric === 'opens' ? v.opened : r.metric === 'clicks' ? v.clicked : v.buyers);
  return (
    <div className="card mk-card" data-tour="campaign-ab-results">
      <div className="mk-actions" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{t('A/B test: result')}</h2>
        <Badge tone={r.phase === 'winner' ? 'green' : r.phase === 'waiting' ? 'blue' : 'gray'}>{r.phase === 'winner' ? t('decided') : r.phase === 'waiting' ? t('waiting for the decision') : r.skipped ? t('without test') : t('starting')}</Badge>
      </div>
      <p className="muted small" style={{ margin: '4px 0 8px' }}>
        {r.note}
        {r.phase === 'waiting' && r.held > 0 && ` ${t.plural(r.held, { other: '{n} recipients are waiting for the winner.' }, { n: de(r.held) })}`}
        {r.decided_reason ? ` ${r.decided_reason}` : ''}
      </p>
      <div className="mk-table-wrap">
        <table className="t mk-results">
          <thead>
            <tr>
              <th>{t('Variant')}</th>
              <th>{t('Sent')}</th>
              <th>{t('Opened')}</th>
              <th>{t('Clicked')}</th>
              <th>{t('Buyer')}</th>
              <th>{t('Revenue')}</th>
              <th>{t('Assessment')}</th>
            </tr>
          </thead>
          <tbody>
            {r.variants.map((v: any) => (
              <tr key={v.key}>
                <td>
                  <span className="mk-key">{v.key}</span> {v.is_winner && <span className="win">{t('Winner')}</span>}
                  <div className="muted small" style={{ whiteSpace: 'normal', maxWidth: 260 }}>
                    {v.subject}
                    {v.sender_name ? ` · ${v.sender_name}` : ''}
                    {v.own_content ? ` · ${t('own content')}` : ''}
                  </div>
                </td>
                <td>{de(v.sent)}</td>
                <td>
                  {de(v.opened)} <span className="muted small">({pctPlain(v.open_rate)})</span>
                </td>
                <td>
                  {de(v.clicked)} <span className="muted small">({pctPlain(v.click_rate)})</span>
                </td>
                <td>{de(v.buyers)}</td>
                <td>{euro(v.revenue_cents)}</td>
                <td className="small verdict">
                  {VERDICT[v.verdict] ? t(VERDICT[v.verdict]) : v.verdict}
                  {v.prob_beat !== null && v.prob_beat !== undefined && v.verdict !== 'too_early' && <span className="muted"> · {t('{n}% chance of beating A', { n: Math.round(v.prob_beat * 100) })}</span>}
                  {r.best_now === v.key && r.phase === 'waiting' && measure(v) > 0 && <span className="muted"> · {t('leading')}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {r.small_sample && <p className="muted small">{t('Little data so far: a difference only holds up with enough recipients and reactions. Measured by:')} {r.metric_label}.</p>}
      {waiting && (
        <div className="mk-actions" style={{ marginTop: 8 }}>
          <button className="btn" onClick={() => choose()} data-tour="campaign-ab-decide">
            {t('Pick the winner now')}
          </button>
          {r.variants.map((v: any) => (
            <button key={v.key} className="btn secondary" onClick={() => choose(v.key)}>
              {t('Send {key}', { key: v.key })}
            </button>
          ))}
        </div>
      )}
      {waiting && (
        <p className="muted small" style={{ marginBottom: 0 }}>
          {t('If you do nothing, the winner is picked automatically: {when}.', { when: r.decide_at ? dt(r.decide_at) : t('after the waiting time') })} {t('“Send {key}” etc. sends a particular variant to everyone else right away.', { key: r.variants[0]?.key ?? '' })}
        </p>
      )}
    </div>
  );
}

/** "Erneut to Nicht-Öffner": set up on a draft (inside the campaign) or on a campaign that is sending or sent. */
export function ResendCard({ data, set, locked, reload }: { data: any; set: (patch: any) => void; locked: boolean; reload: () => void }) {
  const t = useT('campaigns');
  if (data.channel !== 'email' || data.parent_id) return null;
  const draft = !locked;
  const cfg = data.resend?.enabled ? data.resend : null;
  const info = data.resend_info;
  const update = (patch: any) => set({ resend: { ...(cfg ?? { enabled: true, after_hours: 72, subject: '' }), ...patch } });
  const fromInfo = info ?? null;

  if (draft) {
    return (
      <div className="card mk-card" data-tour="campaign-resend">
        <div className="mk-actions" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>{t('Reminder to non-openers')}</h2>
          <Check checked={!!cfg} onChange={(v) => set({ resend: v ? { enabled: true, after_hours: 72, subject: '' } : null })} label={t('Send again')} tour="campaign-resend-toggle" />
        </div>
        {!cfg ? (
          <p className="muted small mk-lead" style={{ marginTop: 6 }}>
            {t('Anyone who has not opened the email after a few days gets it again – with a new subject. That often brings a third more opens.')}
          </p>
        ) : (
          <>
            <div className="grid2">
              <Field label={t('New subject')}>
                <Input value={cfg.subject} onChange={(v) => update({ subject: v })} placeholder={t('e.g. Did you see this? …')} maxLength={300} />
              </Field>
              <Field label={t('When')}>
                <Select value={String(cfg.after_hours)} onChange={(v) => update({ after_hours: Number(v) })} options={withOption(translated(AFTER, t), cfg.after_hours, (n) => t.plural(n, { other: 'after {n} hours' }))} />
              </Field>
            </div>
            <p className="mk-note">
              {t('Anyone who opened or clicked gets nothing. Only what a person did counts: images loaded by Apple Mail or the Gmail proxy are not an open, so those readers are not wrongly skipped. There is only one reminder.')}
            </p>
          </>
        )}
      </div>
    );
  }

  const setup = async (now: boolean) => {
    if (now && !confirmAsk(t('Send the email with the new subject to everyone who has not opened it yet, now?'))) return;
    if (await act(() => api.post(`/api/campaigns/${data.id}/resend`, { ...(cfg ?? { subject: '', after_hours: 72 }), now }), now ? t('Reminder is being sent') : t('Reminder scheduled'))) reload();
  };
  return (
    <div className="card mk-card" data-tour="campaign-resend">
      <h2>{t('Reminder to non-openers')}</h2>
      {fromInfo?.status === 'created' ? (
        <p>
          {t('The reminder was created')}
          {fromInfo.child_id && (
            <>
              : <Link to={`campaigns/${fromInfo.child_id}`}>{t('open the campaign')}</Link>
            </>
          )}
          . {t('Subject:')} <strong>{fromInfo.subject}</strong>
        </p>
      ) : fromInfo?.status === 'skipped' ? (
        <p className="muted">{t('No reminder sent')}{fromInfo.note ? `: ${fromInfo.note}` : '.'}</p>
      ) : fromInfo ? (
        <>
          <p>
            {t('Scheduled')} {fromInfo.due_at ? dt(fromInfo.due_at) : ''} {t('with the subject')} <strong>{fromInfo.subject}</strong>
            {fromInfo.preview !== null && fromInfo.preview !== undefined && <span className="muted"> · {t('{n} non-openers so far', { n: de(fromInfo.preview) })}</span>}
          </p>
          <div className="mk-actions">
            {data.status === 'sent' && (
              <button className="btn" onClick={() => setup(true)}>
                {t('Send now')}
              </button>
            )}
            <button className="btn ghost" onClick={async () => (await act(() => api.del(`/api/campaigns/${data.id}/resend`), t('Reminder removed'))) && reload()}>
              {t('Remove reminder')}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="grid2">
            <Field label={t('New subject')}>
              <Input value={cfg?.subject ?? ''} onChange={(v) => update({ subject: v })} maxLength={300} />
            </Field>
            <Field label={t('When')}>
              <Select value={String(cfg?.after_hours ?? 72)} onChange={(v) => update({ after_hours: Number(v) })} options={translated(AFTER, t)} />
            </Field>
          </div>
          <div className="mk-actions">
            <button className="btn secondary" disabled={!cfg?.subject?.trim()} onClick={() => setup(false)}>
              {t('Schedule reminder')}
            </button>
            {data.status === 'sent' && (
              <button className="btn" disabled={!cfg?.subject?.trim()} onClick={() => setup(true)}>
                {t('Send to non-openers now')}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
