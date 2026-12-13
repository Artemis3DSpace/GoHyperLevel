import { Fragment, useRef, useState } from 'react';
import { api, d, dt, name } from '../api';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, Textarea, act, confirmAsk, toast, useLoad } from '../ui';
import { Choice, Section } from './SalesKit';
import { MoreFields } from '../areas/fields';
import { sequenceMoreValues } from '../areas/marketing-fields';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Sequenzen: mehrstufige Ansprache aus dem eigenen Postfach (E-Mail, Aufgabe, Anruf, LinkedIn) mit Wartezeiten innerhalb der
 * Sendezeiten, Platzhaltern, A/B-Varianten, Tageslimit und automatischem Ende bei Antwort, Termin, Deal-Änderung oder Abmeldung.
 */

const DAYS: [string, string][] = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']];
const STEP_TYPES: [string, string][] = [['email', 'Email'], ['task', 'Task'], ['call', 'Call'], ['linkedin', 'LinkedIn (manual)']];
const STATUS: Record<string, [string, 'gray' | 'green' | 'yellow']> = { draft: ['Draft', 'gray'], active: ['Active', 'green'], paused: ['Paused', 'yellow'] };
const ENROLL_TONE: Record<string, 'blue' | 'yellow' | 'green' | 'gray'> = { active: 'blue', waiting: 'yellow', finished: 'green', stopped: 'gray' };
const ENROLL_LABEL: Record<string, string> = { active: 'Running', waiting: 'Waiting for task', finished: 'Completed', stopped: 'Ended' };

const blankStep = (type = 'email', first = false): any => ({ type, delay_days: first ? 0 : 2, delay_hours: 0, subject: '', body: '', reply_in_thread: false, variants: [], title: '', note: '', wait: type !== 'email', max_wait_days: 7 });
const blankSeq = () => ({ name: '', description: '', mode: 'marketing', legal_ack: false, steps: [blankStep('email', true), { ...blankStep('email'), delay_days: 3, reply_in_thread: true }], settings: { window: { enabled: true, days: ['mon', 'tue', 'wed', 'thu', 'fri'], from: '09:00', to: '17:00', tz: '' }, stop_on: { reply: true, meeting: true, stage_change: false, deal_closed: true }, footer: true, shared_mailbox: false } });

const rate = (n: number) => `${n.toLocaleString('en-GB', { maximumFractionDigits: 1 })}%`;

/** The message fields with the personalisation buttons: clicking one puts the placeholder where the cursor was. */
function useTokenInsert() {
  const last = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const track = (e: { target: EventTarget }) => {
    const el = e.target as HTMLInputElement | HTMLTextAreaElement;
    // only fields that take text (not the buttons that insert, nor number and time fields)
    if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text')) last.current = el;
  };
  const insert = (token: string) => {
    const el = last.current;
    if (!el) return toast('Click into a text field first, then choose the placeholder');
    el.focus();
    el.setRangeText(token, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return { track, insert };
}

function Tokens({ tokens, insert }: { tokens: string[]; insert: (t: string) => void }) {
  return (
    <div className="tokens" aria-label="Insert placeholder">
      {tokens.map((t) => (
        <button type="button" key={t} onClick={() => insert(t.replace('<feld>', 'field'))} title="Insert at cursor position">
          {t.replace('<feld>', '<field>')}
        </button>
      ))}
    </div>
  );
}

function StepEditor({ step, index, count, onChange, onRemove, onMove }: { step: any; index: number; count: number; onChange: (s: any) => void; onRemove: () => void; onMove: (dir: number) => void }) {
  const set = (patch: any) => onChange({ ...step, ...patch });
  const isMail = step.type === 'email';
  const setVariant = (i: number, patch: any) => set({ variants: step.variants.map((v: any, j: number) => (j === i ? { ...v, ...patch } : v)) });
  return (
    <div className="step" data-tour="seq-step">
      <div className="step-head">
        <span className="num">{index + 1}</span>
        <div style={{ width: 170 }}>
          <Select value={step.type} onChange={(v) => set({ type: v, wait: v !== 'email' })} options={STEP_TYPES} />
        </div>
        <label className="row" style={{ alignItems: 'center', gap: 6, margin: 0 }}>
          <span className="muted small">{index === 0 ? 'Start after' : 'Wait'}</span>
          <input type="number" min={0} max={120} value={step.delay_days} onChange={(e) => set({ delay_days: Number(e.target.value) })} style={{ width: 72 }} aria-label="Days" />
          <span className="muted small">days</span>
          <input type="number" min={0} max={23} value={step.delay_hours} onChange={(e) => set({ delay_hours: Number(e.target.value) })} style={{ width: 72 }} aria-label="Hours" />
          <span className="muted small">hrs</span>
        </label>
        <span className="grow" />
        <button type="button" className="icon-btn" disabled={!index} onClick={() => onMove(-1)} aria-label="Move step up">
          ↑
        </button>
        <button type="button" className="icon-btn" disabled={index === count - 1} onClick={() => onMove(1)} aria-label="Move step down">
          ↓
        </button>
        <button type="button" className="icon-btn" disabled={count < 2} onClick={onRemove} aria-label="Remove step">
          ✕
        </button>
      </div>
      {isMail ? (
        <>
          {index > 0 && <Check checked={step.reply_in_thread} onChange={(v) => set({ reply_in_thread: v })} label="Send as a reply in the same thread (without a new subject)" />}
          {!step.reply_in_thread && (
            <Field label="Subject">
              <Input value={step.subject} onChange={(v) => set({ subject: v })} maxLength={300} placeholder="Quick question about {{contact.company}}" />
            </Field>
          )}
          <Field label="Body">
            <Textarea value={step.body} onChange={(v) => set({ body: v })} rows={6} placeholder={'Hello {{contact.first_name|}},\n\n…\n\nKind regards,\n{{user.first_name}}'} />
          </Field>
          {step.variants.map((v: any, i: number) => (
            <div className="variant" key={v.id ?? i}>
              <div className="row" style={{ alignItems: 'center' }}>
                <b>Variant {String.fromCharCode(66 + i)}</b>
                <span className="muted small">Half of recipients receive this version; empty fields fall back to the main text.</span>
                <button type="button" className="btn small secondary" onClick={() => set({ variants: step.variants.filter((_: any, j: number) => j !== i) })}>
                  Remove
                </button>
              </div>
              <Input value={v.subject} onChange={(x) => setVariant(i, { subject: x })} placeholder="Alternative subject" aria-label="Variant subject" />
              <Textarea value={v.body} onChange={(x) => setVariant(i, { body: x })} rows={4} placeholder="Alternative body (optional)" />
            </div>
          ))}
          {step.variants.length < 3 && (
            <button type="button" className="btn small secondary" style={{ marginTop: 8 }} onClick={() => set({ variants: [...step.variants, { label: '', subject: '', body: '' }] })} data-tour="seq-variant">
              + A/B variant
            </button>
          )}
        </>
      ) : (
        <>
          <Field label={step.type === 'call' ? 'Call task' : step.type === 'linkedin' ? 'LinkedIn task' : 'Task'}>
            <Input value={step.title} onChange={(v) => set({ title: v })} maxLength={200} placeholder={step.type === 'call' ? 'Quick call: {{contact.first_name}}' : step.type === 'linkedin' ? 'Connect on LinkedIn' : 'Send card'} />
          </Field>
          <Field label="Note for assignee">
            <Textarea value={step.note} onChange={(v) => set({ note: v })} rows={3} />
          </Field>
          <Check checked={step.wait} onChange={(v) => set({ wait: v })} label="Sequence waits until the task is completed" />
          {step.wait && (
            <label className="row" style={{ alignItems: 'center', gap: 6 }}>
              <span className="muted small">…at most</span>
              <input type="number" min={1} max={60} value={step.max_wait_days} onChange={(e) => set({ max_wait_days: Number(e.target.value) })} style={{ width: 72 }} aria-label="Wait at most days" />
              <span className="muted small">days</span>
            </label>
          )}
        </>
      )}
    </div>
  );
}

function SequenceEditor({ seq, tokens, onClose, onSaved }: { seq?: any; tokens: string[]; onClose: () => void; onSaved: (s: any) => void }) {
  const [s, setS] = useState<any>(() => (seq ? { ...seq, legal_ack: false, steps: seq.steps.map((x: any) => ({ ...x, variants: x.variants ?? [] })) } : blankSeq()));
  const tk = useTokenInsert();
  const win = s.settings.window;
  const setWin = (p: any) => setS({ ...s, settings: { ...s.settings, window: { ...win, ...p } } });
  const setStop = (p: any) => setS({ ...s, settings: { ...s.settings, stop_on: { ...s.settings.stop_on, ...p } } });
  const hasMail = s.steps.some((x: any) => x.type === 'email');
  const alreadyAcked = seq?.mode === 'individual' && !!seq?.legal_ack_at;
  const save = async () => {
    const body = { name: s.name, description: s.description, mode: s.mode, ...(s.mode === 'individual' && !alreadyAcked ? { legal_ack: s.legal_ack } : {}), steps: s.steps, settings: s.settings };
    const r = await act(() => (seq ? api.patch(`/api/sequences/${seq.id}`, body) : api.post('/api/sequences', body)), 'Sequence saved');
    if (r) onSaved(r);
  };
  return (
    <Modal
      title={seq ? `Edit sequence: ${seq.name}` : 'New sequence'}
      wide
      className="sales-modal"
      onClose={onClose}
      footer={
        <button className="btn" onClick={save} data-tour="seq-save">
          Save
        </button>
      }
    >
      <div onFocusCapture={tk.track}>
        <Field label="Name">
          <Input value={s.name} onChange={(v) => setS({ ...s, name: v })} maxLength={120} placeholder="New leads after trade show" />
        </Field>

        {hasMail && (
          <Section title="Type of messages" tour="seq-mode">
            <Choice
              name="mode"
              value={s.mode}
              onChange={(v) => setS({ ...s, mode: v })}
              options={[
                { value: 'marketing', label: 'Marketing (with consent)', text: 'Runs through consent checks: anyone who has not consented is not enrolled. Every email includes an unsubscribe link.' },
                { value: 'individual', label: '1:1 correspondence', text: 'Personal 1:1 emails to people you are already in contact with – as if written by hand.' },
              ]}
            />
            {s.mode === 'individual' && (
              <div className="legal-note" role="note">
                <b>Legal notice.</b> 1:1 correspondence is sent without a consent check. This is only permitted if the emails are genuinely personal correspondence: an existing business contact, a specific reason, and text tailored to the recipient. Bulk marketing emails sent identically still fall under competition and data protection law (UWG, GDPR). Do Not Disturb, unsubscribes and the unsubscribe link continue to apply. You bear responsibility for this classification – it is recorded with your name. This is not legal advice.
                {alreadyAcked ? (
                  <p className="muted small">Confirmed on {d(seq.legal_ack_at)}.</p>
                ) : (
                  <Check checked={s.legal_ack} onChange={(v) => setS({ ...s, legal_ack: v })} label="I confirm: these emails are personal 1:1 correspondence and I accept responsibility for this classification." />
                )}
              </div>
            )}
          </Section>
        )}

        <Section title="Steps" tour="seq-steps">
          <Tokens tokens={tokens} insert={tk.insert} />
          <div className="steps">
            {s.steps.map((st: any, i: number) => (
              <StepEditor
                key={st.id ?? i}
                step={st}
                index={i}
                count={s.steps.length}
                onChange={(x) => setS({ ...s, steps: s.steps.map((y: any, j: number) => (j === i ? x : y)) })}
                onRemove={() => setS({ ...s, steps: s.steps.filter((_: any, j: number) => j !== i) })}
                onMove={(dir) => {
                  const steps = [...s.steps];
                  [steps[i], steps[i + dir]] = [steps[i + dir], steps[i]];
                  setS({ ...s, steps });
                }}
              />
            ))}
          </div>
          {s.steps.length < 20 && (
            <div className="sales-bar" style={{ marginTop: 10 }}>
              {STEP_TYPES.map(([k, l]) => (
                <button type="button" key={k} className="btn secondary" onClick={() => setS({ ...s, steps: [...s.steps, blankStep(k)] })}>
                  + {l}
                </button>
              ))}
            </div>
          )}
        </Section>

        {/* Einfach-Modus: description, send window and stop rules keep their good defaults behind one toggle */}
        <MoreFields id="seq-settings" label="Description, send windows & stop rules" values={sequenceMoreValues(s)}>
          <Field label="Description (optional)">
            <Input value={s.description} onChange={(v) => setS({ ...s, description: v })} maxLength={500} />
          </Field>
          <Section title="Send windows" tour="seq-window">
            <Check checked={win.enabled} onChange={(v) => setWin({ enabled: v })} label="Only send within these hours (outside them, the step waits until the next window)" />
            {win.enabled && (
              <>
                <div className="days" role="group" aria-label="Weekdays">
                  {DAYS.map(([k, l]) => (
                    <label key={k} className={win.days.includes(k) ? 'on' : ''}>
                      <input type="checkbox" checked={win.days.includes(k)} onChange={(e) => setWin({ days: e.target.checked ? [...win.days, k] : win.days.filter((x: string) => x !== k) })} />
                      {l}
                    </label>
                  ))}
                </div>
                <div className="grid2" style={{ marginTop: 8 }}>
                  <Field label="From">
                    <Input type="time" value={win.from} onChange={(v) => setWin({ from: v })} />
                  </Field>
                  <Field label="To">
                    <Input type="time" value={win.to} onChange={(v) => setWin({ to: v })} />
                  </Field>
                </div>
                <Field label="Time zone (blank = sub-account time zone)">
                  <Input value={win.tz} onChange={(v) => setWin({ tz: v })} placeholder="Europe/London" />
                </Field>
              </>
            )}
          </Section>

          <Section title="When does the sequence end for a contact?" tour="seq-stop">
            <Check checked={s.settings.stop_on.reply} onChange={(v) => setStop({ reply: v })} label="They reply" />
            <Check checked={s.settings.stop_on.meeting} onChange={(v) => setStop({ meeting: v })} label="They book a meeting" />
            <Check checked={s.settings.stop_on.stage_change} onChange={(v) => setStop({ stage_change: v })} label="A deal for the contact changes stage" />
            <Check checked={s.settings.stop_on.deal_closed} onChange={(v) => setStop({ deal_closed: v })} label="A deal for the contact is won or lost" />
            <p className="muted small">Unsubscribing, Do Not Disturb and revoked consent always stop the sequence.</p>
            {hasMail && (
              <>
                {s.mode === 'marketing' ? (
                  <p className="muted small">A marketing sequence always adds the unsubscribe link to every email. Only 1:1 correspondence may omit it.</p>
                ) : (
                  <Check checked={s.settings.footer} onChange={(v) => setS({ ...s, settings: { ...s.settings, footer: v } })} label="Include unsubscribe link at the bottom of every email" />
                )}
                <Check checked={s.settings.shared_mailbox} onChange={(v) => setS({ ...s, settings: { ...s.settings, shared_mailbox: v } })} label="Without a personal mailbox, send from the sub-account shared mailbox" />
              </>
            )}
          </Section>
        </MoreFields>
      </div>
    </Modal>
  );
}

function EnrollDialog({ seq, onClose, onDone }: { seq: any; onClose: () => void; onDone: () => void }) {
  const tags = useLoad(() => api.get<any[]>('/api/tags'), []);
  const lists = useLoad(() => api.get<any[]>('/api/smart-lists'), []);
  const [by, setBy] = useState<'tag' | 'list'>('tag');
  const [tag, setTag] = useState('');
  const [list, setList] = useState('');
  const [res, setRes] = useState<any>();
  const go = async () => {
    const r = await act(() => api.post(`/api/sequences/${seq.id}/enroll`, by === 'tag' ? { tag, source: `Tag ${tag}` } : { smart_list_id: list, source: 'List' }));
    if (r) setRes(r);
  };
  return (
    <Modal title={`Enrol contacts: ${seq.name}`} className="sales-modal" onClose={onClose} footer={res ? <button className="btn" onClick={onDone}>Done</button> : <button className="btn" disabled={by === 'tag' ? !tag : !list} onClick={go}>Enrol</button>}>
      {!res ? (
        <>
          <p className="muted">Mails go from your mailbox within your send windows. Contacts without an email address, with Do Not Disturb, or (for marketing) without consent are skipped and listed.</p>
          <Select value={by} onChange={(v) => setBy(v as 'tag' | 'list')} options={[['tag', 'Contacts with a tag'], ['list', 'Saved list']]} />
          {by === 'tag' ? <Select value={tag} onChange={setTag} placeholder="Select tag" options={(tags.data ?? []).map((t: any) => t.name)} /> : <Select value={list} onChange={setList} placeholder="Choose list…" options={(lists.data ?? []).map((l: any) => [l.id, l.name] as [string, string])} />}
        </>
      ) : (
        <>
          <p>
            <b>{res.enrolled}</b> enrolled{res.skipped?.length ? `, ${res.skipped.length} skipped` : ''}.
          </p>
          {res.skipped?.slice(0, 20).map((x: any) => (
            <div key={x.contact_id} className="small muted">
              {x.reason}
            </div>
          ))}
        </>
      )}
    </Modal>
  );
}

function StepStats({ seq }: { seq: any }) {
  return (
    <div className="table-wrap">
      <table className="sales-table">
        <thead>
          <tr>
            <th>Step</th>
            <th className="r">Sent</th>
            <th className="r">Opened</th>
            <th className="r">Replies</th>
          </tr>
        </thead>
        <tbody>
          {seq.stats.steps.map((st: any, i: number) => {
            const def = seq.steps.find((x: any) => x.id === st.id);
            return (
              <Fragment key={st.id}>
                <tr>
                  <td>
                    {i + 1}. {STEP_TYPES.find(([k]) => k === st.type)?.[1]}
                    <div className="muted small">{def?.subject || def?.title || '(Reply in thread)'}</div>
                  </td>
                  <td className="r">{st.type === 'email' ? st.sent : `${st.tasks} tasks`}</td>
                  <td className="r">{st.type === 'email' ? st.opened : '–'}</td>
                  <td className="r">{st.type === 'email' ? st.replied : '–'}</td>
                </tr>
                {st.variants.length > 1 &&
                  st.variants.map((v: any) => (
                    <tr key={`${st.id}-${v.id}`}>
                      <td className="muted small" style={{ paddingLeft: 28 }}>
                        {v.label}
                      </td>
                      <td className="r small">{v.sent}</td>
                      <td className="r small">
                        {v.opened} <span className="muted">({rate(v.open_rate)})</span>
                      </td>
                      <td className="r small">
                        {v.replied} <span className="muted">({rate(v.reply_rate)})</span>
                      </td>
                    </tr>
                  ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SequenceDetail({ id, tokens, onClose, onChanged }: { id: string; tokens: string[]; onClose: () => void; onChanged: () => void }) {
  const seq = useLoad(() => api.get<any>(`/api/sequences/${id}`), [id]);
  const [status, setStatus] = useState('');
  const enr = useLoad(() => api.get<any[]>(`/api/sequences/${id}/enrollments${status ? `?status=${status}` : ''}`), [id, status]);
  const [edit, setEdit] = useState(false);
  const [enroll, setEnroll] = useState(false);
  const s = seq.data;
  if (!s) return <Modal title="Sequence" className="sales-modal" onClose={onClose}>{seq.error ? <p className="error">{seq.error}</p> : <Spinner />}</Modal>;
  if (edit) return <SequenceEditor seq={s} tokens={tokens} onClose={() => setEdit(false)} onSaved={() => (setEdit(false), seq.reload(), onChanged())} />;
  if (enroll) return <EnrollDialog seq={s} onClose={() => setEnroll(false)} onDone={() => (setEnroll(false), seq.reload(), enr.reload(), onChanged())} />;
  const st = s.stats;
  const [label, tone] = STATUS[s.status] ?? ['', 'gray'];
  const setState = async (next: string) => (await act(() => api.patch(`/api/sequences/${id}`, { status: next }), next === 'active' ? 'Sequence activated' : 'Sequence paused')) && (seq.reload(), onChanged());
  return (
    <Modal
      title={s.name}
      wide
      className="sales-modal"
      onClose={onClose}
      footer={
        <>
          <button className="btn danger" onClick={async () => confirmAsk('Delete sequence with all enrollments and stats?') && (await act(() => api.del(`/api/sequences/${id}`), 'Deleted')) && (onChanged(), onClose())}>
            Delete
          </button>
          <button className="btn secondary" onClick={() => setEdit(true)}>
            Edit
          </button>
          <button className="btn secondary" disabled={s.status !== 'active'} onClick={() => setEnroll(true)} data-tour="seq-enroll">
            Enroll contacts
          </button>
          {s.status === 'active' ? (
            <button className="btn" onClick={() => setState('paused')}>
              Pause
            </button>
          ) : (
            <button className="btn" onClick={() => setState('active')} data-tour="seq-activate">
              Aktivieren
            </button>
          )}
        </>
      }
    >
      <div className="sales-bar">
        <Badge tone={tone}>{label}</Badge>
        <Badge tone={s.mode === 'individual' ? 'purple' : 'blue'}>{s.mode === 'individual' ? '1:1 correspondence' : 'Marketing'}</Badge>
        {s.mode === 'individual' && s.legal_ack_at && <span className="muted small">confirmed on {d(s.legal_ack_at)}</span>}
      </div>
      <SortableGrid id="seq-stats" className="sales-stats" data-tour="seq-stats">
        <div><b>{st.enrolled}</b><span>Enrolled · {st.active + st.waiting} active</span></div>
        <div><b>{st.sent}</b><span>Emails sent</span></div>
        <div><b>{rate(st.open_rate)}</b><span>Opens (real people only)</span></div>
        <div><b>{rate(st.reply_rate)}</b><span>Replies · {st.replied}</span></div>
        <div><b>{rate(st.meeting_rate)}</b><span>Meetings · {st.meetings}</span></div>
      </SortableGrid>
      {st.sent > 0 && st.open_tracking.on < st.open_tracking.senders && <p className="note-box warn">Opens are only counted when the sender mailbox has “Track opens and clicks” enabled (Settings → Email & SMS).</p>}
      {Object.keys(st.stopped_by).length > 0 && (
        <p className="muted small">
          Stopped because: {Object.entries(st.stopped_by).map(([k, n]) => `${s.stop_labels[k] ?? k} (${n})`).join(' · ')}
        </p>
      )}
      <Section title="Steps">
        <StepStats seq={s} />
      </Section>
      <Section
        title="Enrollments"
        actions={
          <div style={{ width: 200 }}>
            <Select value={status} onChange={setStatus} placeholder="All" options={Object.entries(ENROLL_LABEL)} />
          </div>
        }
      >
        {!enr.data ? (
          <Spinner />
        ) : enr.data.length === 0 ? (
          <Empty>Nobody enrolled in this sequence yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="sales-table stack">
              <thead>
                <tr>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Next step</th>
                  <th>Sender</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {enr.data.map((e: any) => (
                  <tr key={e.id}>
                    <td data-label="Contact">
                      <a href={`/app/contacts/${e.contact_id}`}>{name(e)}</a>
                      <div className="muted small">{e.email}</div>
                    </td>
                    <td data-label="Status">
                      <Badge tone={ENROLL_TONE[e.status]}>{ENROLL_LABEL[e.status]}</Badge>
                      {e.stop_label && <div className="muted small">{e.stop_label}</div>}
                    </td>
                    <td data-label="Next step">{e.status === 'active' ? `Step ${e.step_index + 1} of ${e.step_total} · ${dt(e.next_at)}` : e.status === 'waiting' ? e.note : '–'}</td>
                    <td data-label="Sender">{e.user_name ?? '–'}</td>
                    <td className="r">
                      {(e.status === 'active' || e.status === 'waiting') && (
                        <button className="btn small secondary" onClick={async () => (await act(() => api.post(`/api/sequence-enrollments/${e.id}/stop`, {}), 'Ended')) && (enr.reload(), seq.reload())}>
                          Stop
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </Modal>
  );
}

export function SalesSequences() {
  const list = useLoad(() => api.get<any[]>('/api/sequences'), []);
  const cfg = useLoad(() => api.get<any>('/api/sequence-settings'), []);
  const [open, setOpen] = useState<string | null>(null);
  const [create, setCreate] = useState(false);
  const [limit, setLimit] = useState<string>('');
  const tokens: string[] = cfg.data?.tokens ?? [];
  const mb = cfg.data?.my_mailbox;
  return (
    <div data-tour="seq-list">
      <div className="sales-bar">
        {mb && (
          <span className="muted">
            {mb.connected ? (
              <>
                Your mailbox: <b>{mb.address}</b> {mb.tracking ? '· Opens are counted' : '· Open tracking off'}
              </>
            ) : (
              <>
                You have not connected a mailbox yet – <a href="/app/settings">Settings → Email &amp; SMS</a>. Sequences with emails send from your own mailbox.
              </>
            )}
          </span>
        )}
        <span className="grow" />
        <button className="btn" onClick={() => setCreate(true)} data-tour="seq-new">
          + New sequence
        </button>
      </div>
      {cfg.data?.can_configure && (
        <div className="sales-bar">
          <label className="row" style={{ alignItems: 'center', gap: 8, margin: 0 }}>
            <span className="muted">Daily limit per person (emails from sequences):</span>
            <input type="number" min={0} max={cfg.data.max_daily_limit} value={limit === '' ? cfg.data.daily_limit : limit} onChange={(e) => setLimit(e.target.value)} style={{ width: 96 }} aria-label="Daily limit" />
          </label>
          <button className="btn secondary" disabled={limit === ''} onClick={async () => (await act(() => api.put('/api/sequence-settings', { daily_limit: Number(limit) }), 'Daily limit saved')) && (setLimit(''), cfg.reload())}>
            Save
          </button>
        </div>
      )}
      {!list.data ? (
        <Spinner />
      ) : list.data.length === 0 ? (
        <Empty action={<button className="btn" onClick={() => setCreate(true)}>Create first sequence</button>}>With sequences you reach new contacts in several steps – email, call, LinkedIn – and stop automatically as soon as someone replies.</Empty>
      ) : (
        <div className="table-wrap">
          <table className="sales-table stack">
            <thead>
              <tr>
                <th>Sequence</th>
                <th>Status</th>
                <th className="r">Steps</th>
                <th className="r">Enrolled</th>
                <th className="r">Sent</th>
                <th className="r">Replies</th>
                <th className="r">Meetings</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((s) => (
                <tr key={s.id} className="click" onClick={() => setOpen(s.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(s.id)}>
                  <td data-label="Sequence">
                    <b>{s.name}</b>
                    {s.mode === 'individual' && <span className="muted small"> · 1:1 correspondence</span>}
                  </td>
                  <td data-label="Status">
                    <Badge tone={STATUS[s.status]?.[1] ?? 'gray'}>{STATUS[s.status]?.[0]}</Badge>
                  </td>
                  <td className="r" data-label="Steps">{s.steps}</td>
                  <td className="r" data-label="Enrolled">
                    {s.enrolled} <span className="muted small">({s.active} active)</span>
                  </td>
                  <td className="r" data-label="Sent">{s.sent}</td>
                  <td className="r" data-label="Replies">{s.replied}</td>
                  <td className="r" data-label="Meetings">{s.meetings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {create && <SequenceEditor tokens={tokens} onClose={() => setCreate(false)} onSaved={(s) => (setCreate(false), list.reload(), setOpen(s.id))} />}
      {open && <SequenceDetail id={open} tokens={tokens} onClose={() => setOpen(null)} onChanged={list.reload} />}
    </div>
  );
}

/** For the contact page: put this person into a running sequence. */
export function EnrollContact({ contactId, onClose, onDone }: { contactId: string; onClose: () => void; onDone: () => void }) {
  const list = useLoad(() => api.get<any[]>('/api/sequences'), []);
  const [sid, setSid] = useState('');
  const active = (list.data ?? []).filter((s) => s.status === 'active');
  const go = async () => {
    const r = await act(() => api.post(`/api/sequences/${sid}/enroll`, { contact_ids: [contactId], source: 'Contact page' }));
    if (!r) return;
    if (r.enrolled) toast('Enrolled in sequence');
    else toast(`Not enrolled: ${r.skipped?.[0]?.reason ?? 'unknown'}`);
    onDone();
  };
  return (
    <Modal title="Enrol in sequence" className="sales-modal" onClose={onClose} footer={<button className="btn" disabled={!sid} onClick={go}>Enrol</button>}>
      {!list.data ? <Spinner /> : active.length === 0 ? <p className="muted">There is no active sequence yet. Create one under Sales → Sequences and activate it.</p> : <Select value={sid} onChange={setSid} placeholder="Choose sequence…" options={active.map((s) => [s.id, s.name] as [string, string])} />}
    </Modal>
  );
}
