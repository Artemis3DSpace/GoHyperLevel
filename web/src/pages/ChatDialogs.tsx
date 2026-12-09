import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import './collab.css';
import { ago, api } from '../api';
import { Check as CheckBox, Empty, Field, Input, Select, Spinner, act, confirmAsk, useLoad } from '../ui';
import { Avatar, Dialog, Snippet, useDebounced, useEscape, useFocusReturn, type CardStore, type Person } from './CollabKit';
import { MessageView, Composer, upsertMsg, type Chan, type Me, type Msg } from './ChatParts';
import { useT } from '../i18n';

/** Team-Chat dialogs (channels, direct messages, settings) and the side panels (thread, pins, search). */

export interface Bus {
  on: (fn: (event: string, data: any) => void) => () => void;
}
export interface PersonRow extends Person {
  admin: boolean;
  online: boolean;
  me: boolean;
}

// --- people chips ----------------------------------------------------------------------------------------------------------------

function PeoplePick({ people, value, onChange, max }: { people: PersonRow[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const t = useT('collab');
  return (
    <div className="ck-people" role="group" aria-label={t('People')}>
      {people.map((p) => (
        <label key={p.id}>
          <input
            type="checkbox"
            checked={value.includes(p.id)}
            disabled={!value.includes(p.id) && max !== undefined && value.length >= max}
            onChange={(e) => onChange(e.target.checked ? [...value, p.id] : value.filter((x) => x !== p.id))}
          />
          <Avatar name={p.name} size={20} online={p.online} /> {p.name}
        </label>
      ))}
      {!people.length && <span className="muted small">{t('No other people in this sub-account.')}</span>}
    </div>
  );
}

// --- new channel / direct message -------------------------------------------------------------------------------------------------

export function NewChannelDialog({ me, people, onCreated, onClose }: { me: Me; people: PersonRow[]; onCreated: (c: Chan) => void; onClose: () => void }) {
  const t = useT('collab');
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [kind, setKind] = useState<'public' | 'private'>('public');
  const [scope, setScope] = useState<'location' | 'agency'>('location');
  const [members, setMembers] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    const r = await act(() => api.post('/api/team-chat/channels', { name, topic, kind, scope, members: kind === 'private' ? members : [] }), t('Channel created'));
    setBusy(false);
    if (r) onCreated(r);
  };
  return (
    <Dialog
      title={t('New channel')}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            {t('Cancel')}
          </button>
          <button className="btn" disabled={busy || name.trim().length < 2} onClick={create}>
            {t('Create channel')}
          </button>
        </>
      }
    >
      <Field label="Name" hint={t('Lower-case letters, digits and hyphens – e.g. sales or project-miller.')}>
        <Input value={name} onChange={setName} maxLength={40} placeholder={t('e.g. sales')} />
      </Field>
      <Field label={t('Topic (optional)')}>
        <Input value={topic} onChange={setTopic} maxLength={250} placeholder={t('What is this about?')} />
      </Field>
      <Field label={t('Who may read along?')}>
        <Select
          value={kind}
          onChange={(v) => setKind(v as 'public' | 'private')}
          options={[
            ['public', t('Public – everyone in the team can join and read along')],
            ['private', t('Private – only invited people (the agency cannot see it either)')],
          ]}
        />
      </Field>
      {me.admin && (
        <Field label={t('Applies to')} hint={t('An agency channel appears in all sub-accounts – for the agency team and invited people who work across projects.')}>
          <Select
            value={scope}
            onChange={(v) => setScope(v as 'location' | 'agency')}
            options={[
              ['location', t('This sub-account')],
              ['agency', t('The whole agency')],
            ]}
          />
        </Field>
      )}
      {kind === 'private' && (
        <Field label={t('Invite members')}>
          <PeoplePick people={people.filter((p) => !p.me)} value={members} onChange={setMembers} />
        </Field>
      )}
    </Dialog>
  );
}

export function NewDmDialog({ people, onOpened, onClose }: { people: PersonRow[]; onOpened: (c: Chan) => void; onClose: () => void }) {
  const t = useT('collab');
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    const r = await act(() => api.post('/api/team-chat/dms', { user_ids: sel }));
    setBusy(false);
    if (r) onOpened(r);
  };
  return (
    <Dialog
      title={t('New direct message')}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            {t('Cancel')}
          </button>
          <button className="btn" disabled={busy || !sel.length} onClick={open}>
            {sel.length > 1 ? t('Open group') : t('Open conversation')}
          </button>
        </>
      }
    >
      <p className="muted small" style={{ marginTop: 0 }}>
        {t('Choose a person – or several (up to 8) for a group. Only the participants read direct messages, not even agency admins.')}
      </p>
      <PeoplePick people={people.filter((p) => !p.me)} value={sel} onChange={setSel} max={7} />
    </Dialog>
  );
}

// --- channel settings -----------------------------------------------------------------------------------------------------------------

export function ChannelSettingsDialog({ ch, me, people, slack, onChanged, onLeft, onClose }: { ch: Chan; me: Me; people: PersonRow[]; slack: boolean; onChanged: () => void; onLeft: () => void; onClose: () => void }) {
  const t = useT('collab');
  const info = useLoad<{ members: { id: string; name: string; role: string }[] }>(() => api.get(`/api/team-chat/channels/${ch.id}`), [ch.id]);
  const direct = ch.kind === 'dm' || ch.kind === 'group';
  const [name, setName] = useState(ch.name);
  const [topic, setTopic] = useState(ch.topic);
  const [archived, setArchived] = useState(ch.archived);
  const [mirror, setMirror] = useState(ch.slack_mirror);
  const [notify, setNotify] = useState<string>(ch.notify || (direct ? 'all' : 'mentions'));
  const [add, setAdd] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const members = info.data?.members ?? [];
  const candidates = people.filter((p) => !members.some((m) => m.id === p.id));
  const manage = ch.can.manage && !direct;
  const save = async () => {
    setBusy(true);
    const body: Record<string, unknown> = { name, topic, archived };
    if (slack && ch.scope === 'location') body.slack_mirror = mirror;
    const r = await act(() => api.patch(`/api/team-chat/channels/${ch.id}`, body), t('Saved'));
    setBusy(false);
    if (r) {
      onChanged();
      onClose();
    }
  };
  return (
    <Dialog
      title={direct ? t('Conversation') : t('Channel {name}', { name: ch.label })}
      onClose={onClose}
      wide
      footer={
        <>
          {ch.joined && (
            <button
              className="btn secondary small"
              style={{ marginRight: 'auto' }}
              onClick={async () => {
                if (!confirmAsk(direct ? t('Leave this conversation? It disappears from your list.') : t('Leave “{name}”?', { name: ch.label }))) return;
                if (await act(() => api.post(`/api/team-chat/channels/${ch.id}/leave`, {}), t('Leave'))) onLeft();
              }}
            >
              {t('Leave')}
            </button>
          )}
          <button className="btn secondary" onClick={onClose}>
            {t('Close')}
          </button>
          {manage && (
            <button className="btn" disabled={busy} onClick={save}>
              {t('Save')}
            </button>
          )}
        </>
      }
    >
      {ch.joined && (
        <Field label={t('Notifications for you')} hint={t('Direct messages and mentions always notify you unless “Muted” is chosen.')}>
          <Select
            value={notify}
            onChange={async (v) => {
              setNotify(v);
              if (await act(() => api.patch(`/api/team-chat/channels/${ch.id}`, { notify: v }), t('Saved'))) onChanged();
            }}
            options={[
              ['all', t('All messages')],
              ['mentions', t('Mentions only')],
              ['none', t('Muted')],
            ]}
          />
        </Field>
      )}
      {manage && (
        <>
          <Field label="Name">
            <Input value={name} onChange={setName} maxLength={40} />
          </Field>
          <Field label={t('Topic')}>
            <Input value={topic} onChange={setTopic} maxLength={250} />
          </Field>
          {slack && ch.scope === 'location' && (
            <CheckBox checked={mirror} onChange={setMirror} label={t('Also mirror new messages to Slack (one direction only: chat → Slack)')} />
          )}
          <CheckBox checked={archived} onChange={setArchived} label={t('Archive the channel (stays readable, nobody can write any more)')} />
        </>
      )}
      {!manage && !direct && ch.topic && <p className="muted">{ch.topic}</p>}
      <h3 style={{ margin: '14px 0 6px' }}>{t('Members (')}{members.length || ch.member_count})</h3>
      {info.loading ? (
        <Spinner />
      ) : (
        <div className="ck-list tc-members">
          {members.map((m) => (
            <div key={m.id}>
              <Avatar name={m.name} size={26} online={people.find((p) => p.id === m.id)?.online} />
              <span className="ck-grow">
                {m.name} {m.id === me.id && <span className="muted">{t('(you)')}</span>} {m.role === 'owner' && !direct && <span className="badge blue">{t('Owner')}</span>}
              </span>
              {ch.kind !== 'dm' && (ch.kind !== 'public' || ch.scope === 'agency') && (ch.can.manage || m.id === me.id) && m.id !== me.id && (
                <button
                  className="icon-btn"
                  aria-label={t('Remove {name}', { name: m.name })}
                  onClick={async () => {
                    if (!confirmAsk(t('Remove {name} from the channel?', { name: m.name }))) return;
                    if (await act(() => api.del(`/api/team-chat/channels/${ch.id}/members/${m.id}`), t('Removed'))) {
                      void info.reload();
                      onChanged();
                    }
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {ch.kind !== 'dm' && (ch.kind !== 'public' || ch.scope === 'agency') && (ch.joined || ch.can.manage) && candidates.length > 0 && (
        <>
          <h3 style={{ margin: '14px 0 6px' }}>{t('Add people')}</h3>
          <PeoplePick people={candidates} value={add} onChange={setAdd} />
          <button
            className="btn small"
            style={{ marginTop: 8 }}
            disabled={!add.length}
            onClick={async () => {
              if (await act(() => api.post(`/api/team-chat/channels/${ch.id}/members`, { user_ids: add }), t('Added'))) {
                setAdd([]);
                void info.reload();
                onChanged();
              }
            }}
          >
            {t('Add')}
          </button>
        </>
      )}
      {ch.kind === 'public' && ch.scope !== 'agency' && <p className="muted small">{t('Anyone in the team can join public channels – no invitation needed.')}</p>}
      {ch.kind === 'public' && ch.scope === 'agency' && <p className="muted small">{t('This agency channel is open to the agency; other people only see it once they have been added.')}</p>}
      {manage && ch.role === 'owner' && (
        <div style={{ marginTop: 16 }}>
          <button
            className="btn danger small"
            onClick={async () => {
              if (!confirmAsk(t('Delete channel “{name}” with all messages and files permanently?', { name: ch.label }))) return;
              if (await act(() => api.del(`/api/team-chat/channels/${ch.id}`), t('Channel deleted'))) onLeft();
            }}
          >
            {t('Delete channel')}
          </button>
        </div>
      )}
    </Dialog>
  );
}

// --- chat settings (retention) -----------------------------------------------------------------------------------------------------------

export function ChatSettingsDialog({ me, onClose }: { me: Me; onClose: () => void }) {
  const t = useT('collab');
  const [scope, setScope] = useState<'location' | 'agency'>('location');
  const s = useLoad<{ retention_days: number; choices: number[]; can_edit: boolean }>(() => api.get(`/api/team-chat/settings${scope === 'agency' ? '?scope=agency' : ''}`), [scope]);
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => setDays(null), [scope]);
  const value = days ?? s.data?.retention_days ?? 0;
  const label = (n: number) => (n === 0 ? t('Keep indefinitely') : n === 365 ? t('1 year') : t.plural(n, { other: '{n} days' }));
  return (
    <Dialog
      title={t('Chat settings')}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            {t('Close')}
          </button>
          {s.data?.can_edit && (
            <button
              className="btn"
              disabled={days === null}
              onClick={async () => {
                if (value > 0 && !confirmAsk(t('Messages older than {age} are deleted permanently on a regular basis (pinned ones stay). Continue?', { age: label(value) }))) return;
                if (await act(() => api.put(`/api/team-chat/settings${scope === 'agency' ? '?scope=agency' : ''}`, { retention_days: value }), t('Saved'))) onClose();
              }}
            >
              {t('Save')}
            </button>
          )}
        </>
      }
    >
      {me.admin && (
        <div className="tabs">
          <button className={scope === 'location' ? 'on' : ''} onClick={() => setScope('location')}>
            {t('This sub-account')}
          </button>
          <button className={scope === 'agency' ? 'on' : ''} onClick={() => setScope('agency')}>
            {t('Agency channels')}
          </button>
        </div>
      )}
      {s.loading ? (
        <Spinner />
      ) : (
        <Field label={t('Message retention')} hint={t('Older messages and their files are deleted automatically. Pinned messages stay. This applies to all channels and direct messages of this area.')}>
          <Select value={String(value)} onChange={(v) => setDays(Number(v))} options={(s.data?.choices ?? [0, 30, 90, 180, 365]).map((n) => [String(n), label(n)] as [string, string])} />
        </Field>
      )}
      {s.data && !s.data.can_edit && <p className="muted small">{t('Whoever may manage the sub-account’s settings changes this.')}</p>}
    </Dialog>
  );
}

// --- keep a message as a note on a contact --------------------------------------------------------------------------------------------------

export function NoteDialog({ msg, onClose }: { msg: Msg; onClose: () => void }) {
  const t = useT('collab');
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim(), 200);
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => {
    if (dq.length < 2) return setRows(null);
    let live = true;
    api
      .get(`/api/contacts?q=${encodeURIComponent(dq)}&limit=8`)
      .then((r) => live && setRows(r.contacts ?? []))
      .catch(() => live && setRows([]));
    return () => {
      live = false;
    };
  }, [dq]);
  const nm = (c: any) => [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || c.phone || 'Contact';
  return (
    <Dialog title={t('Save as a note on a contact')} onClose={onClose}>
      <p className="muted small" style={{ marginTop: 0 }}>
        {t('The message is stored as an internal note on the contact – visible to everyone who sees the contact.')}
      </p>
      <blockquote className="muted" style={{ margin: '0 0 12px', borderLeft: '3px solid var(--line)', paddingLeft: 10 }}>
        {msg.text.slice(0, 240)}
      </blockquote>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search contacts (name, email, phone)')} aria-label={t('Find contact')} />
      <div className="ck-pick-list">
        {rows === null && dq.length >= 2 && <Spinner />}
        {rows?.length === 0 && <p className="muted">{t('No contact found.')}</p>}
        {rows?.map((c) => (
          <button
            key={c.id}
            onClick={async () => {
              if (await act(() => api.post(`/api/team-chat/messages/${msg.id}/note`, { contact_id: c.id }), t('Note saved on {name}', { name: nm(c) }))) onClose();
            }}
          >
            <b>{nm(c)}</b>
            <span className="muted small">{[c.company, c.email].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

// --- panels -------------------------------------------------------------------------------------------------------------------------------------------

function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  const t = useT('collab');
  return (
    <div className="tc-panel-head">
      <h3>{title}</h3>
      <button className="icon-btn" onClick={onClose} aria-label={t('Close')}>
        ✕
      </button>
    </div>
  );
}

export function ThreadPanel({ ch, me, parentId, people, store, bus, onClose, onNote, onParentChange }: { ch: Chan; me: Me; parentId: string; people: Person[]; store: CardStore; bus: Bus; onClose: () => void; onNote: (m: Msg) => void; onParentChange: (m: Msg) => void }) {
  const t = useT('collab');
  useFocusReturn();
  useEscape(onClose);
  const [parent, setParent] = useState<Msg | null>(null);
  const [replies, setReplies] = useState<Msg[]>([]);
  const [err, setErr] = useState('');
  const body = useRef<HTMLDivElement>(null);
  const load = async () => {
    try {
      const r = await api.get(`/api/team-chat/messages/${parentId}/thread`);
      setParent(r.parent);
      setReplies(r.replies);
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  useEffect(() => {
    setParent(null);
    setReplies([]);
    void load();
  }, [parentId]);
  useEffect(
    () =>
      bus.on((ev, d) => {
        if (ev === 'hello') return void load();
        if (ev === 'message' && d.thread_id === parentId) setReplies((l) => upsertMsg(l, d));
        else if (ev === 'message-edit') {
          if (d.id === parentId) setParent(d);
          else setReplies((l) => (l.some((x) => x.id === d.id) ? upsertMsg(l, d) : l));
        } else if (ev === 'message-delete' && d.message) {
          if (d.id === parentId) setParent(d.message);
          else setReplies((l) => (l.some((x) => x.id === d.id) ? upsertMsg(l, d.message) : l));
        } else if (ev === 'reaction') {
          setParent((p) => (p && p.id === d.message_id ? { ...p, reactions: d.reactions } : p));
          setReplies((l) => l.map((x) => (x.id === d.message_id ? { ...x, reactions: d.reactions } : x)));
        }
      }),
    [bus, parentId],
  );
  useEffect(() => {
    const el = body.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [replies.length]);
  return (
    <aside className="tc-panel" aria-label={t('Thread')} data-tour="chat-thread">
      <PanelHead title={t('Thread')} onClose={onClose} />
      <div className="tc-panel-body" ref={body}>
        {err && <p className="muted">{err}</p>}
        {!parent && !err && <Spinner />}
        {parent && (
          <>
            <MessageView m={parent} cont={false} ch={ch} me={me} store={store} mode="thread" onChange={(m) => (setParent(m), onParentChange(m))} onNote={onNote} />
            <div className="tc-day">
              {t.plural(replies.length, { one: '{n} Antwort', other: '{n} replies' })}
            </div>
            {replies.map((m, i) => (
              <MessageView key={m.id} m={m} cont={i > 0 && replies[i - 1].author.id === m.author.id && !replies[i - 1].deleted && Date.parse(m.created_at) - Date.parse(replies[i - 1].created_at) < 300_000} ch={ch} me={me} store={store} mode="thread" onChange={(x) => setReplies((l) => upsertMsg(l, x))} onNote={onNote} />
            ))}
          </>
        )}
      </div>
      {parent && !parent.deleted && <Composer ch={ch} threadId={parentId} people={people} onPosted={(ms) => setReplies((l) => ms.reduce((acc, m) => upsertMsg(acc, m), l))} placeholder={t('Reply in thread …')} autoFocus />}
    </aside>
  );
}
export function PinsPanel({ ch, me, store, onClose, onJump }: { ch: Chan; me: Me; store: CardStore; onClose: () => void; onJump: (m: Msg) => void }) {
  const t = useT('collab');
  useFocusReturn();
  useEscape(onClose);
  const list = useLoad<Msg[]>(() => api.get(`/api/team-chat/channels/${ch.id}/pins`), [ch.id]);
  return (
    <aside className="tc-panel" aria-label={t('Pinned messages')}>
      <PanelHead title={t('Pinned')} onClose={onClose} />
      <div className="tc-panel-body">
        {list.loading && <Spinner />}
        {!list.loading && !list.data?.length && <Empty>{t('Nothing pinned yet. Use “…” on a message to pin it at the top.')}</Empty>}
        {list.data?.map((m) => (
          <div key={m.id} style={{ marginBottom: 8 }}>
            <MessageView m={m} cont={false} ch={ch} me={me} store={store} mode="pins" onChange={(x) => list.setData((l) => (x.pinned ? l?.map((y) => (y.id === x.id ? x : y)) : l?.filter((y) => y.id !== x.id)))} />
            <button className="btn small ghost" onClick={() => onJump(m)}>
              {t('Jump to message')}
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}

export function SearchPanel({ q, onClose, onOpen }: { q: string; onClose: () => void; onOpen: (hit: any) => void }) {
  const t = useT('collab');
  useFocusReturn();
  useEscape(onClose);
  const res = useLoad<any[]>(() => api.get(`/api/team-chat/search?q=${encodeURIComponent(q)}`), [q]);
  return (
    <aside className="tc-panel" aria-label={t('Search results')} data-tour="chat-search-results">
      <PanelHead title={t('Search: {q}', { q })} onClose={onClose} />
      <div className="tc-panel-body">
        {res.loading && <Spinner />}
        {res.error && <p className="muted">{res.error}</p>}
        {!res.loading && !res.error && !res.data?.length && <Empty>{t('No message found.')}</Empty>}
        {res.data?.map((h) => (
          <button key={h.id} className="tc-hitrow" onClick={() => onOpen(h)}>
            <b>{h.channel}</b>
            <span className="tc-time">
              {h.author} · {ago(h.created_at)}
            </span>
            <div className="ck-snip">
              <Snippet text={h.snippet} />
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}

