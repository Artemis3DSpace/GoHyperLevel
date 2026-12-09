import { useState } from 'react';
import { CheckCircle2, CircleAlert, Hand, Loader2, Mic, Sparkles, X } from 'lucide-react';
import { useT } from '../i18n';
import type { LiveSuggestion, Offer } from './live';
import type { TaskInfo } from './task-bus';
import type { ConvPhase } from './vad';

/**
 * The live parts of the companion panel (1.0.54): the conversation indicator ("hört to / denkt after / spricht" with the microphone
 * mark and ✕), a proactive offer ("Neuer Lead: Lea – soll ich a Begrüßung entwerfen?" with the prepared draft), the initiative's
 * open suggestions and the compact list of background tasks.
 */

export function ConvPill({ phase, name, live, onEnd }: { phase: ConvPhase; name: string; live: boolean; onEnd: () => void }) {
  const t = useT('companion');
  const label = phase === 'listening' ? t('listening') : phase === 'thinking' ? t('thinking') : phase === 'speaking' ? t('speaking') : t('ready');
  return (
    <span className={`cmp-conv s-${phase}`} role="status" aria-live="polite" data-tour="companion-conversation">
      <span className="cmp-conv-dot" aria-hidden="true" />
      <Mic size={14} aria-hidden="true" />
      <span className="cmp-conv-text">
        <strong>{live ? t('Realtime conversation with {name}', { name }) : t('Conversation with {name}', { name })}</strong>
        <span className="cmp-conv-sep"> · </span>
        {label} · {t('Microphone on')}
      </span>
      <button type="button" className="icon-btn cmp-conv-x" onClick={onEnd} aria-label={t('End the conversation (Esc)')} title={t('End the conversation (Esc)')}>
        <X size={14} />
      </button>
    </span>
  );
}

export function OfferCard({ offer, draft, name, emoji, onYes, onNo, onLater }: { offer: Offer; draft?: string; name: string; emoji: string; onYes: () => void; onNo: () => void; onLater: () => void }) {
  const t = useT('companion');
  const [open, setOpen] = useState(false);
  return (
    <div className="cmp-offer" role="region" aria-label={t('Suggestion from {name}', { name })} data-tour="companion-offer">
      <span className="cmp-run-avatar" aria-hidden="true">
        {emoji}
      </span>
      <div className="cmp-offer-body">
        <span className="cmp-run-name">
          {name} <Sparkles size={13} aria-hidden="true" />
        </span>
        <strong>{offer.title}</strong>
        <p>{offer.say}</p>
        {draft && (
          <>
            <button type="button" className="linkish" onClick={() => setOpen(!open)} aria-expanded={open}>
              {open ? t('Hide the draft') : t('Show the prepared draft')}
            </button>
            {open && <pre className="cmp-offer-draft">{draft}</pre>}
          </>
        )}
        <div className="cmp-offer-actions">
          <button type="button" className="btn small" onClick={onYes}>
            {t('Yes, please')}
          </button>
          <button type="button" className="btn small secondary" onClick={onNo}>
            {t('No, thanks')}
          </button>
          <span className="cmp-offer-note">{t('You can also say “yes” or “no” – sending still needs your click.')}</span>
        </div>
      </div>
      <button type="button" className="icon-btn cmp-offer-x" onClick={onLater} aria-label={t('Later')} title={t('Later')}>
        <X size={15} />
      </button>
    </div>
  );
}

export function SuggestionList({ list, onPick }: { list: LiveSuggestion[]; onPick: (s: LiveSuggestion) => void }) {
  const t = useT('companion');
  if (!list.length) return null;
  return (
    <div className="cmp-sugg" role="group" aria-label={t('Suggestions')} data-tour="companion-suggestions">
      <span className="fx-history-label">
        <Sparkles size={13} aria-hidden="true" /> {t('Suggestions')}
      </span>
      {list.slice(0, 4).map((s) => (
        <button key={s.id} type="button" className="fx-chip cmp-sugg-item" onClick={() => onPick(s)} title={s.say}>
          {s.title}
          {s.draft ? <em>{t('draft ready')}</em> : null}
        </button>
      ))}
    </div>
  );
}

const icon = (s: TaskInfo['status']) => (s === 'running' ? <Loader2 size={14} className="cmp-spin-ico" aria-hidden="true" /> : s === 'done' ? <CheckCircle2 size={14} aria-hidden="true" /> : s === 'confirm' ? <Hand size={14} aria-hidden="true" /> : <CircleAlert size={14} aria-hidden="true" />);

export function TaskList({ list, currentId, onOpen }: { list: TaskInfo[]; currentId: string | null; onOpen: (id: string) => void }) {
  const t = useT('companion');
  const shown = list.filter((x) => x.id !== currentId || x.status === 'running').slice(0, 5);
  if (!shown.length) return null;
  const label = (s: TaskInfo['status']) => (s === 'running' ? t('running') : s === 'done' ? t('done') : s === 'confirm' ? t('waits for you') : s === 'stopped' ? t('stopped') : t('failed'));
  return (
    <div className="cmp-tasks" role="group" aria-label={t('Tasks')} data-tour="companion-tasks">
      <span className="fx-history-label">{t('Tasks')}</span>
      {shown.map((x) => (
        <button key={x.id} type="button" className={`fx-chip cmp-task s-${x.status}`} onClick={() => onOpen(x.id)} title={x.text || x.label}>
          {icon(x.status)} <span className="cmp-task-label">{x.label}</span> <em>{label(x.status)}</em>
        </button>
      ))}
    </div>
  );
}
