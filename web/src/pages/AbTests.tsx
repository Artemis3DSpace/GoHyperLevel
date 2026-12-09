import { useEffect, useState, type ReactNode } from 'react';
import { api, d, dt } from '../api';
import { Icon } from '../icons';
import { Badge, Field, Input, Select, Spinner, Stat, act, confirmAsk, useLoad } from '../ui';
import { getLocale, tr, useT } from '../i18n';
import { SOURCE_LOCALE } from '../i18n/registry';
import { SortableGrid } from '../sortable/Sortable';

/** Funnel editor → page → tab „A/B-Test“: variants, split, goal and results of the page's split test. */

type Tone = 'gray' | 'green' | 'red' | 'blue' | 'yellow' | 'purple';
// German labels (message ids of the sites catalog), shown through t()
const GOALS: [string, string][] = [
  ['form', 'Form submitted'],
  ['booking', 'Appointment booked'],
  ['purchase', 'Purchase (Stripe payment link)'],
  ['page', 'Target page visited'],
];
const STATUS: Record<string, [string, Tone]> = { draft: ['Draft', 'gray'], running: ['running', 'green'], paused: ['paused', 'yellow'], ended: ['ended', 'blue'] };
const VERDICT: Record<string, [string, Tone]> = {
  control: ['Original', 'gray'],
  too_early: ['too early', 'gray'],
  better: ['better ✓', 'green'],
  worse: ['worse', 'red'],
  no_difference: ['no clear difference', 'yellow'],
};
/** "12 %" / "12,5 %" in German (as before), "12%" / "12.5%" in English. */
const percent = (text: string | number) => (getLocale() === SOURCE_LOCALE ? `${text} %` : `${text}%`);
const decimal = (text: string) => (getLocale() === SOURCE_LOCALE ? text.replace('.', ',') : text);
const pct = (x: number | null | undefined, digits = 1) => (x === null || x === undefined ? '–' : percent(decimal((x * 100).toFixed(digits))));
const signedPct = (x: number | null | undefined) => (x === null || x === undefined ? '–' : `${x > 0 ? '+' : ''}${pct(x)}`);
const pValue = (p: number | null | undefined) => (p === null || p === undefined ? '–' : p < 0.001 ? `p < ${decimal('0.001')}` : `p = ${decimal(p.toFixed(3))}`);

function GoalPicker({ goal, onChange, funnel, pageId }: { goal: any; onChange: (g: any) => void; funnel: any; pageId: string }) {
  const t = useT('sites');
  const type = goal?.type ?? 'form';
  const forms = useLoad(() => (type === 'form' ? api.get<any[]>('/api/forms') : Promise.resolve([])), [type]);
  const calendars = useLoad(() => (type === 'booking' ? api.get<any[]>('/api/calendars') : Promise.resolve([])), [type]);
  const products = useLoad(() => (type === 'purchase' ? api.get<any[]>('/api/products') : Promise.resolve([])), [type]);
  const pages = (funnel.pages ?? []).filter((p: any) => p.id !== pageId);
  return (
    <div className="grid2">
      <Field label={t('Goal')}>
        <Select value={type} onChange={(v) => onChange({ type: v })} options={GOALS.map(([k, l]) => [k, t(l)] as [string, string])} />
      </Field>
      {type === 'form' && (
        <Field label={t('Form')}>
          <Select value={goal?.form_id} onChange={(v) => onChange({ ...goal, type, form_id: v })} placeholder={t('any form')} options={(forms.data ?? []).map((f) => [f.id, f.name])} />
        </Field>
      )}
      {type === 'booking' && (
        <Field label={t('Calendar')}>
          <Select value={goal?.calendar_id} onChange={(v) => onChange({ ...goal, type, calendar_id: v })} placeholder={t('any calendar')} options={(calendars.data ?? []).map((c) => [c.id, c.name])} />
        </Field>
      )}
      {type === 'purchase' && (
        <Field label={t('Product')}>
          <Select value={goal?.product_id} onChange={(v) => onChange({ ...goal, type, product_id: v })} placeholder={t('any product')} options={(products.data ?? []).map((p) => [p.id, p.name])} />
        </Field>
      )}
      {type === 'page' && (
        <Field label={t('Target page')} hint={!goal?.page_id ? t('or an address (e.g. /p/funnel/thanks)') : undefined}>
          <Select value={goal?.page_id} onChange={(v) => onChange({ type, page_id: v })} placeholder={t('Enter an address…')} options={pages.map((p: any) => [p.id, p.name])} />
          {!goal?.page_id && <Input value={goal?.url} onChange={(v) => onChange({ type, url: v })} placeholder={t('https://… or /p/…')} />}
        </Field>
      )}
    </div>
  );
}

const ANY: Record<string, string> = { form: 'any form', booking: 'any calendar', purchase: 'any product' };
/** The goal as one line; `goal_label` and `goal_target` come from the server. */
function goalText(test: any) {
  const any = ANY[test.goal?.type];
  return `${test.goal_label}${test.goal_target ? `: ${test.goal_target}` : any ? ` (${tr('sites')(any)})` : ''}`;
}
const chance = (p: number | null | undefined) => (p === null || p === undefined ? '–' : p >= 0.995 ? `> ${percent(99)}` : p <= 0.005 ? `< ${percent(1)}` : pct(p, 0));

function ResultsTable({
  test,
  weights,
  setWeights,
  onEdit,
  onAction,
}: {
  test: any;
  weights: Record<string, number>;
  setWeights: (w: Record<string, number>) => void;
  onEdit: (v: any) => void;
  onAction: (path: string, body?: any, confirm?: string) => void;
}) {
  const t = useT('sites');
  const open = test.status !== 'ended';
  return (
    <div className="table-wrap ab-table">
      <table className="t">
        <thead>
          <tr>
            <th>{t('Variant')}</th>
            <th>{t('Split')}</th>
            <th>{t('Visitors')}</th>
            <th>{t('Conversions')}</th>
            <th>{t('Rate')}</th>
            <th>{t('Uplift')}</th>
            <th>{t('Significance')}</th>
            <th title={t('Bayes: probability that this variant converts better than A (original)')}>{t('Chance to beat')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {test.variants.map((v: any) => {
            const [verdict, tone] = VERDICT[v.verdict] ?? ['', 'gray'];
            const label = verdict && t(verdict);
            const winner = test.winner_id === v.id;
            return (
              <tr key={v.id} className={v.archived ? 'archived' : ''}>
                <td>
                  <span className="ab-key">{v.key}</span> {v.name} {winner && <Badge tone="green">{t('Winner')}</Badge>}
                </td>
                <td>
                  {open ? (
                    <span className="ab-weight">
                      <input type="number" min={0} max={100} value={weights[v.id] ?? v.weight} onChange={(e) => setWeights({ ...weights, [v.id]: Number(e.target.value) })} aria-label={t('Split {key}', { key: v.key })} />{getLocale() === SOURCE_LOCALE ? ' %' : '%'}
                    </span>
                  ) : (
                    percent(v.weight)
                  )}
                </td>
                <td title={t.plural(v.views, { other: '{n} page views' })}>{v.visitors}</td>
                <td>{v.conversions}</td>
                <td>
                  <strong>{pct(v.rate)}</strong>
                </td>
                <td className={v.uplift > 0 ? 'up' : v.uplift < 0 ? 'down' : ''}>{signedPct(v.uplift)}</td>
                <td className="ab-sig">
                  <Badge tone={tone}>{label}</Badge>
                  {!v.is_control && <div className="muted small">{pValue(v.p_value)}</div>}
                </td>
                <td>{v.is_control ? '–' : chance(v.prob_beat)}</td>
                <td>
                  <div className="ab-actions">
                    {open && !v.is_control && (
                      <button className="icon-btn" title={t('Edit variant')} aria-label={t('Edit variant {key}', { key: v.key })} onClick={() => onEdit(v)}>
                        <Icon name="edit" size={14} />
                      </button>
                    )}
                    {!test.winner_id && (
                      <button
                        className="btn small ghost"
                        onClick={() =>
                          onAction('winner', { variant_id: v.id }, t('Adopt variant {key} as the winner? {effect} The test ends.', { key: v.key, effect: v.is_control ? t('The page stays as it is.') : t('Its content becomes the live page.') }))
                        }
                      >
                        {t('Winner')}
                      </button>
                    )}
                    {open && !v.is_control && (
                      <button className="icon-btn" title={t('Delete variant')} aria-label={t('Delete variant')} onClick={() => onAction(`variant-delete:${v.id}`, undefined, t('Delete variant {key}?', { key: v.key }))}>
                        <Icon name="trash" size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TestPanel({ test, funnel, reload, setTest, onEdit }: { test: any; funnel: any; reload: () => void; setTest: (t: any) => void; onEdit: (v: any) => void }) {
  const t = useT('sites');
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [goal, setGoal] = useState<any>(test.goal);
  const [name, setName] = useState(test.name);
  useEffect(() => {
    setWeights({});
    setGoal(test.goal);
    setName(test.name);
  }, [test.id, test.updated_at, test.status]);
  const sum = test.variants.filter((v: any) => !v.archived).reduce((s: number, v: any) => s + (weights[v.id] ?? v.weight), 0);
  const weightsDirty = Object.keys(weights).length > 0;
  const goalDirty = JSON.stringify(goal) !== JSON.stringify(test.goal);
  const [status, tone] = STATUS[test.status] ?? ['', 'gray'];
  const st = status && t(status);
  const run = async (path: string, body?: any, confirm?: string) => {
    if (confirm && !confirmAsk(confirm)) return;
    const r = path.startsWith('variant-delete:')
      ? await act(() => api.del(`/api/ab-variants/${path.split(':')[1]}`), t('Variant deleted'))
      : await act(() => api.post(`/api/ab-tests/${test.id}/${path}`, body ?? {}), path === 'winner' ? t('Winner adopted – the page is updated') : t('Saved'));
    if (r) {
      setTest(r);
      if (path === 'winner') reload();
    }
  };
  const save = async (patch: any, ok?: string) => {
    const r = await act(() => api.patch(`/api/ab-tests/${test.id}`, patch), ok ?? t('Saved'));
    if (r) setTest(r);
  };

  return (
    <div className="ab-panel">
      <div className="card">
        <div className="row" style={{ alignItems: 'center', marginBottom: 8 }}>
          <Icon name="branch" />
          <div style={{ flex: '1 1 260px', maxWidth: 360 }}>
            <Input value={name} onChange={setName} onBlur={() => name !== test.name && name.trim() && save({ name })} aria-label={t('Test name')} disabled={test.status === 'ended'} />
          </div>
          <Badge tone={tone}>{st}</Badge>
          <span style={{ flex: '1 1 0' }} />
          {(test.status === 'draft' || test.status === 'paused') && (
            <button className="btn" onClick={() => run('start')} disabled={weightsDirty || goalDirty}>
              {test.status === 'draft' ? t('▶ Start test') : t('▶ Resume')}
            </button>
          )}
          {test.status === 'running' && (
            <button className="btn secondary" onClick={() => run('pause')}>
              {t('Pause')}
            </button>
          )}
          {test.status !== 'ended' && (
            <button className="btn ghost" onClick={() => run('end', undefined, t('End the test without a winner? The page stays as it is; the variants are archived.'))}>
              {t('End')}
            </button>
          )}
          {test.status !== 'running' && (
            <button className="btn ghost danger-text" onClick={async () => confirmAsk(t('Delete the test with all its numbers?')) && (await act(() => api.del(`/api/ab-tests/${test.id}`), t('Deleted'))) && reload()}>
              {t('Delete')}
            </button>
          )}
        </div>
        <p className="muted small" style={{ margin: '0 0 10px' }}>
          {test.status === 'draft' && t('Draft: edit the variants, set the goal and split, then start. Until then everyone sees the original.')}
          {test.status === 'running' && t('Running since {date}. Each visitor always sees the same variant (cookie without personal data); bots do not count.', { date: dt(test.started_at) })}
          {test.status === 'paused' && t('Paused: everyone sees the original (A), nothing is counted.')}
          {test.status === 'ended' &&
            (test.winner_id
              ? t('Ended on {date} – winner: variant {key}.', { date: d(test.ended_at), key: String(test.variants.find((v: any) => v.id === test.winner_id)?.key) })
              : t('Ended on {date} without a winner.', { date: d(test.ended_at) }))}
        </p>
        {test.status !== 'ended' ? (
          <>
            <GoalPicker goal={goal} onChange={setGoal} funnel={funnel} pageId={test.page_id} />
            {goalDirty && (
              <button className="btn small" onClick={() => save({ goal }, t('Goal saved'))}>
                {t('Save goal')}
              </button>
            )}
          </>
        ) : (
          <p className="small">
            <Icon name="goal" size={14} /> {t('Goal:')} {goalText(test)}
          </p>
        )}
      </div>

      <SortableGrid id="ab-tests.stats" className="stats ab-stats">
        <Stat label={t('Visitors')} value={test.visitors} sub={t('unique, without bots')} />
        <Stat label={t('Conversions')} value={test.conversions} sub={goalText(test)} />
        <Stat label={t('Overall conversion rate')} value={pct(test.visitors ? test.conversions / test.visitors : null)} />
        <Stat label={t('Result')} value={test.leader ? t('Variant {key}', { key: test.leader }) : '–'} sub={test.leader ? t('significantly ahead (95%)') : t('no clear winner yet')} />
      </SortableGrid>

      {test.small_sample && test.status !== 'draft' && (
        <div className="ab-note warn">
          <Icon name="pending" size={16} /> {t('Little data so far: results are reliable only from about 100 visitors per variant and 10 conversions. Until then, chance can make the numbers swing a lot.')}
        </div>
      )}
      {test.leader && test.status !== 'ended' && (
        <div className="ab-note ok">
          <Icon name="ok" size={16} /> {t('Variant {key} is significantly better (z-test, 95%). You can adopt it as the winner.', { key: test.leader })}
        </div>
      )}

      <ResultsTable test={test} weights={weights} setWeights={setWeights} onEdit={onEdit} onAction={run} />
      {test.status !== 'ended' && (
        <div className="row" style={{ marginTop: 10, alignItems: 'center' }}>
          {test.variants.length < 4 && (
            <button className="btn small secondary" onClick={() => run('variants')}>
              {t('+ Variant {key} (copy of the page)', { key: String(['A', 'B', 'C', 'D'].find((k) => !test.variants.some((v: any) => v.key === k))) })}
            </button>
          )}
          {weightsDirty && (
            <>
              <span className={sum === 100 ? 'muted small' : 'small danger-text'}>{t('Total: {n}', { n: percent(sum) })}</span>
              <button className="btn small" disabled={sum !== 100} onClick={() => save({ weights }, t('Split saved'))}>
                {t('Save split')}
              </button>
              <button className="btn small ghost" onClick={() => setWeights({})}>
                {t('Discard')}
              </button>
            </>
          )}
          <span style={{ flex: '1 1 0' }} />
          <span className="muted small">{t('Uplift = rate compared with A · significance: z-test, two-sided, 95%')}</span>
        </div>
      )}
    </div>
  );
}

export function AbTestTab({ page, funnel, renderEditor, onPageChanged }: { page: any; funnel: any; renderEditor: (variant: any, back: () => void) => ReactNode; onPageChanged?: () => void }) {
  const t = useT('sites');
  const list = useLoad(() => api.get<any[]>(`/api/ab-tests?page_id=${page.id}`), [page.id]);
  const [current, setCurrent] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [goal, setGoal] = useState<any>({ type: 'form' });
  const active = (list.data ?? []).find((x) => x.status !== 'ended');
  useEffect(() => {
    setCurrent(null);
    setEditing(null);
    if (active)
      api
        .get(`/api/ab-tests/${active.id}`)
        .then(setCurrent)
        .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, page.id]);
  if (list.loading && !list.data) return <Spinner />;
  const past = (list.data ?? []).filter((x) => x.status === 'ended');
  const reload = () => {
    list.reload();
    onPageChanged?.();
  };

  if (editing && current) {
    const v = current.variants.find((x: any) => x.id === editing.id) ?? editing;
    return (
      <>
        {renderEditor({ ...page, id: v.id, name: t('{name} – variant {key}', { name: page.name, key: v.key }), blocks: v.blocks ?? [], seo: { ...page.seo, ...(v.seo ?? {}) }, variant: v }, async () => {
          setEditing(null);
          setCurrent(await api.get(`/api/ab-tests/${current.id}`));
        })}
      </>
    );
  }

  return (
    <div className="ab-tab" data-tour="ab-tab">
      {active ? (
        current ? (
          <TestPanel test={current} funnel={funnel} reload={reload} setTest={setCurrent} onEdit={(v) => setEditing(v)} />
        ) : (
          <Spinner />
        )
      ) : (
        <div className="card" style={{ maxWidth: 760 }} data-tour="ab-start">
          <h3 style={{ marginTop: 0 }}>
            <Icon name="branch" /> {t('A/B test for “{name}”', { name: page.name })}
          </h3>
          <p className="muted">
            {t('Test a second version of this page against the original: we create variant B as a copy, you change e.g. the heading or button. Visitors are distributed according to your split and always see the same variant. Whoever reaches the goal is counted.')}
          </p>
          <GoalPicker goal={goal} onChange={setGoal} funnel={funnel} pageId={page.id} />
          <button
            className="btn"
            onClick={async () => {
              const r = await act(() => api.post('/api/ab-tests', { page_id: page.id, goal }), t('Test created – now edit variant B'));
              if (r) {
                await list.reload();
                setCurrent(r);
              }
            }}
          >
            {t('Create A/B test')}
          </button>
        </div>
      )}
      {past.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <h3>{t('Earlier tests')}</h3>
          {past.map((x) => (
            <div key={x.id} className="card ab-past">
              <div className="row" style={{ alignItems: 'center' }}>
                <strong>{x.name}</strong>
                <Badge tone="blue">{t('ended {date}', { date: d(x.ended_at) })}</Badge>
                <span className="muted small">{t('Goal:')} {goalText(x)}</span>
              </div>
              <div className="small" style={{ marginTop: 6 }}>
                {x.variants.map((v: any) => (
                  <span key={v.id} className="ab-past-v">
                    <span className="ab-key">{v.key}</span> {pct(v.rate)} ({v.conversions}/{v.visitors}){x.winner_id === v.id && <Badge tone="green">{t('Winner')}</Badge>}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Small marker next to page buttons: a test is running on this page. */
export function useRunningTests(funnelId: string) {
  const list = useLoad(() => api.get<any[]>(`/api/ab-tests?funnel_id=${funnelId}&status=running`).catch(() => []), [funnelId]);
  return new Set((list.data ?? []).map((t) => t.page_id));
}
