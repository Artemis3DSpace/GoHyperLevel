import { useEffect, useState } from 'react';
import { Icon, type IconName } from '../../icons';
import { api } from '../../api';
import { Field, Input, Modal, Spinner, Textarea, act } from '../../ui';
import { useT } from '../../i18n';
import { Bubble, Chips, CostLine, Preview, RadioCards, Working, useAiStatus, usd, type Estimate } from './ai-kit';

/**
 * Funnels & Websites → "Create with AI": a chat-style brief (suggestions, radio cards for page type, goal, tone, du/Sie and
 * language), the page plan to review, then the pages with a preview – applied as an unpublished draft.
 */

interface Plan {
  site_name: string;
  style: string;
  summary: string;
  pages: { slug: string; name: string; purpose: string; sections: string[] }[];
}
interface Generated {
  run_id: string;
  plan: Plan;
  pages: { slug: string; name: string; seo: { title: string }; sections: string[] }[];
  notes: string[];
  warnings: string[];
  cost_usd: number;
  attempts: number;
}

export function SiteAiCreate({ onClose, onCreated }: { onClose(): void; onCreated(r: { funnel_id: string }): void }) {
  const t = useT('siteai');
  const status = useAiStatus();
  const [step, setStep] = useState<'brief' | 'plan' | 'review'>('brief');
  const [busy, setBusy] = useState('');
  const [brief, setBrief] = useState({ business: '', offer: '', audience: '', extra: '', page_type: 'landing', goal: 'leads', tone: 'freundlich', address: 'there', language: 'de' });
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planCost, setPlanCost] = useState(0);
  const [gen, setGen] = useState<Generated | null>(null);
  const [page, setPage] = useState('');
  const [est, setEst] = useState<Estimate | null>(null);
  const set = (patch: Partial<typeof brief>) => setBrief({ ...brief, ...patch });

  // the estimate follows the brief (page count and length of the texts)
  useEffect(() => {
    const timer = setTimeout(() => api.post<Estimate>('/api/site-ai/estimate', { brief }).then(setEst, () => setEst(null)), 300);
    return () => clearTimeout(timer);
  }, [brief.page_type, brief.goal, brief.business.length > 0, brief.extra.length > 200]);

  const enough = brief.business.trim().length + brief.offer.trim().length + brief.extra.trim().length >= 12;
  const makePlan = async () => {
    setBusy(t('Working out a page plan …'));
    const r = await act(() => api.post<{ plan: Plan; cost_usd: number }>('/api/site-ai/plan', { brief }));
    setBusy('');
    if (r) {
      setPlan(r.plan);
      setPlanCost(r.cost_usd);
      setStep('plan');
    }
  };
  const write = async () => {
    setBusy(t('Writing your pages – this takes up to a minute …'));
    const r = await act(() => api.post<Generated>('/api/site-ai/generate', { brief, plan }));
    setBusy('');
    if (r) {
      setGen(r);
      setPage(r.pages[0]?.slug ?? '');
      setStep('review');
    }
  };
  const apply = async () => {
    if (!gen) return;
    setBusy(t('Creating the draft …'));
    const r = await act(() => api.post<{ funnel_id: string }>(`/api/site-ai/runs/${gen.run_id}/apply`, {}), t('Created as a draft – not public yet'));
    setBusy('');
    if (r) onCreated(r);
  };

  const TYPES: { value: string; title: string; text: string; icon: IconName }[] = [
    { value: 'landing', title: t('Landing page'), text: t('One page, one goal'), icon: 'hero' },
    { value: 'funnel', title: t('Funnel'), text: t('Several steps in a row'), icon: 'funnels' },
    { value: 'website', title: t('Website'), text: t('Several pages with a menu'), icon: 'website' },
  ];
  const GOALS: { value: string; title: string; text: string; icon: IconName }[] = [
    { value: 'leads', title: t('Enquiries'), text: t('Form'), icon: 'forms' },
    { value: 'booking', title: t('Appointments'), text: t('Calendar'), icon: 'calendars' },
    { value: 'sale', title: t('Sell'), text: t('Product & checkout'), icon: 'cart' },
    { value: 'info', title: t('Inform'), text: t('Contact'), icon: 'text' },
  ];
  const SECTION_LABEL: Record<string, string> = {
    hero: t('Hero'),
    benefits: t('Benefits'),
    steps: t('Flow'),
    stats: t('Numbers'),
    testimonials: t('Testimonials'),
    pricing: t('Pricing'),
    faq: t('FAQ'),
    cta: t('Call to action'),
    form: t('Form'),
    calendar: t('Calendar'),
    product: t('Product'),
    text: t('Text'),
    about: t('About us'),
    contact: t('Contact'),
    thanks: t('Thank you'),
  };
  const TONES: [string, string][] = [
    ['freundlich', t('Friendly')],
    ['professionell', t('Professional')],
    ['locker', t('Casual')],
    ['premium', t('Premium')],
    ['mutig', t('Bold')],
  ];

  const footer =
    step === 'brief' ? (
      <button className="btn ai" disabled={!enough || !!busy || !status.data?.ready || est?.fits === false} onClick={makePlan}>
        <Icon name="ai" size={15} /> {t('Create page plan')}
      </button>
    ) : step === 'plan' ? (
      <>
        <button className="btn secondary" disabled={!!busy} onClick={() => setStep('brief')}>
          {t('← Brief')}
        </button>
        <button className="btn ai" disabled={!!busy || !plan?.pages.length} onClick={write}>
          <Icon name="ai" size={15} /> {t('Write the pages')}
        </button>
      </>
    ) : (
      <>
        <button className="btn secondary" disabled={!!busy} onClick={write}>
          {t('Write again')}
        </button>
        <button className="btn ai" disabled={!!busy} onClick={apply}>
          {t('Create as draft')}
        </button>
      </>
    );

  return (
    <Modal title={t('Create with AI')} onClose={onClose} wide className="ai-scope" footer={footer}>
      {!status.data ? (
        <Spinner />
      ) : !status.data.ready ? (
        <Bubble>
          <p>{t('The AI is not ready for this sub-account yet:')}</p>
          <p>
            <b>{status.data.reason}</b>
          </p>
          <p>{t('Switch the assistant on under Settings → AI assistant (your own key), or pick a connection for “Funnel & Website AI” under AI providers.')}</p>
        </Bubble>
      ) : step === 'brief' ? (
        <>
          <Bubble>
            <p>{t('Hi! I build you a landing page, a funnel or a whole website – with your design, your form and the legal pages. What do you offer?')}</p>
          </Bubble>
          <Chips label={t('Suggestions')} items={status.data.examples.map((e, i) => [String(i), e])} onPick={(i) => set({ extra: status.data!.examples[Number(i)] })} />
          <div className="ai-label">{t('What should it be?')}</div>
          <RadioCards name="ai-type" label={t('Type')} value={brief.page_type} onChange={(v) => set({ page_type: v })} options={TYPES} />
          <div className="ai-label">{t('Goal')}</div>
          <RadioCards name="ai-goal" label={t('Goal')} small value={brief.goal} onChange={(v) => set({ goal: v })} options={GOALS} />
          <div className="grid2">
            <Field label={t('Business')}>
              <Input value={brief.business} onChange={(v) => set({ business: v })} placeholder={t('e.g. Meier Painters, Cologne')} />
            </Field>
            <Field label={t('Offer')}>
              <Input value={brief.offer} onChange={(v) => set({ offer: v })} placeholder={t('e.g. interior and exterior painting')} />
            </Field>
          </div>
          <Field label={t('Audience (optional)')}>
            <Input value={brief.audience} onChange={(v) => set({ audience: v })} placeholder={t('e.g. home owners and property managers')} />
          </Field>
          <Field label={t('Anything else that matters (optional)')}>
            <Textarea value={brief.extra} onChange={(v) => set({ extra: v })} rows={3} placeholder={t('Prices, what makes you special, the pages or steps you want …')} />
          </Field>
          <div className="ai-label">{t('Tone & form of address')}</div>
          <RadioCards name="ai-tone" label={t('Tone')} small value={brief.tone} onChange={(v) => set({ tone: v })} options={TONES.map(([value, title]) => ({ value, title }))} />
          <div className="grid2">
            <RadioCards name="ai-address" label={t('Form of address')} small value={brief.address} onChange={(v) => set({ address: v })} options={[{ value: 'there', title: t('Informal (du)') }, { value: 'sie', title: t('Formal (Sie)') }]} />
            <RadioCards name="ai-lang" label={t('Language')} small value={brief.language} onChange={(v) => set({ language: v })} options={[{ value: 'de', title: t('German') }, { value: 'en', title: t('English') }]} />
          </div>
          <CostLine estimate={est} status={status.data} />
        </>
      ) : step === 'plan' && plan ? (
        <>
          <Bubble>
            <p>
              <b>{plan.site_name}</b> – {plan.summary}
            </p>
            <p>{t('This is how I would build it. Rename or remove pages, then I write the content.')}</p>
          </Bubble>
          <ol className="ai-plan">
            {plan.pages.map((p, i) => (
              <li key={p.slug}>
                <div className="row" style={{ alignItems: 'center' }}>
                  <div className="grow">
                    <Input value={p.name} aria-label={t('Page name')} onChange={(v) => setPlan({ ...plan, pages: plan.pages.map((x, j) => (j === i ? { ...x, name: v } : x)) })} />
                  </div>
                  <span className="muted small mono">/{p.slug}</span>
                  {plan.pages.length > 1 && (
                    <button className="icon-btn" aria-label={t('Remove page')} onClick={() => setPlan({ ...plan, pages: plan.pages.filter((_, j) => j !== i) })}>
                      ✕
                    </button>
                  )}
                </div>
                {p.purpose && <div className="muted small">{p.purpose}</div>}
                <div className="secs">
                  {p.sections.map((s) => (
                    <span key={s}>{SECTION_LABEL[s] ?? s}</span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <div className="ai-cost">
            <span>
              {t('Plan:')} <b>{usd(planCost)}</b>
            </span>
          </div>
          <CostLine estimate={est} />
        </>
      ) : gen ? (
        <>
          <Bubble>
            <p>{t('Done! Here is your draft – check the pages in the preview. It is created as a draft: public only once you click “Publish” in the editor.')}</p>
            {gen.notes.length > 0 && (
              <ul className="ai-notes">
                {gen.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </Bubble>
          <div className="ai-review">
            <div className="pages">
              {gen.pages.map((p) => (
                <button key={p.slug} className={`btn small ${p.slug === page ? '' : 'secondary'}`} onClick={() => setPage(p.slug)}>
                  {p.name}
                  <span className="muted small"> · {t.plural(p.sections.length, { one: '{n} Abschnitt', other: '{n} sections' })}</span>
                </button>
              ))}
              <div className="ai-cost">
                <span>
                  {t('Cost:')} <b>{usd(gen.cost_usd + planCost)}</b>
                </span>
                {gen.attempts > 1 && <span>{t('{n} attempts (checked against the builder’s blocks)', { n: gen.attempts })}</span>}
              </div>
              {gen.warnings.length > 0 && (
                <details>
                  <summary className="small">{t.plural(gen.warnings.length, { one: '{n} Hinweis the check', other: '{n} notes from the check' })}</summary>
                  <ul className="ai-notes warn">
                    {gen.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
            {page && <Preview url={`/api/site-ai/runs/${gen.run_id}/preview?page=${encodeURIComponent(page)}`} title={t('Preview')} />}
          </div>
        </>
      ) : null}
      {busy && <Working text={busy} />}
    </Modal>
  );
}
