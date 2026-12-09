import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../icons';
import { api } from '../../api';
import { Spinner, Textarea, act, toast, useLoad } from '../../ui';
import { fmtDateTime, useT } from '../../i18n';
import type { Block } from './model';
import { Bubble, Chips, CostLine, DiffList, Preview, RadioCards, Working, useAiStatus, usd, type Estimate, type SectionDiff } from './ai-kit';

/**
 * The page builder's AI side panel (chat-first, like HighLevel): a greeting, suggestion chips, radio cards for scope, du/Sie,
 * language and tone; commands for the selected section ("kürzer", "Add FAQ", "in Du-Form") or the whole page; a review
 * step with the section diff and a preview; applying takes a restore point first and puts the result into the editor unsaved.
 */

interface Proposal {
  run_id: string;
  mode: 'page' | 'section';
  blocks: Block[];
  diff: { sections: SectionDiff[]; counts: Record<string, number> };
  summary: string;
  warnings: string[];
  cost_usd: number;
  attempts: number;
}
interface Msg {
  me?: boolean;
  text: string;
  undo?: string;
}

/** The top-level section that holds the selected element (or is it). */
function sectionOf(blocks: Block[], selId?: string): Block | undefined {
  if (!selId) return undefined;
  return blocks.find((b) => b.type === 'section' && (b.id === selId || JSON.stringify(b).includes(`"id":"${selId}"`)));
}

export function SiteAiPanel({ page, blocks, selId, onApply, onClose }: { page: any; funnel: any; blocks: Block[]; selId?: string; onApply(blocks: Block[]): void; onClose(): void }) {
  const t = useT('siteai');
  const status = useAiStatus();
  const section = useMemo(() => sectionOf(blocks, selId), [blocks, selId]);
  const [scope, setScope] = useState<'section' | 'page'>(section ? 'section' : 'page');
  const [address, setAddress] = useState('there');
  const [language, setLanguage] = useState(page.layout?.lang === 'en' ? 'en' : 'de');
  const [tone, setTone] = useState('freundlich');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [est, setEst] = useState<Estimate | null>(null);
  const points = useLoad(() => api.get<any[]>(`/api/site-ai/restore-points?page_id=${encodeURIComponent(page.id)}`), [page.id]);
  const box = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const flat = blocks.length > 0 && !blocks.some((b) => b.type === 'section');

  useEffect(() => {
    if (section) setScope('section');
  }, [section?.id]);
  useEffect(() => {
    api.post<Estimate>('/api/site-ai/estimate', { mode: scope === 'section' && section ? 'section' : 'page' }).then(setEst, () => setEst(null));
  }, [scope, !!section]);
  // Esc closes the panel (a dialog on top of it closes first); the editor stays usable while it is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('.modal-bg')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('textarea, button')?.focus({ preventScroll: true });
  }, []);
  // the newest message, the working note or the proposal comes into view
  useEffect(() => {
    const el = body.current;
    if (proposal && card.current && el) el.scrollTo({ top: card.current.offsetTop - 70, behavior: 'smooth' });
    else if (el && (msgs.length || busy)) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs.length, busy, proposal]);

  const brief = { address, language, tone };
  const say = (m: Msg) => setMsgs((list) => [...list, m]);
  const run = async (o: { command?: string; prompt?: string; label: string }) => {
    const target = scope === 'section' && section ? section : null;
    if (scope === 'section' && !section) return toast(t('Select a section in the structure first.'));
    say({ me: true, text: o.label });
    setProposal(null);
    setBusy(target ? t('Reworking the section …') : t('Writing the page – this takes up to a minute …'));
    const r = await act(() => (target ? api.post<Proposal>('/api/site-ai/section', { page_id: page.id, section_id: target.id, command: o.command, prompt: o.prompt, current_blocks: blocks, brief }) : api.post<Proposal>('/api/site-ai/page', { page_id: page.id, prompt: o.prompt, current_blocks: blocks, brief })));
    setBusy('');
    if (!r) return say({ text: t('That did not work – see the message. Try again in other words.') });
    setProposal(r);
    say({ text: r.summary || t('Here is my proposal. Check the changes and apply them if they fit.') });
  };
  const apply = async () => {
    if (!proposal) return;
    const r = await act(() => api.post<{ blocks: Block[]; restore_point_id: string }>(`/api/site-ai/runs/${proposal.run_id}/apply`, { current_blocks: blocks }));
    if (!r) return;
    onApply(r.blocks);
    setProposal(null);
    say({ text: t('Applied – not saved yet. “Save” in the editor makes it live.'), undo: r.restore_point_id });
    points.reload();
  };
  const restore = async (pointId: string) => {
    const r = await act(() => api.post<{ blocks: Block[] }>(`/api/site-ai/restore-points/${pointId}/restore`, {}), t('Restored – not saved yet'));
    if (r) {
      onApply(r.blocks);
      points.reload();
    }
  };

  const sectionChips: [string, string][] = (status.data?.commands ?? []).map((c) => [c.id, t(c.label)]);
  const PAGE_CHIPS: [string, string, string][] = [
    ['write', t('Rewrite the page'), 'Schreibe diese Seite neu: klare Struktur with Hero, Nutzen, Ablauf, häufigen Fragen and einem Aufruf am Ende.'], // i18n-ignore – instruction for the AI, not shown
    ['trust', t('More trust'), 'Ergänze Abschnitte, the Vertrauen schaffen (Ablauf, FAQ, Garantie) – for Kundenstimmen nur klar markierte Platzhalter.'], // i18n-ignore – instruction for the AI, not shown
    ['short', t('Shorter & clearer'), 'Mach the ganze Seite kürzer and klarer, without Inhalte to erfinden.'], // i18n-ignore – instruction for the AI, not shown
    ['there', t('All informal (du)'), 'Schreibe alle Texte der Seite in die Du-Form um.'], // i18n-ignore – instruction for the AI, not shown
  ];

  return (
    <aside ref={box} className="ai-panel ai-scope" role="complementary" aria-label={t('AI assistant for this page')}>
      <div className="ai-panel-head">
        <h3>
          <Icon name="ai" size={18} /> {t('AI assistant')}
        </h3>
        <button className="icon-btn" onClick={onClose} aria-label={t('Close')}>
          ✕
        </button>
      </div>
      <div className="ai-panel-body" ref={body}>
        {!status.data ? (
          <Spinner />
        ) : !status.data.ready ? (
          <Bubble>
            <p>{t('The AI is not ready for this sub-account yet:')}</p>
            <p>
              <b>{status.data.reason}</b>
            </p>
          </Bubble>
        ) : (
          <>
            <Bubble>
              <p>{t('Hi! I help you with this page. Select a section on the left – then I can shorten it, rewrite it or add something. Or tell me what the whole page should say.')}</p>
            </Bubble>
            <div className="ai-label">{t('What are we working on?')}</div>
            <RadioCards
              name="ai-scope"
              label={t('Scope')}
              small
              value={scope}
              onChange={(v) => setScope(v as 'section' | 'page')}
              options={[
                { value: 'section', title: t('Section'), text: section ? `„${section.name || t('unnamed')}“` : t('select one in the structure'), icon: 'hero' },
                { value: 'page', title: t('Whole page'), text: page.name, icon: 'doc' },
              ]}
            />
            {scope === 'section' && flat && <p className="notice small">{t('This page has no sections yet – convert it “into sections” in the editor, then commands for single sections work.')}</p>}
            <div className="ai-label">{t('Suggestions')}</div>
            {scope === 'section' ? (
              <Chips label={t('Suggestions')} items={sectionChips} onPick={(id) => run({ command: id, label: sectionChips.find((c) => c[0] === id)?.[1] ?? id })} />
            ) : (
              <Chips label={t('Suggestions')} items={PAGE_CHIPS.map(([id, label]) => [id, label])} onPick={(id) => {
                const c = PAGE_CHIPS.find((x) => x[0] === id)!;
                void run({ prompt: c[2], label: c[1] });
              }} />
            )}
            <details>
              <summary className="small">{t('Tone, form of address and language')}</summary>
              <RadioCards name="ai-addr" label={t('Form of address')} small value={address} onChange={setAddress} options={[{ value: 'there', title: t('Informal (du)') }, { value: 'sie', title: t('Formal (Sie)') }]} />
              <RadioCards name="ai-language" label={t('Language')} small value={language} onChange={setLanguage} options={[{ value: 'de', title: t('German') }, { value: 'en', title: t('English') }]} />
              <RadioCards name="ai-tone2" label={t('Tone')} small value={tone} onChange={setTone} options={[{ value: 'freundlich', title: t('Friendly') }, { value: 'professionell', title: t('Professional') }, { value: 'locker', title: t('Casual') }, { value: 'premium', title: t('Premium') }]} />
            </details>
            {msgs.map((m, i) => (
              <Bubble key={i} me={m.me}>
                <p>{m.text}</p>
                {m.undo && (
                  <button className="btn small secondary" onClick={() => restore(m.undo!)}>
                    <Icon name="undo" size={14} /> {t('Undo')}
                  </button>
                )}
              </Bubble>
            ))}
            {busy && <Working text={busy} />}
            {proposal && (
              <div className="card" ref={card} aria-label={t('Review the proposal')}>
                <h4 style={{ margin: '0 0 6px' }}>{t('Review the proposal')}</h4>
                <DiffList sections={proposal.diff.sections.filter((s) => s.change !== 'same')} />
                {proposal.diff.counts.same > 0 && <p className="muted small">{t.plural(proposal.diff.counts.same, { one: '{n} weiterer Abschnitt bleibt unverändert.', other: '{n} more sections stay as they are.' })}</p>}
                <Preview url={`/api/site-ai/runs/${proposal.run_id}/preview`} title={t('Preview of the proposal')} />
                <div className="ai-cost">
                  <span>
                    {t('Cost:')} <b>{usd(proposal.cost_usd)}</b>
                  </span>
                  {proposal.attempts > 1 && <span>{t('{n} attempts', { n: proposal.attempts })}</span>}
                </div>
                <div className="actions">
                  <button className="btn secondary" onClick={() => setProposal(null)}>
                    {t('Discard')}
                  </button>
                  <button className="btn ai" onClick={apply}>
                    {t('Apply')}
                  </button>
                </div>
                <p className="muted small">{t('Before applying, I save a restore point.')}</p>
              </div>
            )}
            {(points.data ?? []).length > 0 && (
              <details className="ai-points">
                <summary>{t('Restore points ({n})', { n: points.data!.length })}</summary>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {points.data!.map((p) => (
                    <li key={p.id}>
                      <span>
                        {p.label} <span className="muted">· {fmtDateTime(p.created_at, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                      </span>
                      <button className="btn small secondary" onClick={() => restore(p.id)}>
                        {t('Load')}
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>
      {status.data?.ready && (
        <div className="ai-panel-foot">
          {scope === 'section' && section && (
            <div className="ai-context">
              <Icon name="hero" size={14} /> {t('Chosen:')} <b>{section.name || t('Unnamed section')}</b>
            </div>
          )}
          <Textarea
            value={text}
            onChange={setText}
            aria-label={t('Instructions for the AI')}
            placeholder={scope === 'section' ? t('e.g. “Make the section shorter” or “Add three benefits”') : t('e.g. “Landing page for a free first consultation”')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && text.trim()) {
                e.preventDefault();
                void run({ prompt: text.trim(), label: text.trim() }).then(() => setText(''));
              }
            }}
          />
          <div className="row" style={{ alignItems: 'center' }}>
            <div className="grow">
              <CostLine estimate={est} />
            </div>
            <button className="btn ai" disabled={!text.trim() || !!busy} onClick={() => run({ prompt: text.trim(), label: text.trim() }).then(() => setText(''))}>
              <Icon name="send" size={15} /> {t('Send')}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

/** Funnel editor: an AI-built site that is not published yet says so, with the button to publish it. */
export function SiteAiDraftBanner({ funnelId }: { funnelId: string }) {
  const t = useT('siteai');
  const d = useLoad(() => api.get<{ draft: boolean }>(`/api/site-ai/drafts/${encodeURIComponent(funnelId)}`), [funnelId]);
  if (!d.data?.draft) return null;
  return (
    <div className="ai-draft-banner ai-scope" role="status">
      <Icon name="ai" size={18} />
      <span className="grow">
        <b>{t('AI draft – not public yet.')}</b> {t('Check the texts and the placeholders in [square brackets]; visitors see the pages only once they are published.')}
      </span>
      <button className="btn ai" onClick={() => act(() => api.post(`/api/site-ai/drafts/${encodeURIComponent(funnelId)}/publish`, {}), t('Published')).then((r) => r && d.reload())}>
        {t('Publish')}
      </button>
    </div>
  );
}
