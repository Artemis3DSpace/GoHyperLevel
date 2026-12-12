import { useState } from 'react';
import { api, dt } from '../api';
import { Badge, Check, Field, Input, Select, Spinner, Textarea, act, confirmAsk, navigate, toast, useLoad } from '../ui';
import { Kpi, de, hourLabel } from './MarketingKit';
import './marketing.css';
import { useT } from '../i18n';
import { SortableGrid } from '../sortable/Sortable';

/** Deliverability tools: list hygiene (soft bounces, sunset), address checks and the settings of both. */

export function HygieneBox() {
  const t = useT('campaigns');
  const h = useLoad(() => api.get('/api/deliverability/hygiene'), []);
  const [months, setMonths] = useState('');
  const [tag, setTag] = useState(false);
  if (!h.data) return <div className="card mk-card">{h.error ? <p className="muted">{h.error}</p> : <Spinner />}</div>;
  const d = h.data;
  const m = months || String(d.sunset_months);
  const suppress = async (ids?: string[]) => {
    const r = await act(() => api.post('/api/deliverability/hygiene/suppress', ids ? { contact_ids: ids } : {}), t('Set to “Do not disturb”'));
    if (r) h.reload();
  };
  const sunset = async () => {
    const r = await act(() => api.post('/api/deliverability/hygiene/sunset', { months: Number(m), ...(tag ? { tag: 'inactive' } : {}) }));
    if (r) {
      toast(r.tagged ? t('Sunset segment: {n} contacts, {tagged} tagged', { n: de(r.count), tagged: de(r.tagged) }) : t('Sunset segment: {n} contacts', { n: de(r.count) }));
      h.reload();
    }
  };
  return (
    <div className="card mk-card" data-tour="mk-hygiene">
      <h2>{t('List hygiene')}</h2>
      <p className="muted small mk-lead">{t('Addresses that never get delivered or are never read cost reputation. Sorting them out early protects delivery to everyone else.')}</p>

      <h3 style={{ margin: '8px 0 4px' }}>{t('Repeated soft bounces')}</h3>
      <p className="muted small" style={{ margin: '0 0 6px' }}>
        {t('A soft bounce is a temporary delivery error (mailbox full, server unreachable).')}{' '}
        {d.auto_suppress
          ? t('From {n} errors in a row the address is set to “Do not disturb” – this happens automatically every hour.', { n: d.soft_bounce_limit })
          : t('From {n} errors in a row the address is set to “Do not disturb” – the automatic run is off, you decide here.', { n: d.soft_bounce_limit })}
      </p>
      {d.suspect_count > 0 ? (
        <>
          <div className="mk-table-wrap">
            <table className="t">
              <tbody>
                {d.suspects.map((s: any) => (
                  <tr key={s.contact_id}>
                    <td>
                      <strong>{s.name || s.email}</strong>
                      <div className="muted small">{s.email}</div>
                    </td>
                    <td>{t.plural(s.count, { other: '{n} errors' })}</td>
                    <td className="muted">{dt(s.last_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn small secondary" style={{ minHeight: 44 }} onClick={() => suppress([s.contact_id])}>
                        {t('Exclude')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn" style={{ marginTop: 8 }} onClick={() => confirmAsk(t.plural(d.suspect_count, { other: 'Set {n} addresses to “Do not disturb”?' })) && suppress()}>
            {t('Exclude all {n}', { n: d.suspect_count })}
          </button>
        </>
      ) : (
        <p className="mk-note ok">{t('No address with repeated delivery errors.')}</p>
      )}
      <p className="muted small">{t('In total, {n} contacts have “Do not disturb” and get no campaigns.', { n: de(d.dnd) })}</p>

      <h3 style={{ margin: '14px 0 4px' }}>{t('Inactive contacts (sunset)')}</h3>
      <p className="muted small" style={{ margin: '0 0 6px' }}>
        {t('Contacts who have received emails for months but never open or click drag down the statistics. The sunset segment collects them. Send them a re-engagement email first, then add those who do not react.')}
      </p>
      <div className="mk-check-row">
        <div>
          <Field label={t('Months without an open or click')}>
            <Input type="number" min={1} max={36} value={m} onChange={setMonths} style={{ width: 120 }} />
          </Field>
        </div>
        <Check checked={tag} onChange={setTag} label={t('Also tag the contacts with “inactive”')} />
        <button className="btn secondary" style={{ marginBottom: 12 }} onClick={sunset} data-tour="mk-sunset">
          {d.sunset_segment ? t('Update segment') : t('Create segment')}
        </button>
      </div>
      {d.sunset_segment && (
        <p className="small">
          <Badge tone="blue">{t('Segment “Sunset”')}</Badge> {d.sunset_segment.count === null ? '' : `${t('{n} contacts', { n: de(d.sunset_segment.count) })} `}
          <a href="#" onClick={(e) => (e.preventDefault(), navigate('campaigns/segments'))}>
            {t('View in segments')}
          </a>
        </p>
      )}
    </div>
  );
}

// the labels come from the server (verdict_label); these are for reading the code
const VERDICT: Record<string, ['green' | 'yellow' | 'red', string]> = { ok: ['green', 'OK'], risky: ['yellow', 'risky'], invalid: ['red', 'invalid'] };

export function AddressCheck() {
  const t = useT('campaigns');
  const sum = useLoad(() => api.get('/api/email-validation/summary'), []);
  const [text, setText] = useState('');
  const [res, setRes] = useState<any[] | null>(null);
  const [which, setWhich] = useState<'invalid' | 'risky'>('invalid');
  const issues = useLoad(() => api.get<any[]>(`/api/email-validation/issues?verdict=${which}`), [which]);
  const [busy, setBusy] = useState(false);
  const s = sum.data;
  const check = async () => {
    const emails = text.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
    if (!emails.length) return;
    setBusy(true);
    const r = await act(() => api.post('/api/email-validation/check', { emails }));
    setBusy(false);
    if (r) setRes(r.results);
  };
  const scan = async () => {
    setBusy(true);
    const r = await act(() => api.post('/api/email-validation/scan', {}), t('Addresses checked'));
    setBusy(false);
    if (r) {
      sum.reload();
      issues.reload();
    }
  };
  const tagThem = async (verdict: 'invalid' | 'risky') => {
    const r = await act(() => api.post('/api/email-validation/tag', { verdict }));
    if (r) toast(t('{n} contacts tagged “{tag}”', { n: de(r.tagged), tag: r.tag }));
  };
  return (
    <div className="card mk-card" data-tour="mk-validate">
      <h2>{t('Address check')}</h2>
      <p className="muted small mk-lead">{t('Checks the spelling, whether the domain can receive email (MX), disposable addresses and role addresses like info@. New contacts are checked in the background; campaigns leave out invalid addresses.')}</p>
      {s ? (
        <SortableGrid id="deliverability.hygiene" className="mk-kpis">
          <Kpi label={t('Checked')} value={`${de(s.checked)} / ${de(s.total)}`} />
          <Kpi label={t('OK')} value={de(s.ok)} tone="ok" />
          <Kpi label={t('Risky')} value={de(s.risky)} tone={s.risky ? 'warn' : ''} sub={t('Disposable {disposable} · role {role}', { disposable: de(s.disposable), role: de(s.role) })} />
          <Kpi label={t('Invalid')} value={de(s.invalid)} tone={s.invalid ? 'critical' : ''} />
          <Kpi label={t('Not yet checked')} value={de(s.unchecked)} />
        </SortableGrid>
      ) : (
        <Spinner />
      )}
      <div className="mk-actions">
        <button className="btn secondary" disabled={busy} onClick={scan}>
          {t('Check the next addresses now')}
        </button>
        <button className="btn secondary" disabled={!s?.invalid} onClick={() => tagThem('invalid')}>
          {t('Tag invalid ones')}
        </button>
        <button className="btn secondary" disabled={!s?.risky && !s?.invalid} onClick={() => tagThem('risky')}>
          {t('Tag invalid and risky ones')}
        </button>
      </div>
      <div className="mk-sub" role="group" aria-label={t('Choose list')} style={{ marginTop: 10 }}>
        <button type="button" className={which === 'invalid' ? 'on' : ''} onClick={() => setWhich('invalid')}>
          {t('Invalid addresses')}
        </button>
        <button type="button" className={which === 'risky' ? 'on' : ''} onClick={() => setWhich('risky')}>
          {t('Risky addresses')}
        </button>
      </div>
      {issues.data?.length ? (
        <div className="mk-table-wrap">
          <table className="t">
            <tbody>
              {issues.data.slice(0, 25).map((r: any) => (
                <tr key={r.contact_id}>
                  <td>
                    <a href={`/contacts/${r.contact_id}`} onClick={(e) => (e.preventDefault(), navigate(`contacts/${r.contact_id}`))}>
                      {[r.first_name, r.last_name].filter(Boolean).join(' ') || r.email}
                    </a>
                    <div className="muted small">{r.email}</div>
                  </td>
                  <td className="small">{(r.issues ?? []).map((i: any) => i.text).join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted small">{which === 'invalid' ? t('No invalid addresses found.') : t('No risky addresses found.')}</p>
      )}

      <h3 style={{ margin: '14px 0 4px' }}>{t('Check addresses by hand')}</h3>
      <div className="mk-check-row">
        <div className="grow">
          <Field label={t('One or more addresses (up to 200, separated by line breaks or commas)')}>
            <Textarea value={text} onChange={setText} rows={3} placeholder={t('max@example.com')} />
          </Field>
        </div>
        <button className="btn" style={{ marginBottom: 12 }} disabled={busy || !text.trim()} onClick={check} data-tour="mk-validate-run">
          {t('Check')}
        </button>
      </div>
      {res && (
        <div className="mk-verdicts" aria-live="polite">
          {res.map((r, i) => (
            <div key={i} className={`mk-verdict ${r.verdict}`}>
              <div>
                <strong>{r.email}</strong> <Badge tone={(VERDICT[r.verdict] ?? VERDICT.ok)[0]}>{r.verdict_label}</Badge>
              </div>
              {r.issues.map((x: any, j: number) => (
                <div key={j} className="small muted">
                  {x.text}
                </div>
              ))}
              {r.suggestion && <div className="small">{t('Did you mean')} <strong>{r.suggestion}</strong>?</div>}
              {r.mx === null && r.verdict !== 'invalid' && <div className="small muted">{t('The domain was not looked up in DNS.')}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsBox() {
  const t = useT('campaigns');
  const st = useLoad(() => api.get('/api/deliverability/settings'), []);
  const [draft, setDraft] = useState<any>(null);
  const cur = draft ?? st.data;
  if (!cur) return <div className="card mk-card">{st.error ? <p className="muted">{st.error}</p> : <Spinner />}</div>;
  const set = (group: string, patch: Record<string, any>) => setDraft({ ...cur, [group]: { ...cur[group], ...patch } });
  const save = async () => {
    const r = await act(() => api.put('/api/deliverability/settings', cur), t('Settings saved'));
    if (r) {
      setDraft(null);
      st.reload();
    }
  };
  const num = (v: string, min: number, max: number, def: number) => Math.min(max, Math.max(min, Math.round(Number(v)) || def));
  return (
    <div className="card mk-card" data-tour="mk-settings">
      <h2>{t('Settings')}</h2>
      <div className="grid2">
        <div>
          <h3 style={{ margin: '4px 0' }}>{t('Hygiene')}</h3>
          <Field label={t('Soft bounces until excluded (2–10)')}>
            <Input type="number" min={2} max={10} value={cur.hygiene.soft_bounce_limit} onChange={(v) => set('hygiene', { soft_bounce_limit: num(v, 2, 10, 3) })} />
          </Field>
          <Check checked={cur.hygiene.auto_suppress} onChange={(v) => set('hygiene', { auto_suppress: v })} label={t('Set to “Do not disturb” automatically (hourly)')} />
          <Field label={t('Months until a contact counts as inactive (1–36)')}>
            <Input type="number" min={1} max={36} value={cur.hygiene.sunset_months} onChange={(v) => set('hygiene', { sunset_months: num(v, 1, 36, 6) })} />
          </Field>
        </div>
        <div>
          <h3 style={{ margin: '4px 0' }}>{t('Address check')}</h3>
          <Check checked={cur.validation.auto} onChange={(v) => set('validation', { auto: v })} label={t('Check new addresses in the background')} />
          <Check checked={cur.validation.mx} onChange={(v) => set('validation', { mx: v })} label={t('Look up the domain in DNS (MX)')} />
          <Check checked={cur.validation.exclude_invalid} onChange={(v) => set('validation', { exclude_invalid: v })} label={t('Campaigns leave out invalid addresses')} />
          <Check checked={cur.validation.exclude_disposable} onChange={(v) => set('validation', { exclude_disposable: v })} label={t('… and disposable addresses')} />
          <Check checked={cur.validation.exclude_role} onChange={(v) => set('validation', { exclude_role: v })} label={t('… and role addresses (info@, support@ …)')} />
        </div>
      </div>
      <div className="grid2">
        <Field label={t('Default sending hour when there is no open data yet')} hint={t('For “at the best time per contact” in campaigns')}>
          <Select value={String(cur.sto.default_hour)} onChange={(v) => set('sto', { default_hour: Number(v) })} options={Array.from({ length: 24 }, (_, h) => [String(h), hourLabel(h)] as [string, string])} />
        </Field>
        <div>
          <Check checked={cur.abandoned.create_contacts} onChange={(v) => set('abandoned', { create_contacts: v })} label={t('Abandoned cart: also create unknown email addresses as contacts')} />
          <p className="muted small" style={{ margin: 0 }}>{t('Off: only known contacts get a reminder.')}</p>
        </div>
      </div>
      <button className="btn" disabled={!draft} onClick={save}>
        {t('Save')}
      </button>
    </div>
  );
}
