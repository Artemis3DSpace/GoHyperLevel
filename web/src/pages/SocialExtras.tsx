import { useState } from 'react';
import { api, dt } from '../api';
import { useT } from '../i18n';
import { MoreFields } from '../areas/fields';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, Textarea, act, confirmAsk, toast, useLoad } from '../ui';

/**
 * Social Planner → Freigaben (client approval by magic link, modules/social-approval.ts) and → Evergreen (categories of reusable
 * posts on a weekly plan, modules/social-queues.ts) – docs/social-planner.md.
 */

const STATUS_TONE: Record<string, 'gray' | 'green' | 'red' | 'yellow' | 'blue'> = { pending: 'yellow', approved: 'blue', scheduled: 'green', changes: 'yellow', rejected: 'red' };

function ChannelPicks({ channels, value, onChange }: { channels: any[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
      {channels.map((c) => (
        <Check key={c.id} checked={value.includes(c.id)} onChange={(on) => onChange(on ? [...value, c.id] : value.filter((x) => x !== c.id))} label={`${c.name} (${c.label})`} />
      ))}
    </div>
  );
}

export function SocialExtras({ tab, channels }: { tab: string; channels: any[] }) {
  return tab === 'approvals' ? <SocialApprovals channels={channels} /> : <SocialQueues channels={channels} />;
}

function SocialApprovals({ channels }: { channels: any[] }) {
  const t = useT('gaps');
  const list = useLoad(() => api.get<any[]>('/api/social-approvals'), []);
  const [form, setForm] = useState<null | { title: string; posts: { content: string; date: string }[]; integration_ids: string[] }>(null);
  const [link, setLink] = useState('');
  const label: Record<string, string> = { pending: t('Awaiting approval'), approved: t('Approved'), changes: t('Changes requested'), rejected: t('Rejected'), scheduled: t('Approved & scheduled') };
  const create = async () => {
    if (!form) return;
    const r = await act(() =>
      api.post('/api/social-approvals', { title: form.title, posts: form.posts.filter((p) => p.content.trim()).map((p) => ({ content: p.content, integration_ids: form.integration_ids, date: p.date ? new Date(p.date).toISOString() : undefined })) }),
    );
    if (r) {
      setForm(null);
      setLink(r.url);
      list.reload();
    }
  };
  return (
    <div className="card" data-tour="social-approvals">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>{t('Client approval')}</h2>
        <button className="btn small" onClick={() => setForm({ title: '', posts: [{ content: '', date: '' }], integration_ids: channels.slice(0, 1).map((c) => c.id) })}>
          {t('+ Send for approval')}
        </button>
      </div>
      <p className="muted small">{t('Clients review posts through a link without logging in – approved posts are scheduled automatically.')}</p>
      {link && (
        <p className="small">
          {t('Link for the client:')} <code style={{ overflowWrap: 'anywhere' }}>{link}</code>{' '}
          <button className="btn small secondary" onClick={() => navigator.clipboard?.writeText(link).then(() => toast(t('Copied')))}>
            {t('Copy')}
          </button>
        </p>
      )}
      {!list.data ? (
        <Spinner />
      ) : !list.data.length ? (
        <p className="muted small">{t('No approvals yet.')}</p>
      ) : (
        <table className="t">
          <tbody>
            {list.data.map((a) => (
              <tr key={a.id}>
                <td style={{ maxWidth: 420 }}>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{String(a.content).slice(0, 180)}</div>
                  <div className="muted small">
                    {a.link_title && `${a.link_title} · `}
                    {a.publish_at ? dt(a.publish_at) : t('No date yet')}
                  </div>
                  {a.note && <div className="small">💬 {a.note}</div>}
                  {a.error && a.status === 'approved' && <div className="small muted">{a.error}</div>}
                </td>
                <td>
                  <Badge tone={STATUS_TONE[a.status] ?? 'gray'}>{label[a.status] ?? a.status}</Badge>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div className="actions" style={{ justifyContent: 'flex-end' }}>
                    {a.status === 'approved' && (
                      <button className="btn small" onClick={async () => (await act(() => api.post(`/api/social-approvals/${a.id}/schedule`))) && list.reload()}>
                        {t('Schedule')}
                      </button>
                    )}
                    <button className="btn small secondary" onClick={async () => confirmAsk(t('Delete this approval?')) && (await act(() => api.del(`/api/social-approvals/${a.id}`))) && list.reload()}>
                      {t('Delete')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {form && (
        <Modal
          title={t('Send posts for approval')}
          onClose={() => setForm(null)}
          wide
          footer={
            <button className="btn" disabled={!form.posts.some((p) => p.content.trim()) || !form.integration_ids.length} onClick={create}>
              {t('Create link')}
            </button>
          }
        >
          <Field label={t('Channels')}>
            <ChannelPicks channels={channels} value={form.integration_ids} onChange={(v) => setForm({ ...form, integration_ids: v })} />
          </Field>
          {form.posts.map((p, i) => (
            <div key={i} className="grid2">
              <Field label={t('Post {n}', { n: i + 1 })}>
                <Textarea rows={3} value={p.content} onChange={(v) => setForm({ ...form, posts: form.posts.map((x, j) => (j === i ? { ...x, content: v } : x)) })} />
              </Field>
              <Field label={t('Scheduled for')}>
                <Input type="datetime-local" value={p.date} onChange={(v) => setForm({ ...form, posts: form.posts.map((x, j) => (j === i ? { ...x, date: v } : x)) })} />
              </Field>
            </div>
          ))}
          <button className="btn small secondary" disabled={form.posts.length >= 30} onClick={() => setForm({ ...form, posts: [...form.posts, { content: '', date: '' }] })}>
            {t('+ Another post')}
          </button>
          <MoreFields id="social-approval-more" values={[form.title]}>
            <Field label={t('Title for the client')}>
              <Input value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder={t('e.g. November posts')} />
            </Field>
          </MoreFields>
        </Modal>
      )}
    </div>
  );
}

function SocialQueues({ channels }: { channels: any[] }) {
  const t = useT('gaps');
  const list = useLoad(() => api.get<any[]>('/api/social-queues'), []);
  const [name, setName] = useState('');
  const [openId, setOpenId] = useState('');
  const add = async () => {
    const r = await act(() => api.post('/api/social-queues', { name, integration_ids: channels.slice(0, 1).map((c) => c.id), slots: [{ day: 'tue', time: '09:00' }, { day: 'thu', time: '17:00' }] }));
    if (r) {
      setName('');
      setOpenId(r.id);
      list.reload();
    }
  };
  if (!list.data) return <Spinner />;
  const open = list.data.find((q) => q.id === openId);
  return (
    <div className="card" data-tour="social-queues">
      <h2 style={{ marginTop: 0 }}>{t('Evergreen categories')}</h2>
      <p className="muted small">{t('Reusable posts that go out in turn at fixed times – e.g. tips or customer quotes.')}</p>
      {list.data.length === 0 && <Empty>{t('No category yet.')}</Empty>}
      {list.data.map((q) => (
        <div key={q.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
          <div>
            <strong>{q.name}</strong> <span className="muted small">{t.plural(q.items.length, { one: '{n} Post', other: '{n} posts' })}</span>{' '}
            {q.active ? <Badge tone="green">{t('active')}</Badge> : <Badge>{t('paused')}</Badge>}
            {q.next_at && <span className="muted small"> · {t('next: {d}', { d: dt(q.next_at) })}</span>}
            {q.last_error && <div className="small muted">{q.last_error}</div>}
          </div>
          <button className="btn small secondary" onClick={() => setOpenId(q.id)}>
            {t('Edit')}
          </button>
        </div>
      ))}
      <div className="row" style={{ marginTop: 10 }}>
        <div style={{ width: 220 }}>
          <Input value={name} onChange={setName} placeholder={t('New category, e.g. Tips')} aria-label={t('Category name')} />
        </div>
        <button className="btn small" disabled={!name.trim()} onClick={add}>
          {t('+ Category')}
        </button>
      </div>
      {open && <QueueModal q={open} channels={channels} onClose={() => setOpenId('')} onChanged={list.reload} />}
    </div>
  );
}

function QueueModal({ q, channels, onClose, onChanged }: { q: any; channels: any[]; onClose: () => void; onChanged: () => void }) {
  const t = useT('gaps');
  const [text, setText] = useState('');
  const [slot, setSlot] = useState({ day: 'mon', time: '09:00' });
  const preview = useLoad(() => api.get<any[]>(`/api/social-queues/${q.id}/preview`), [q.id, q.updated_at, q.items.length]);
  const patch = async (body: any, ok?: string) => (await act(() => api.patch(`/api/social-queues/${q.id}`, body), ok)) && onChanged();
  const days: [string, string][] = [
    ['mon', t('Mon')],
    ['tue', t('Tue')],
    ['wed', t('Wed')],
    ['thu', t('Thu')],
    ['fri', t('Fri')],
    ['sat', t('Sat')],
    ['sun', t('Sun')],
  ];
  const dayName = (d: string) => days.find((x) => x[0] === d)?.[1] ?? d;
  return (
    <Modal title={q.name} onClose={onClose} wide>
      <div className="row" style={{ alignItems: 'center', gap: 12 }}>
        <Check checked={q.active} onChange={(v) => patch({ active: v }, v ? t('Category on') : t('Category paused'))} label={t('Post automatically')} />
        <button className="btn small secondary" disabled={!q.items.length} onClick={async () => (await act(() => api.post(`/api/social-queues/${q.id}/run`), t('Posted'))) && onChanged()}>
          {t('Post the next one now')}
        </button>
      </div>
      <Field label={t('Channels')}>
        <ChannelPicks channels={channels} value={q.integration_ids} onChange={(v) => patch({ integration_ids: v })} />
      </Field>
      <Field label={t('Weekly plan')}>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {q.slots.map((s: any) => (
            <span key={s.day + s.time} className="badge gray">
              {dayName(s.day)} {s.time}{' '}
              <button className="icon-btn" aria-label={t('Remove time')} onClick={() => patch({ slots: q.slots.filter((x: any) => x !== s) })}>
                ✕
              </button>
            </span>
          ))}
        </div>
      </Field>
      <div className="row" style={{ gap: 6, alignItems: 'flex-end' }}>
        <Select value={slot.day} onChange={(v) => setSlot({ ...slot, day: v })} options={days} aria={t('Weekday')} />
        <div style={{ width: 120 }}>
          <Input type="time" value={slot.time} onChange={(v) => setSlot({ ...slot, time: v })} aria-label={t('Time')} />
        </div>
        <button className="btn small secondary" onClick={() => patch({ slots: [...q.slots, slot] })}>
          {t('+ Time')}
        </button>
      </div>
      <h3>{t('Posts')}</h3>
      {q.items.map((it: any) => (
        <div key={it.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', padding: '4px 0', borderBottom: '1px solid var(--line)' }}>
          <div style={{ whiteSpace: 'pre-wrap', flex: 1 }}>
            {it.content} <span className="muted small">· {t.plural(it.used_count, { zero: 'noch nie gepostet', one: 'posted {n}×', other: 'posted {n}×' })}</span>
          </div>
          <button className="btn small secondary" aria-label={t('Remove post')} onClick={async () => confirmAsk(t('Remove this post from the category?')) && (await act(() => api.del(`/api/social-queues/${q.id}/items/${it.id}`))) && onChanged()}>
            ✕
          </button>
        </div>
      ))}
      <Field label={t('New post')}>
        <Textarea rows={3} value={text} onChange={setText} />
      </Field>
      <button className="btn small" disabled={!text.trim()} onClick={async () => (await act(() => api.post(`/api/social-queues/${q.id}/items`, { content: text }))) && (setText(''), onChanged())}>
        {t('Add')}
      </button>
      <MoreFields id="social-queue-more" values={[q.recycle === false ? 'x' : '']}>
        <Check checked={q.recycle} onChange={(v) => patch({ recycle: v })} label={t('Reuse once every post has gone out')} />
        {(preview.data ?? []).length > 0 && (
          <>
            <h3>{t('Next slots')}</h3>
            <ul className="small">
              {preview.data!.map((p) => (
                <li key={p.at}>
                  {dt(p.at)} – {p.content || <span className="muted">{t('nothing left')}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
        <button className="btn small secondary" onClick={async () => confirmAsk(t('Delete the category “{n}”?', { n: q.name })) && (await act(() => api.del(`/api/social-queues/${q.id}`))) && (onClose(), onChanged())}>
          {t('Delete category')}
        </button>
      </MoreFields>
    </Modal>
  );
}
