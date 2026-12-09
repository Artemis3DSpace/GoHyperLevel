import { Suspense, useState, type ReactNode } from 'react';
import { Icon } from '../icons';
import { lazyPages } from '../lazy';
import { api, dt } from '../api';
import { useSession } from '../session';
import { DomainBadge } from './Agency';
import { BlogTab } from './Blog';
import { AbTestTab, useRunningTests } from './AbTests';
import { act, Check, confirmAsk, Empty, Field, Input, Link, Modal, navigate, PageHead, pressable, Select, Spinner, Tabs, Textarea, toast, useLoad } from '../ui';
import { QrButton } from '../QrCode';
import { useT } from '../i18n';
import { MoreFields, useSimple } from '../areas/fields';
import { SortableGrid } from '../sortable/Sortable';

// The page editor, the design, collections, redirects, statistics, accessibility check and the template gallery load as their own chunks
// (web/src/pages/site): none of it is part of the first download.
const { SiteEditor } = lazyPages(() => import('./site/Editor'), 'SiteEditor');
const { DesignTab } = lazyPages(() => import('./site/Design'), 'DesignTab');
const { CmsTab } = lazyPages(() => import('./site/Cms'), 'CmsTab');
const { RedirectsTab } = lazyPages(() => import('./site/Redirects'), 'RedirectsTab');
const { A11yTab } = lazyPages(() => import('./site/A11y'), 'A11yTab');
const { AnalyticsTab } = lazyPages(() => import('./site/Analytics'), 'AnalyticsTab');
const { TemplateGallery } = lazyPages(() => import('./site/Templates'), 'TemplateGallery');
// Funnel & Website AI: "Create with AI" and the banner of an unpublished AI draft (docs/site-ai.md).
const { SiteAiCreate } = lazyPages(() => import('./site/AiCreate'), 'SiteAiCreate');
const { SiteAiDraftBanner } = lazyPages(() => import('./site/AiPanel'), 'SiteAiDraftBanner');
// SEO-Check, structured data, password protection, URL text and own fonts (docs/sites.md#seo-check).
const { SiteSeoTab, SiteFonts } = lazyPages(() => import('./SiteSeo'), 'SiteSeoTab', 'SiteFonts');

const Later = ({ children }: { children: ReactNode }) => <Suspense fallback={<Spinner />}>{children}</Suspense>;

/** `endpoints` lets other editors reuse the builder (A/B variants); `extra` replaces the live link. */
function PageBuilder(props: { page: any; funnel: any; onSaved: () => void; endpoints?: { save: string; preview: string }; extra?: ReactNode; focusBlock?: string }) {
  return (
    <Later>
      <SiteEditor {...props} />
    </Later>
  );
}

export function FunnelEditor({ id }: { id: string }) {
  const t = useT('sites');
  const session = useSession();
  const funnel = useLoad(() => api.get(`/api/funnels/${id}`), [id]);
  const domainInfo = useLoad(() => api.get('/api/domain-info'), []);
  const [pageId, setPageId] = useState('');
  const [tab, setTab] = useState(() => {
    const q = new URLSearchParams(location.search).get('tab') ?? '';
    return ['blog', 'design', 'cms', 'redirects', 'stats', 'a11y', 'seo', 'settings'].includes(q) ? q : 'pages';
  });
  const [focusBlock, setFocusBlock] = useState('');
  const [newPage, setNewPage] = useState('');
  const [pageTab, setPageTab] = useState('content');
  const testing = useRunningTests(id);
  const simple = useSimple();
  if (!funnel.data) return <Spinner />;
  const f = funnel.data;
  const page = f.pages.find((p: any) => p.id === pageId) ?? f.pages[0];
  const s = f.settings ?? {};
  const saveSettings = (patch: any) => act(() => api.patch(`/api/funnels/${id}`, patch), t('Saved')).then(() => funnel.reload());

  return (
    <>
      <PageHead title={f.name} sub={<a href={f.url} target="_blank" rel="noreferrer">{f.url}</a>}>
        <QrButton url={f.url} title={t('Funnel {name}', { name: f.name })} />
        <Link to="funnels" className="btn secondary">
          {t('← Overview')}
        </Link>
      </PageHead>
      <Later>
        <SiteAiDraftBanner funnelId={id} />
      </Later>
      <Tabs
        tabs={[
          ['pages', t('Pages')],
          ['design', t('Design')],
          ...(f.kind === 'website' ? [['blog', t('Blog')] as [string, string], ['cms', t('Content (CMS)')] as [string, string], ['redirects', t('Redirects')] as [string, string]] : []),
          ['stats', t('Statistics')],
          ['a11y', t('Accessibility')],
          ['seo', t('SEO & access')],
          ['settings', t('Settings & domain')],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'blog' && <BlogTab funnel={f} />}
      {tab === 'design' && (
        <Later>
          <DesignTab funnel={f} onSaved={funnel.reload} />
          <SiteFonts funnelId={f.id} />
        </Later>
      )}
      {tab === 'seo' && (
        <Later>
          <SiteSeoTab funnel={f} />
        </Later>
      )}
      {tab === 'cms' && (
        <Later>
          <CmsTab funnel={f} onChanged={funnel.reload} />
        </Later>
      )}
      {tab === 'redirects' && (
        <Later>
          <RedirectsTab funnel={f} />
        </Later>
      )}
      {tab === 'stats' && (
        <Later>
          <AnalyticsTab funnel={f} />
        </Later>
      )}
      {tab === 'a11y' && (
        <Later>
          <A11yTab
            funnel={f}
            onChanged={funnel.reload}
            onOpenPage={(pid, blockId) => {
              setPageId(pid);
              setFocusBlock(blockId ?? '');
              setPageTab('content');
              setTab('pages');
            }}
          />
        </Later>
      )}
      {tab === 'pages' && (
        <>
          <div className="row" style={{ marginBottom: 12, alignItems: 'center' }} data-tour="funnel-pages">
            {f.pages.map((p: any, i: number) => (
              <button key={p.id} className={`btn small ${p.id === page?.id ? '' : 'secondary'}`} onClick={() => setPageId(p.id)}>
                {i + 1}. {p.name} <span style={{ fontWeight: 400 }}>({t.plural(p.views, { other: '{n} views' })})</span>
                {testing.has(p.id) && <span className="ab-dot" title={t('A/B test running')}>{t('A/B')}</span>}
              </button>
            ))}
            <div style={{ width: 180 }}>
              <Input value={newPage} onChange={setNewPage} placeholder={t('New page…')} />
            </div>
            <button
              className="btn small secondary"
              disabled={!newPage}
              onClick={async () => {
                const p = await act(() => api.post(`/api/funnels/${id}/pages`, { name: newPage }));
                if (p) {
                  setNewPage('');
                  await funnel.reload();
                  setPageId(p.id);
                }
              }}
            >
              {t('+ Page')}
            </button>
            {page && f.pages.length > 1 && (
              <button className="btn small ghost" onClick={async () => confirmAsk(t('Delete page “{name}”?', { name: page.name })) && (await act(() => api.del(`/api/funnel-pages/${page.id}`))) && (setPageId(''), funnel.reload())}>
                {t('Delete page')}
              </button>
            )}
          </div>
          {page && (
            <div className="row" style={{ marginBottom: 12, alignItems: 'center' }}>
              <span className="muted">{t('Path:')}</span>
              <div style={{ width: 200 }}>
                <Input
                  value={page.slug}
                  aria-label={t('Page path')}
                  onChange={(v) => funnel.setData({ ...f, pages: f.pages.map((p: any) => (p.id === page.id ? { ...p, slug: v } : p)) })}
                  onBlur={() => act(() => api.patch(`/api/funnel-pages/${page.id}`, { slug: page.slug })).then(() => funnel.reload())}
                />
              </div>
              <span className="muted small">{page.url}</span>
              <QrButton url={page.url} title={t('Page {name}', { name: page.name ?? page.title ?? '' }).trim()} />
            </div>
          )}
          {page && <Tabs tabs={[['content', t('Content')], ['ab', testing.has(page.id) ? `${t('A/B test')} ●` : t('A/B test')]]} value={pageTab} onChange={setPageTab} />}
          {page && pageTab === 'ab' ? (
            <AbTestTab
              page={page}
              funnel={f}
              onPageChanged={funnel.reload}
              renderEditor={(variant, back) => (
                <PageBuilder
                  page={variant}
                  funnel={f}
                  onSaved={() => {}}
                  endpoints={{ save: `/api/ab-variants/${variant.id}`, preview: `/api/ab-variants/${variant.id}/preview` }}
                  extra={
                    <button className="btn secondary" onClick={back}>
                      {t('← Back to the test')}
                    </button>
                  }
                />
              )}
            />
          ) : page ? (
            <PageBuilder page={page} funnel={f} onSaved={funnel.reload} focusBlock={focusBlock} />
          ) : (
            <Empty>{t('No pages.')}</Empty>
          )}
        </>
      )}
      {tab === 'settings' && (
        <div className="card" style={{ maxWidth: 760 }}>
          <Field label="Name">
            <Input value={f.name} onChange={(v) => funnel.setData({ ...f, name: v })} onBlur={() => saveSettings({ name: f.name })} />
          </Field>
          <Field label={t('Path')} hint={`${location.origin}/p/${f.slug}`}>
            <Input value={f.slug} onChange={(v) => funnel.setData({ ...f, slug: v })} onBlur={() => saveSettings({ slug: f.slug })} />
          </Field>
          <Field
            tour="funnel-domain"
            label={t('Custom domain')}
            hint={
              <>
                {t('At your domain provider, set an A record for')} <code>@</code> {t('and')} <code>www</code> {t('pointing to')} <code>{domainInfo.data?.server_ip || t('the server IP')}</code>
                {/* the English catalog has the verb before the address */}
                {t('.')}{' '}
                {domainInfo.data?.agent ? t('HTTPS then sets itself up within a few minutes.') : t('Then add the domain to the proxy (README, “Eigene Domains”).')}
              </>
            }
          >
            <Input value={f.domain} onChange={(v) => funnel.setData({ ...f, domain: v })} onBlur={() => saveSettings({ domain: f.domain ?? '' })} placeholder={t('my-site.com')} />
          </Field>
          {f.domain && (
            <p style={{ marginTop: -6 }}>
              <DomainBadge status={f.domain_status} /> <span className="muted small">{f.domain_status?.message}</span>{' '}
              <a href="#" onClick={(e) => (e.preventDefault(), funnel.reload())}>
                {t('refresh')}
              </a>
            </p>
          )}
          <Field label={t('Brand colour')}>
            <input type="color" value={s.color || '#2563eb'} onChange={(e) => funnel.setData({ ...f, settings: { ...s, color: e.target.value } })} onBlur={() => saveSettings({ settings: { color: s.color } })} />
          </Field>
          <Field label={t('Description for Google & social media')}>
            <Textarea value={s.description} onChange={(v) => funnel.setData({ ...f, settings: { ...s, description: v } })} rows={2} />
          </Field>
          {/* Einfach-Modus: font, sharing details, favicon, footer, chat and tracking code behind one toggle */}
          <MoreFields id="funnel-settings" values={[s.font, s.site_name, s.og_image, s.noindex, s.favicon, s.head_code, s.footer_text, s.chat_widget]}>
            <div className="grid2">
              <Field label={t('Font (CSS)')}>
                <Input value={s.font} onChange={(v) => funnel.setData({ ...f, settings: { ...s, font: v } })} placeholder={t('Georgia')} />
              </Field>
              <Field label={t('Favicon URL')}>
                <Input value={s.favicon} onChange={(v) => funnel.setData({ ...f, settings: { ...s, favicon: v } })} />
              </Field>
            </div>
            <div className="grid2">
              <Field label={t('Site name (og:site_name)')}>
                <Input value={s.site_name} onChange={(v) => funnel.setData({ ...f, settings: { ...s, site_name: v } })} />
              </Field>
              <Field label={t('Default preview image')}>
                <Input value={s.og_image} onChange={(v) => funnel.setData({ ...f, settings: { ...s, og_image: v } })} placeholder="https://…" />
              </Field>
            </div>
            <Check checked={!!s.noindex} onChange={(v) => funnel.setData({ ...f, settings: { ...s, noindex: v } })} label={t('Hide the whole site from Google (e.g. while building it)')} />
            <p className="muted small">
              {t('Included automatically:')} <a href={`${f.url}/sitemap.xml`} target="_blank" rel="noreferrer">sitemap.xml</a> {t('and')} <a href={`${f.url}/robots.txt`} target="_blank" rel="noreferrer">robots.txt</a> {t('– submit the sitemap in Google Search Console.')}
            </p>
            <Field label={t('Footer (e.g. [Imprint](/p/slug/impressum) · [Privacy](…))')}>
              <Input value={s.footer_text} onChange={(v) => funnel.setData({ ...f, settings: { ...s, footer_text: v } })} />
            </Field>
            <Check checked={!!s.chat_widget} onChange={(v) => funnel.setData({ ...f, settings: { ...s, chat_widget: v } })} label={t('Show live chat (turn it on under Settings → Live chat)')} />
            {/* raw code: Profi only – unless it already holds something */}
            {(!simple || s.head_code) && (
              <Field label={t('Code in <head> (tracking, Meta Pixel, Plausible…)')}>
                <Textarea className="mono" value={s.head_code} onChange={(v) => funnel.setData({ ...f, settings: { ...s, head_code: v } })} rows={5} />
              </Field>
            )}
          </MoreFields>
          <div className="actions">
            <button className="btn" onClick={() => saveSettings({ settings: f.settings })}>
              {t('Save')}
            </button>
            {session.locations.length > 1 && (
              <div style={{ width: 220 }}>
                <Select
                  value=""
                  placeholder={t('Copy to another client…')}
                  options={session.locations.filter((l) => l.id !== session.locationId).map((l) => [l.id, l.name])}
                  onChange={async (target) => {
                    if (!target) return;
                    const r = await act(() => api.post(`/api/funnels/${id}/copy`, { location_id: target }));
                    const to = String(session.locations.find((l) => l.id === target)?.name);
                    if (r) toast(r.blog_posts ? t('Copied to {name} (with {forms} forms, {calendars} calendars, {posts} blog posts)', { name: to, forms: r.forms.length, calendars: r.calendars.length, posts: r.blog_posts }) : t('Copied to {name} (with {forms} forms, {calendars} calendars)', { name: to, forms: r.forms.length, calendars: r.calendars.length }));
                  }}
                />
              </div>
            )}
            <button className="btn danger" onClick={async () => confirmAsk(t('Delete the funnel with all its pages?')) && (await act(() => api.del(`/api/funnels/${id}`))) && navigate('funnels')}>
              {t('Delete')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function Funnels() {
  const t = useT('sites');
  const list = useLoad(() => api.get<any[]>('/api/funnels'), []);
  const [modal, setModal] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [aiCreate, setAiCreate] = useState(false);
  const [f, setF] = useState({ name: '', kind: 'funnel', template: 'leadmagnet' });
  return (
    <>
      <PageHead title={t('Funnels & websites')} sub={t('Landing pages, funnels and whole websites with forms and calendars')}>
        <button className="btn secondary" data-tour="funnels-templates" onClick={() => setGallery(true)}>
          {t('Browse templates')}
        </button>
        <button className="btn ai" data-tour="funnels-ai" onClick={() => setAiCreate(true)}>
          <Icon name="ai" size={15} /> {t('Create with AI')}
        </button>
        <button className="btn" data-tour="funnels-new" onClick={() => setModal(true)}>
          {t('+ New')}
        </button>
      </PageHead>
      {gallery && (
        <Later>
          <TemplateGallery onClose={() => setGallery(false)} onApplied={(r) => (setGallery(false), navigate(`funnels/${r.id}`))} />
        </Later>
      )}
      {aiCreate && (
        <Later>
          <SiteAiCreate onClose={() => setAiCreate(false)} onCreated={(r) => (setAiCreate(false), navigate(`funnels/${r.funnel_id}`))} />
        </Later>
      )}
      {list.loading && !list.data ? (
        <Spinner />
      ) : list.data?.length ? (
        <SortableGrid id="funnels-list" className="stats" data-tour="funnels-list">
          {list.data.map((x) => (
            <div key={x.id} className="card" style={{ cursor: 'pointer' }} {...pressable(() => navigate(`funnels/${x.id}`))}>
              <div className="muted small">{x.kind === 'website' ? <><Icon name="website" /> {t('Website')}</> : <><Icon name="funnels" /> {t('Funnel')}</>}</div>
              <h2 style={{ margin: '4px 0' }}>{x.name}</h2>
              <div className="muted small">
                {[t.plural(x.pages, { other: '{n} pages' }), t.plural(x.views, { other: '{n} views' }), dt(x.updated_at)].join(' · ')}
              </div>
              {x.domain && (
                <div className="small">
                  <Icon name="link" /> {x.domain} <DomainBadge status={x.domain_status} />
                </div>
              )}
            </div>
          ))}
        </SortableGrid>
      ) : (
        <Empty
          learn
          action={
            <>
              <button className="btn" onClick={() => setGallery(true)}>
                {t('Start from a template')}
              </button>{' '}
              <button className="btn secondary" onClick={() => setModal(true)}>
                {t('Start blank')}
              </button>
            </>
          }
        >
          {t('No pages yet.')}
        </Empty>
      )}
      {modal && (
        <Modal
          title={t('New funnel / website')}
          onClose={() => setModal(false)}
          footer={
            <button
              className="btn"
              onClick={async () => {
                const r = await act(() => api.post('/api/funnels', { ...f, name: f.name || t('New funnel') }));
                if (r) {
                  toast(t('Created'));
                  navigate(`funnels/${r.id}`);
                }
              }}
            >
              {t('Create')}
            </button>
          }
        >
          <Field label="Name" tour="funnel-name">
            <Input value={f.name} onChange={(v) => setF({ ...f, name: v })} autoFocus />
          </Field>
          <Field label={t('Type')} tour="funnel-kind">
            <Select value={f.kind} onChange={(v) => setF({ ...f, kind: v, template: v === 'website' ? 'website' : 'leadmagnet' })} options={[['funnel', t('Funnel')], ['website', t('Website')]]} />
          </Field>
          <Field label={t('Template')} tour="funnel-template">
            <Select
              value={f.template}
              onChange={(v) => setF({ ...f, template: v })}
              options={[
                ['leadmagnet', t('Lead magnet (opt-in + thank you)')],
                ['booking', t('Appointment booking')],
                ['website', t('Website (home, imprint, privacy)')],
                ['blank', t('Blank')],
              ]}
            />
          </Field>
        </Modal>
      )}
    </>
  );
}

