import { useMemo, useState } from 'react';
import { useLocale, useT } from '../i18n';
import { Icon } from '../icons';
import { useSession } from '../session';
import { ProfilesCard } from '../theme/Profiles';
import { Badge, Empty, PageHead, Spinner, act, confirmAsk, navigate } from '../ui';
import { GROUPS, JOURNEY, MODULE_TOURS, badges, journeyStatus, searchTours, visibleTours } from '../tour/catalog';
import { DocViewer, Handbook } from '../tour/docs';
import { tourText } from '../tour/handbook';
import { accessOf, startTour } from '../tour/engine';
import { Handover } from '../tour/handover';
import { createSandbox, deleteSandbox, resetTour, useAcademy } from '../tour/progress';
import type { Tour, TourProgress } from '../tour/types';

/**
 * Academy: guided tours through the whole app – the big journey “Take over company” for a
 * successor, one tour per area, progress and badges, the hand-over status, the practice company
 * and the printable handbook.
 */

const resumeAt = (p?: TourProgress) => (p && !p.done && p.step > 0 && p.step < p.total - 1 ? p.step : 0);
const share = (p?: TourProgress) => (p ? (p.done ? 1 : Math.min(1, (p.max_step + 1) / Math.max(1, p.total))) : 0);

function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div className="ac-progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

/** A tour's title or summary in the UI language (the English lines of the handbook), with the brand filled in. */
function useTourText() {
  const locale = useLocale();
  const brand = useSession().branding.name || 'HyperLevel';
  return (s: string) => tourText(s, locale).replace(/\{brand\}/g, brand);
}

function TourCard({ tour, p }: { tour: Tour; p?: TourProgress }) {
  const t = useT('academy');
  const tx = useTourText();
  const at = resumeAt(p);
  return (
    <div className={`card ac-card${p?.done ? ' done' : ''}`}>
      <div className="ac-card-top">
        <span className="ac-ico">
          <Icon name={tour.icon} size={18} />
        </span>
        <div className="grow">
          <h3>{tx(tour.title)}</h3>
          <div className="muted small">
            {t('{n} steps · about {m} min', { n: tour.steps.length, m: tour.minutes })}
            {tour.admin ? ` · ${t('Agency')}` : ''}
          </div>
        </div>
      </div>
      <p className="muted small ac-sum">{tx(tour.summary)}</p>
      {p && !p.done && <Progress value={share(p)} label={t('Progress: {title}', { title: tx(tour.title) })} />}
      <div className="actions">
        {p?.done && <Badge tone="green">{t('✓ done')}</Badge>}
        <button className={`btn small${p?.done ? ' secondary' : ''}`} onClick={() => startTour(tour.id, at)}>
          <Icon name="play" size={14} /> {at ? t('Continue') : p?.done ? t('Again') : t('Starten')}
        </button>
        {p && !p.done && at > 0 && (
          <button className="btn small ghost" onClick={() => act(() => resetTour(tour.id)).then(() => startTour(tour.id, 0))}>
            {t('Start over')}
          </button>
        )}
      </div>
    </div>
  );
}

function SandboxCard() {
  const t = useT('academy');
  const session = useSession();
  const academy = useAcademy();
  const [busy, setBusy] = useState(false);
  const sb = academy?.sandbox;
  return (
    <div className="card ac-sandbox" data-tour="academy-sandbox">
      <h2>
        <Icon name="academy" size={18} /> {t('Practice company')}
      </h2>
      <p className="muted small">
        {t('A sub-account of its own with made-up customers, deals, appointments and invoices (…@example.com). E-mails and text messages are only saved there, never sent – ideal for trying everything out safely.')}
      </p>
      {sb ? (
        <div className="actions">
          {session.locationId === sb.id ? (
            <Badge tone="blue">{t('You are in it right now')}</Badge>
          ) : (
            <button className="btn small" onClick={() => session.switchLocation(sb.id, 'academy')}>
              {t('Switch to the practice company')}
            </button>
          )}
          <button
            className="btn small ghost"
            disabled={busy}
            onClick={async () => {
              if (!confirmAsk(t('Delete “{name}” with all its practice data?', { name: sb.name }))) return;
              setBusy(true);
              const back = session.locations.find((l) => l.id !== sb.id);
              if ((await act(() => deleteSandbox(), t('Practice company deleted'))) !== undefined) {
                await session.reload();
                if (session.locationId === sb.id && back) session.switchLocation(back.id, 'academy');
              }
              setBusy(false);
            }}
          >
            {t('Delete')}
          </button>
        </div>
      ) : (
        <button
          className="btn small"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await act(() => createSandbox(), t('Practice company created'));
            if (r) {
              await session.reload();
              session.switchLocation(r.id, 'academy');
            }
            setBusy(false);
          }}
        >
          {busy ? t('Creating …') : t('Create a practice company with demo data')}
        </button>
      )}
    </div>
  );
}

function Overview() {
  const t = useT('academy');
  const tx = useTourText();
  const session = useSession();
  const academy = useAcademy();
  const [q, setQ] = useState('');
  const access = accessOf(session);
  const admin = session.user.role === 'admin';
  const progress = academy?.tours ?? {};
  const locale = useLocale();
  const tours = useMemo(() => {
    const all = visibleTours(access, MODULE_TOURS);
    const hits = searchTours(all, q);
    if (locale !== 'en' || !q.trim()) return hits;
    // in English the English titles and summaries match too (the keywords are German)
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((x) => hits.includes(x) || words.every((w) => `${tx(x.title)} ${tx(x.summary)}`.toLowerCase().includes(w)));
  }, [q, session.user, locale]);
  const chapters = visibleTours(access, JOURNEY);
  const j = journeyStatus(progress, access);
  const earned = badges(progress, access);
  const started = visibleTours(access, MODULE_TOURS).filter((t) => progress[t.id] && !progress[t.id].done && resumeAt(progress[t.id]) > 0);
  const allVisible = visibleTours(access);
  const doneCount = allVisible.filter((t) => progress[t.id]?.done).length;
  if (!academy) return <Spinner />;
  const nextChapter = j.next;
  const chapterMinutes = chapters.reduce((s, c) => s + c.minutes, 0);

  return (
    <>
      <PageHead title={t('Academy')} sub={t('Guided tours right in the real interface – step by step, with breaks, resumable at any time.')}>
        <input className="ac-search" data-tour="academy-search" placeholder={t('Search tours, e.g. invoice, WhatsApp …')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn secondary" data-tour="academy-handbook" onClick={() => navigate('academy/handbuch')}>
          <Icon name="printer" size={15} /> {t('Handbook')}
        </button>
      </PageHead>

      {!q && (
        <div className="card ac-journey" data-tour="academy-journey">
          <div className="ac-journey-head">
            <span className="ac-trophy">
              <Icon name="trophy" size={26} />
            </span>
            <div className="grow">
              <div className="muted small">{t('Complete guide · {n} chapters · about {h} h', { n: chapters.length, h: Math.round(chapterMinutes / 60) })}</div>
              <h2>{t('Taking over the company')}</h2>
              <p className="muted" style={{ margin: 0 }}>
                {t('Everything you need to run the company with {brand} – from secure access and the daily routine to running the server. Do one chapter after the other; you can pause at any time.', { brand: session.branding.name })}
              </p>
            </div>
            <div className="ac-journey-cta">
              {nextChapter ? (
                <button className="btn" onClick={() => startTour(nextChapter.id, resumeAt(progress[nextChapter.id]))}>
                  <Icon name="play" size={15} /> {j.done || resumeAt(progress[nextChapter.id]) ? t('Continue') : t('Get started')}
                </button>
              ) : (
                <Badge tone="green">{t('🏆 All done')}</Badge>
              )}
            </div>
          </div>
          <div className="row" style={{ alignItems: 'center', gap: 10 }}>
            <div className="grow">
              <Progress value={j.share} label={t('Progress of the complete guide')} />
            </div>
            <span className="small muted">
              {t('{done}/{total} chapters', { done: j.done, total: j.total })}
            </span>
          </div>
          <ol className="ac-chapters">
            {chapters.map((c) => {
              const p = progress[c.id];
              const cur = nextChapter?.id === c.id;
              return (
                <li key={c.id} className={`${p?.done ? 'done' : ''}${cur ? ' cur' : ''}`}>
                  <button onClick={() => startTour(c.id, resumeAt(p))} title={tx(c.summary)}>
                    <span className="ac-num">{p?.done ? '✓' : c.chapter}</span>
                    <span className="grow">
                      {tx(c.title)}
                      <small>
                        {t('{n} steps · {m} min', { n: c.steps.length, m: c.minutes })}
                        {p && !p.done && resumeAt(p) ? ` · ${t('started')}` : ''}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {!q && started.length > 0 && (
        <div className="card ac-continue">
          <h3>{t('Continue')}</h3>
          <div className="actions">
            {started.map((x) => (
              <button key={x.id} className="btn small secondary" onClick={() => startTour(x.id, resumeAt(progress[x.id]))}>
                <Icon name={x.icon} size={14} /> {tx(x.title)} · {t('Step {n}', { n: resumeAt(progress[x.id]) + 1 })}
              </button>
            ))}
          </div>
        </div>
      )}

      {!q && (
        <div className="ac-row">
          <div className="card ac-badges" data-tour="academy-badges">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2>{t('Badges')}</h2>
              <span className="muted small">{t('{done} of {total} tours done', { done: doneCount, total: allVisible.length })}</span>
            </div>
            <Progress value={allVisible.length ? doneCount / allVisible.length : 0} label={t('All tours')} />
            <div className="ac-badge-list">
              {earned.map((b) => (
                <div key={b.id} className={`ac-badge${b.earned ? ' on' : ''}`} title={t(b.hint)}>
                  <Icon name={b.icon} size={20} />
                  <span>{t(b.label)}</span>
                </div>
              ))}
            </div>
          </div>
          {admin && <SandboxCard />}
        </div>
      )}

      {!q && <ProfilesCard />}

      {!q && admin && <Handover />}

      <div data-tour="academy-tours">
        {GROUPS.map((g) => {
          const list = tours.filter((x) => x.group === g.id);
          if (!list.length) return null;
          return (
            <section key={g.id} className="ac-group">
              <h2 className="ac-group-title">
                <Icon name={g.icon} size={18} /> {tx(g.label)}
                <span className="muted small">
                  {list.filter((x) => progress[x.id]?.done).length}/{list.length}
                </span>
              </h2>
              <div className="ac-grid">
                {list.map((x) => (
                  <TourCard key={x.id} tour={x} p={progress[x.id]} />
                ))}
              </div>
            </section>
          );
        })}
        {!tours.length && <Empty>{t('No tour found. Try another word – or ask the “?” at the top right.')}</Empty>}
      </div>
    </>
  );
}

export function Academy({ path = [] }: { path?: string[] }) {
  if (path[0] === 'handbuch') return <Handbook />;
  if (path[0] === 'docs' && path[1]) return <DocViewer name={path[1]} />;
  return <Overview />;
}
