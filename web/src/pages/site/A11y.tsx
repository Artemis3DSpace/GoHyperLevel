import { useState } from 'react';
import { api } from '../../api';
import { Badge, Copy, Empty, Modal, Spinner, act, useLoad } from '../../ui';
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

/** Check of the draft in the editor. */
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

/** The whole site: every page, the colour palette, the manual checks and the statement. */
export function A11yTab({ funnel, onOpenPage, onChanged }: { funnel: any; onOpenPage(pageId: string, blockId?: string): void; onChanged(): void }) {
  const t = useT('sites');
  const rep = useLoad(() => api.get<any>(`/api/funnels/${funnel.id}/a11y`), [funnel.id]);
  const [stmt, setStmt] = useState<any>(null);
  const r = rep.data;
  if (!r) return rep.error ? <Empty>{rep.error}</Empty> : <Spinner />;
  const draft = async (apply: boolean) => {
    const out = await act(() => api.post(`/api/funnels/${funnel.id}/a11y/statement`, { apply }), apply ? t('Page “Barrierefreiheit” created') : undefined);
    if (!out) return;
    if (apply) {
      setStmt(null);
      rep.reload();
      onChanged();
    } else setStmt(out);
  };
  return (
    <div className="a11y" data-tour="site-a11y-tab">
      <div className="card">
        <div className="row" style={{ alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{t('Accessibility (BFSG)')}</h3>
          <span className="grow" />
          <button className="btn small secondary" onClick={rep.reload}>
            {t('Check again')}
          </button>
        </div>
        <p className="muted small">
          {r.standard}. {t('Checked are alt texts, contrast, heading order, form labels, link texts, page language and skip link. Automatic tests find about a third of possible problems – the “Check by hand” list adds to them.')}
        </p>
        <ScoreBadge s={r.summary} />
      </div>

      {r.site.issues.length > 0 && (
        <div className="card">
          <h3>{t('Whole website')}</h3>
          <IssueList issues={r.site.issues} />
        </div>
      )}
      {r.pages.map((p: any) => (
        <details key={p.id} className="card a11y-page" open={p.summary.errors > 0}>
          <summary>
            <b>{p.name}</b> <span className="muted small">/{p.slug}</span> <ScoreBadge s={p.summary} />
          </summary>
          <IssueList issues={p.issues} onPick={(blockId) => onOpenPage(p.id, blockId)} />
          <button className="btn small secondary" onClick={() => onOpenPage(p.id)}>
            {t('Edit page')}
          </button>
        </details>
      ))}

      <details className="card">
        <summary>
          <b>{t('Check by hand')}</b>
        </summary>
        <ul className="a11y-manual">
          {r.manual.map((m: string, i: number) => (
            <li key={i}>
              <label className="check">
                <input type="checkbox" /> {m}
              </label>
            </li>
          ))}
        </ul>
      </details>

      <div className="card" data-tour="site-a11y-statement">
        <h3>{t('Accessibility statement')}</h3>
        <p className="muted small">
          {t('Since 28 June 2025, the German Accessibility Act (BFSG) applies to online shops, booking and payment flows for consumers and certain services. Micro-enterprises (fewer than 10 employees and at most €2 million turnover) are exempt for services. This is a draft from your company details and the check results – have it reviewed legally if needed.')}
        </p>
        <div className="row">
          <button className="btn" onClick={() => draft(false)}>
            {t('View draft')}
          </button>
          {r.statement.exists && (
            <a className="btn secondary" href={r.statement.url} target="_blank" rel="noreferrer">
              {t('Published statement ↗')}
            </a>
          )}
        </div>
      </div>

      {stmt && (
        <Modal
          title={t('Accessibility statement – draft')}
          wide
          onClose={() => setStmt(null)}
          footer={
            <>
              <Copy text={stmt.markdown} label={t('Copy as Markdown')} />
              <button className="btn" onClick={() => draft(true)}>
                {r.statement.exists ? t('Replace the published page') : t('Create as page “Barrierefreiheit”')}
              </button>
            </>
          }
        >
          {stmt.missing?.length > 0 && (
            <p className="warn small">
              {t('Details still missing:')} {stmt.missing.join(', ')}. {t('Enter them under “Consent & legal” and generate the draft again.')}
            </p>
          )}
          <p className="muted small">{stmt.notice}</p>
          <iframe className="a11y-doc" title={t('Statement preview')} sandbox="" srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:15px/1.5 system-ui,sans-serif;margin:16px;color:#111827}h1,h2{line-height:1.25}</style>${stmt.html}`} />
        </Modal>
      )}
    </div>
  );
}

