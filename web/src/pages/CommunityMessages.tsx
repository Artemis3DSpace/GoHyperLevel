import { useState } from 'react';
import { ago, api } from '../api';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, Textarea, act, confirmAsk, useLoad } from '../ui';
import { CopyField, MemberPick, NumberField, Sec, Sub, run } from './CommunityParts';

/**
 * Community → Nachrichten: the team's inbox (members write to the team, the team writes to members), reported messages, admins and
 * moderators among the members, and the member features of the group (messages, directory, map, online, video, live server).
 * Server side: modules/community-dm.ts, community-ext.ts.
 */

export function MessagesTab({ group, onChange }: { group: any; onChange: () => void }) {
  const [sub, setSub] = useState('inbox');
  const reports = useLoad(() => api.get<any[]>('/api/community/dm-reports'), []);
  return (
    <div className="cma" data-tour="community-messages">
      <Sub
        value={sub}
        onChange={setSub}
        tabs={[
          ['inbox', 'Postfach'],
          ['reports', `Reported messages${reports.data?.length ? ` (${reports.data.length})` : ''}`],
          ['team', 'Admins & Moderatoren'],
          ['features', 'Member features'],
        ]}
      />
      {sub === 'inbox' && <Inbox group={group} />}
      {sub === 'reports' && <Reports list={reports} />}
      {sub === 'team' && <Staff group={group} onChange={onChange} />}
      {sub === 'features' && <Features group={group} />}
    </div>
  );
}

// --- inbox ---------------------------------------------------------------------------------------------------------------------
function Inbox({ group }: { group: any }) {
  const threads = useLoad(() => api.get<any[]>('/api/community/messages'), []);
  const [open, setOpen] = useState<any>(null);
  const [pick, setPick] = useState(false);
  if (!threads.data) return <Spinner />;
  return (
    <>
      <div className="cma-grid">
        <Sec title="Conversations with the team" lead="Members write to the team via “Message the team” in the members’ area. Here you see everything they write." right={<button className="btn" onClick={() => setPick(true)}>+ New message</button>}>
          {threads.data.length ? (
            <ul className="cma-list">
              {threads.data.map((t) => (
                <li key={t.thread_id}>
                  <div className="grow">
                    <div>
                      <strong>{t.name}</strong> {t.unread > 0 && <Badge tone="red">{t.unread} neu</Badge>}
                    </div>
                    <div className="muted small">
                      {t.email} · {ago(t.last_message_at)}
                    </div>
                    <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.last_preview}
                    </div>
                  </div>
                  <button className="btn small" onClick={() => setOpen(t)}>
                    Open
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No messages yet.</p>
          )}
        </Sec>
      </div>
      {open && <Thread contact={open} onClose={() => (setOpen(null), void threads.reload())} />}
      {pick && (
        <Modal title="New message to a member" onClose={() => setPick(false)}>
          <MemberPick group={group} onPick={(m) => (setPick(false), setOpen({ contact_id: m.contact_id, name: m.display_name || m.email, email: m.email }))} />
        </Modal>
      )}
    </>
  );
}

function Thread({ contact, onClose }: { contact: any; onClose: () => void }) {
  const t = useLoad(() => api.get<any>(`/api/community/messages/${contact.contact_id}`), [contact.contact_id]);
  const [body, setBody] = useState('');
  const [from, setFrom] = useState('');
  const send = async () => {
    if (await act(() => api.post(`/api/community/messages/${contact.contact_id}`, { body, from_name: from || undefined }), 'Sent')) {
      setBody('');
      void t.reload();
    }
  };
  return (
    <Modal
      title={`Messages with ${contact.name}`}
      onClose={onClose}
      wide
      footer={
        <button className="btn" disabled={!body.trim()} onClick={send}>
          Send
        </button>
      }
    >
      {!t.data ? (
        <Spinner />
      ) : (
        <div className="cma">
          <div className="cma-thread" role="log" aria-live="polite">
            {t.data.messages.length ? (
              t.data.messages.map((m: any) => (
                <div key={m.id} className={`cma-msg${m.from_team ? ' team' : ''}`}>
                  {m.body}
                  <small>
                    {m.from_team ? m.sender_name : t.data.name} · {ago(m.created_at)}
                  </small>
                </div>
              ))
            ) : (
              <p className="muted">Noch nichts geschrieben.</p>
            )}
          </div>
          <Field label="Your message">
            <Textarea rows={3} value={body} onChange={setBody} autoFocus />
          </Field>
          <Field label="Sender name" hint="Empty = “Team”">
            <Input value={from} maxLength={60} onChange={setFrom} placeholder="Team" />
          </Field>
        </div>
      )}
    </Modal>
  );
}

// --- reported messages -----------------------------------------------------------------------------------------------------------------
function Reports({ list }: { list: ReturnType<typeof useLoad<any[]>> }) {
  if (!list.data) return <Spinner />;
  const settle = (r: any, action: string, ok: string) => run(() => api.patch(`/api/community/dm-reports/${r.id}`, { action }), ok, () => void list.reload());
  return list.data.length ? (
    <div className="cma-grid">
      {list.data.map((r) => (
        <Sec key={r.id} title={`Reported by ${r.reporter.name}`} lead={`${ago(r.created_at)}${r.reason ? ` · “${r.reason}”` : ''}`}>
          <div className="cma-thread" style={{ maxHeight: 200 }}>
            {r.context.map((c: any, i: number) => (
              <div key={i} className={`cma-msg${c.body === r.message.text ? ' team' : ''}`}>
                {c.body}
                <small>{c.sender_name}</small>
              </div>
            ))}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            The message was reported from <strong>{r.sender.name}</strong> ({r.sender.email || 'Team'}).
          </p>
          <div className="cma-actions">
            <button className="btn secondary" onClick={() => settle(r, 'dismiss', 'OK')}>
              In Ordnung
            </button>
            <button className="btn secondary" onClick={() => settle(r, 'remove', 'Message removed')}>
              Remove message
            </button>
            <button className="btn danger" onClick={async () => (await confirmAsk(`${r.sender.name} ban and remove the message?`)) && settle(r, 'ban', 'Blocked')}>
              Ban sender
            </button>
          </div>
        </Sec>
      ))}
    </div>
  ) : (
    <Empty>No reported messages. Members report a message via the menu (⋯) in the conversation.</Empty>
  );
}

// --- admins & moderators ------------------------------------------------------------------------------------------------------------------
function Staff({ group, onChange }: { group: any; onChange: () => void }) {
  const list = useLoad(() => api.get<any[]>(`/api/community/groups/${group.id}/staff`), [group.id]);
  const [adding, setAdding] = useState<string | null>(null);
  const [role, setRole] = useState('moderator');
  return (
    <>
      <div className="cma-grid">
        <Sec title="Admins and moderators" lead="Members with a role have their own “Moderation” page in the members’ area: hide posts and comments, delete or pin them.">
          {!list.data ? (
            <Spinner />
          ) : list.data.length ? (
            <ul className="cma-list">
              {list.data.map((s) => (
                <li key={s.contact_id}>
                  <div className="grow">
                    <strong>{s.name}</strong> <Badge tone={s.role === 'admin' ? 'purple' : 'blue'}>{s.role === 'admin' ? 'Admin' : 'Moderator'}</Badge>
                    <div className="muted small">{s.email}</div>
                  </div>
                  <button className="btn small ghost" onClick={async () => (await confirmAsk(`Remove role from ${s.name}?`)) && run(() => api.del(`/api/community/groups/${group.id}/staff/${s.contact_id}`), 'Rolle entfernt', () => (void list.reload(), onChange()))}>
                    Remove role
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nobody yet. You can appoint any member as a moderator.</p>
          )}
          <div className="cma-actions">
            <button className="btn" onClick={() => setAdding('')}>
              + Assign role
            </button>
          </div>
        </Sec>
      </div>
      {adding !== null && (
        <Modal title="Assign role" onClose={() => setAdding(null)}>
          <Field label="Role">
            <Select value={role} onChange={setRole} options={[['moderator', 'Moderator – moderate content'], ['admin', 'Admin – plus join requests']]} />
          </Field>
          <MemberPick
            group={group}
            onPick={async (m) => {
              if (await act(() => api.post(`/api/community/groups/${group.id}/staff`, { contact_id: m.contact_id, role }), 'Role assigned')) {
                setAdding(null);
                void list.reload();
                onChange();
              }
            }}
          />
        </Modal>
      )}
    </>
  );
}

// --- member features -------------------------------------------------------------------------------------------------------------------------
function Features({ group }: { group: any }) {
  const ext = useLoad(() => api.get<any>(`/api/community/groups/${group.id}/ext`), [group.id]);
  const [f, setF] = useState<any>(null);
  if (ext.data && !f) setF(structuredClone(ext.data));
  if (!f) return <Spinner />;
  const set = (k: string, patch: any) => setF({ ...f, [k]: { ...f[k], ...patch } });
  const save = () => run(() => api.put(`/api/community/groups/${group.id}/ext`, { dms: f.dms, directory: f.directory, map: f.map, online: f.online, video: f.video, live: f.live }), 'Saved');
  return (
    <div className="cma-grid">
      <Sec title="Private messages" lead="Members of a group can message privately, block and report messages. There are limits against spam.">
        <Check checked={f.dms.enabled} onChange={(v) => set('dms', { enabled: v })} label="Allow private messages" />
        <div className="cma-two">
          <NumberField label="Maximum per hour" min={1} max={600} value={f.dms.per_hour} onChange={(v) => set('dms', { per_hour: v ?? 30 })} />
          <NumberField label="New conversations per day" min={1} max={500} value={f.dms.new_per_day} onChange={(v) => set('dms', { new_per_day: v ?? 15 })} />
        </div>
        <div className="cma-actions">
          <button className="btn" onClick={save}>
            Save
          </button>
        </div>
      </Sec>
      <Sec title="Make members visible" lead="Who is here, where are we from? Each member decides what they show (online status, place on the map, activity).">
        <Check checked={f.directory.enabled} onChange={(v) => set('directory', { enabled: v })} label="Member directory with search and level filter" />
        <Check checked={f.online.enabled} onChange={(v) => set('online', { enabled: v })} label="Show “Online now”" />
        <Check checked={f.map.enabled} onChange={(v) => set('map', { enabled: v })} label="Member map (city only, only who allows it; no external map services)" />
        <div className="cma-actions">
          <button className="btn" onClick={save}>
            Save
          </button>
        </div>
      </Sec>
      <Sec title="Videos and live calls" lead="Members may upload videos in posts (up to a size set on your server) or embed them. Live calls run over Jitsi.">
        <Check checked={f.video.upload} onChange={(v) => set('video', { upload: v })} label="Allow video upload in posts (otherwise only links to YouTube, Vimeo, Loom)" />
        <Field label="Own Jitsi server (optional)" hint="Empty = meet.jit.si or your server’s PGHL_JITSI_URL setting. Only https://address – no path.">
          <Input value={f.live.jitsi_url} onChange={(v) => set('live', { jitsi_url: v })} placeholder="https://meet.example.com" />
        </Field>
        <div className="cma-actions">
          <button className="btn" onClick={save}>
            Save
          </button>
        </div>
      </Sec>
      <Sec title="Members app" lead="The members’ area is an installable app (PWA) with your client’s name, colour and logo. Members tap “Install” in the browser.">
        <CopyField value={group.url} label="Group link (to share or as QR code)" />
        <p className="muted small" style={{ marginBottom: 0 }}>
          Name and logo come from the sub-account branding (Agency → Branding). On Android the link opens directly in the app if it is installed as a shortcut – details in docs/community.md.
        </p>
      </Sec>
    </div>
  );
}
