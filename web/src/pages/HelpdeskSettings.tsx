import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api } from '../api';
import { Badge, Check, CodeBox, Empty, Field, Input, Modal, Select, Spinner, Tabs, Textarea, act, confirmAsk, toast, useLoad } from '../ui';
import { useTicketMeta } from './Tickets';
import { getLocale, useT } from '../i18n';
import { SOURCE_LOCALE } from '../i18n/registry';
import { MoreFields } from '../areas/fields';

/** Einstellungen → Service: SLAs, business hours, pipelines, teams & assignment, email → ticket, replies, CSAT, portal & help center, health score. */

// German labels (message ids of the helpdesk catalog), shown through t()
const DAYS: [string, string][] = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']];
const PRIOS: [string, string][] = [['dringend', 'Urgent'], ['hoch', 'High'], ['normal', 'Normal'], ['niedrig', 'Low']];
const KINDS: [string, string][] = [['new', 'New'], ['open', 'Open / in progress'], ['waiting', 'Waiting'], ['resolved', 'Resolved'], ['closed', 'Closed']];
const SIGNALS: [string, string][] = [
  ['open_tickets', 'Open tickets'],
  ['overdue_tickets', 'Overdue tickets (SLA)'],
  ['csat', 'Last satisfaction (CSAT)'],
  ['nps', 'Last NPS'],
  ['activity', 'Days since last activity'],
  ['overdue_invoices', 'Overdue invoices'],
  ['deals', 'Deal status'],
  ['engagement', 'Email opens/clicks'],
];

/** Minutes ↔ "h" input in hours with decimals. */
const hours = (min: number) => {
  const h = String(Math.round((min / 60) * 100) / 100);
  return getLocale() === SOURCE_LOCALE ? h.replace('.', ',') : h;
};
const toMin = (h: string) => Math.round(Number(String(h).replace(',', '.')) * 60) || 0;
/** Hours with a decimal comma; commits on blur so "1," can be typed. */
function HoursInput({ min, onChange, label }: { min: number; onChange: (min: number) => void; label: string }) {
  const [v, setV] = useState(hours(min));
  useEffect(() => setV(hours(min)), [min]);
  return <Input value={v} onChange={setV} onBlur={() => onChange(toMin(v))} inputMode="decimal" aria-label={label} />;
}

function Pipelines() {
  const t = useT('helpdesk');
  const pipes = useLoad(() => api.get<any[]>('/api/helpdesk/pipelines'), []);
  const [edit, setEdit] = useState<any>(null);
  const save = async () => {
    const r = await act(() => (edit.id ? api.patch(`/api/helpdesk/pipelines/${edit.id}`, edit) : api.post('/api/helpdesk/pipelines', edit)), t('Pipeline saved'));
    if (r) (setEdit(null), pipes.reload());
  };
  const move = (i: number, dir: number) => {
    const s = [...edit.stages];
    [s[i], s[i + dir]] = [s[i + dir], s[i]];
    setEdit({ ...edit, stages: s });
  };
  return (
    <div className="card" style={{ maxWidth: 820 }} data-tour="hd-pipelines">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>{t('Ticket pipelines')}</h2>
        <button className="btn small secondary" onClick={() => setEdit({ name: t('New pipeline'), stages: [{ name: t('New'), kind: 'new' }, { name: t('In progress'), kind: 'open' }, { name: t('Waiting for customer'), kind: 'waiting', pause_sla: true }, { name: t('Resolved'), kind: 'resolved' }, { name: t('Closed'), kind: 'closed' }] })}>
          {t('+ Pipeline')}
        </button>
      </div>
      <p className="muted">{t('Each stage has a meaning: open stages run in the SLA, “Waiting” pauses the resolution time (if ticked), “Resolved” sends the satisfaction survey.')}</p>
      {(pipes.data ?? []).map((p) => (
        <div key={p.id} className="row pipe-row" style={{ alignItems: 'center' }}>
          <strong className="grow">{p.name}</strong>
          <span className="muted small grow">{p.stages.map((s: any) => s.name).join(' → ')}</span>
          <button className="btn small secondary" onClick={() => setEdit(structuredClone(p))}>
            {t('Edit')}
          </button>
        </div>
      ))}
      {edit && (
        <Modal
          title={edit.id ? t('Edit pipeline') : t('New pipeline')}
          wide
          onClose={() => setEdit(null)}
          footer={
            <>
              {edit.id && (
                <button className="btn danger" onClick={async () => confirmAsk(t('Delete the pipeline? (only possible without tickets)')) && (await act(() => api.del(`/api/helpdesk/pipelines/${edit.id}`))) && (setEdit(null), pipes.reload())}>
                  {t('Delete')}
                </button>
              )}
              <button className="btn" onClick={save}>
                {t('Save')}
              </button>
            </>
          }
        >
          <Field label="Name">
            <Input value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
          </Field>
          <Field label={t('Tiers')}>
            {edit.stages.map((s: any, i: number) => (
              <div key={s.id ?? i} className="row stage-row" style={{ alignItems: 'center', marginBottom: 6 }}>
                <div className="grow">
                  <Input value={s.name} onChange={(v) => setEdit({ ...edit, stages: edit.stages.map((x: any, j: number) => (j === i ? { ...x, name: v } : x)) })} />
                </div>
                <div style={{ width: 170 }}>
                  <Select value={s.kind} onChange={(v) => setEdit({ ...edit, stages: edit.stages.map((x: any, j: number) => (j === i ? { ...x, kind: v } : x)) })} options={KINDS.map(([k, l]) => [k, t(l)] as [string, string])} />
                </div>
                <Check checked={!!s.pause_sla} onChange={(v) => setEdit({ ...edit, stages: edit.stages.map((x: any, j: number) => (j === i ? { ...x, pause_sla: v } : x)) })} label={t('Pause SLA')} />
                <button className="icon-btn" disabled={!i} onClick={() => move(i, -1)} aria-label={t('Move up')}>
                  ↑
                </button>
                <button className="icon-btn" disabled={i === edit.stages.length - 1} onClick={() => move(i, 1)} aria-label={t('Move down')}>
                  ↓
                </button>
                <button className="icon-btn" disabled={edit.stages.length < 2} onClick={() => setEdit({ ...edit, stages: edit.stages.filter((_: any, j: number) => j !== i) })} aria-label={t('Remove stage')}>
                  ✕
                </button>
              </div>
            ))}
            <button className="btn small secondary" onClick={() => setEdit({ ...edit, stages: [...edit.stages, { name: t('New stage'), kind: 'open' }] })}>
              {t('+ Stage')}
            </button>
          </Field>
        </Modal>
      )}
    </div>
  );
}

function Teams() {
  const t = useT('helpdesk');
  const meta = useTicketMeta();
  const teams = useLoad(() => api.get<any[]>('/api/helpdesk/teams'), []);
  const [edit, setEdit] = useState<any>(null);
  const agents = meta.data?.agents ?? [];
  const save = async () => {
    const r = await act(() => (edit.id ? api.patch(`/api/helpdesk/teams/${edit.id}`, edit) : api.post('/api/helpdesk/teams', edit)), t('Team saved'));
    if (r) (setEdit(null), teams.reload(), meta.reload());
  };
  return (
    <div className="card" data-tour="hd-teams">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>{t('Teams / queues')}</h2>
        <button className="btn small secondary" onClick={() => setEdit({ name: '', members: [], round_robin: true })}>
          {t('+ Team')}
        </button>
      </div>
      {(teams.data ?? []).length ? (
        (teams.data ?? []).map((tk) => (
          <div key={tk.id} className="row pipe-row" style={{ alignItems: 'center' }}>
            <strong className="grow">{tk.name}</strong>
            <span className="muted small grow">{tk.members.map((m: string) => agents.find((a: any) => a.id === m)?.name ?? '?').join(', ') || t('no members')}</span>
            {tk.round_robin ? <Badge tone="blue">{t('Round robin')}</Badge> : <Badge>{t('manual')}</Badge>}
            <button className="btn small secondary" onClick={() => setEdit({ ...tk, round_robin: !!tk.round_robin })}>
              {t('Edit')}
            </button>
          </div>
        ))
      ) : (
        <p className="muted">{t('No teams yet. Teams distribute tickets in turn (round robin) and serve as queues.')}</p>
      )}
      {edit && (
        <Modal
          title={edit.id ? t('Edit team') : t('New team')}
          onClose={() => setEdit(null)}
          footer={
            <>
              {edit.id && (
                <button className="btn danger" onClick={async () => confirmAsk(t('Delete team “{name}”?', { name: edit.name })) && (await act(() => api.del(`/api/helpdesk/teams/${edit.id}`))) && (setEdit(null), teams.reload())}>
                  {t('Delete')}
                </button>
              )}
              <button className="btn" onClick={save}>
                {t('Save')}
              </button>
            </>
          }
        >
          <Field label="Name">
            <Input value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} placeholder={t('e.g. 1st level support')} />
          </Field>
          <Field label={t('Members')}>
            {agents.map((a: any) => (
              <Check key={a.id} checked={edit.members.includes(a.id)} onChange={(v) => setEdit({ ...edit, members: v ? [...edit.members, a.id] : edit.members.filter((x: string) => x !== a.id) })} label={`${a.name} (${a.email})`} />
            ))}
          </Field>
          <Check checked={edit.round_robin} onChange={(v) => setEdit({ ...edit, round_robin: v })} label={t('Assign new tickets in turn (round robin)')} />
        </Modal>
      )}
    </div>
  );
}

function Canned() {
  const t = useT('helpdesk');
  const list = useLoad(() => api.get<any[]>('/api/helpdesk/canned'), []);
  const [edit, setEdit] = useState<any>(null);
  const save = async () => {
    const r = await act(() => (edit.id ? api.patch(`/api/helpdesk/canned/${edit.id}`, edit) : api.post('/api/helpdesk/canned', edit)), t('Saved'));
    if (r) (setEdit(null), list.reload());
  };
  return (
    <div className="card" style={{ maxWidth: 820 }} data-tour="hd-canned">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>{t('Canned replies')}</h2>
        <button className="btn small secondary" onClick={() => setEdit({ name: '', shortcut: '', body: t('Hi {{contact.first_name|}},\n\n…\n\nBest regards\n{{agent.name}}') })}>
          {t('+ Canned reply')}
        </button>
      </div>
      {(list.data ?? []).length ? (
        (list.data ?? []).map((c) => (
          <div key={c.id} className="row pipe-row" style={{ alignItems: 'center' }}>
            <strong className="grow">
              {c.name} {c.shortcut && <span className="muted small">/{c.shortcut}</span>}
            </strong>
            <span className="muted small grow">{c.body.slice(0, 80)}</span>
            <button className="btn small secondary" onClick={() => setEdit(c)}>
              {t('Edit')}
            </button>
          </div>
        ))
      ) : (
        <p className="muted">{t('Ready-made answers to frequent questions – inserted into the ticket with one click.')}</p>
      )}
      {edit && (
        <Modal
          title={edit.id ? t('Edit canned reply') : t('New canned reply')}
          onClose={() => setEdit(null)}
          footer={
            <>
              {edit.id && (
                <button className="btn danger" onClick={async () => confirmAsk(t('Delete the canned reply?')) && (await act(() => api.del(`/api/helpdesk/canned/${edit.id}`))) && (setEdit(null), list.reload())}>
                  {t('Delete')}
                </button>
              )}
              <button className="btn" onClick={save}>
                {t('Save')}
              </button>
            </>
          }
        >
          <div className="grid2">
            <Field label="Name">
              <Input value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
            </Field>
            <Field label={t('Shortcut (optional)')}>
              <Input value={edit.shortcut} onChange={(v) => setEdit({ ...edit, shortcut: v })} placeholder={t('thanks')} />
            </Field>
          </div>
          <Field label={t('Text')} hint={t('Placeholders: {{contact.first_name}}, {{contact.name}}, {{ticket.number}}, {{ticket.subject}}, {{ticket.status}}, {{agent.name}}, {{location.name}} – fallback with {{contact.first_name|there}}')}>
            <Textarea value={edit.body} onChange={(v) => setEdit({ ...edit, body: v })} rows={8} />
          </Field>
        </Modal>
      )}
    </div>
  );
}

export function HelpdeskSettings() {
  const t = useT('helpdesk');
  const loaded = useLoad(() => api.get('/api/helpdesk/settings'), []);
  const meta = useTicketMeta();
  const [s, setS] = useState<any>();
  const [tab, setTab] = useState('sla');
  useEffect(() => setS(loaded.data?.settings), [loaded.data]);
  if (loaded.error) return <Empty>{loaded.error}</Empty>;
  if (!s || !loaded.data) return <Spinner />;
  const set = (k: string, patch: any) => setS({ ...s, [k]: { ...s[k], ...patch } });
  const save = async (body: any = s) => {
    const r = await act(() => api.put('/api/helpdesk/settings', body), t('Saved'));
    if (r) loaded.setData(r);
  };
  const teams = meta.data?.teams ?? [];
  const agents = meta.data?.agents ?? [];
  const saveBtn = (
    <button className="btn" onClick={() => save()}>
      {t('Save')}
    </button>
  );
  return (
    <div className="helpdesk-settings">
      <Tabs
        tabs={[
          ['sla', t('SLA & hours')],
          ['pipelines', 'Pipelines'],
          ['assign', t('Teams & assignment')],
          ['email', t('Email → ticket')],
          ['replies', t('Reply')],
          ['csat', t('Satisfaction')],
          ['portal', t('Portal & help center')],
          ['health', t('Health score')],
        ]}
        value={tab}
        onChange={setTab}
      />
      <div style={{ marginTop: 14 }}>
        {tab === 'sla' && (
          <>
            <div className="card" style={{ maxWidth: 820 }} data-tour="hd-sla">
              <h2>{t('SLA targets per priority')}</h2>
              <Check checked={s.sla.enabled} onChange={(v) => set('sla', { enabled: v })} label={t('Measure SLA times for new tickets')} />
              <table className="t sla-table">
                <thead>
                  <tr>
                    <th>{t('Priority')}</th>
                    <th>{t('First response (h)')}</th>
                    <th>{t('Resolution (h)')}</th>
                    <th>{t('Counts')}</th>
                  </tr>
                </thead>
                <tbody>
                  {PRIOS.map(([p, de]) => [p, t(de)]).map(([p, l]) => {
                    const pol = s.sla.policies[p];
                    const setP = (patch: any) => set('sla', { policies: { ...s.sla.policies, [p]: { ...pol, ...patch } } });
                    return (
                      <tr key={p}>
                        <td>{l}</td>
                        <td>
                          <HoursInput min={pol.first_response_min} onChange={(x) => setP({ first_response_min: x })} label={t('First response {priority}', { priority: l })} />
                        </td>
                        <td>
                          <HoursInput min={pol.resolution_min} onChange={(x) => setP({ resolution_min: x })} label={t('Resolution {priority}', { priority: l })} />
                        </td>
                        <td>
                          <Select value={pol.business_hours ? '1' : '0'} onChange={(v) => setP({ business_hours: v === '1' })} options={[['1', t('Business hours')], ['0', t('Around the clock')]]} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="muted small">{t('“Business hours”: at night, at weekends and on holidays the clock stops (time zone')} {loaded.data.timezone}{t('). 8 h = one working day. 0 = no target.')}</p>
              <MoreFields id="hd-sla-escalation" values={[s.sla.breach_team_id, s.sla.raise_priority_on_breach]}>
              <div className="grid2">
                <Field label={t('Warning “due soon” at (% of the time)')}>
                  <Input type="number" value={s.sla.warn_percent} onChange={(v) => set('sla', { warn_percent: Number(v) })} />
                </Field>
                <Field label={t('When breached, hand over to team')}>
                  <Select value={s.sla.breach_team_id} onChange={(v) => set('sla', { breach_team_id: v })} placeholder={t('– do not reassign –')} options={teams.map((tk: any) => [tk.id, tk.name])} />
                </Field>
              </div>
              <Check checked={s.sla.notify_owner} onChange={(v) => set('sla', { notify_owner: v })} label={t('When breached, notify the assignee by email and push')} />
              <Check checked={s.sla.raise_priority_on_breach} onChange={(v) => set('sla', { raise_priority_on_breach: v })} label={t('When breached, raise the priority by one level')} />
              <p className="muted small">{t('More escalation via automations: triggers “SLA due soon” / “SLA breached” with “Change ticket” and “Notify team”.')}</p>
              </MoreFields>
            </div>
            <div className="card" style={{ maxWidth: 820 }} data-tour="hd-hours">
              <h2>{t('Business hours')}</h2>
              {DAYS.map(([k, de]) => [k, t(de)]).map(([k, l]) => {
                const h = s.business_hours[k];
                const setH = (patch: any) => setS({ ...s, business_hours: { ...s.business_hours, [k]: { ...h, ...patch } } });
                return (
                  <div key={k} className="row hours-row" style={{ alignItems: 'center' }}>
                    <div style={{ width: 130 }}>
                      <Check checked={h.open} onChange={(v) => setH({ open: v })} label={l} />
                    </div>
                    {h.open ? (
                      <>
                        <div style={{ width: 120 }}>
                          <Input type="time" value={h.from} onChange={(v) => setH({ from: v })} aria-label={t('{day} from', { day: l })} />
                        </div>
                        <span className="muted">{t('to')}</span>
                        <div style={{ width: 120 }}>
                          <Input type="time" value={h.to} onChange={(v) => setH({ to: v })} aria-label={t('{day} to', { day: l })} />
                        </div>
                      </>
                    ) : (
                      <span className="muted">{t('closed')}</span>
                    )}
                  </div>
                );
              })}
              <MoreFields id="hd-holidays" values={[s.holidays]}>
                <Field label={t('Holidays / closing days (YYYY-MM-DD, comma-separated)')}>
                  <Input value={(s.holidays ?? []).join(', ')} onChange={(v) => setS({ ...s, holidays: v.split(',').map((x: string) => x.trim()).filter(Boolean) })} placeholder="2026-12-24, 2026-12-25, 2026-12-26" />
                </Field>
              </MoreFields>
              <Field label={t('Categories (comma-separated)')}>
                <Input value={s.categories.join(', ')} onChange={(v) => setS({ ...s, categories: v.split(',').map((x: string) => x.trim()).filter(Boolean) })} />
              </Field>
              {saveBtn}
            </div>
          </>
        )}
        {tab === 'pipelines' && <Pipelines />}
        {tab === 'assign' && (
          <div className="grid2" style={{ gap: 14, alignItems: 'start' }}>
            <div className="card" data-tour="hd-assign">
              <h2>{t('Assignment of new tickets')}</h2>
              <Field label={t('Rule')}>
                <Select
                  value={s.assignment.mode}
                  onChange={(v) => set('assignment', { mode: v })}
                  options={[
                    ['manual', t('Manual – nobody automatically')],
                    ['round_robin', t('Round robin in the default team')],
                    ['category', t('By category, otherwise round robin')],
                  ]}
                />
              </Field>
              {s.assignment.mode !== 'manual' && (
                <Field label={t('Default team')}>
                  <Select value={s.assignment.default_team_id} onChange={(v) => set('assignment', { default_team_id: v })} placeholder={t('– none –')} options={teams.map((tk: any) => [tk.id, tk.name])} />
                </Field>
              )}
              {s.assignment.mode === 'category' && (
                <Field label={t('Category rules')}>
                  {s.assignment.rules.map((r: any, i: number) => {
                    const setR = (patch: any) => set('assignment', { rules: s.assignment.rules.map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)) });
                    return (
                      <div key={i} className="row" style={{ alignItems: 'center', marginBottom: 6 }}>
                        <div className="grow">
                          <Select value={r.category} onChange={(v) => setR({ category: v })} placeholder={t('Category')} options={s.categories} />
                        </div>
                        <div className="grow">
                          <Select value={r.team_id} onChange={(v) => setR({ team_id: v })} placeholder="Team" options={teams.map((tk: any) => [tk.id, tk.name])} />
                        </div>
                        <div className="grow">
                          <Select value={r.user_id} onChange={(v) => setR({ user_id: v })} placeholder={t('or person')} options={agents.map((a: any) => [a.id, a.name])} />
                        </div>
                        <button className="icon-btn" aria-label={t('Remove rule')} onClick={() => set('assignment', { rules: s.assignment.rules.filter((_: any, j: number) => j !== i) })}>
                          ✕
                        </button>
                      </div>
                    );
                  })}
                  <button className="btn small secondary" onClick={() => set('assignment', { rules: [...s.assignment.rules, { category: '', team_id: '', user_id: '' }] })}>
                    {t('+ Rule')}
                  </button>
                </Field>
              )}
              {saveBtn}
            </div>
            <Teams />
          </div>
        )}
        {tab === 'email' && (
          <div className="card" style={{ maxWidth: 820 }} data-tour="hd-email">
            <h2>{t('Emails as tickets automatically')}</h2>
            <Field label={t('Support mailbox')} hint={t('Forward your support address (e.g. support@company.com) to this URL (Cloudflare Email Workers, ImprovMX, Mailgun …) – every email becomes a ticket or lands in the open ticket.')}>
              <CodeBox text={loaded.data.support_hook} />
            </Field>
            <button className="btn small ghost" onClick={async () => confirmAsk(t('Generate a new URL? The old one then stops working.')) && (await act(() => api.post('/api/helpdesk/settings/rotate-key').then((r) => loaded.setData(r)), t('New URL generated')))}>
              {t('Generate new URL')}
            </button>
            <hr />
            <Field label={t('Normal incoming emails (Settings → Email & SMS)')}>
              <Select
                value={s.email_to_ticket.mode}
                onChange={(v) => set('email_to_ticket', { mode: v })}
                options={[
                  ['off', t('Only in conversations, no tickets')],
                  ['rules', t('Ticket if a rule matches')],
                  ['all', t('Every incoming email becomes a ticket')],
                ]}
              />
            </Field>
            {s.email_to_ticket.mode === 'rules' && (
              <>
                <Field label={t('To these addresses (comma-separated)')}>
                  <Input value={s.email_to_ticket.addresses.join(', ')} onChange={(v) => set('email_to_ticket', { addresses: v.split(',').map((x: string) => x.trim()).filter(Boolean) })} placeholder={t('support@company.com, help@company.com')} />
                </Field>
                <Field label={t('…or subject contains')}>
                  <Input value={s.email_to_ticket.keywords.join(', ')} onChange={(v) => set('email_to_ticket', { keywords: v.split(',').map((x: string) => x.trim()).filter(Boolean) })} placeholder={t('help, problem, complaint')} />
                </Field>
                <Field label={t('…or sender domain')}>
                  <Input value={s.email_to_ticket.domains.join(', ')} onChange={(v) => set('email_to_ticket', { domains: v.split(',').map((x: string) => x.trim()).filter(Boolean) })} placeholder="kunde.de" />
                </Field>
              </>
            )}
            {s.email_to_ticket.mode !== 'off' && (
              <MoreFields id="hd-email-defaults" values={[s.email_to_ticket.category, s.email_to_ticket.include_imported, s.email_to_ticket.priority !== 'normal' && s.email_to_ticket.priority]}>
                <div className="grid2">
                  <Field label={t('Priority of new tickets')}>
                    <Select value={s.email_to_ticket.priority} onChange={(v) => set('email_to_ticket', { priority: v })} options={PRIOS.map(([k, l]) => [k, t(l)] as [string, string])} />
                  </Field>
                  <Field label={t('Category')}>
                    <Select value={s.email_to_ticket.category} onChange={(v) => set('email_to_ticket', { category: v })} placeholder="–" options={s.categories} />
                  </Field>
                </div>
                <Check checked={s.email_to_ticket.include_imported} onChange={(v) => set('email_to_ticket', { include_imported: v })} label={t('Also check emails from mailbox sync (IMAP) – from now on, no old emails')} />
              </MoreFields>
            )}
            <p className="muted small">{t('Replies with “[Ticket #123]” in the subject and new messages from contacts with an open ticket always land in the ticket – also via SMS, chat and WhatsApp.')}</p>
            {saveBtn}
          </div>
        )}
        {tab === 'replies' && (
          <>
            <div className="card" style={{ maxWidth: 820 }} data-tour="hd-ack">
              <h2>{t('Acknowledgement')}</h2>
              <Check checked={s.auto_reply.enabled} onChange={(v) => set('auto_reply', { enabled: v })} label={t('Confirm tickets from email, forms and the client portal automatically')} />
              {s.auto_reply.enabled && (
                <>
                  <Field label={t('Subject')}>
                    <Input value={s.auto_reply.subject} onChange={(v) => set('auto_reply', { subject: v })} />
                  </Field>
                  <Field label={t('Text')} hint={t('Placeholders as in canned replies, e.g. {{ticket.number}}')}>
                    <Textarea value={s.auto_reply.body} onChange={(v) => set('auto_reply', { body: v })} rows={6} />
                  </Field>
                </>
              )}
              {saveBtn}
            </div>
            <Canned />
          </>
        )}
        {tab === 'csat' && (
          <div className="card" style={{ maxWidth: 820 }} data-tour="hd-csat">
            <h2>{t('Satisfaction survey (CSAT)')}</h2>
            <Check checked={s.csat.enabled} onChange={(v) => set('csat', { enabled: v })} label={t('Send a rating link after a ticket is resolved (1–5 + comment)')} />
            <MoreFields id="hd-csat-delivery" values={[s.csat.channel !== 'auto' && s.csat.channel]}>
              <div className="grid2">
                <Field label={t('Channel')}>
                  <Select value={s.csat.channel} onChange={(v) => set('csat', { channel: v })} options={[['auto', t('Like the ticket (email, otherwise SMS)')], ['email', t('Email')], ['sms', 'SMS']]} />
                </Field>
                <Field label={t('Delay (minutes)')}>
                  <Input type="number" value={s.csat.delay_min} onChange={(v) => set('csat', { delay_min: Number(v) })} />
                </Field>
              </div>
            </MoreFields>
            <Field label={t('Subject')}>
              <Input value={s.csat.subject} onChange={(v) => set('csat', { subject: v })} />
            </Field>
            <Field label={t('Text')} hint={t('{{csat_link}} is required – in email, five smiley buttons appear in the message. The link is signed and only valid for this ticket.')}>
              <Textarea value={s.csat.body} onChange={(v) => set('csat', { body: v })} rows={7} />
            </Field>
            {saveBtn}
          </div>
        )}
        {tab === 'portal' && (
          <div className="grid2" style={{ gap: 14, alignItems: 'start' }}>
            <div className="card" data-tour="hd-portal">
              <h2>{t('Client portal “My requests”')}</h2>
              <Check checked={s.portal.enabled} onChange={(v) => set('portal', { enabled: v })} label={t('Show in the members’ area (list, new request, reply, status)')} />
              <Check checked={s.portal.any_contact} onChange={(v) => set('portal', { any_contact: v })} label={t('Every contact with an email may sign in (otherwise only with a ticket or course)')} />
              <p className="muted small">{t('The members’ area is at /portal/… (Courses → Members’ area). The customer never sees internal notes.')}</p>
              {saveBtn}
            </div>
            <div className="card" data-tour="hd-helpcenter">
              <h2>{t('Public help center')}</h2>
              <Check checked={s.help_center.enabled} onChange={(v) => set('help_center', { enabled: v })} label={t('Make the help center public')} />
              {s.help_center.enabled && (
                <p className="small">
                  <a href={loaded.data.help_center_url} target="_blank" rel="noopener">
                    <Icon name="external" size={13} /> {loaded.data.help_center_url}
                  </a>
                </p>
              )}
              <div className="grid2">
                <Field label={t('Address (/help/…)')}>
                  <Input value={s.help_center.slug} onChange={(v) => set('help_center', { slug: v })} placeholder={t('company')} />
                </Field>
                <Field label={t('Title')}>
                  <Input value={s.help_center.title} onChange={(v) => set('help_center', { title: v })} placeholder={t('Company help center')} />
                </Field>
              </div>
              <MoreFields id="hd-helpcenter" values={[s.help_center.color, s.help_center.intro, s.help_center.contact_text, s.help_center.seo_title, s.help_center.seo_description, s.help_center.domain]}>
              <Field label={t('Colour')}>
                <input type="color" value={s.help_center.color || '#2563eb'} onChange={(e) => set('help_center', { color: e.target.value })} aria-label={t('Colour')} />
              </Field>
              <Field label={t('Greeting')}>
                <Input value={s.help_center.intro} onChange={(v) => set('help_center', { intro: v })} />
              </Field>
              <Field label={t('Note at the bottom (“Nothing found?”)')}>
                <Input value={s.help_center.contact_text} onChange={(v) => set('help_center', { contact_text: v })} placeholder={t('Write to us – we are happy to help.')} />
              </Field>
              <Field label={t('SEO title / description')}>
                <Input value={s.help_center.seo_title} onChange={(v) => set('help_center', { seo_title: v })} placeholder={t('Title for Google')} />
              </Field>
              <Textarea value={s.help_center.seo_description} onChange={(v) => set('help_center', { seo_description: v })} rows={2} placeholder={t('Description for Google')} />
              <Field label={t('Custom domain (optional)')} hint={t('e.g. help.company.com – CNAME to this server. On connected website domains the help center appears automatically under /help.')}>
                <Input value={s.help_center.domain} onChange={(v) => set('help_center', { domain: v })} placeholder="help.company.com" />
              </Field>
              </MoreFields>
              {saveBtn}
            </div>
          </div>
        )}
        {tab === 'health' && <HealthSettings s={s} setS={setS} save={save} />}
      </div>
    </div>
  );
}

function HealthSettings({ s, setS, save }: { s: any; setS: (s: any) => void; save: (b?: any) => Promise<void> }) {
  const t = useT('helpdesk');
  const h = s.health;
  const set = (patch: any) => setS({ ...s, health: { ...h, ...patch } });
  const total = Object.values(h.weights as Record<string, number>).reduce((a, b) => a + Number(b || 0), 0) || 1;
  return (
    <div className="card" style={{ maxWidth: 820 }} data-tour="hd-health">
      <h2>{t('Customer health score')}</h2>
      <Check checked={h.enabled} onChange={(v) => set({ enabled: v })} label={t('Calculate the health score (column and filter in Contacts, card on the contact page, trigger “Health score dropped”)')} />
      <MoreFields id="hd-health-weights">
      <table className="t">
        <thead>
          <tr>
            <th>{t('Signal')}</th>
            <th style={{ width: 120 }}>{t('Weight')}</th>
            <th style={{ width: 80 }}>{t('Share')}</th>
          </tr>
        </thead>
        <tbody>
          {SIGNALS.map(([k, de]) => [k, t(de)]).map(([k, l]) => (
            <tr key={k}>
              <td>{l}</td>
              <td>
                <Input type="number" value={h.weights[k]} onChange={(v) => set({ weights: { ...h.weights, [k]: Number(v) } })} aria-label={t('Weight {signal}', { signal: l })} />
              </td>
              <td className="muted">{Math.round((Number(h.weights[k] || 0) / total) * 100)} %</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">{t('Each signal gives 0–100 points (e.g. 0 open tickets = 100, −25 per ticket; CSAT 5 = 100, 1 = 0). Signals without data (no NPS yet, no emails) do not count.')}</p>
      <div className="grid3">
        <Field label={t('Green from')}>
          <Input type="number" value={h.green} onChange={(v) => set({ green: Number(v) })} />
        </Field>
        <Field label={t('Yellow from (below that red)')}>
          <Input type="number" value={h.yellow} onChange={(v) => set({ yellow: Number(v) })} />
        </Field>
        <Field label={t('“Dropped” from a fall of')}>
          <Input type="number" value={h.drop_points} onChange={(v) => set({ drop_points: Number(v) })} />
        </Field>
      </div>
      <Field label={t('Activity: 0 points after … days without activity')}>
        <Input type="number" value={h.activity_days} onChange={(v) => set({ activity_days: Number(v) })} />
      </Field>
      </MoreFields>
      <div className="actions">
        <button className="btn" onClick={() => save()}>
          {t('Save')}
        </button>
        <button className="btn secondary" onClick={async () => {
          const r = await act(() => api.post('/api/health/recompute'));
          if (r) toast(t.plural(r.count, { other: '{n} contacts recalculated' }));
        }}>
          {t('Recalculate all now')}
        </button>
      </div>
    </div>
  );
}

// --- workflow step & trigger editors, form setting --------------------------------------------------

export function TicketStep({ step, set }: { step: any; set: (p: any) => void }) {
  const t = useT('helpdesk');
  const meta = useTicketMeta();
  const m = meta.data;
  if (!m) return <Spinner />;
  const stages = m.pipelines.flatMap((p: any) => p.stages.map((s: any) => [s.id, m.pipelines.length > 1 ? `${p.name}: ${s.name}` : s.name]));
  if (step.type === 'ticket_create')
    return (
      <>
        <Field label={t('Subject')}>
          <Input value={step.subject} onChange={(v) => set({ subject: v })} placeholder={t('Question from {{contact.name}}')} />
        </Field>
        <Field label={t('Description')}>
          <Textarea value={step.description} onChange={(v) => set({ description: v })} />
        </Field>
        <div className="grid2">
          <Field label={t('Priority')}>
            <Select value={step.priority ?? 'normal'} onChange={(v) => set({ priority: v })} options={m.priorities.map(([k, l]: [string, string]) => [k, t(l)] as [string, string])} />
          </Field>
          <Field label={t('Category')}>
            <Select value={step.category} onChange={(v) => set({ category: v })} placeholder="–" options={m.categories} />
          </Field>
          <Field label="Team">
            <Select value={step.team_id} onChange={(v) => set({ team_id: v })} placeholder={t('by rules')} options={m.teams.map((tk: any) => [tk.id, tk.name])} />
          </Field>
          <Field label={t('Owner')}>
            <Select value={step.owner_id} onChange={(v) => set({ owner_id: v })} placeholder={t('by rules')} options={m.agents.map((a: any) => [a.id, a.name])} />
          </Field>
        </div>
      </>
    );
  return (
    <>
      <p className="muted small">{t('Changes the ticket from the trigger (otherwise the newest open ticket of the contact).')}</p>
      <div className="grid2">
        <Field label="Status">
          <Select value={step.status} onChange={(v) => set({ status: v })} placeholder={t('unchanged')} options={stages} />
        </Field>
        <Field label={t('Priority')}>
          <Select value={step.priority} onChange={(v) => set({ priority: v })} placeholder={t('unchanged')} options={[['raise', t('↑ one level higher')], ...m.priorities.map(([k, l]: [string, string]) => [k, t(l)] as [string, string])]} />
        </Field>
        <Field label="Team">
          <Select value={step.team_id} onChange={(v) => set({ team_id: v })} placeholder={t('unchanged')} options={[['__none', t('– no team –')], ...m.teams.map((tk: any) => [tk.id, tk.name])]} />
        </Field>
        <Field label={t('Owner')}>
          <Select value={step.owner_id} onChange={(v) => set({ owner_id: v })} placeholder={t('unchanged')} options={[['round_robin', t('↻ Next in the team')], ['__none', t('– nobody –')], ...m.agents.map((a: any) => [a.id, a.name])]} />
        </Field>
      </div>
      <Field label={t('Internal note')}>
        <Textarea value={step.note} onChange={(v) => set({ note: v })} placeholder={t('e.g. Escalated automatically')} />
      </Field>
      <Check checked={!!step.notify_owner} onChange={(v) => set({ notify_owner: v })} label={t('Notify the assignee by email and push')} />
    </>
  );
}

export function TicketTriggerFilter({ type, config, set }: { type: string; config: any; set: (p: any) => void }) {
  const t = useT('helpdesk');
  const meta = useTicketMeta();
  const m = meta.data;
  if (type === 'health_score.dropped')
    return (
      <Field label={t('Only if now')}>
        <Select value={config.band} onChange={(v) => set({ band: v })} placeholder={t('any colour')} options={[['yellow', t('yellow')], ['red', t('red')]]} />
      </Field>
    );
  if (!m) return null;
  const pipe = m.pipelines.find((p: any) => p.id === config.pipeline_id) ?? (m.pipelines.length === 1 ? m.pipelines[0] : null);
  return (
    <>
      <div className="grid2">
        <Field label={t('Priority')}>
          <Select value={config.priority} onChange={(v) => set({ priority: v })} placeholder={t('any')} options={m.priorities.map(([k, l]: [string, string]) => [k, t(l)] as [string, string])} />
        </Field>
        <Field label={t('Category')}>
          <Select value={config.category} onChange={(v) => set({ category: v })} placeholder={t('any')} options={m.categories} />
        </Field>
        {m.pipelines.length > 1 && (
          <Field label="Pipeline">
            <Select value={config.pipeline_id} onChange={(v) => set({ pipeline_id: v, stage_id: '' })} placeholder={t('any')} options={m.pipelines.map((p: any) => [p.id, p.name])} />
          </Field>
        )}
        {type === 'ticket.status_changed' && pipe && (
          <Field label={t('New status')}>
            <Select value={config.stage_id} onChange={(v) => set({ stage_id: v })} placeholder={t('any')} options={pipe.stages.map((s: any) => [s.id, s.name])} />
          </Field>
        )}
        {type === 'ticket.assigned' && (
          <Field label={t('Assigned to')}>
            <Select value={config.owner_id} onChange={(v) => set({ owner_id: v })} placeholder="jede/n" options={m.agents.map((a: any) => [a.id, a.name])} />
          </Field>
        )}
        {type.startsWith('sla.') && (
          <Field label={t('Time')}>
            <Select value={config.sla_kind} onChange={(v) => set({ sla_kind: v })} placeholder={t('first response or resolution')} options={[['first_response', t('First response')], ['resolution', t('Resolution')]]} />
          </Field>
        )}
      </div>
      <p className="muted small">{t('Tip: under Settings tick “Contact may enter more than once” so that every ticket starts the workflow.')}</p>
    </>
  );
}

/** Forms → Einstellungen: "als Ticket anlegen". */
export function FormTicketSetting({ s, setS }: { s: any; setS: (p: any) => void }) {
  const t = useT('helpdesk');
  const meta = useTicketMeta();
  return (
    <div className="form-ticket">
      <Check checked={!!s.create_ticket} onChange={(v) => setS({ create_ticket: v })} label={t('Create a ticket for every submission (service)')} />
      {s.create_ticket && meta.data && (
        <div className="grid3">
          <Field label={t('Priority')}>
            <Select value={s.ticket_priority ?? 'normal'} onChange={(v) => setS({ ticket_priority: v })} options={meta.data.priorities.map(([k, l]: [string, string]) => [k, t(l)] as [string, string])} />
          </Field>
          <Field label={t('Category')}>
            <Select value={s.ticket_category} onChange={(v) => setS({ ticket_category: v })} placeholder="–" options={meta.data.categories} />
          </Field>
          <Field label="Team">
            <Select value={s.ticket_team_id} onChange={(v) => setS({ ticket_team_id: v })} placeholder={t('by rules')} options={meta.data.teams.map((tk: any) => [tk.id, tk.name])} />
          </Field>
        </div>
      )}
      {s.create_ticket && <p className="muted small">{t('A field “Subject” (or “Request”) becomes the ticket subject, all answers the description. The form needs an email or phone field.')}</p>}
    </div>
  );
}
