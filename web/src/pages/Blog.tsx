import { Suspense, useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api, d, dt } from '../api';
import { act, Badge, Check, confirmAsk, Copy, Empty, Field, Input, Modal, pressable, Select, Spinner, TagInput, Textarea, toast, useLoad } from '../ui';
import { ImagePicker, MarkdownEditor, fromLocalInput, toLocalInput } from './ContentKit';
import { lazyPages } from '../lazy';

// The AI writer of the Funnel & Website AI (docs/site-ai.md#ai-writer).
const { AiWriteButton } = lazyPages(() => import('./site/AiWriter'), 'AiWriteButton');
import { useT } from '../i18n';
import { MoreFields } from '../areas/fields';

/** Blog tab of a website (Funnels & Websites → Website → Blog). */

/** German labels (message ids of the sites catalog), shown through t(). */
const STATUS: Record<string, [string, 'gray' | 'yellow' | 'green']> = {
  draft: ['Draft', 'gray'],
  scheduled: ['Scheduled', 'yellow'],
  published: ['Published', 'green'],
};

export function StatusBadge({ p }: { p: any }) {
  const t = useT('sites');
  const [label, tone] = STATUS[p.status] ?? [p.status, 'gray'];
  return (
    <Badge tone={tone}>
      {STATUS[p.status] ? t(label) : label}
      {p.status === 'scheduled' && p.publish_at ? ` · ${dt(p.publish_at)}` : ''}
    </Badge>
  );
}

function BlogSettings({ funnel, info, onClose, onSaved }: { funnel: any; info: any; onClose: () => void; onSaved: () => void }) {
  const t = useT('sites');
  const [s, setS] = useState({ title: t('Blog'), description: '', per_page: 9, ...(info?.settings ?? {}) });
  const save = async () => {
    const r = await act(() => api.patch(`/api/funnels/${funnel.id}`, { settings: { blog: { title: s.title, description: s.description, per_page: Number(s.per_page) || 9 } } }), t('Saved'));
    if (r) {
      onSaved();
      onClose();
    }
  };
  return (
    <Modal title={t('Blog settings')} onClose={onClose} footer={<button className="btn" onClick={save}>{t('Save')}</button>}>
      <Field label={t('Heading of the blog page')}>
        <Input value={s.title} onChange={(v) => setS({ ...s, title: v })} placeholder={t('Blog')} />
      </Field>
      <Field label={t('Introduction (also for Google)')}>
        <Textarea value={s.description} onChange={(v) => setS({ ...s, description: v })} rows={3} placeholder={t('Tips on …')} />
      </Field>
      <Field label={t('Posts per page')}>
        <Input type="number" min={3} max={48} value={s.per_page} onChange={(v) => setS({ ...s, per_page: Number(v) })} />
      </Field>
    </Modal>
  );
}

function PostEditor({ funnel, postId, tags, onBack }: { funnel: any; postId: string; tags: string[]; onBack: () => void }) {
  const t = useT('sites');
  const loaded = useLoad(() => api.get(`/api/funnels/${funnel.id}/posts/${postId}`), [postId]);
  const [p, setP] = useState<any>(null);
  const [dirty, setDirty] = useState(false);
  const [html, setHtml] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (loaded.data) setP({ ...loaded.data, seo: loaded.data.seo ?? {} });
  }, [loaded.data]);
  useEffect(() => {
    if (!p) return;
    const timer = setTimeout(() => api.text('POST', `/api/funnels/${funnel.id}/posts/preview`, p).then(setHtml), 400);
    return () => clearTimeout(timer);
  }, [p, funnel.id]);
  if (!p) return <Spinner />;

  const set = (patch: any) => {
    setP({ ...p, ...patch });
    setDirty(true);
  };
  const setSeo = (patch: any) => set({ seo: { ...p.seo, ...patch } });
  const save = async (extra: any = {}) => {
    setBusy(true);
    const body = { title: p.title, slug: p.slug, excerpt: p.excerpt, cover_image: p.cover_image, content: p.content, author: p.author, tags: p.tags, status: p.status, publish_at: p.publish_at || null, seo: p.seo, ...extra };
    const r = await act(() => api.patch(`/api/funnels/${funnel.id}/posts/${p.id}`, body));
    setBusy(false);
    if (!r) return;
    setP({ ...r, seo: r.seo ?? {} });
    setDirty(false);
    toast(r.status === 'published' ? (p.status === 'published' ? t('Saved') : t('Published 🎉')) : r.status === 'scheduled' ? t('Scheduled for {date}', { date: dt(r.publish_at) }) : t('Draft saved'));
  };
  const live = p.status === 'published' ? p.url : p.preview_url;

  return (
    <>
      <div className="row" style={{ marginBottom: 12, alignItems: 'center' }}>
        <button className="btn secondary" onClick={() => (!dirty || confirmAsk(t('Discard unsaved changes?'))) && onBack()}>
          {t('← All posts')}
        </button>
        <StatusBadge p={p} />
        <span className="grow" />
        {live && (
          <a className="btn secondary" href={live} target="_blank" rel="noreferrer">
            {p.status === 'published' ? t('View ↗') : t('Preview link ↗')}
          </a>
        )}
        <button className="btn secondary" disabled={busy || !dirty} onClick={() => save()}>
          {dirty ? t('Save') : t('Saved ✓')}
        </button>
        {p.status !== 'published' && (
          <button className="btn" disabled={busy} onClick={() => save({ status: 'published', publish_at: p.publish_at && Date.parse(p.publish_at) <= Date.now() ? p.publish_at : null })}>
            {t('Publish now')}
          </button>
        )}
      </div>
      <div className="builder post-builder">
        <div>
          <div className="card">
            <Field label={t('Title')}>
              <Input value={p.title} onChange={(v) => set({ title: v })} />
            </Field>
            <Field label={t('Cover image')}>
              <ImagePicker value={p.cover_image} onChange={(v) => set({ cover_image: v })} />
            </Field>
            <Field label={t('Content')}>
              <MarkdownEditor value={p.content ?? ''} onChange={(v) => set({ content: v })} rows={18} placeholder={t('## Subheading\n\nYour text …')} />
              <Suspense fallback={null}>
                <AiWriteButton kind="blog" topic={p.title} current={p.content} onText={(r) => set({ content: r.text, ...(p.title ? {} : { title: r.title ?? '' }), ...(p.excerpt ? {} : { excerpt: r.excerpt ?? '' }) })} />
              </Suspense>
            </Field>
            {/* Einfach-Modus: address, excerpt, author and tags behind one toggle (the address follows the title by itself) */}
            <MoreFields id="blog-post" values={[p.excerpt, p.author, p.tags]}>
              <Field label={t('Address')} hint={p.url}>
                <Input value={p.slug} onChange={(v) => set({ slug: v })} />
              </Field>
              <Field label={t('Summary')} hint={t('Shown in the overview, below the title and in the RSS feed. Empty = beginning of the text.')}>
                <Textarea value={p.excerpt} onChange={(v) => set({ excerpt: v })} rows={3} />
              </Field>
              <div className="grid2">
                <Field label={t('Author')}>
                  <Input value={p.author} onChange={(v) => set({ author: v })} />
                </Field>
                <Field label="Tags">
                  <TagInput value={p.tags ?? []} onChange={(v) => set({ tags: v })} suggestions={tags} />
                </Field>
              </div>
            </MoreFields>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>{t('Publication')}</h3>
            <div className="grid2">
              <Field label="Status">
                <Select value={p.status} onChange={(v) => set({ status: v })} options={[['draft', t('Draft')], ['scheduled', t('Scheduled')], ['published', t('Published')]]} />
              </Field>
              {p.status !== 'draft' && (
                <Field label={p.status === 'scheduled' ? t('Publishes on') : t('Date (empty = now)')}>
                  <Input type="datetime-local" value={toLocalInput(p.status === 'published' ? p.published_at ?? p.publish_at : p.publish_at)} onChange={(v) => set({ publish_at: fromLocalInput(v) })} />
                </Field>
              )}
            </div>
            <p className="muted small" style={{ margin: 0 }}>
              {t('Scheduled posts go online automatically at the set time.')} {p.views ? t.plural(p.views, { other: '{n} views so far.' }) : ''}
            </p>
          </div>
          <MoreFields id="blog-seo" label={t('SEO & social media')} values={[p.seo.title, p.seo.description, p.seo.og_image, p.seo.noindex]}>
            <div className="card">
              <h3 style={{ marginBottom: 10 }}>{t('SEO & social media')}</h3>
              <Field label={t('Title for Google')} hint={t('{n}/{max} characters', { n: (p.seo.title || p.title || '').length, max: 60 })}>
                <Input value={p.seo.title} onChange={(v) => setSeo({ title: v })} placeholder={p.title} />
              </Field>
              <Field label={t('Description for Google')} hint={t('{n}/{max} characters', { n: (p.seo.description || '').length, max: 160 })}>
                <Textarea value={p.seo.description} onChange={(v) => setSeo({ description: v })} rows={3} placeholder={p.excerpt || p.excerpt_auto} />
              </Field>
              <Field label={t('Image for social media (empty = cover image)')}>
                <ImagePicker value={p.seo.og_image} onChange={(v) => setSeo({ og_image: v })} />
              </Field>
              <Check checked={!!p.seo.noindex} onChange={(v) => setSeo({ noindex: v })} label={t('Do not show in Google (noindex)')} />
            </div>
          </MoreFields>
          <div className="actions" style={{ marginTop: 14 }}>
            <button
              className="btn danger"
              onClick={async () => {
                if (confirmAsk(t('Delete post “{name}”?', { name: p.title })) && (await act(() => api.del(`/api/funnels/${funnel.id}/posts/${p.id}`), t('Deleted')))) onBack();
              }}
            >
              {t('Delete')}
            </button>
          </div>
        </div>
        <div>
          <p className="muted small">{t('Live preview')}</p>
          <iframe className="preview-frame" srcDoc={html} title={t('Preview')} sandbox="allow-scripts" />
        </div>
      </div>
    </>
  );
}

export function BlogTab({ funnel }: { funnel: any }) {
  const t = useT('sites');
  const posts = useLoad(() => api.get<any[]>(`/api/funnels/${funnel.id}/posts`), [funnel.id]);
  const info = useLoad(() => api.get(`/api/funnels/${funnel.id}/blog`), [funnel.id]);
  const [edit, setEdit] = useState('');
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [settings, setSettings] = useState(false);
  const [filter, setFilter] = useState('');
  const tags: string[] = (info.data?.tags ?? []).map((x: any) => x.tag);

  if (edit)
    return (
      <PostEditor
        funnel={funnel}
        postId={edit}
        tags={tags}
        onBack={() => {
          setEdit('');
          void posts.reload();
          void info.reload();
        }}
      />
    );

  const list = (posts.data ?? []).filter((p) => !filter || p.status === filter);
  const count = (s: string) => (posts.data ?? []).filter((p) => p.status === s).length;
  return (
    <>
      <div className="row" style={{ marginBottom: 12, alignItems: 'center' }}>
        <button className="btn" data-tour="blog-new" onClick={() => setCreating(true)}>
          {t('+ New post')}
        </button>
        <div style={{ width: 190 }} data-tour="blog-filter">
          <Select value={filter} onChange={setFilter} placeholder={t('All ({n})', { n: posts.data?.length ?? 0 })} options={[['published', t('Published ({n})', { n: count('published') })], ['scheduled', t('Scheduled ({n})', { n: count('scheduled') })], ['draft', t('Drafts ({n})', { n: count('draft') })]]} />
        </div>
        <span className="grow" />
        {info.data && (
          <>
            <a className="btn small secondary" href={info.data.url} target="_blank" rel="noreferrer">
              <Icon name="blog" /> {t('View blog ↗')}
            </a>
            <Copy text={info.data.rss_url} label={t('Copy RSS link')} />
          </>
        )}
        <button className="btn small secondary" data-tour="blog-settings" onClick={() => setSettings(true)}>
          {t('Settings')}
        </button>
      </div>
      {info.data && (posts.data ?? []).some((p) => p.status === 'published') && (
        <p className="muted small" style={{ marginTop: -4 }}>
          {/* i18n-ignore – Markdown example */}
          {t('Public at')} <a href={info.data.url} target="_blank" rel="noreferrer">{info.data.url}</a> {t('– link to the blog from your pages, e.g. with a button or in the footer')} (<code>[Blog]({info.data.url})</code>).
        </p>
      )}
      {info.data?.page_conflict && (posts.data ?? []).length > 0 && (
        <p className="notice-warn">{t('The page with the path “blog” is covered by the blog – rename it if you need both.')}</p>
      )}
      {posts.loading && !posts.data ? (
        <Spinner />
      ) : list.length ? (
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>{t('Post')}</th>
                <th>Status</th>
                <th>{t('Date')}</th>
                <th style={{ textAlign: 'right' }}>{t('Views')}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="click" {...pressable(() => setEdit(p.id))}>
                  <td>
                    <div className="post-row">
                      {p.cover_image ? <img src={p.cover_image} alt="" /> : <span className="post-thumb"><Icon name="blog" /></span>}
                      <div style={{ minWidth: 0 }}>
                        <strong>{p.title}</strong>
                        <div className="muted small">
                          /{p.slug}
                          {p.tags?.length ? ` · ${p.tags.join(', ')}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <StatusBadge p={p} />
                  </td>
                  <td className="muted">{p.published_at ? d(p.published_at) : t('changed {date}', { date: d(p.updated_at) })}</td>
                  <td style={{ textAlign: 'right' }}>{p.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty action={!filter && <button className="btn" onClick={() => setCreating(true)}>{t('Write the first post')}</button>}>
          {filter ? t('No posts with this status.') : <>{t('No posts yet. They appear at')} <code>{info.data?.url ?? '/blog'}</code>{t(', with an RSS feed and in the sitemap.')}</>}
        </Empty>
      )}
      {creating && (
        <Modal
          title={t('New post')}
          onClose={() => setCreating(false)}
          footer={
            <button
              className="btn"
              disabled={!title.trim()}
              onClick={async () => {
                const r = await act(() => api.post(`/api/funnels/${funnel.id}/posts`, { title }));
                if (r) {
                  setCreating(false);
                  setTitle('');
                  setEdit(r.id);
                }
              }}
            >
              {t('Create')}
            </button>
          }
        >
          <Field label={t('Title')} hint={t('Starts as a draft – only “Publish” makes it visible.')}>
            <Input value={title} onChange={setTitle} autoFocus placeholder={t('e.g. 5 tips for …')} />
          </Field>
        </Modal>
      )}
      {settings && <BlogSettings funnel={funnel} info={info.data} onClose={() => setSettings(false)} onSaved={() => void info.reload()} />}
    </>
  );
}
