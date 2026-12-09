import { useState } from 'react';
import { api, d, name } from '../api';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, TagInput, Textarea, act, confirmAsk, useLoad } from '../ui';
import './CourseDepth.css';
import { getLocale, useT } from '../i18n';
import { SOURCE_LOCALE } from '../i18n/registry';
import { SortableGrid } from '../sortable/Sortable';

/** Lernpfade: eine Folge von Kursen mit Freischalt-Regel, vergeben per Tag, Kauf oder von Hand. Server: modules/course-paths.ts. */

type Path = {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: 'draft' | 'published';
  sequential: boolean;
  unlock_percent: number;
  access: { tags?: string[]; product_ids?: string[] };
  items: { course_id: string; title: string; status: string }[];
  members: number;
  completed: number;
};

function PathMembers({ path, onClose, onChanged }: { path: Path; onClose: () => void; onChanged: () => void }) {
  const t = useT('courses');
  const list = useLoad(() => api.get<any[]>(`/api/courses/paths/${path.id}/members`), [path.id]);
  const [email, setEmail] = useState('');
  const add = async () => {
    const r = await act(() => api.post(`/api/courses/paths/${path.id}/members`, { email }), t('Learning path unlocked'));
    if (r) (setEmail(''), void list.reload(), onChanged());
  };
  return (
    <Modal title={t('Students: {name}', { name: path.title })} onClose={onClose} wide>
      <div className="cd">
        <div className="row" style={{ alignItems: 'center', gap: 8 }}>
          <Input type="email" value={email} onChange={setEmail} placeholder={t('Their email')} aria-label={t('Email')} onKeyDown={(e) => e.key === 'Enter' && email.includes('@') && void add()} />
          <button className="btn" disabled={!email.includes('@')} onClick={add}>
            {t('Grant access')}
          </button>
        </div>
        <p className="cd-hint">{t('Grants access to all courses in the learning path. If you revoke the learning path, only the access that came through it is removed.')}</p>
        {!list.data ? (
          <Spinner />
        ) : !list.data.length ? (
          <Empty>{t('No one in the learning path yet.')}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th>{t('Person')}</th>
                  <th>{t('Source')}</th>
                  <th>{t('Progress')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.data.map((m) => (
                  <tr key={m.contact_id}>
                    <td>
                      {name(m)} <span className="muted small">{m.email}</span>
                    </td>
                    <td className="muted small">
                      {m.source === 'tag' ? t('Day') : m.source === 'purchase' ? t('Purchase') : m.source === 'api' ? 'API' : t('manual')} {t('· since {date}', { date: d(m.enrolled_at) })}
                    </td>
                    <td style={{ minWidth: 180 }}>
                      <div className="cd-meter green" title={(m.steps ?? []).map((s: any) => `${s.title}: ${s.state === 'done' ? t('done') : s.state === 'locked' ? t('locked') : getLocale() === SOURCE_LOCALE ? `${s.percent ?? 0} %` : `${s.percent ?? 0}%`}`).join('\n')}>
                        <span style={{ width: `${m.percent}%` }} />
                      </div>
                      <span className="muted small">{m.percent} %{m.completed_at ? t(' · completed') : ''}</span>
                    </td>
                    <td>
                      <button className="btn small ghost" onClick={async () => confirmAsk(t('Revoke the learning path for {name}?', { name: name(m) })) && (await act(() => api.del(`/api/courses/paths/${path.id}/members/${m.contact_id}`), t('Revoked'))) && (void list.reload(), onChanged())}>
                        {t('Revoke')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}

function PathEditor({ path, courses, onClose, onSaved }: { path?: Path; courses: any[]; onClose: () => void; onSaved: () => void }) {
  const t = useT('courses');
  const tags = useLoad(() => api.get<any[]>('/api/tags').catch(() => []), []);
  const products = useLoad(() => api.get<any[]>('/api/products').catch(() => []), []);
  const [f, setF] = useState({
    title: path?.title ?? '',
    description: path?.description ?? '',
    status: path?.status ?? 'draft',
    sequential: path?.sequential ?? true,
    unlock_percent: path?.unlock_percent ?? 100,
    tags: path?.access?.tags ?? [],
    product_ids: path?.access?.product_ids ?? [],
    items: path?.items.map((i) => i.course_id) ?? ([] as string[]),
  });
  const title = (id: string) => courses.find((c) => c.id === id)?.title ?? id;
  const move = (i: number, dir: number) => {
    const a = [...f.items];
    [a[i], a[i + dir]] = [a[i + dir], a[i]];
    setF({ ...f, items: a });
  };
  const save = async () => {
    const body = { title: f.title, description: f.description, status: f.status, sequential: f.sequential, unlock_percent: f.unlock_percent, items: f.items, access: { tags: f.tags, product_ids: f.product_ids } };
    const r = await act(() => (path ? api.patch(`/api/courses/paths/${path.id}`, body) : api.post('/api/courses/paths', body)), t('Learning path saved'));
    if (r) onSaved();
  };
  const free = courses.filter((c) => !f.items.includes(c.id));
  return (
    <Modal title={path ? t('Edit learning path') : t('New learning path')} onClose={onClose} wide>
      <div className="cd">
        <div className="grid2">
          <div>
            <Field label={t('Title')}>
              <Input value={f.title} onChange={(v) => setF({ ...f, title: v })} autoFocus />
            </Field>
            <Field label={t('Description')}>
              <Textarea value={f.description} onChange={(v) => setF({ ...f, description: v })} rows={3} maxLength={3000} />
            </Field>
            <Field label={t('Status')}>
              <Select value={f.status} onChange={(v) => setF({ ...f, status: v as 'draft' | 'published' })} options={[['draft', t('Draft (members can’t see it)')], ['published', t('Published')]]} />
            </Field>
          </div>
          <div>
            <Field label={t('Courses in this learning path')} hint={t('The order is the learning order.')}>
              {f.items.length ? (
                <ol className="cd-path-items">
                  {f.items.map((id, i) => (
                    <li key={id}>
                      <span className="n">{i + 1}</span>
                      <span className="grow">{title(id)}</span>
                      <button type="button" className="icon-btn" disabled={!i} onClick={() => move(i, -1)} aria-label={t('Move up')}>
                        ↑
                      </button>
                      <button type="button" className="icon-btn" disabled={i === f.items.length - 1} onClick={() => move(i, 1)} aria-label={t('Move down')}>
                        ↓
                      </button>
                      <button type="button" className="icon-btn" onClick={() => setF({ ...f, items: f.items.filter((x) => x !== id) })} aria-label={t('Remove')}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <span className="muted small">{t('No course selected yet.')}</span>
              )}
            </Field>
            {!!free.length && <Select value="" onChange={(v) => v && setF({ ...f, items: [...f.items, v] })} placeholder={t('+ Add course')} options={free.map((c) => [c.id, c.title])} />}
          </div>
        </div>
        <h3>{t('Unlock rule')}</h3>
        <Check checked={f.sequential} onChange={(v) => setF({ ...f, sequential: v })} label={t('In sequence: the next course opens only once the previous one is far enough along')} />
        {f.sequential && (
          <Field label={t('… meaning from what percentage?')} hint={t('100 = course fully completed. Applies only to access that came through the learning path – anyone who bought a course separately is never locked.')}>
            <Input type="number" min={1} max={100} value={f.unlock_percent} onChange={(v) => setF({ ...f, unlock_percent: Math.min(100, Math.max(1, Number(v) || 100)) })} />
          </Field>
        )}
        <h3>{t('Access')}</h3>
        <Field label={t('Access with these tags')} hint={path ? t('Anyone who gets one of these tags gets the learning path right away.') : t('Without tags of its own, the learning path assigns “pfad:<address>”.')}>
          <TagInput value={f.tags} onChange={(v) => setF({ ...f, tags: v })} suggestions={(tags.data ?? []).map((tag: any) => tag.name)} />
        </Field>
        <Field label={t('Access when these products are purchased')}>
          {(products.data ?? []).length ? (
            <div className="check-list">
              {(products.data ?? []).map((p: any) => (
                <Check key={p.id} checked={f.product_ids.includes(p.id)} onChange={(on) => setF({ ...f, product_ids: on ? [...f.product_ids, p.id] : f.product_ids.filter((x) => x !== p.id) })} label={p.name} />
              ))}
            </div>
          ) : (
            <span className="muted small">{t('No products created yet (Revenue → Products).')}</span>
          )}
        </Field>
        <div className="actions">
          <button className="btn" disabled={!f.title.trim()} onClick={save}>
            {t('Save')}
          </button>
          <button className="btn ghost" onClick={onClose}>
            {t('Cancel')}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LearningPaths() {
  const t = useT('courses');
  const list = useLoad(() => api.get<Path[]>('/api/courses/paths'), []);
  const courses = useLoad(() => api.get<any[]>('/api/courses'), []);
  const [edit, setEdit] = useState<Path | 'new' | null>(null);
  const [members, setMembers] = useState<Path | null>(null);
  return (
    <div className="cd" data-tour="learning-paths">
      <div className="cd-bar">
        <button className="btn" onClick={() => setEdit('new')} disabled={!courses.data?.length}>
          {t('+ Learning path')}
        </button>
        <span className="muted small grow">{t('A learning path bundles several courses into one program – for example “Basics → Advanced → Practice” – optionally in a fixed order.')}</span>
      </div>
      {!list.data ? (
        <Spinner />
      ) : !list.data.length ? (
        <Empty>{courses.data?.length ? t('No learning paths yet.') : t('Create courses first – a learning path is made of courses.')}</Empty>
      ) : (
        <SortableGrid id="course-paths" className="cd-grid">
          {list.data.map((p) => (
            <div key={p.id} className="cd-card">
              <h3>{p.title}</h3>
              <div className="cd-badges">
                <Badge tone={p.status === 'published' ? 'green' : 'gray'}>{p.status === 'published' ? t('Published') : t('Draft')}</Badge>
                <Badge>{p.items.length} {t('Course')}{p.items.length === 1 ? '' : 'e'}</Badge>
                {p.sequential && <Badge tone="blue">{t('in sequence')}</Badge>}
              </div>
              <ol className="muted small" style={{ margin: 0, paddingLeft: 18 }}>
                {p.items.map((i) => (
                  <li key={i.course_id}>{i.title}</li>
                ))}
              </ol>
              <div className="muted small">
                {t.plural(p.members, { other: '{n} students, {done} finished' }, { done: p.completed })}
              </div>
              <div className="actions" style={{ marginTop: 'auto' }}>
                <button className="btn small secondary" onClick={() => setMembers(p)}>
                  {t('Students')}
                </button>
                <button className="btn small ghost" onClick={() => setEdit(p)}>
                  {t('Edit')}
                </button>
                <button className="btn small ghost danger-text" onClick={async () => confirmAsk(t('Delete learning path “{title}”? The courses and access stay in place.', { title: p.title })) && (await act(() => api.del(`/api/courses/paths/${p.id}`), t('Learning path deleted'))) && void list.reload()}>
                  {t('Delete')}
                </button>
              </div>
            </div>
          ))}
        </SortableGrid>
      )}
      {edit && <PathEditor path={edit === 'new' ? undefined : edit} courses={courses.data ?? []} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), void list.reload())} />}
      {members && <PathMembers path={members} onClose={() => setMembers(null)} onChanged={() => void list.reload()} />}
    </div>
  );
}
