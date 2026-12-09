import { useEffect, useState } from 'react';
import { api, money } from '../api';
import { Icon } from '../icons';
import { Badge, Empty, Field, Link, Modal, PageHead, Spinner, act, confirmAsk, navigate, toast, useLoad } from '../ui';
import { can, useSession } from '../session';
import {
  Avatar,
  PeoplePicker,
  ProjectDot,
  addDay,
  centsToEuros,
  eurosToCents,
  fmtHM,
  fmtHMS,
  fmtHours,
  fmtShort,
  fmtWd,
  mondayOf,
  parseDuration,
  refreshMeta,
  timeOf,
  todayIn,
  useTick,
  usePmMeta,
  zonedIso,
  type Meta,
  type Project,
  type Task,
} from './PmKit';
import { useT } from '../i18n';
import { SortableGrid } from '../sortable/Sortable';

/** Time tracking: timer and entries, weekly timesheet with approval, reports, billing and settings. */

interface Entry {
  id: string;
  user_id: string;
  user_name: string;
  task_id: string | null;
  task_title: string;
  project_id: string | null;
  project_name: string;
  project_color: string;
  started_at: string;
  ended_at: string | null;
  seconds: number;
  has_clock: boolean;
  note: string;
  billable: boolean;
  running: boolean;
  approval: string;
  day: string;
  invoice_number: string | null;
  auto_stopped: boolean;
}

export function PmTime({ tab = '' }: { tab?: string }) {
  const t = useT('pm');
  const meta = usePmMeta();
  const session = useSession();
  const payments = can(session, 'payments');
  const manager = !!meta?.me.manager;
  const cur = tab === 'week' || tab === 'reports' || (tab === 'billing' && payments) || (tab === 'settings' && manager) ? tab : '';
  const on = (k: string) => (cur === k ? 'on' : '');
  return (
    <>
      <PageHead title={t('Time tracking')} sub={t('Timer, timesheets, reports and billing – right on tasks and projects.')}>
        <Link to="pm" className="btn secondary">
          <Icon name="kanban" size={14} /> {t('Project planning')}
        </Link>
      </PageHead>
      <nav className="tabs pm-time-tabs" aria-label={t('Time tracking')}>
        <Link to="time" className={on('')} tour="pm-time-tab-timer">
          {t('Track')}
        </Link>
        <Link to="time/week" className={on('week')} tour="pm-time-tab-week">
          {t('Timesheet')}
        </Link>
        <Link to="time/reports" className={on('reports')} tour="pm-time-tab-reports">
          {t('Reports')}
        </Link>
        {payments && (
          <Link to="time/billing" className={on('billing')} tour="pm-time-tab-billing">
            {t('Charged')}
          </Link>
        )}
        {manager && (
          <Link to="time/settings" className={on('settings')} tour="pm-time-tab-settings">
            {t('Settings')}
          </Link>
        )}
      </nav>
      {!meta ? (
        <Spinner />
      ) : cur === '' ? (
        <TimerTab meta={meta} />
      ) : cur === 'week' ? (
        <WeekTab meta={meta} />
      ) : cur === 'reports' ? (
        <ReportsTab meta={meta} />
      ) : cur === 'billing' ? (
        <BillingTab meta={meta} />
      ) : (
        <SettingsTab meta={meta} payments={payments} />
      )}
    </>
  );
}

const bump = () => window.dispatchEvent(new Event('pm:timer'));

// --- timer and entries -------------------------------------------------------------------------------------------------

interface Running extends Entry {
  location_id: string;
  location_name: string;
  other_location: boolean;
}

function TargetPicker({ projects, project, task, onProject, onTask }: { projects: Project[]; project: string; task: string; onProject: (id: string) => void; onTask: (id: string) => void }) {
  const t = useT('pm');
  const tasks = useLoad(() => (project ? api.get<{ tasks: Task[] }>(`/api/pm/tasks?project_id=${project}&done=open&limit=300&sort=title`) : Promise.resolve({ tasks: [] as Task[] })), [project]);
  return (
    <>
      <select value={project} onChange={(e) => (onProject(e.target.value), onTask(''))} aria-label={t('Project')}>
        <option value="">{t('Choose a project…')}</option>
        {projects
          .filter((p) => p.status !== 'archived')
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
      </select>
      <select value={task} onChange={(e) => onTask(e.target.value)} aria-label={t('Task')} disabled={!project}>
        <option value="">{t('No task (project only)')}</option>
        {(tasks.data?.tasks ?? []).map((tk) => (
          <option key={tk.id} value={tk.id}>
            {tk.parent_id ? '↳ ' : ''}
            {tk.title}
          </option>
        ))}
      </select>
    </>
  );
}

function TimerTab({ meta }: { meta: Meta }) {
  const t = useT('pm');
  const tz = meta.timezone;
  const today = todayIn(tz);
  const timer = useLoad(() => api.get<{ running: Running | null; today_seconds: number }>('/api/pm/timer'), []);
  const projects = useLoad(() => api.get<Project[]>('/api/pm/projects?status=all'), []);
  const [from] = useState(addDay(today, -13));
  const [scope, setScope] = useState<'me' | 'all'>('me');
  const entries = useLoad(() => api.get<{ entries: Entry[] }>(`/api/pm/time?from=${from}&to=${today}&user_id=${scope}&limit=500`), [scope]);
  const [project, setProject] = useState('');
  const [task, setTask] = useState('');
  const [note, setNote] = useState('');
  const [manual, setManual] = useState(false);
  useTick(1000);
  useEffect(() => {
    const on = () => (timer.reload(), entries.reload());
    window.addEventListener('pm:timer', on);
    return () => window.removeEventListener('pm:timer', on);
  });
  const run = timer.data?.running;
  const reloadAll = () => (timer.reload(), entries.reload(), bump());
  const elapsed = run ? (Date.now() - Date.parse(run.started_at)) / 1000 : 0;
  const byDay = new Map<string, Entry[]>();
  for (const e of entries.data?.entries ?? []) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  const days = [...byDay.keys()].sort().reverse();
  return (
    <div className="pm-timertab">
      <section className="card pm-timer-card" data-tour="pm-timer-card">
        {run ? (
          <div className="pm-timer-run">
            <div>
              <div className="pm-timer-clock" aria-live="off">
                {fmtHMS(elapsed)}
              </div>
              <div>
                <strong>{run.task_title || run.project_name || t('Time tracking')}</strong> {run.project_name && run.task_title && <span className="muted">· {run.project_name}</span>}
                {run.other_location && <span className="badge yellow"> in {run.location_name}</span>}
              </div>
              <input className="pm-timer-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Note on the time (optional)')} aria-label={t('Note')} />
            </div>
            <button
              type="button"
              className="btn danger pm-timer-btn"
              data-tour="pm-timer-stop"
              onClick={async () => {
                const r = await act(() => api.post<{ discarded?: boolean }>('/api/pm/timer/stop', { note: note || undefined }));
                if (r?.discarded) toast(t('Less than a second – not saved'));
                if (r) (setNote(''), reloadAll());
              }}
            >
              <Icon name="end" size={16} /> {t('Stop')}
            </button>
          </div>
        ) : (
          <div className="pm-timer-start">
            <div className="pm-timer-pick" data-tour="pm-timer-pick">
              <TargetPicker projects={projects.data ?? []} project={project} task={task} onProject={setProject} onTask={setTask} />
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Note (optional)')} aria-label={t('Note')} />
            </div>
            <button
              type="button"
              className="btn pm-timer-btn"
              disabled={!project && !task}
              data-tour="pm-timer-start"
              onClick={async () => {
                const r = await act(() => api.post<{ stopped?: Entry }>('/api/pm/timer/start', { project_id: project || undefined, task_id: task || undefined, note: note || undefined }));
                if (r) (setNote(''), reloadAll());
              }}
            >
              <Icon name="play" size={16} /> {t('Start')}
            </button>
          </div>
        )}
        <p className="muted small">
          {t('Logged today:')} <strong>{fmtHM((timer.data?.today_seconds ?? 0) + (run && !run.other_location ? 0 : 0))} {t('h')}</strong> {t('· Only one timer runs per person – a new one stops the old one.')}
        </p>
      </section>

      <div className="pm-bar">
        <h2 className="pm-h2">{t('Last two weeks')}</h2>
        <span className="grow" />
        {meta.me.manager && (
          <div className="pm-seg" role="group" aria-label={t('Whose time')}>
            <button type="button" className={scope === 'me' ? 'on' : ''} aria-pressed={scope === 'me'} onClick={() => setScope('me')}>
              {t('Mine')}
            </button>
            <button type="button" className={scope === 'all' ? 'on' : ''} aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
              {t('All')}
            </button>
          </div>
        )}
        <button type="button" className="btn small" onClick={() => setManual(true)} data-tour="pm-manual-entry">
          {t('+ Add time')}
        </button>
      </div>
      {entries.loading && !entries.data ? (
        <Spinner />
      ) : !days.length ? (
        <Empty>{t('No time yet. Start the timer or add time.')}</Empty>
      ) : (
        days.map((d) => {
          const list = byDay.get(d)!;
          return (
            <section key={d} className="card pm-day">
              <h3>
                {d === today ? t('Today') : fmtWd(d)} <span className="muted small">{fmtHM(list.reduce((s, e) => s + e.seconds, 0))} {t('h')}</span>
              </h3>
              {list.map((e) => (
                <EntryRow key={e.id} e={e} tz={tz} showUser={scope === 'all'} onChange={reloadAll} />
              ))}
            </section>
          );
        })
      )}
      {manual && <ManualEntry meta={meta} projects={projects.data ?? []} onClose={() => setManual(false)} onSaved={() => (setManual(false), reloadAll())} />}
    </div>
  );
}

function EntryRow({ e, tz, showUser, onChange }: { e: Entry; tz: string; showUser?: boolean; onChange: () => void }) {
  const t = useT('pm');
  const [note, setNote] = useState(e.note);
  useEffect(() => setNote(e.note), [e.note]);
  const locked = !!e.invoice_number || e.running;
  return (
    <div className="pm-entry">
      <span className="pm-entry-when">{e.has_clock ? `${timeOf(e.started_at, tz)}–${e.ended_at ? timeOf(e.ended_at, tz) : '…'}` : t('Duration')}</span>
      <div className="grow pm-entry-what">
        <span className="pm-entry-title">
          <ProjectDot color={e.project_color} /> {e.task_title || e.project_name || t('No task')} {e.task_title && e.project_name && <span className="muted small">· {e.project_name}</span>}
        </span>
        <input
          className="pm-plain"
          value={note}
          disabled={locked}
          placeholder={t('Note…')}
          aria-label={t('Note')}
          onChange={(ev) => setNote(ev.target.value)}
          onBlur={async () => note !== e.note && (await act(() => api.patch(`/api/pm/time/${e.id}`, { note }))) && onChange()}
        />
      </div>
      {showUser && <span className="muted small">{e.user_name}</span>}
      {e.auto_stopped && (
        <span className="badge yellow" title={t('The timer ran too long and was stopped automatically – please check the time')}>
          {t('stopped automatically')}
        </span>
      )}
      {e.invoice_number ? <Badge tone="green">{e.invoice_number}</Badge> : e.approval !== 'open' ? <Badge tone="blue">{{ submitted: 'submitted', approved: 'approved', rejected: 'rejected' }[e.approval] ?? e.approval}</Badge> : null}
      <label className="check pm-entry-bill" title={t('Billable')}>
        <input
          type="checkbox"
          checked={e.billable}
          disabled={locked}
          onChange={async (ev) => (await act(() => api.patch(`/api/pm/time/${e.id}`, { billable: ev.target.checked }))) && onChange()}
          aria-label={t('Billable')}
        />
        <Icon name="price" size={13} />
      </label>
      <strong className="pm-entry-dur">{e.running ? t('running') : fmtHM(e.seconds)}</strong>
      {!locked && (
        <button
          type="button"
          className="icon-btn"
          aria-label={t('Delete entry')}
          onClick={async () => confirmAsk(t('Delete the time entry?')) && (await act(() => api.del(`/api/pm/time/${e.id}`))) && onChange()}
        >
          ✕
        </button>
      )}
    </div>
  );
}

function ManualEntry({ meta, projects, onClose, onSaved }: { meta: Meta; projects: Project[]; onClose: () => void; onSaved: () => void }) {
  const t = useT('pm');
  const tz = meta.timezone;
  const today = todayIn(tz);
  const [project, setProject] = useState('');
  const [task, setTask] = useState('');
  const [mode, setMode] = useState<'duration' | 'range'>('duration');
  const [day, setDay] = useState(today);
  const [dur, setDur] = useState('');
  const [from, setFrom] = useState('09:00');
  const [to, setTo] = useState('10:00');
  const [note, setNote] = useState('');
  const [bill, setBill] = useState(true);
  const [user, setUser] = useState(meta.me.id ?? '');
  const minutes = parseDuration(dur);
  const ok = (project || task) && (mode === 'duration' ? !!minutes : from < to);
  return (
    <Modal
      title={t('Add time')}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn secondary" onClick={onClose}>
            {t('Cancel')}
          </button>
          <button
            type="button"
            className="btn"
            disabled={!ok}
            onClick={async () => {
              const body: Record<string, unknown> = { project_id: project || undefined, task_id: task || undefined, note, billable: bill, user_id: meta.me.manager && user !== meta.me.id ? user : undefined };
              if (mode === 'duration') Object.assign(body, { date: day, minutes });
              else Object.assign(body, { start_at: zonedIso(day, from, tz), end_at: zonedIso(day, to, tz) });
              if (await act(() => api.post('/api/pm/time', body), t('Time logged'))) onSaved();
            }}
          >
            {t('Log')}
          </button>
        </>
      }
    >
      <div className="grid2">
        <TargetPicker projects={projects} project={project} task={task} onProject={setProject} onTask={setTask} />
      </div>
      <div className="pm-seg" role="group" aria-label={t('Input')} style={{ marginBottom: 12 }}>
        <button type="button" className={mode === 'duration' ? 'on' : ''} aria-pressed={mode === 'duration'} onClick={() => setMode('duration')}>
          {t('Duration')}
        </button>
        <button type="button" className={mode === 'range' ? 'on' : ''} aria-pressed={mode === 'range'} onClick={() => setMode('range')}>
          {t('From – to')}
        </button>
      </div>
      <div className="grid3">
        <Field label={t('Date')}>
          <input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} />
        </Field>
        {mode === 'duration' ? (
          <Field label={t('Duration')} hint={t('e.g. 1:30, 1.5h or 45m')}>
            <input value={dur} onChange={(e) => setDur(e.target.value)} />
          </Field>
        ) : (
          <>
            <Field label={t('From')}>
              <input type="time" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label={t('To')}>
              <input type="time" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </>
        )}
      </div>
      <Field label={t('Note')}>
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {meta.me.manager && (
        <Field label={t('Person')}>
          <PeoplePicker single team={meta.team} value={user ? [user] : []} onChange={(ids) => setUser(ids[0] ?? meta.me.id ?? '')} empty={t('Me')} />
        </Field>
      )}
      <label className="check">
        <input type="checkbox" checked={bill} onChange={(e) => setBill(e.target.checked)} /> {t('billable')}
      </label>
      {mode === 'range' && <p className="muted small">{t('Times with a clock time must not overlap for one person (adjustable).')}</p>}
    </Modal>
  );
}

// --- weekly timesheet ---------------------------------------------------------------------------------------------------

interface Sheet {
  week: string;
  days: string[];
  user_id: string;
  rows: { key: string; task_id: string | null; project_id: string | null; title: string; project_name: string; days: Record<string, number>; total: number }[];
  totals: Record<string, number>;
  total: number;
  billable_total: number;
  entries: Entry[];
  status: 'open' | 'submitted' | 'approved' | 'rejected';
  note: string;
  locked: boolean;
  approval_required: boolean;
}

// German labels (message ids of the pm catalog), shown through t()
const STATUS_BADGE: Record<string, [string, 'gray' | 'blue' | 'green' | 'red']> = { open: ['Open', 'gray'], submitted: ['Submitted', 'blue'], approved: ['Approved', 'green'], rejected: ['Rejected', 'red'] };

function WeekTab({ meta }: { meta: Meta }) {
  const t = useT('pm');
  const tz = meta.timezone;
  const today = todayIn(tz);
  const [week, setWeek] = useState(mondayOf(today));
  const [user, setUser] = useState(meta.me.id ?? meta.team[0]?.id ?? '');
  const sheet = useLoad(() => api.get<Sheet>(`/api/pm/timesheet?week=${week}&user_id=${user}`), [week, user]);
  const pending = useLoad(() => api.get<{ user_id: string; user_name: string; week: string }[]>('/api/pm/timesheet/pending'), []);
  const [add, setAdd] = useState<{ row: Sheet['rows'][number]; day: string } | null>(null);
  const [note, setNote] = useState('');
  const s = sheet.data;
  const reload = () => (sheet.reload(), pending.reload(), bump());
  const own = user === meta.me.id;
  return (
    <div className="pm-weektab" data-tour="pm-timesheet">
      {meta.me.manager && (pending.data?.length ?? 0) > 0 && (
        <section className="card pm-pending" data-tour="pm-pending">
          <h2>{t('For approval')}</h2>
          {pending.data!.map((p) => (
            <div key={`${p.user_id}${p.week}`} className="pm-set-row">
              <span className="grow">
                <strong>{p.user_name}</strong> {t('· week of')} {fmtShort(p.week)}
              </span>
              <button type="button" className="btn small secondary" onClick={() => (setUser(p.user_id), setWeek(p.week))}>
                {t('View')}
              </button>
            </div>
          ))}
        </section>
      )}
      <div className="pm-cal-bar">
        <div className="actions">
          <button type="button" className="btn small secondary" aria-label={t('Previous week')} onClick={() => setWeek(addDay(week, -7))}>
            ‹
          </button>
          <button type="button" className="btn small secondary" onClick={() => setWeek(mondayOf(today))}>
            {t('This week')}
          </button>
          <button type="button" className="btn small secondary" aria-label={t('Next week')} onClick={() => setWeek(addDay(week, 7))}>
            ›
          </button>
        </div>
        <h3 className="pm-cal-title">
          {fmtShort(week)} – {fmtShort(addDay(week, 6))}
        </h3>
        <span className="grow" />
        {meta.me.manager && (
          <select value={user} onChange={(e) => setUser(e.target.value)} aria-label={t('Person')}>
            {meta.team.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.id === meta.me.id ? t(' (me)') : ''}
              </option>
            ))}
          </select>
        )}
      </div>
      {sheet.loading && !s ? (
        <Spinner />
      ) : sheet.error && !s ? (
        <p className="pm-error">{sheet.error}</p>
      ) : s ? (
        <>
          <div className="pm-sheet-scroll">
            <table className="pm-sheet">
              <thead>
                <tr>
                  <th className="pm-sheet-task">{t('Task / project')}</th>
                  {s.days.map((d) => (
                    <th key={d} className={d === today ? 'today' : ''}>
                      {fmtWd(d)}
                    </th>
                  ))}
                  <th>{t('Total')}</th>
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r) => (
                  <tr key={r.key}>
                    <th scope="row" className="pm-sheet-task">
                      {r.title} {r.project_name && r.project_name !== r.title && <span className="muted small">· {r.project_name}</span>}
                    </th>
                    {s.days.map((d) => (
                      <td key={d} className={d === today ? 'today' : ''}>
                        <button type="button" className="pm-cellbtn" disabled={s.locked || !own} aria-label={t('{title}, {day}: log time', { title: r.title, day: fmtWd(d) })} onClick={() => setAdd({ row: r, day: d })}>
                          {r.days[d] ? fmtHM(r.days[d]) : <span className="muted">·</span>}
                        </button>
                      </td>
                    ))}
                    <td>
                      <strong>{fmtHM(r.total)}</strong>
                    </td>
                  </tr>
                ))}
                {!s.rows.length && (
                  <tr>
                    <td colSpan={9} className="muted" style={{ padding: 18, textAlign: 'center' }}>
                      {t('No time logged this week yet.')}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <th className="pm-sheet-task">{t('Total')}</th>
                  {s.days.map((d) => (
                    <td key={d}>{s.totals[d] ? fmtHM(s.totals[d]) : ''}</td>
                  ))}
                  <td>
                    <strong>{fmtHM(s.total)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="pm-sheet-foot">
            <span>
              {fmtHours(s.total)} {t('in total, of which')} {fmtHours(s.billable_total)} {t('billable')}
            </span>
            <Badge tone={STATUS_BADGE[s.status][1]}>{t(STATUS_BADGE[s.status][0])}</Badge>
            {s.note && <span className="muted small">„{s.note}“</span>}
            <span className="grow" />
            {own && s.approval_required && (s.status === 'open' || s.status === 'rejected') && (
              <button
                type="button"
                className="btn"
                disabled={!s.rows.length}
                data-tour="pm-submit-week"
                onClick={async () => {
                  if (await act(() => api.post('/api/pm/timesheet/submit', { week }), t('Week submitted'))) reload();
                }}
              >
                {t('Submit week')}
              </button>
            )}
            {meta.me.manager && s.status === 'submitted' && (
              <>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Note (optional)')} aria-label={t('Note')} className="pm-note-input" />
                <button
                  type="button"
                  className="btn"
                  onClick={async () => {
                    if (await act(() => api.post('/api/pm/timesheet/decide', { user_id: user, week, decision: 'approve', note }), t('Approved'))) (setNote(''), reload());
                  }}
                >
                  {t('Approve')}
                </button>
                <button
                  type="button"
                  className="btn danger"
                  onClick={async () => {
                    if (await act(() => api.post('/api/pm/timesheet/decide', { user_id: user, week, decision: 'reject', note }), t('Rejected'))) (setNote(''), reload());
                  }}
                >
                  {t('Reject')}
                </button>
              </>
            )}
            {meta.me.manager && (s.status === 'approved' || s.status === 'rejected') && (
              <button
                type="button"
                className="btn secondary"
                onClick={async () => {
                  if (await act(() => api.post('/api/pm/timesheet/decide', { user_id: user, week, decision: 'reopen', note: '' }), t('Reopened'))) reload();
                }}
              >
                {t('Reopen')}
              </button>
            )}
          </div>
          {s.locked && <p className="muted small">{t('This week is')} {s.status === 'approved' ? t('approved') : t('submitted')} {t('and locked')}{meta.me.manager ? t(' – managers can reopen it') : ''}.</p>}
          {s.entries.length > 0 && (
            <section className="card">
              <h3>{t('Entries of the week')}</h3>
              {s.entries.map((e) => (
                <EntryRow key={e.id} e={e} tz={tz} onChange={reload} />
              ))}
            </section>
          )}
        </>
      ) : null}
      {add && (
        <Modal title={t('Log time')} onClose={() => setAdd(null)}>
          <AddCell row={add.row} day={add.day} onDone={() => (setAdd(null), reload())} />
        </Modal>
      )}
    </div>
  );
}

function AddCell({ row, day, onDone }: { row: { title: string; task_id: string | null; project_id: string | null }; day: string; onDone: () => void }) {
  const t = useT('pm');
  const [dur, setDur] = useState('');
  const [note, setNote] = useState('');
  const minutes = parseDuration(dur);
  return (
    <>
      <p>
        <strong>{row.title}</strong> · {fmtWd(day)}
      </p>
      <Field label={t('Duration')} hint={t('e.g. 1:30, 1.5h or 45m')}>
        <input value={dur} onChange={(e) => setDur(e.target.value)} autoFocus />
      </Field>
      <Field label={t('Note')}>
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <button
        type="button"
        className="btn"
        disabled={!minutes}
        onClick={async () => {
          if (await act(() => api.post('/api/pm/time', { task_id: row.task_id ?? undefined, project_id: row.task_id ? undefined : (row.project_id ?? undefined), date: day, minutes, note }), t('Time logged'))) onDone();
        }}
      >
        {t('Log')}
      </button>
    </>
  );
}

// --- reports --------------------------------------------------------------------------------------------------------------------

interface Report {
  group: string;
  rows: { key: string; label: string; seconds: number; billable_seconds: number; entries: number; color?: string }[];
  total_seconds: number;
  billable_seconds: number;
  entries: number;
}

// German labels (message ids of the pm catalog), shown through t()
const GROUPS: [string, string][] = [
  ['project', 'Project'],
  ['user', 'Person'],
  ['client', 'Customer'],
  ['task', 'Task'],
  ['day', 'Day'],
  ['week', 'Week'],
];

function ReportsTab({ meta }: { meta: Meta }) {
  const t = useT('pm');
  const today = todayIn(meta.timezone);
  const [f, setF] = useState({ from: `${today.slice(0, 8)}01`, to: today, group: 'project', project: '', user: '', billable: '' });
  const projects = useLoad(() => api.get<Project[]>('/api/pm/projects?status=all'), []);
  const qs = `from=${f.from}&to=${f.to}${f.project ? `&project_id=${f.project}` : ''}${f.user ? `&user_id=${f.user}` : ''}${f.billable ? `&billable=${f.billable}` : ''}`;
  const r = useLoad(() => api.get<Report>(`/api/pm/time/report?group=${f.group}&${qs}`), [qs, f.group]);
  const max = Math.max(1, ...(r.data?.rows.map((x) => x.seconds) ?? [1]));
  const loc = localStorage.getItem('pghl.location') ?? '';
  return (
    <div className="pm-reports" data-tour="pm-reports">
      <section className="card pm-report-filters">
        <Field label={t('From')}>
          <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
        </Field>
        <Field label={t('To')}>
          <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        </Field>
        <Field label={t('Group by')}>
          <select value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })}>
            {GROUPS.map(([k, l]) => (
              <option key={k} value={k}>
                {t(l)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('Project')}>
          <select value={f.project} onChange={(e) => setF({ ...f, project: e.target.value })}>
            <option value="">{t('All')}</option>
            {(projects.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        {meta.me.manager && (
          <Field label={t('Person')}>
            <select value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })}>
              <option value="">{t('All')}</option>
              {meta.team.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label={t('Billable')}>
          <select value={f.billable} onChange={(e) => setF({ ...f, billable: e.target.value })}>
            <option value="">{t('All')}</option>
            <option value="1">{t('Yes')}</option>
            <option value="0">{t('No')}</option>
          </select>
        </Field>
      </section>
      {r.loading && !r.data ? (
        <Spinner />
      ) : r.error ? (
        <p className="pm-error">{r.error}</p>
      ) : r.data ? (
        <>
          <SortableGrid id="pm-time.stats" className="stats">
            <div className="stat card">
              <div className="muted">{t('Total')}</div>
              <div className="stat-value">{fmtHours(r.data.total_seconds)}</div>
              <div className="muted small">{r.data.entries} {t('Entries')}</div>
            </div>
            <div className="stat card">
              <div className="muted">{t('Billable')}</div>
              <div className="stat-value">{fmtHours(r.data.billable_seconds)}</div>
              <div className="muted small">{r.data.total_seconds ? Math.round((r.data.billable_seconds / r.data.total_seconds) * 100) : 0} %</div>
            </div>
          </SortableGrid>
          <section className="card">
            <div className="pm-bar">
              <h2 className="pm-h2">{t('Hours by')} {t(GROUPS.find(([k]) => k === f.group)?.[1] ?? '')}</h2>
              <span className="grow" />
              <a className="btn small secondary" href={`/api/pm/time/export.csv?${qs}&locationId=${encodeURIComponent(loc)}`} data-tour="pm-report-csv">
                <Icon name="csv" size={13} /> {t('Export CSV')}
              </a>
            </div>
            {r.data.rows.map((x) => (
              <div key={x.key} className="pm-rep-row">
                <span className="pm-rep-label" title={x.label}>
                  {x.color && <ProjectDot color={x.color} />} {x.label}
                </span>
                <div className="pm-rep-bar" aria-hidden="true">
                  <i style={{ width: `${(x.seconds / max) * 100}%` }}>
                    <b style={{ width: x.seconds ? `${(x.billable_seconds / x.seconds) * 100}%` : 0 }} />
                  </i>
                </div>
                <span className="pm-rep-val">{fmtHM(x.seconds)}</span>
                <span className="muted small pm-rep-bill">{fmtHM(x.billable_seconds)} {t('billable')}</span>
              </div>
            ))}
            {!r.data.rows.length && <p className="muted">{t('No time in this period.')}</p>}
            <p className="muted small">{t('The darker part of the bar is billable.')}</p>
          </section>
        </>
      ) : null}
    </div>
  );
}

// --- billing ------------------------------------------------------------------------------------------------------------------

interface Unbilled {
  projects: { project_id: string; name: string; entries: number; seconds: number; billed_seconds: number; amount_cents: number; contact_id: string | null; no_rate: boolean }[];
  entries: number;
  seconds: number;
  amount_cents: number;
  approval_required: boolean;
}

function BillingTab({ meta }: { meta: Meta }) {
  const t = useT('pm');
  const [inclUnapproved, setIncl] = useState(false);
  const u = useLoad(() => api.get<Unbilled>(`/api/pm/billing/unbilled${inclUnapproved ? '?include_unapproved=1' : ''}`), [inclUnapproved]);
  const [bill, setBill] = useState<Unbilled['projects'][number] | null>(null);
  return (
    <div className="pm-billing" data-tour="pm-billing">
      <p className="muted">{t('Billable, finished time that is not on any invoice yet – per project. “Invoice” creates a draft invoice that you check and send under Invoices.')}</p>
      {u.data?.approval_required && (
        <label className="check">
          <input type="checkbox" checked={inclUnapproved} onChange={(e) => setIncl(e.target.checked)} /> {t('Also time that is not approved yet')}
        </label>
      )}
      {u.loading && !u.data ? (
        <Spinner />
      ) : u.error ? (
        <p className="pm-error">{u.error}</p>
      ) : !u.data?.projects.length ? (
        <Empty>{t('Nothing to bill – all billable time has already been invoiced')}{u.data?.approval_required && !inclUnapproved ? t(' (or is not approved yet)') : ''}.</Empty>
      ) : (
        <>
          <SortableGrid id="pm-time.stats-2" className="stats">
            <div className="stat card">
              <div className="muted">{t('Open')}</div>
              <div className="stat-value">{money(u.data.amount_cents)}</div>
              <div className="muted small">{fmtHours(u.data.seconds)} in {u.data.entries} {t('entries')}</div>
            </div>
          </SortableGrid>
          {u.data.projects.map((p) => (
            <section key={p.project_id} className="card pm-bill-row">
              <div className="grow">
                <strong>{p.name}</strong>
                <div className="muted small">
                  {t.plural(p.entries, { other: '{n} entries ·' })} {fmtHours(p.seconds)}
                  {p.billed_seconds !== p.seconds ? t(' (billed {hours})', { hours: fmtHours(p.billed_seconds) }) : ''}
                </div>
                {p.no_rate && <div className="pm-bad small">{t('Part of it has no hourly rate (set one for the project, the person or the default).')}</div>}
              </div>
              <strong>{money(p.amount_cents)}</strong>
              {p.project_id !== '-' && (
                <button type="button" className="btn" onClick={() => setBill(p)} data-tour="pm-bill-btn">
                  {t('Invoice')}
                </button>
              )}
            </section>
          ))}
        </>
      )}
      {bill && <BillModal project={bill} meta={meta} unapproved={inclUnapproved} onClose={() => setBill(null)} onDone={() => (setBill(null), u.reload())} />}
    </div>
  );
}

function BillModal({ project, meta, unapproved, onClose, onDone }: { project: Unbilled['projects'][number]; meta: Meta; unapproved: boolean; onClose: () => void; onDone: () => void }) {
  const t = useT('pm');
  const [f, setF] = useState({ title: '', group_by: 'task', from: '', to: '', notes: '', incl: unapproved });
  const [busy, setBusy] = useState(false);
  const preview = useLoad(() => api.get<{ entries: { id: string }[] }>(`/api/pm/billing/entries?project_id=${project.project_id}${f.from ? `&from=${f.from}` : ''}${f.to ? `&to=${f.to}` : ''}${f.incl ? '&include_unapproved=1' : ''}`), [f.from, f.to, f.incl]);
  return (
    <Modal
      title={t('Bill {name}', { name: project.name })}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn secondary" onClick={onClose}>
            {t('Cancel')}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || !preview.data?.entries.length}
            data-tour="pm-bill-confirm"
            onClick={async () => {
              setBusy(true);
              const r = await act(() => api.post<{ invoice: { id: string; number: string }; hours: number; amount_cents: number }>('/api/pm/billing/invoice', { project_id: project.project_id, title: f.title || undefined, group_by: f.group_by, from: f.from || undefined, to: f.to || undefined, notes: f.notes || undefined, include_unapproved: f.incl }));
              setBusy(false);
              if (r) {
                toast(t('Draft invoice {number} created ({amount})', { number: r.invoice.number, amount: money(r.amount_cents) }));
                onDone();
                navigate(`invoices/${r.invoice.id}`);
              }
            }}
          >
            {t('Create draft invoice')}
          </button>
        </>
      }
    >
      <Field label={t('Invoice title')} hint={t('Leave empty for “Project name (period)”')}>
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={project.name} />
      </Field>
      <div className="grid3">
        <Field label={t('From')}>
          <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
        </Field>
        <Field label={t('To')}>
          <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        </Field>
        <Field label={t('One line per')}>
          <select value={f.group_by} onChange={(e) => setF({ ...f, group_by: e.target.value })}>
            <option value="task">{t('Task')}</option>
            <option value="user">{t('Person')}</option>
            <option value="project">{t('Project')}</option>
            <option value="entry">{t('Single entry')}</option>
          </select>
        </Field>
      </div>
      <Field label={t('Note on the invoice')}>
        <input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </Field>
      {meta.settings.approval_required && (
        <label className="check">
          <input type="checkbox" checked={f.incl} onChange={(e) => setF({ ...f, incl: e.target.checked })} /> {t('Also time that is not approved')}
        </label>
      )}
      <p className="muted small">
        {preview.data ? t.plural(preview.data.entries.length, { other: '{n} entries are billed.' }) : t('Loading…')}
        {meta.settings.round_up_minutes ? t(' Each entry is rounded up to {n} minutes.', { n: meta.settings.round_up_minutes }) : ''} {t('The invoice stays a draft until you send it. If it is cancelled, the time is free again.')}
      </p>
    </Modal>
  );
}

// --- settings --------------------------------------------------------------------------------------------------------------------

function SettingsTab({ meta, payments }: { meta: Meta; payments: boolean }) {
  const t = useT('pm');
  const [s, setS] = useState({ capacity_hours: String(meta.settings.capacity_hours), approval_required: meta.settings.approval_required, allow_overlap: meta.settings.allow_overlap, round_up_minutes: String(meta.settings.round_up_minutes), default_rate: centsToEuros(meta.settings.default_rate_cents), max_timer_hours: String(meta.settings.max_timer_hours), tax_rate: meta.settings.tax_rate === null ? '' : String(meta.settings.tax_rate) });
  const rates = useLoad(() => (payments ? api.get<{ rates: { id: string; user_id: string | null; project_id: string | null; rate_cents: number; project_name: string }[] }>('/api/pm/billing/rates') : Promise.resolve({ rates: [] })), []);
  return (
    <div className="pm-time-settings" data-tour="pm-time-settings">
      <section className="card">
        <h2>{t('Time tracking')}</h2>
        <div className="grid2">
          <Field label={t('Capacity per week (h)')} hint={t('Basis of the workload view')}>
            <input type="number" min={1} max={80} value={s.capacity_hours} onChange={(e) => setS({ ...s, capacity_hours: e.target.value })} />
          </Field>
          <Field label={t('Stop timers automatically after (h)')} hint={t('Forgotten timers do not run overnight')}>
            <input type="number" min={1} max={24} value={s.max_timer_hours} onChange={(e) => setS({ ...s, max_timer_hours: e.target.value })} />
          </Field>
        </div>
        <label className="check">
          <input type="checkbox" checked={s.approval_required} onChange={(e) => setS({ ...s, approval_required: e.target.checked })} /> {t('Timesheets must be approved before time is billed')}
        </label>
        <label className="check">
          <input type="checkbox" checked={s.allow_overlap} onChange={(e) => setS({ ...s, allow_overlap: e.target.checked })} /> {t('Allow overlapping time for one person')}
        </label>
        {payments && (
          <>
            <h3 className="pm-h3">{t('Charged')}</h3>
            <div className="grid3">
              <Field label={t('Default hourly rate (€)')} hint={t('When neither the project nor the person has a rate')}>
                <input value={s.default_rate} inputMode="decimal" onChange={(e) => setS({ ...s, default_rate: e.target.value })} />
              </Field>
              <Field label={t('Round up to')} hint={t('Each entry is rounded up when billing')}>
                <select value={s.round_up_minutes} onChange={(e) => setS({ ...s, round_up_minutes: e.target.value })}>
                  {[0, 5, 6, 10, 15, 30, 60].map((m) => (
                    <option key={m} value={m}>
                      {m ? t.plural(m, { other: '{n} minutes' }) : t('Exact')}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('Tax rate on invoices (%)')} hint={t('Empty = the invoice default')}>
                <input type="number" min={0} max={100} value={s.tax_rate} onChange={(e) => setS({ ...s, tax_rate: e.target.value })} />
              </Field>
            </div>
          </>
        )}
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const rate = s.default_rate.trim() ? eurosToCents(s.default_rate) : 0;
            if (rate === null) return toast(t('Please enter the hourly rate as a number'));
            const body: Record<string, unknown> = { capacity_hours: Number(s.capacity_hours), approval_required: s.approval_required, allow_overlap: s.allow_overlap, max_timer_hours: Number(s.max_timer_hours) };
            if (payments) Object.assign(body, { default_rate_cents: rate, round_up_minutes: Number(s.round_up_minutes), tax_rate: s.tax_rate === '' ? null : Number(s.tax_rate) });
            if (await act(() => api.put('/api/pm/settings', body), t('Saved'))) refreshMeta();
          }}
        >
          {t('Save')}
        </button>
      </section>
      {payments && (
        <section className="card">
          <h2>{t('Hourly rates per person')}</h2>
          <p className="muted small">{t('Applies in all projects where the person has no rate of their own. You set rates per project in the project settings.')}</p>
          {meta.team.map((p) => {
            const r = rates.data?.rates.find((x) => !x.project_id && x.user_id === p.id);
            return (
              <div key={p.id} className="pm-set-row">
                <Avatar person={p} size={22} />
                <span className="grow">{p.name}</span>
                <PersonRate value={r?.rate_cents} onSave={async (cents) => (await act(() => api.put('/api/pm/billing/rates', { user_id: p.id, rate_cents: cents }), t('Saved'))) && rates.reload()} />
                <span className="muted small">{t('€ / h')}</span>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

function PersonRate({ value, onSave }: { value: number | undefined; onSave: (cents: number | null) => void }) {
  const t = useT('pm');
  const [v, setV] = useState(centsToEuros(value));
  useEffect(() => setV(centsToEuros(value)), [value]);
  return (
    <input
      className="pm-rate"
      value={v}
      placeholder={t('Default')}
      inputMode="decimal"
      aria-label={t('Hourly rate in euros')}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        if (v === centsToEuros(value)) return;
        const cents = v.trim() ? eurosToCents(v) : null;
        if (v.trim() && cents === null) return toast(t('Please enter the hourly rate as a number'));
        onSave(cents);
      }}
    />
  );
}
