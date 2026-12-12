import { useState } from 'react';
import { api } from '../../api';
import { Badge, act } from '../../ui';
import './site.css';
import { useT } from '../../i18n';

export interface Issue {
  rule: string;
  level: 'error' | 'warning' | 'info';
  wcag: string;
  message: string;
  hint: string;
  excerpt?: string;
  block_id?: string;
  block_type?: string;
  count?: number;
  blocks?: string[];
}
interface Summary {
  errors: number;
  warnings: number;
  info: number;
  score: number;
}

const TONE = { error: 'red', warning: 'yellow', info: 'blue' } as const;
/** German labels (message ids of the sites catalog), shown through t(). */
const WORD = { error: 'Error', warning: 'Warning', info: 'Note' } as const;

export function ScoreBadge({ s }: { s: Summary }) {
  const t = useT('sites');
  return (
    <span className="a11y-score" title={t('One point less per finding – 100 means everything that can be checked automatically is fine.')}>
      <b>{s.score}</b>/100 · {[t.plural(s.errors, { other: '{n} errors' }), t.plural(s.warnings, { other: '{n} warnings' }), t.plural(s.info, { other: '{n} notes' })].join(' · ')}
    </span>
  );
}

/** Findings with what is wrong, the WCAG criterion and how to fix it. `onPick` jumps to the block (in the editor). */
export function IssueList({ issues, onPick }: { issues: Issue[]; onPick?: (blockId: string) => void }) {
  const t = useT('sites');
  if (!issues.length) return <p className="a11y-ok small">{t('No issues found.')}</p>;
  return (
    <ul className="a11y-list">
      {issues.map((i, k) => (
        <li key={k} className={`lv-${i.level}`}>
          <div className="a11y-head">
            <Badge tone={TONE[i.level]}>{t(WORD[i.level])}</Badge>
            <span className="a11y-msg">{i.message}</span>
            {i.count && i.count > 1 ? <span className="muted small">{i.count}×</span> : null}
            {/* i18n-ignore – criterion number */}
            <span className="muted small">{/^\d/.test(i.wcag) ? `WCAG ${i.wcag}` : i.wcag}</span>
          </div>
          <p className="small a11y-hint">{t('How to fix it:')} {i.hint}</p>
          {i.excerpt && <code className="a11y-code">{i.excerpt}</code>}
          {onPick && (i.blocks?.[0] ?? i.block_id) && (
            <button className="btn small secondary" onClick={() => onPick((i.blocks?.[0] ?? i.block_id)!)}>
              {t('Go to block')}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Check of the draft in the editor (SEO → Check). */
export function DraftCheck({ pageId, body, onPick }: { pageId: string; body: () => Record<string, any>; onPick(blockId: string): void }) {
  const t = useT('sites');
  const [res, setRes] = useState<{ summary: Summary; issues: Issue[] } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div data-tour="site-a11y">
      <button
        className="btn small secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await act(() => api.post(`/api/funnel-pages/${pageId}/a11y`, body()));
          setBusy(false);
          if (r) setRes(r);
        }}
      >
        {busy ? t('Checking …') : t('Check accessibility')}
      </button>
      {res && (
        <div className="a11y-draft">
          <ScoreBadge s={res.summary} />
          <IssueList issues={res.issues} onPick={onPick} />
        </div>
      )}
    </div>
  );
}
