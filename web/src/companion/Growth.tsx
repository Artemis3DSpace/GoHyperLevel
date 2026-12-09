import { useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '../api';
import { useT } from '../i18n';
import { Check, Field, Select, act } from '../ui';
import { openCheckin, type CompanionPrefs } from './store';

/**
 * Jarvis als Business Developer (docs/living-boards.md#business-developer) in the browser: the role (companion tab), the
 * Wachstums-Briefing and the Wochenbilanz (proactive tab – three settings, nothing more) and the week's numbers above the items of a
 * growth check-in. The review itself is computed on the server (server/modules/companion-growth.ts).
 */

type Save = (patch: { role?: CompanionPrefs['role']; growth?: Partial<CompanionPrefs['growth']> }) => unknown;

export function RoleField({ p, save }: { p: CompanionPrefs; save: Save }) {
  const t = useT('companion');
  return (
    <Field label={t('Role')} hint={p.role === 'business_developer' ? t('Thinks about the whole business – revenue, leads, customers, marketing, bottlenecks – answers with numbers and suggests 1–3 steps it prepares.') : t('Answers questions and does tasks without looking at the business on its own.')}>
      <Select
        value={p.role}
        onChange={(v) => void save({ role: v as CompanionPrefs['role'] })}
        options={[
          ['business_developer', t('Business developer (default)')],
          ['assistant', t('Assistant')],
        ]}
      />
    </Field>
  );
}

export function GrowthBriefingFields({ p, save, name, onClose }: { p: CompanionPrefs; save: Save; name: string; onClose: () => void }) {
  const t = useT('companion');
  const g = p.growth;
  const [busy, setBusy] = useState(false);
  const tryNow = async () => {
    setBusy(true);
    const r = await act(() => api.post<{ checkin_id: string }>('/api/companion/growth/run', { kind: new Date().getDay() === 1 && g.daily && g.weekly ? 'weekly' : 'daily' }));
    setBusy(false);
    if (r?.checkin_id) {
      onClose();
      openCheckin(r.checkin_id);
    }
  };
  return (
    <>
      <h3 className="cmp-set-h">
        <TrendingUp size={15} /> {t('Growth briefing')}
      </h3>
      {/* opt-in: off until the person switches it on; the Wochenbilanz follows the switch */}
      <div className="cmp-row">
        <Check checked={g.daily} onChange={(v) => void save({ growth: { daily: v } })} label={g.daily ? t('Daily at') : t('Turn the growth briefing on')} />
        {g.daily && <input type="time" defaultValue={g.time} aria-label={t('Time of the growth briefing')} onBlur={(e) => e.target.value && e.target.value !== g.time && void save({ growth: { time: e.target.value } })} />}
      </div>
      {g.daily && <Check checked={g.weekly} onChange={(v) => void save({ growth: { weekly: v } })} label={t('On Mondays the weekly review (KPIs vs. last week)')} />}
      <p className="cmp-note">{t('Top 3 opportunities and risks with their euro amount and one growth idea from your numbers – only when there is something new, never in the quiet hours. {name} prepares drafts; nothing is sent without your click.', { name })}</p>
      <div className="cmp-actions">
        <button type="button" className="btn secondary small" onClick={() => void tryNow()} disabled={busy}>
          {busy ? t('Creating …') : t('Show the growth briefing now')}
        </button>
      </div>
    </>
  );
}

export interface GrowthView {
  kind: 'daily' | 'weekly';
  kpis: Record<string, number | null>;
  prev: Record<string, number | null>;
  deltas: Record<string, number | null>;
}

const money = (v: number | null | undefined, locale: string) => new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(Number(v) || 0));

/** The week's numbers of a growth check-in: revenue, new leads, deals won, win rate, open pipeline – with the change to last week. */
export function GrowthKpis({ g, locale }: { g: GrowthView; locale: string }) {
  const t = useT('companion');
  const k = g.kpis;
  const rows: [string, string, number | null][] = [
    [t('Revenue (7 days)'), money(k.revenue, locale), g.deltas.revenue],
    [t('New leads'), String(k.leads ?? 0), g.deltas.leads],
    [t('Won'), `${k.won_count ?? 0} · ${money(k.won_value, locale)}`, g.deltas.won_value],
    [t('Completion rate'), k.win_rate === null || k.win_rate === undefined ? '–' : `${Math.round(Number(k.win_rate) * 100)} %`, null],
    [t('Open pipeline'), money(k.pipeline, locale), null],
  ];
  return (
    <section className="cmp-growth" aria-label={g.kind === 'weekly' ? t('Weekly review') : t('Growth briefing')}>
      <dl className="cmp-growth-kpis">
        {rows.map(([label, value, d]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              {d !== null && d !== undefined && d !== 0 && (
                <small className={d > 0 ? 'up' : 'down'}>
                  {d > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {d > 0 ? '+' : '−'}
                  {Math.abs(d)} %
                </small>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
