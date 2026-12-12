import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api, ago, d, name } from '../api';
import { act, Badge, Check, CodeBox, confirmAsk, Empty, Field, Input, Link, Modal, navigate, PageHead, pressable, Select, Spinner, Tabs, TagInput, Textarea, toast, useLoad } from '../ui';
import { DownloadsField, ImagePicker, MarkdownEditor } from './ContentKit';
import { useSession } from '../session';
import { PageSuspense, lazyPages } from '../lazy';
import { useT } from '../i18n';
import { MoreFields } from '../areas/fields';
import { CourseAiButton } from './CourseAi';
import { SortableGrid } from '../sortable/Sortable';
import { Slot } from '../slots';

// Creator depth (hosted video, discussion, reviews, cohorts, analytics, learning paths) loads with the course pages only when opened.
const { LessonVideoFields, VideoLibrary } = lazyPages(() => import('./CourseVideo'), 'LessonVideoFields', 'VideoLibrary');
const { CourseDiscussion, CourseReviews, CourseCohorts, CourseAnalytics, CourseDepthSettings } = lazyPages(() => import('./CourseTabs'), 'CourseDiscussion', 'CourseReviews', 'CourseCohorts', 'CourseAnalytics', 'CourseDepthSettings');
const { LearningPaths } = lazyPages(() => import('./CoursePaths'), 'LearningPaths');

/** Kurse & Mitgliederbereich: courses → modules → lessons, members, access rules, portal settings. */

type Lesson = { id: string; module_id: string; title: string; video_url: string; body: string; downloads: { upload_id: string; name: string }[]; duration_min: number; drip_days: number; published: number; video_id?: string | null; chapters?: { t: number; title: string }[]; complete_percent?: number };
const chaptersText = (list?: { t: number; title: string }[]) => (list ?? []).map((c) => `${Math.floor(c.t / 3600) ? `${Math.floor(c.t / 3600)}:${String(Math.floor((c.t % 3600) / 60)).padStart(2, '0')}` : `${Math.floor(c.t / 60)}`}:${String(c.t % 60).padStart(2, '0')} ${c.title}`).join('\n');
type Mod = { id: string; title: string; drip_days: number; published: number; lessons: Lesson[] };

export const useCourses = () => useLoad(() => api.get<any[]>('/api/courses'), []);

// German labels (message ids of the courses catalog), shown through t()
const SOURCE: Record<string, string> = { manual: 'manual', tag: 'tag', workflow: 'workflow', purchase: 'purchase', api: 'API', community: 'community level' };

function Progress({ p }: { p: { done: number; total: number; percent: number } }) {
  const t = useT('courses');
  return (
    <div className="course-progress" title={t.plural(p.total, { other: '{done} of {n} lessons' }, { done: p.done })}>
      <div className="bar">
        <div style={{ width: `${p.percent}%` }} />
      </div>
      <span className="small muted">{p.percent} %</span>
    </div>
  );
}

function videoKind(url: string): string {
  if (!url) return '';
  if (/youtu\.?be/i.test(url)) return 'YouTube';
  if (/vimeo\.com/i.test(url)) return 'Vimeo';
  if (/loom\.com/i.test(url)) return 'Loom';
  if (/\.(mp4|webm|m4v|mov|ogg)(\?|$)/i.test(url)) return 'video file'; // German label (message id of the courses catalog), shown through t()
  return '';
}

// --- login link (admin action) -----------------------------------------------------------
function useLoginLink() {
  const t = useT('courses');
  const [link, setLink] = useState('');
  const send = async (courseId: string, contactId: string) => {
    const r = await act(() => api.post(`/api/courses/${courseId}/enrollments/${contactId}/login-link`));
    if (!r) return;
    if (r.link) setLink(r.link);
    else toast(r.status === 'sent' ? t('Login link sent') : t('Login link saved (no email sending set up)'));
  };
  const modal = link ? (
    <Modal title={t('Login link')} onClose={() => setLink('')}>
      <p className="muted" style={{ marginTop: 0 }}>
        {t('Email sending isn’t set up yet (Settings → Email & SMS), so no email went out. To test, you can open this link – it is valid for 30 minutes and works only once.')}
      </p>
      <CodeBox text={link} />
    </Modal>
  ) : null;
  return { send, modal };
}

// --- lesson & module editors ---------------------------------------------------------------
function LessonEditor({ course, lesson, modules, onSaved, onDeleted, onDirty }: { course: any; lesson: Lesson; modules: Mod[]; onSaved: (l: Lesson) => void; onDeleted: () => void; onDirty: (d: boolean) => void }) {
  const t = useT('courses');
  const [l, setL] = useState<Lesson>(lesson);
  const [dirty, setDirtyState] = useState(false);
  const setDirty = (v: boolean) => {
    setDirtyState(v);
    onDirty(v);
  };
  const [preview, setPreview] = useState('');
  const [chapters, setChapters] = useState(chaptersText(lesson.chapters));
  useEffect(() => {
    setL(lesson);
    setChapters(chaptersText(lesson.chapters));
    setDirty(false);
  }, [lesson.id]);
  const set = (patch: Partial<Lesson>) => {
    setL({ ...l, ...patch });
    setDirty(true);
  };
  const save = async () => {
    const r = await act(() => api.patch(`/api/courses/${course.id}/lessons/${l.id}`, { title: l.title, module_id: l.module_id, video_url: l.video_url, body: l.body, downloads: l.downloads, duration_min: l.duration_min, drip_days: l.drip_days, published: !!l.published, video_id: l.video_id ?? null, chapters, complete_percent: l.complete_percent ?? 0 }), t('Lesson saved'));
    if (r) {
      setDirty(false);
      onSaved(r);
    }
  };
  const kind = videoKind(l.video_url);
  return (
    <div className="card">
      <div className="row" style={{ alignItems: 'center', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }} className="grow">
          <Icon name="lesson" /> {t('Lesson')}
        </h2>
        <button className="btn secondary small" onClick={async () => setPreview(await api.text('POST', `/api/courses/${course.id}/lessons/${l.id}/preview`, { ...l, chapters }))}>
          {t('Preview')}
        </button>
        <button className="btn small" disabled={!dirty} onClick={save}>
          {dirty ? t('Save') : t('Saved ✓')}
        </button>
      </div>
      <Field label={t('Title')}>
        <Input value={l.title} onChange={(v) => set({ title: v })} />
      </Field>
      <Field label={t('Video')} hint={kind ? t('✓ {kind} will be embedded in the member portal', { kind: t(kind) }) : l.video_url ? t('Unrecognized format – members get a link to the video.') : t('YouTube, Vimeo or Loom link, or an MP4 file (https://…)')}>
        <Input value={l.video_url} onChange={(v) => set({ video_url: v })} placeholder="https://youtu.be/…" />
      </Field>
      <Check checked={!!l.published} onChange={(v) => set({ published: v ? 1 : 0 })} label={t('Published (visible to members)')} />
      <Field label={t('Text')}>
        <MarkdownEditor value={l.body} onChange={(v) => set({ body: v })} rows={12} placeholder={t('What is this lesson about?')} />
      </Field>
      <Field label={t('Downloads')}>
        <DownloadsField value={l.downloads ?? []} onChange={(v) => set({ downloads: v })} />
      </Field>
      {/* Einfach-Modus: hosted video, chapters, duration, drip and module behind one toggle */}
      <MoreFields key={l.id} id="course-lesson" values={[l.video_id, chapters, l.complete_percent, l.duration_min, l.drip_days]}>
        <PageSuspense>
          <LessonVideoFields
            lesson={l}
            chaptersText={chapters}
            onChange={(p) => {
              if (p.chapters !== undefined) setChapters(p.chapters);
              const { chapters: _c, ...rest } = p;
              if (Object.keys(rest).length) set(rest as Partial<Lesson>);
              else setDirty(true);
            }}
          />
        </PageSuspense>
        <div className="grid3">
          <Field label={t('Duration (minutes)')}>
            <Input type="number" min={0} value={l.duration_min || ''} onChange={(v) => set({ duration_min: Number(v) || 0 })} />
          </Field>
          <Field label={t('Unlock after … days')} hint={t('from the member’s course start')}>
            <Input type="number" min={0} value={l.drip_days || ''} onChange={(v) => set({ drip_days: Number(v) || 0 })} placeholder={t('immediately')} />
          </Field>
          <Field label={t('Module')}>
            <Select value={l.module_id} onChange={(v) => set({ module_id: v })} options={modules.map((m) => [m.id, m.title])} />
          </Field>
        </div>
      </MoreFields>
      <div className="actions">
        <button className="btn ghost small" onClick={async () => confirmAsk(t('Delete lesson “{title}”? Progress on it will be lost.', { title: l.title })) && (await act(() => api.del(`/api/courses/${course.id}/lessons/${l.id}`), t('Deleted'))) && onDeleted()}>
          {t('Delete lesson')}
        </button>
      </div>
      {preview && (
        <Modal title={t('Preview: {title}', { title: l.title })} onClose={() => setPreview('')} wide>
          <iframe className="preview-frame" srcDoc={preview} title={t('Preview')} sandbox="allow-scripts" />
        </Modal>
      )}
    </div>
  );
}

function ModuleEditor({ course, mod, onSaved, onDeleted }: { course: any; mod: Mod; onSaved: () => void; onDeleted: () => void }) {
  const t = useT('courses');
  const [m, setM] = useState(mod);
  useEffect(() => setM(mod), [mod.id]);
  const save = async () => (await act(() => api.patch(`/api/courses/${course.id}/modules/${m.id}`, { title: m.title, drip_days: m.drip_days, published: !!m.published }), t('Module saved'))) && onSaved();
  return (
    <div className="card">
      <h2>
        <Icon name="layers" /> {t('Module')}
      </h2>
      <Field label={t('Title')}>
        <Input value={m.title} onChange={(v) => setM({ ...m, title: v })} />
      </Field>
      <Field label={t('Unlock after … days')} hint={t('Applies to all lessons in the module (e.g. 7 = one week after course start). Individual lessons can unlock even later.')}>
        <Input type="number" min={0} value={m.drip_days || ''} onChange={(v) => setM({ ...m, drip_days: Number(v) || 0 })} placeholder={t('immediately')} />
      </Field>
      <Check checked={!!m.published} onChange={(v) => setM({ ...m, published: v ? 1 : 0 })} label={t('Published')} />
      <div className="actions" style={{ marginTop: 12 }}>
        <button className="btn" onClick={save}>
          {t('Save')}
        </button>
        <button className="btn ghost" onClick={async () => confirmAsk(t.plural(mod.lessons.length, { other: 'Delete module “{title}” with {n} lessons?' }, { title: m.title })) && (await act(() => api.del(`/api/courses/${course.id}/modules/${m.id}`), t('Deleted'))) && onDeleted()}>
          {t('Delete module')}
        </button>
      </div>
    </div>
  );
}

// --- content tab -----------------------------------------------------------------------------
function Content({ course, reload }: { course: any; reload: () => Promise<void> }) {
  const t = useT('courses');
  const [mods, setMods] = useState<Mod[]>(course.modules);
  const [sel, setSelState] = useState<{ kind: 'lesson' | 'module'; id: string } | null>(() => (course.modules[0]?.lessons[0] ? { kind: 'lesson', id: course.modules[0].lessons[0].id } : null));
  const [dirty, setDirty] = useState(false);
  const setSel = (next: { kind: 'lesson' | 'module'; id: string } | null) => {
    if (next?.id === sel?.id) return;
    if (dirty && next && !confirmAsk(t('The lesson has unsaved changes. Discard them?'))) return;
    setDirty(false);
    setSelState(next);
  };
  useEffect(() => setMods(course.modules), [course]);

  const reorder = async (next: Mod[]) => {
    setMods(next);
    const r = await act(() => api.post(`/api/courses/${course.id}/reorder`, { modules: next.map((m) => ({ id: m.id, lessons: m.lessons.map((l) => l.id) })) }));
    if (r) setMods(r.modules);
  };
  const moveModule = (i: number, dir: number) => {
    const a = [...mods];
    [a[i], a[i + dir]] = [a[i + dir], a[i]];
    void reorder(a);
  };
  const moveLesson = (mi: number, li: number, dir: number) => {
    const a = mods.map((m) => ({ ...m, lessons: [...m.lessons] }));
    const list = a[mi].lessons;
    if (li + dir >= 0 && li + dir < list.length) [list[li], list[li + dir]] = [list[li + dir], list[li]];
    else if (dir < 0 && mi > 0) a[mi - 1].lessons.push(list.splice(li, 1)[0]);
    else if (dir > 0 && mi < a.length - 1) a[mi + 1].lessons.unshift(list.splice(li, 1)[0]);
    else return;
    void reorder(a);
  };
  const addLesson = async (m: Mod) => {
    const l = await act(() => api.post(`/api/courses/${course.id}/lessons`, { module_id: m.id, title: t('Lesson {n}', { n: m.lessons.length + 1 }) }));
    if (l) {
      await reload();
      setSel({ kind: 'lesson', id: l.id });
    }
  };
  const addModule = async () => {
    const m = await act(() => api.post(`/api/courses/${course.id}/modules`, { title: t('Module {n}', { n: mods.length + 1 }) }));
    if (m) {
      await reload();
      setSel({ kind: 'module', id: m.id });
    }
  };
  const lesson = sel?.kind === 'lesson' ? mods.flatMap((m) => m.lessons).find((l) => l.id === sel.id) : undefined;
  const mod = sel?.kind === 'module' ? mods.find((m) => m.id === sel.id) : undefined;

  return (
    <div className="course-builder" data-tour="course-outline">
      <div>
        {mods.map((m, mi) => (
          <div key={m.id} className="outline-mod">
            <div className={`outline-head${sel?.id === m.id ? ' on' : ''}`} {...pressable(() => setSel({ kind: 'module', id: m.id }))}>
              <Icon name="layers" />
              <span className="grow">
                {m.title}
                {m.drip_days > 0 && <span className="muted small"> {t('· from day {n}', { n: m.drip_days })}</span>}
              </span>
              {!m.published && <Badge>{t('Draft')}</Badge>}
              <button className="icon-btn" disabled={!mi} onClick={(e) => (e.stopPropagation(), moveModule(mi, -1))} aria-label={t('Move module up')}>
                ↑
              </button>
              <button className="icon-btn" disabled={mi === mods.length - 1} onClick={(e) => (e.stopPropagation(), moveModule(mi, 1))} aria-label={t('Move module down')}>
                ↓
              </button>
            </div>
            {m.lessons.map((l, li) => (
              <div key={l.id} className={`outline-lesson${sel?.id === l.id ? ' on' : ''}`} {...pressable(() => setSel({ kind: 'lesson', id: l.id }))}>
                <Icon name={l.video_url || l.video_id ? 'video' : 'text'} size={14} />
                <span className="grow">{l.title}</span>
                {l.drip_days > 0 && <Icon name="lock" size={13} aria-label={t('from day {n}', { n: l.drip_days })} />}
                {!l.published && <Badge>{t('Draft')}</Badge>}
                {l.duration_min > 0 && <span className="muted small">{l.duration_min}′</span>}
                <button className="icon-btn" disabled={!mi && !li} onClick={(e) => (e.stopPropagation(), moveLesson(mi, li, -1))} aria-label={t('Move lesson up')}>
                  ↑
                </button>
                <button className="icon-btn" disabled={mi === mods.length - 1 && li === m.lessons.length - 1} onClick={(e) => (e.stopPropagation(), moveLesson(mi, li, 1))} aria-label={t('Move lesson down')}>
                  ↓
                </button>
              </div>
            ))}
            <button className="btn small ghost outline-add" onClick={() => addLesson(m)}>
              {t('+ Lesson')}
            </button>
          </div>
        ))}
        <button className="btn secondary" onClick={addModule}>
          {t('+ Module')}
        </button>
      </div>
      <div>
        {lesson ? (
          <LessonEditor key={lesson.id} course={course} lesson={lesson} modules={mods} onDirty={setDirty} onSaved={() => void reload()} onDeleted={() => (setDirty(false), setSelState(null), void reload())} />
        ) : mod ? (
          <ModuleEditor key={mod.id} course={course} mod={mod} onSaved={() => void reload()} onDeleted={() => (setSelState(null), void reload())} />
        ) : (
          <Empty>{t('Pick a lesson or module on the left.')}</Empty>
        )}
      </div>
    </div>
  );
}

// --- members tab ---------------------------------------------------------------------------
function AddMember({ course, onClose, onAdded }: { course: any; onClose: () => void; onAdded: () => void }) {
  const t = useT('courses');
  const [q, setQ] = useState('');
  const [res, setRes] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [nm, setNm] = useState('');
  useEffect(() => {
    if (q.trim().length < 2) return setRes([]);
    const timer = setTimeout(() => api.get(`/api/contacts?q=${encodeURIComponent(q)}&limit=8`).then((r) => setRes(r.contacts)).catch(() => {}), 200);
    return () => clearTimeout(timer);
  }, [q]);
  const grant = async (body: any) => {
    const r = await act(() => api.post(`/api/courses/${course.id}/enrollments`, body));
    if (r) {
      toast(r.changed ? t('Access granted') : t('Already had access'));
      onAdded();
    }
  };
  return (
    <Modal title={t('Add student')} onClose={onClose}>
      <Field label={t('Find contact')}>
        <Input value={q} onChange={setQ} placeholder={t('Name or email')} autoFocus />
      </Field>
      {res.map((c) => (
        <div key={c.id} className="row" style={{ alignItems: 'center', marginBottom: 6 }}>
          <span className="grow">
            {name(c)} <span className="muted small">{c.email}</span>
          </span>
          <button className="btn small" onClick={() => grant({ contact_id: c.id })}>
            {t('Grant access')}
          </button>
        </div>
      ))}
      <hr />
      <p className="muted small" style={{ marginTop: 0 }}>
        {t('Or add someone new by email (creates the contact if it doesn’t exist yet):')}
      </p>
      <div className="grid2">
        <Field label={t('Email')}>
          <Input type="email" value={email} onChange={setEmail} />
        </Field>
        <Field label={t('Name (optional)')}>
          <Input value={nm} onChange={setNm} />
        </Field>
      </div>
      <button className="btn" disabled={!email.includes('@')} onClick={() => grant({ email, name: nm })}>
        {t('Grant access')}
      </button>
    </Modal>
  );
}

function Members({ course, onChange }: { course: any; onChange: () => void }) {
  const t = useT('courses');
  const list = useLoad(() => api.get<any[]>(`/api/courses/${course.id}/enrollments`), [course.id]);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState('active');
  const login = useLoginLink();
  const refresh = () => (void list.reload(), onChange());
  const rows = (list.data ?? []).filter((e) => !filter || e.status === filter);
  return (
    <>
      <div className="row" style={{ marginBottom: 12, alignItems: 'center' }} data-tour="course-members">
        <button className="btn" onClick={() => setAdding(true)}>
          {t('+ Student')}
        </button>
        <div style={{ width: 200 }}>
          <Select value={filter} onChange={setFilter} placeholder={t('All')} options={[['active', t('With access')], ['revoked', t('Access revoked')]]} />
        </div>
        <span className="muted small">{t('Access is also granted automatically through tags, purchases and workflows (Settings & access).')}</span>
      </div>
      {list.loading && !list.data ? (
        <Spinner />
      ) : rows.length ? (
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>{t('Students')}</th>
                <th>{t('Via')}</th>
                <th>{t('Since')}</th>
                <th>{t('Progress')}</th>
                <th>{t('Last active')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link to={`contacts/${e.contact_id}`}>{name(e)}</Link>
                    <div className="muted small">{e.email}</div>
                  </td>
                  <td>
                    {SOURCE[e.source] ? t(SOURCE[e.source]) : e.source}
                    {e.source === 'tag' && e.source_ref ? <div className="muted small">{e.source_ref}</div> : null}
                  </td>
                  <td className="muted">{d(e.enrolled_at)}</td>
                  <td style={{ minWidth: 150 }}>
                    <Progress p={e.progress} />
                    {e.completed_at && <Badge tone="green">{t('completed')}</Badge>}
                  </td>
                  <td className="muted">{e.last_seen_at ? ago(e.last_seen_at) : t('never')}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {e.status === 'active' ? (
                      <>
                        <button className="btn small secondary" onClick={() => login.send(course.id, e.contact_id)} disabled={!e.email} title={t('Send login link by email')}>
                          {t('Login link')}
                        </button>{' '}
                        <button className="btn small ghost" onClick={async () => confirmAsk(t('Revoke access for {name}?', { name: name(e) })) && (await act(() => api.del(`/api/courses/${course.id}/enrollments/${e.contact_id}`), t('Access revoked'))) && refresh()}>
                          {t('Revoke')}
                        </button>
                      </>
                    ) : (
                      <button className="btn small secondary" onClick={async () => (await act(() => api.post(`/api/courses/${course.id}/enrollments`, { contact_id: e.contact_id }), t('Access restored'))) && refresh()}>
                        {t('Restore access')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty action={<button className="btn" onClick={() => setAdding(true)}>{t('Add your first student')}</button>}>{filter === 'revoked' ? t('No one’s access has been revoked.') : t('No students yet.')}</Empty>
      )}
      {adding && <AddMember course={course} onClose={() => setAdding(false)} onAdded={() => (setAdding(false), refresh())} />}
      {login.modal}
    </>
  );
}

// --- settings & access tab -------------------------------------------------------------------
function CourseSettings({ course, onSaved }: { course: any; onSaved: () => void }) {
  const t = useT('courses');
  const session = useSession();
  const [c, setC] = useState<any>(course);
  const tags = useLoad(() => api.get<any[]>('/api/tags'), []);
  const products = useLoad(() => api.get<any[]>('/api/products'), []);
  useEffect(() => setC(course), [course]);
  const a = c.access ?? {};
  const cs = course.settings ?? {};
  const setA = (patch: any) => setC({ ...c, access: { ...a, ...patch } });
  const save = async () => {
    const r = await act(() => api.patch(`/api/courses/${course.id}`, { title: c.title, slug: c.slug, description: c.description, cover_image: c.cover_image, status: c.status, access: c.access }));
    if (r) {
      toast(r.synced ? t.plural(r.synced, { other: 'Saved – {n} contacts with the tag now have access' }) : t('Saved'));
      onSaved();
    }
  };
  return (
    <div className="grid2 course-settings">
      <div className="card">
        <h2>{t('Course')}</h2>
        <Field label={t('Title')}>
          <Input value={c.title} onChange={(v) => setC({ ...c, title: v })} />
        </Field>
        <Field label={t('Address in the member portal')} hint={course.url}>
          <Input value={c.slug} onChange={(v) => setC({ ...c, slug: v })} />
        </Field>
        <Field label={t('Description')} hint={t('Markdown allowed (**bold**, lists, links)')}>
          <Textarea value={c.description} onChange={(v) => setC({ ...c, description: v })} rows={5} />
        </Field>
        <Field label={t('Cover image (16:9)')}>
          <ImagePicker value={c.cover_image} onChange={(v) => setC({ ...c, cover_image: v })} />
        </Field>
        <Field label={t('Status')}>
          <Select value={c.status} onChange={(v) => setC({ ...c, status: v })} options={[['draft', t('Draft (members can’t see it)')], ['published', t('Published')]]} />
        </Field>
      </div>
      <div className="card" data-tour="course-access">
        <h2>{t('Access')}</h2>
        <Field label={t('Access with these tags')} hint={t('Anyone who gets one of these tags (form, workflow, import, purchase) has access right away – e.g. course:my-course or purchase:product.')}>
          <TagInput value={a.tags ?? []} onChange={(v) => setA({ tags: v })} suggestions={(tags.data ?? []).map((tag) => tag.name)} />
        </Field>
        <Field label={t('Access when these products are purchased')}>
          {(products.data ?? []).length ? (
            <div className="check-list">
              {(products.data ?? []).map((p) => (
                <Check key={p.id} checked={(a.product_ids ?? []).includes(p.id)} onChange={(on) => setA({ product_ids: on ? [...(a.product_ids ?? []), p.id] : (a.product_ids ?? []).filter((x: string) => x !== p.id) })} label={p.name} />
              ))}
            </div>
          ) : (
            <span className="muted small">{t('No products created yet (Revenue → Products).')}</span>
          )}
        </Field>
        <MoreFields id="course-access" values={[a.revoke_on_tag_removal === false]}>
          <Check checked={a.revoke_on_tag_removal !== false} onChange={(v) => setA({ revoke_on_tag_removal: v })} label={t('Tag removed → access removed too (only if it came through the tag)')} />
          <p className="muted small">{t('Also: manually under “Students”, with the workflow action “Grant course access” or via API/MCP.')}</p>
        </MoreFields>
        <hr />
        <Check checked={!!a.welcome_email} onChange={(v) => setA({ welcome_email: v })} label={t('Send a welcome email when access is granted')} />
        {a.welcome_email && (
          <>
            <Field label={t('Subject')}>
              <Input value={a.welcome_subject} onChange={(v) => setA({ welcome_subject: v })} placeholder={course.defaults?.welcome_subject} />
            </Field>
            <Field label={t('Text')} hint={t('Placeholders: {{contact.first_name}}, {{course.title}}, {{portal_url}}, {{location.name}}')}>
              <Textarea value={a.welcome_body} onChange={(v) => setA({ welcome_body: v })} rows={8} placeholder={course.defaults?.welcome_body} />
            </Field>
          </>
        )}
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <MoreFields id="course-depth" label={t('Discussion, reviews, cohorts')} values={[cs.comments_enabled === false, cs.reviews_enabled === false, cs.reviews_moderation === false, cs.reviews_min_percent !== undefined && cs.reviews_min_percent !== 30, cs.cohort_mode === 'auto']}>
          <PageSuspense>
            <CourseDepthSettings course={course} onSaved={onSaved} />
          </PageSuspense>
        </MoreFields>
      </div>
      <div className="actions" style={{ gridColumn: '1 / -1' }}>
        <button className="btn" onClick={save}>
          {t('Save')}
        </button>
        {session.locations.length > 1 && (
          <div style={{ width: 240 }}>
            <Select
              value=""
              placeholder={t('Copy to another client…')}
              options={session.locations.filter((l) => l.id !== session.locationId).map((l) => [l.id, l.name])}
              onChange={async (target) => {
                if (!target) return;
                const r = await act(() => api.post(`/api/courses/${course.id}/copy`, { location_id: target }));
                if (r) toast(t('Copied to {name} – with all modules and lessons, without students', { name: session.locations.find((l) => l.id === target)?.name ?? '' }));
              }}
            />
          </div>
        )}
        <button className="btn danger" onClick={async () => confirmAsk(t('Delete course “{title}” with all lessons, students and progress?', { title: course.title })) && (await act(() => api.del(`/api/courses/${course.id}`), t('Course deleted'))) && navigate('courses')}>
          {t('Delete course')}
        </button>
      </div>
    </div>
  );
}

export function CourseEditor({ id }: { id: string }) {
  const t = useT('courses');
  const course = useLoad(() => api.get(`/api/courses/${id}`), [id]);
  const [tab, setTab] = useState('content');
  if (course.error) return <Empty action={<Link to="courses" className="btn">{t('Back to courses')}</Link>}>{course.error}</Empty>;
  if (!course.data) return <Spinner />;
  const c = course.data;
  const publish = (status: string) => act(() => api.patch(`/api/courses/${id}`, { status }), status === 'published' ? t('Course published') : t('Course is a draft again')).then(() => course.reload());
  return (
    <>
      <PageHead
        title={c.title}
        sub={
          <>
            <Badge tone={c.status === 'published' ? 'green' : 'gray'}>{c.status === 'published' ? t('Published') : t('Draft')}</Badge> · {t.plural(c.lessons, { other: '{n} lessons ·' })} {t.plural(c.members, { other: '{n} students ·' })}{' '}
            <a href={c.url} target="_blank" rel="noreferrer">
              {t('in the member portal ↗')}
            </a>
          </>
        }
      >
        <Link to="courses" className="btn secondary">
          {t('← Courses')}
        </Link>
        {c.status === 'published' ? (
          <button className="btn secondary" onClick={() => publish('draft')}>
            {t('Set to draft')}
          </button>
        ) : (
          <button className="btn" data-tour="course-publish" onClick={() => publish('published')}>
            {t('Publish')}
          </button>
        )}
      </PageHead>
      <Tabs tabs={[['content', t('Content')], ['members', t('Students ({n})', { n: c.members })], ['discussion', t('Discussion')], ['reviews', t('Reviews')], ['cohorts', t('Cohorts')], ['analytics', t('Analytics')], ['settings', t('Settings & access')]]} value={tab} onChange={setTab} />
      {tab === 'content' && <Content course={c} reload={course.reload} />}
      {tab === 'members' && <Members course={c} onChange={() => void course.reload()} />}
      {tab === 'settings' && <CourseSettings course={c} onSaved={() => void course.reload()} />}
      {['discussion', 'reviews', 'cohorts', 'analytics'].includes(tab) && (
        <PageSuspense key={tab}>
          {tab === 'discussion' && <CourseDiscussion course={c} />}
          {tab === 'reviews' && <CourseReviews course={c} />}
          {tab === 'cohorts' && <CourseCohorts course={c} />}
          {tab === 'analytics' && <CourseAnalytics course={c} />}
        </PageSuspense>
      )}
    </>
  );
}

// --- portal settings ---------------------------------------------------------------------------
function PortalSettings() {
  const t = useT('courses');
  const portal = useLoad(() => api.get('/api/courses/portal'), []);
  const [p, setP] = useState<any>(null);
  useEffect(() => {
    if (portal.data) setP(portal.data);
  }, [portal.data]);
  if (!p) return <Spinner />;
  const s = p.settings;
  const setS = (patch: any) => setP({ ...p, settings: { ...s, ...patch } });
  const save = async () => {
    const r = await act(() => api.patch('/api/courses/portal', { slug: p.slug, settings: s }), t('Saved'));
    if (r) setP(r);
  };
  return (
    <div className="grid2 course-settings">
      <div className="card" data-tour="portal-settings">
        <h2>{t('Member portal')}</h2>
        <Field label={t('Address')}>
          <CodeBox text={p.url} />
        </Field>
        <p className="muted small" style={{ marginTop: -4 }}>
          <a href={p.url} target="_blank" rel="noreferrer">
            {t('Open ↗')}
          </a>{' '}
          {t('· Members sign in with their email and get a login link (valid for 30 minutes, single use) – no password needed. This requires email sending to be set up under Settings → Email & SMS.')}
        </p>
        <Field label={t('Custom short address (optional)')} hint={t('e.g. academy → /portal/academy')}>
          <Input value={p.slug} onChange={(v) => setP({ ...p, slug: v })} placeholder={t('academy')} />
        </Field>
        <Field label={t('Title')}>
          <Input value={s.title} onChange={(v) => setS({ title: v })} placeholder={p.defaults.title} />
        </Field>
        <Field label={t('Greeting')} hint={t('Shown on the sign-in page and above the courses.')}>
          <Textarea value={s.welcome} onChange={(v) => setS({ welcome: v })} rows={3} />
        </Field>
      </div>
      <div className="card">
        <h2>{t('Appearance')}</h2>
        <p className="muted small" style={{ marginTop: 0 }}>
          {t('Empty = the sub-account’s branding (logo and color from the agency settings).')}
        </p>
        <Field label={t('Colour')}>
          <div className="row" style={{ alignItems: 'center' }}>
            <input type="color" value={s.color || p.defaults.color} onChange={(e) => setS({ color: e.target.value })} style={{ width: 64, height: 36, padding: 2 }} />
            {s.color && (
              <button className="btn small ghost" onClick={() => setS({ color: '' })}>
                {t('Reset')}
              </button>
            )}
          </div>
        </Field>
        <Field label={t('Logo')}>
          <ImagePicker value={s.logo_url} onChange={(v) => setS({ logo_url: v })} />
        </Field>
        {!s.logo_url && p.defaults.logo_url && <p className="muted small">{t('Currently: the sub-account’s logo.')}</p>}
        <Field label={t('Support email')} hint={t('Shown to members for questions.')}>
          <Input type="email" value={s.support_email} onChange={(v) => setS({ support_email: v })} placeholder={p.defaults.support_email} />
        </Field>
      </div>
      <div className="actions" style={{ gridColumn: '1 / -1' }}>
        <button className="btn" onClick={save}>
          {t('Save')}
        </button>
      </div>
      <Slot name="portal.settings" />
    </div>
  );
}

export function Courses() {
  const t = useT('courses');
  const list = useCourses();
  const [tab, setTab] = useState('courses');
  const [modal, setModal] = useState(false);
  const [library, setLibrary] = useState(false);
  const [title, setTitle] = useState('');
  const create = async () => {
    const r = await act(() => api.post('/api/courses', { title }));
    if (r) navigate(`courses/${r.id}`);
  };
  return (
    <>
      <PageHead title={t('Courses')} sub={t('Online courses with a member portal – access via tag, purchase, workflow or manually')}>
        <button className="btn secondary" data-tour="course-videos" onClick={() => setLibrary(true)}>
          {t('Video library')}
        </button>
        <CourseAiButton />
        <button className="btn" data-tour="courses-new" onClick={() => setModal(true)}>
          {t('+ New course')}
        </button>
      </PageHead>
      <Tabs tabs={[['courses', t('Courses')], ['paths', t('Learning paths')], ['portal', t('Member portal')]]} value={tab} onChange={setTab} />
      {library && (
        <PageSuspense>
          <VideoLibrary onClose={() => setLibrary(false)} />
        </PageSuspense>
      )}
      {tab === 'portal' ? (
        <PortalSettings />
      ) : tab === 'paths' ? (
        <PageSuspense>
          <LearningPaths />
        </PageSuspense>
      ) : list.loading && !list.data ? (
        <Spinner />
      ) : list.data?.length ? (
        <SortableGrid id="courses-list" className="course-grid" data-tour="courses-list">
          {list.data.map((c) => (
            <div key={c.id} className="card course-card" {...pressable(() => navigate(`courses/${c.id}`))}>
              <div className="course-cover" style={c.cover_image ? { backgroundImage: `url("${c.cover_image}")` } : undefined}>
                {!c.cover_image && <Icon name="courses" size={34} />}
                <Badge tone={c.status === 'published' ? 'green' : 'gray'}>{c.status === 'published' ? t('Live') : t('Draft')}</Badge>
              </div>
              <div className="course-body">
                <h3>{c.title}</h3>
                <div className="muted small">
                  {t.plural(c.modules, { other: '{n} modules ·' })} {t.plural(c.lessons, { other: '{n} lessons' })}{c.minutes ? t(' · {n} min', { n: c.minutes }) : ''}
                </div>
                <div className="small">
                  <Icon name="contacts" size={14} /> {t.plural(c.members, { other: '{n} students' })}{c.completed ? t(' · {n} completed', { n: c.completed }) : ''}
                </div>
              </div>
            </div>
          ))}
        </SortableGrid>
      ) : (
        <Empty action={<button className="btn" onClick={() => setModal(true)}>{t('Create your first course')}</button>}>
          {t('No courses yet. Create modules and lessons with video, text and downloads – members learn in their own member portal.')}
        </Empty>
      )}
      {modal && (
        <Modal
          title={t('New course')}
          onClose={() => setModal(false)}
          footer={
            <button className="btn" disabled={!title.trim()} onClick={create}>
              {t('Create')}
            </button>
          }
        >
          <Field label={t('Title')} hint={t('Starts as a draft with a first module and one lesson.')} tour="course-title">
            <Input value={title} onChange={setTitle} autoFocus placeholder={t('e.g. Social Media Kickstart')} />
          </Field>
        </Modal>
      )}
    </>
  );
}

// --- used by other pages -------------------------------------------------------------------------

/** Workflow step „Kurszugang geben / entziehen“. */
export function CourseStep({ step, set }: { step: any; set: (p: any) => void }) {
  const t = useT('courses');
  const list = useCourses();
  return (
    <>
      <Field label={t('Course')}>
        <Select value={step.course_id} onChange={(v) => set({ course_id: v })} placeholder={t('choose…')} options={(list.data ?? []).map((c) => [c.id, `${c.title}${c.status === 'published' ? '' : ` (${t('Draft')})`}`])} />
      </Field>
      <p className="muted small">{step.type === 'course_revoke' ? t('Removes the contact’s access; their progress stays saved.') : t('Grants the contact access to the course. They sign in to the member portal with their email.')}</p>
    </>
  );
}

/** Optional course filter for the course triggers in workflows. */
export function CourseTriggerFilter({ value, onChange }: { value: string | undefined; onChange: (v: string) => void }) {
  const t = useT('courses');
  const list = useCourses();
  return (
    <Field label={t('Course')}>
      <Select value={value} onChange={onChange} placeholder={t('any course')} options={(list.data ?? []).map((c) => [c.id, c.title])} />
    </Field>
  );
}

/** "Courses" card on the contact page: enrollments with progress, grant / revoke, login link. */
export function ContactCourses({ contactId }: { contactId: string }) {
  const t = useT('courses');
  const mine = useLoad(() => api.get<any[]>(`/api/contacts/${contactId}/courses`), [contactId]);
  const all = useCourses();
  const [pick, setPick] = useState('');
  const login = useLoginLink();
  if (mine.error) return null;
  const has = new Set((mine.data ?? []).filter((e) => e.status === 'active').map((e) => e.course_id));
  const options = (all.data ?? []).filter((c) => !has.has(c.id)).map((c) => [c.id, c.title] as [string, string]);
  return (
    <div className="card">
      <h2>{t('Courses')}</h2>
      {(mine.data ?? []).map((e) => (
        <div key={e.id} style={{ marginBottom: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <Link to={`courses/${e.course_id}`}>{e.course_title}</Link>
            {e.status === 'active' ? e.completed_at ? <Badge tone="green">{t('completed')}</Badge> : <Badge tone="blue">{t('active')}</Badge> : <Badge tone="red">{t('revoked')}</Badge>}
          </div>
          <Progress p={e.progress} />
          <div className="muted small">
            {t.plural(e.progress.total, { other: '{done}/{n} lessons ·' }, { done: e.progress.done })} {e.last_seen_at ? t('last seen {time}', { time: ago(e.last_seen_at) }) : t('not signed in yet')} {t('· via {source}', { source: SOURCE[e.source] ? t(SOURCE[e.source]) : e.source })}
          </div>
          <div className="actions" style={{ marginTop: 4 }}>
            {e.status === 'active' ? (
              <>
                <a href="#" className="small" onClick={(ev) => (ev.preventDefault(), void login.send(e.course_id, contactId))}>
                  {t('Send login link')}
                </a>
                <a href="#" className="small" onClick={async (ev) => (ev.preventDefault(), confirmAsk(t('Revoke access to “{title}”?', { title: e.course_title })) && (await act(() => api.del(`/api/courses/${e.course_id}/enrollments/${contactId}`), t('Access revoked'))) && mine.reload())}>
                  {t('revoke')}
                </a>
              </>
            ) : (
              <a href="#" className="small" onClick={async (ev) => (ev.preventDefault(), (await act(() => api.post(`/api/courses/${e.course_id}/enrollments`, { contact_id: contactId }), t('Access restored'))) && mine.reload())}>
                {t('restore access')}
              </a>
            )}
          </div>
        </div>
      ))}
      {!mine.data?.length && <p className="muted">{t('None.')}</p>}
      {options.length > 0 && (
        <div className="row" style={{ alignItems: 'center' }}>
          <div className="grow">
            <Select value={pick} onChange={setPick} placeholder={t('Grant course access…')} options={options} />
          </div>
          <button className="btn small secondary" disabled={!pick} aria-label={t('Grant course access')} onClick={async () => (await act(() => api.post(`/api/courses/${pick}/enrollments`, { contact_id: contactId }), t('Access granted'))) && (setPick(''), mine.reload())}>
            +
          </button>
        </div>
      )}
      {login.modal}
    </div>
  );
}
