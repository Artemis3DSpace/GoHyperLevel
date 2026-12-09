import { useMemo, useState } from 'react';
import { api, dt } from '../../api';
import { Badge, Check, Copy, Empty, Field, Input, Modal, Select, Spinner, TagInput, Tabs, Textarea, act, confirmAsk, useLoad } from '../../ui';
import { ImageField } from './Fields';
import { SiteEditor } from './Editor';
import './site.css';
import { useT } from '../../i18n';
import { SortableGrid } from '../../sortable/Sortable';

/** German names of the field types (message ids of the sites catalog), shown through t(). */
const FIELD_LABEL: Record<string, string> = {
  text: 'Text (one line)',
  longtext: 'Long text (Markdown)',
  number: 'Number',
  image: 'Image',
  url: 'Link',
  email: 'Email',
  phone: 'Phone',
  date: 'Date',
  bool: 'Yes/No',
  select: 'Choice',
  tags: 'Tags',
  product: 'Product (buy button)',
  rating: 'Rating (1–5 stars)',
};
const TYPES = Object.keys(FIELD_LABEL);
const slugKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/[äÄ]/g, 'ae')
    .replace(/[öÖ]/g, 'oe')
    .replace(/[üÜ]/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);

/** Collections of a website (team, projects, products, testimonials …): fields, entries, list and detail templates. */
export function CmsTab({ funnel, onChanged }: { funnel: any; onChanged: () => void }) {
  const t = useT('sites');
  const list = useLoad(() => api.get<any[]>(`/api/funnels/${funnel.id}/collections`), [funnel.id]);
  const presets = useLoad(() => api.get<any>(`/api/funnels/${funnel.id}/collection-presets`), [funnel.id]);
  const [open, setOpen] = useState('');
  const [creating, setCreating] = useState(false);
  const cur = (list.data ?? []).find((c) => c.id === open);
  if (!list.data) return list.error ? <Empty>{list.error}</Empty> : <Spinner />;
  if (cur)
    return (
      <CollectionView
        key={cur.id}
        c={cur}
        funnel={funnel}
        back={() => setOpen('')}
        reload={async () => {
          await list.reload();
          onChanged();
        }}
      />
    );
  return (
    <div className="site-tab" data-tour="site-cms">
      <div className="card">
        <div className="row" style={{ alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{t('Collections')}</h3>
          <span className="grow" />
          <button className="btn" data-tour="site-cms-new" onClick={() => setCreating(true)}>
            {t('+ New collection')}
          </button>
        </div>
        <p className="muted small">
          {t('A collection is a list of similar content with its own fields – team, projects, products, testimonials, jobs. You maintain the entries once; the website shows them as a list (block “Collection”) and gives each entry its own page with its own address. The entries appear in the sitemap and in site search.')}
        </p>
      </div>
      {list.data.length === 0 ? (
        <Empty action={<button className="btn" onClick={() => setCreating(true)}>{t('Create the first collection')}</button>}>{t('No collections yet.')}</Empty>
      ) : (
        <SortableGrid id="cms.stats" className="stats">
          {list.data.map((c) => (
            <button key={c.id} className="card cms-card" onClick={() => setOpen(c.id)}>
              <h3>{c.name}</h3>
              <span className="muted small">
                {[t('{n} published', { n: c.published }), t('{n} in total', { n: c.items }), t.plural(c.fields.length, { other: '{n} fields' })].join(' · ')}
              </span>
              <span className="muted small">/{c.slug}</span>
            </button>
          ))}
        </SortableGrid>
      )}
      {creating && (
        <NewCollection
          funnel={funnel}
          presets={presets.data?.presets ?? []}
          onClose={() => setCreating(false)}
          onCreated={async (c) => {
            setCreating(false);
            await list.reload();
            onChanged();
            setOpen(c.id);
          }}
        />
      )}
    </div>
  );
}

function NewCollection({ funnel, presets, onClose, onCreated }: { funnel: any; presets: any[]; onClose: () => void; onCreated: (c: any) => void }) {
  const t = useT('sites');
  const [preset, setPreset] = useState('team');
  const [name, setName] = useState('');
  const [samples, setSamples] = useState(true);
  const p = presets.find((x) => x.key === preset);
  return (
    <Modal
      title={t('New collection')}
      onClose={onClose}
      footer={
        <button
          className="btn"
          onClick={async () => {
            const c = await act(() => api.post(`/api/funnels/${funnel.id}/collections`, preset ? { preset, name: name.trim() || undefined, with_samples: samples } : { name: name.trim() || t('Collection'), fields: [{ key: 'name', label: 'Name', type: 'text', required: true }] }));
            if (c) onCreated(c);
          }}
          disabled={!preset && !name.trim()}
        >
          {t('Create')}
        </button>
      }
    >
      <Field label={t('Template')}>
        <div className="cms-presets" role="radiogroup" aria-label={t('Collection template')}>
          {presets.map((x) => (
            <button key={x.key} role="radio" aria-checked={preset === x.key} className={`btn small ${preset === x.key ? '' : 'secondary'}`} onClick={() => setPreset(x.key)}>
              {x.name}
            </button>
          ))}
          <button role="radio" aria-checked={!preset} className={`btn small ${!preset ? '' : 'secondary'}`} onClick={() => setPreset('')}>
            {t('Blank')}
          </button>
        </div>
      </Field>
      {p && <p className="muted small">{p.description} {t('Fields:')} {p.fields.map((f: any) => f.label).join(', ')}.</p>}
      <Field label="Name" hint={t('Also sets the path of the list, e.g. /team.')}>
        <Input value={name} onChange={setName} placeholder={p?.name ?? t('e.g. References')} />
      </Field>
      {p && <Check checked={samples} onChange={setSamples} label={t('Create sample entries (to look at – replace them with your data)')} />}
    </Modal>
  );
}

function CollectionView({ c, funnel, back, reload }: { c: any; funnel: any; back: () => void; reload: () => Promise<void> }) {
  const t = useT('sites');
  const [tab, setTab] = useState('items');
  return (
    <div className="site-tab">
      <div className="row" style={{ alignItems: 'center', marginBottom: 8 }}>
        <button className="btn small secondary" onClick={back}>
          {t('← All collections')}
        </button>
        <h2 style={{ margin: 0 }}>{c.name}</h2>
        <span className="grow" />
        {c.settings.list_page && (
          <a className="btn small secondary" href={c.url} target="_blank" rel="noreferrer">
            {t('View list ↗')}
          </a>
        )}
        <button
          className="btn small danger"
          onClick={async () => {
            if (!confirmAsk(t('Delete collection “{name}” with all {n} entries? Blocks that show it stay empty.', { name: c.name, n: c.items }))) return;
            if (await act(() => api.del(`/api/site-collections/${c.id}`), t('Collection deleted'))) {
              await reload();
              back();
            }
          }}
        >
          {t('Delete')}
        </button>
      </div>
      <Tabs tabs={[['items', t('Entries ({n})', { n: c.items })], ['fields', t('Fields')], ['templates', t('List & detail page')]]} value={tab} onChange={setTab} />
      {tab === 'items' && <ItemsPane c={c} reload={reload} />}
      {tab === 'fields' && <FieldsPane c={c} reload={reload} />}
      {tab === 'templates' && <TemplatePane c={c} funnel={funnel} reload={reload} />}
    </div>
  );
}

// --- entries ---------------------------------------------------------------------------------------------------------------------

function ItemsPane({ c, reload }: { c: any; reload: () => Promise<void> }) {
  const t = useT('sites');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const items = useLoad(() => api.get<any[]>(`/api/site-collections/${c.id}/items?status=${status}&q=${encodeURIComponent(q)}`), [c.id, status, q]);
  const [edit, setEdit] = useState<any>(null);
  const rows = items.data ?? [];
  const refresh = async () => {
    await items.reload();
    await reload();
  };
  const mv = async (i: number, d: number) => {
    const ids = rows.map((r) => r.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    if (await act(() => api.put(`/api/site-collections/${c.id}/order`, { ids }))) items.reload();
  };
  return (
    <div data-tour="site-cms-items">
      <div className="row" style={{ alignItems: 'end', marginBottom: 10 }}>
        <div style={{ width: 240 }}>
          <Input value={q} onChange={setQ} placeholder={t('Search …')} aria-label={t('Search entries')} />
        </div>
        <div style={{ width: 170 }}>
          <Select value={status} onChange={setStatus} placeholder={t('All statuses')} options={[['published', t('Published')], ['draft', t('Draft')]]} />
        </div>
        <span className="grow" />
        <button className="btn" onClick={() => setEdit({ data: {}, status: 'published' })}>
          + {c.singular || t('Entry')}
        </button>
      </div>
      {!items.data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>{q || status ? t('Nothing found.') : t('No entries yet.')}</Empty>
      ) : (
        <div className="table-wrap">
          <table className="t cms-table">
            <thead>
              <tr>
                <th>{c.fields.find((f: any) => f.key === c.settings.title_field)?.label ?? t('Title')}</th>
                <th>{t('Status')}</th>
                <th>{t('Views')}</th>
                <th>{t('Path')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((it, i) => (
                <tr key={it.id}>
                  <td>
                    <button className="linklike" onClick={() => setEdit(it)}>
                      {it.title || t('(untitled)')}
                    </button>
                  </td>
                  <td>
                    <Badge tone={it.status === 'published' ? 'green' : 'gray'}>{it.status === 'published' ? t('Published') : t('Draft')}</Badge>
                    {it.published_at && it.status === 'published' && <div className="muted small">{dt(it.published_at)}</div>}
                  </td>
                  <td>{it.views}</td>
                  <td>
                    <code>{it.slug}</code>
                  </td>
                  <td className="nowrap">
                    {!q && !status && (
                      <>
                        <button className="icon-btn" disabled={!i} onClick={() => mv(i, -1)} aria-label={t('Move {item} up', { item: it.title })}>
                          ↑
                        </button>
                        <button className="icon-btn" disabled={i === rows.length - 1} onClick={() => mv(i, 1)} aria-label={t('Move {item} down', { item: it.title })}>
                          ↓
                        </button>
                      </>
                    )}
                    <button className="btn small secondary" onClick={async () => (await act(() => api.patch(`/api/site-items/${it.id}`, { status: it.status === 'published' ? 'draft' : 'published' }))) && refresh()}>
                      {it.status === 'published' ? t('Unpublish') : t('Publish')}
                    </button>{' '}
                    <button className="btn small ghost" onClick={async () => (await act(() => api.post(`/api/site-items/${it.id}/duplicate`), t('Duplicated as draft'))) && refresh()}>
                      {t('Duplicate')}
                    </button>
                    <button className="icon-btn" aria-label={t('Delete {item}', { item: it.title })} onClick={async () => confirmAsk(t('Delete “{name}”?', { name: it.title })) && (await act(() => api.del(`/api/site-items/${it.id}`))) && refresh()}>
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && (
        <ItemModal
          c={c}
          item={edit}
          onClose={() => setEdit(null)}
          onSaved={async () => {
            setEdit(null);
            await refresh();
          }}
        />
      )}
    </div>
  );
}

/** One control per field type. */
function ValueInput({ f, value, onChange, products }: { f: any; value: any; onChange: (v: any) => void; products: any[] }) {
  const t = useT('sites');
  switch (f.type) {
    case 'longtext':
      return <Textarea rows={6} value={value ?? ''} onChange={onChange} />;
    case 'number':
      return <Input type="number" value={value ?? ''} onChange={(v) => onChange(v === '' ? null : Number(v))} />;
    case 'image':
      return <ImageField value={value ?? ''} onChange={(u) => onChange(u)} />;
    case 'date':
      return <Input type="date" value={String(value ?? '').slice(0, 10)} onChange={onChange} />;
    case 'bool':
      return <Check checked={!!value} onChange={onChange} label={t('Yes')} />;
    case 'select':
      return <Select value={value ?? ''} onChange={onChange} placeholder={t('– choose –')} options={f.options ?? []} />;
    case 'tags':
      return <TagInput value={Array.isArray(value) ? value : []} onChange={onChange} placeholder={t('Tag + Enter')} />;
    case 'product':
      return <Select value={value ?? ''} onChange={onChange} placeholder={t('– no product –')} options={products.filter((p) => p.active !== 0).map((p) => [p.id, p.name])} />;
    case 'rating':
      return <Select value={value ? String(value) : ''} onChange={(v) => onChange(v ? Number(v) : null)} placeholder={t('– none –')} options={['1', '2', '3', '4', '5'].map((n) => [n, '★'.repeat(Number(n))] as [string, string])} />;
    case 'email':
      return <Input type="email" value={value ?? ''} onChange={onChange} />;
    case 'url':
      return <Input value={value ?? ''} onChange={onChange} placeholder={t('https://… or /path')} />;
    case 'phone':
      return <Input type="tel" value={value ?? ''} onChange={onChange} />;
    default:
      return <Input value={value ?? ''} onChange={onChange} />;
  }
}

function ItemModal({ c, item, onClose, onSaved }: { c: any; item: any; onClose: () => void; onSaved: () => void }) {
  const t = useT('sites');
  const [data, setData] = useState<Record<string, any>>(item.data ?? {});
  const [slug, setSlug] = useState(item.slug ?? '');
  const [status, setStatus] = useState(item.status ?? 'draft');
  const products = useLoad(() => (c.fields.some((f: any) => f.type === 'product') ? api.get<any[]>('/api/products') : Promise.resolve([])), [c.id]);
  const isNew = !item.id;
  return (
    <Modal
      title={isNew ? t('New: {kind}', { kind: c.singular || t('Entry') }) : t('Edit {kind}', { kind: c.singular || t('Entry') })}
      wide
      onClose={onClose}
      footer={
        <button
          className="btn"
          onClick={async () => {
            const body = { data, status, ...(slug ? { slug } : {}) };
            const r = await act(() => (isNew ? api.post(`/api/site-collections/${c.id}/items`, body) : api.patch(`/api/site-items/${item.id}`, body)), t('Saved'));
            if (r) onSaved();
          }}
        >
          {t('Save')}
        </button>
      }
    >
      <div className="grid2">
        {c.fields.map((f: any) => (
          <div key={f.key} className={['longtext', 'image', 'tags'].includes(f.type) ? 'span2' : ''}>
            <Field label={`${f.label}${f.required ? ' *' : ''}`}>
              <ValueInput f={f} value={data[f.key]} onChange={(v) => setData({ ...data, [f.key]: v })} products={products.data ?? []} />
            </Field>
          </div>
        ))}
      </div>
      <div className="grid2">
        <Field label={t('Path (empty = from the title)')} hint={c.settings.detail_pages ? t('Address: {path}', { path: `/${c.slug}/${slug || '…'}` }) : undefined}>
          <Input value={slug} onChange={setSlug} placeholder={t('is generated automatically')} />
        </Field>
        <Field label={t('Status')}>
          <Select value={status} onChange={setStatus} options={[['published', t('Published')], ['draft', t('Draft – not visible')]]} />
        </Field>
      </div>
    </Modal>
  );
}

// --- fields ------------------------------------------------------------------------------------------------------------------------

function FieldsPane({ c, reload }: { c: any; reload: () => Promise<void> }) {
  const t = useT('sites');
  const [fields, setFields] = useState<any[]>(c.fields);
  const [dirty, setDirty] = useState(false);
  const set = (next: any[]) => (setFields(next), setDirty(true));
  const upd = (i: number, patch: any) => set(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const mv = (i: number, d: number) => {
    const a = [...fields];
    [a[i], a[i + d]] = [a[i + d], a[i]];
    set(a);
  };
  return (
    <div data-tour="site-cms-fields">
      <p className="muted small">
        {t('The fields determine what you fill in for each entry.')} {t('The key (e.g.')} <code>name</code>
        {t(') is the placeholder in templates:')} <code>{'{{name}}'}</code>. {t('You can no longer change the type of a field once there are entries.')}
      </p>
      {fields.map((f, i) => (
        <div key={i} className="card cms-field">
          <div className="grid3">
            <Field label={t('Label')}>
              <Input
                value={f.label}
                onChange={(v) => upd(i, { label: v, ...(f._new || !f.key ? { key: slugKey(v), _new: true } : {}) })}
              />
            </Field>
            <Field label={t('Key')}>
              <Input value={f.key} onChange={(v) => upd(i, { key: slugKey(v) })} disabled={!f._new && !!c.fields.find((x: any) => x.key === f.key)} />
            </Field>
            <Field label={t('Type')}>
              <Select value={f.type} onChange={(v) => upd(i, { type: v })} options={TYPES.map((k) => [k, t(FIELD_LABEL[k])] as [string, string])} />
            </Field>
          </div>
          {f.type === 'select' && (
            <Field label={t('Options (one per line)')}>
              <Textarea rows={3} value={(f.options ?? []).join('\n')} onChange={(v) => upd(i, { options: v.split('\n').map((x) => x.trim()).filter(Boolean) })} />
            </Field>
          )}
          <div className="row" style={{ alignItems: 'center' }}>
            <Check checked={!!f.required} onChange={(v) => upd(i, { required: v })} label={t('Required field')} />
            {['select', 'tags', 'bool'].includes(f.type) && <Check checked={!!f.filterable} onChange={(v) => upd(i, { filterable: v })} label={t('Offer as filter')} />}
            <span className="grow" />
            <button className="icon-btn" disabled={!i} onClick={() => mv(i, -1)} aria-label={t('Move {item} up', { item: f.label })}>
              ↑
            </button>
            <button className="icon-btn" disabled={i === fields.length - 1} onClick={() => mv(i, 1)} aria-label={t('Move {item} down', { item: f.label })}>
              ↓
            </button>
            <button className="icon-btn" onClick={() => set(fields.filter((_, j) => j !== i))} aria-label={t('Remove {item}', { item: f.label })}>
              ✕
            </button>
          </div>
        </div>
      ))}
      <div className="row">
        <button className="btn secondary" disabled={fields.length >= 30} onClick={() => set([...fields, { key: '', label: '', type: 'text', _new: true }])}>
          {t('+ Field')}
        </button>
        <button
          className="btn"
          disabled={!dirty || fields.some((f) => !f.key || !f.label)}
          onClick={async () => {
            const out = await act(() => api.patch(`/api/site-collections/${c.id}`, { fields: fields.map(({ _new, ...f }) => f) }), t('Fields saved'));
            if (out) {
              setDirty(false);
              await reload();
            }
          }}
        >
          {t('Save fields')}
        </button>
      </div>
    </div>
  );
}

// --- templates ---------------------------------------------------------------------------------------------------------------------

function TemplatePane({ c, funnel, reload }: { c: any; funnel: any; reload: () => Promise<void> }) {
  const t = useT('sites');
  const [s, setS] = useState<any>(c.settings);
  const [dirty, setDirty] = useState(false);
  const set = (patch: any) => (setS({ ...s, ...patch }), setDirty(true));
  const first = funnel.pages?.[0];
  const [ver, setVer] = useState(0);
  // A collection without a template of its own shows the standard one – the editor starts from it.
  const std = useLoad(() => api.get<{ blocks: any[] }>(`/api/site-collections/${c.id}/detail-default`), [c.id]);
  const fieldsBy = (types: string[]) => c.fields.filter((f: any) => types.includes(f.type)).map((f: any) => [f.key, f.label] as [string, string]);
  const sortable = useMemo(() => [['position', t('Order')], ['published_at', t('Publication')], ...c.fields.filter((f: any) => ['text', 'number', 'date', 'rating'].includes(f.type)).map((f: any) => [f.key, f.label] as [string, string])] as [string, string][], [c.fields, t]);
  return (
    <div className="cms-templates" data-tour="site-cms-templates">
      <div className="card">
        <h3>{t('List')}</h3>
        <div className="grid3">
          <Field label={t('Appearance')}>
            <Select value={s.layout} onChange={(v) => set({ layout: v })} options={[['grid', t('Grid')], ['list', t('List')]]} />
          </Field>
          <Field label={t('Columns (grid)')}>
            <Select value={String(s.columns)} onChange={(v) => set({ columns: Number(v) })} options={['1', '2', '3', '4']} />
          </Field>
          <Field label={t('Entries per page')}>
            <Input type="number" value={s.per_page} onChange={(v) => set({ per_page: Number(v) })} />
          </Field>
          <Field label={t('Sort by')}>
            <Select value={s.sort_field} onChange={(v) => set({ sort_field: v })} options={sortable} />
          </Field>
          <Field label={t('Direction')}>
            <Select value={s.sort_dir} onChange={(v) => set({ sort_dir: v })} options={[['asc', t('Ascending')], ['desc', t('Descending')]]} />
          </Field>
          <Field label={t('Text of the link to the entry')}>
            <Input value={s.button_text} onChange={(v) => set({ button_text: v })} />
          </Field>
          <Field label={t('Title field')}>
            <Select value={s.title_field} onChange={(v) => set({ title_field: v })} options={fieldsBy(['text'])} />
          </Field>
          <Field label={t('Image field')}>
            <Select value={s.image_field} onChange={(v) => set({ image_field: v })} placeholder={t('– none –')} options={fieldsBy(['image'])} />
          </Field>
          <Field label={t('Summary field')}>
            <Select value={s.text_field} onChange={(v) => set({ text_field: v })} placeholder={t('– none –')} options={fieldsBy(['text', 'longtext'])} />
          </Field>
        </div>
        <Field label={t('More details on the card (up to three fields)')}>
          <div className="checks">
            {c.fields.map((f: any) => (
              <Check key={f.key} checked={(s.meta_fields ?? []).includes(f.key)} onChange={(v) => set({ meta_fields: v ? [...(s.meta_fields ?? []), f.key].slice(-3) : (s.meta_fields ?? []).filter((k: string) => k !== f.key) })} label={f.label} />
            ))}
          </div>
        </Field>
        <Field label={t('Introduction above the list')}>
          <Textarea rows={2} value={s.intro} onChange={(v) => set({ intro: v })} />
        </Field>
        <div className="checks">
          <Check checked={!!s.list_page} onChange={(v) => set({ list_page: v })} label={t('Own list page {path}', { path: `/${c.slug}` })} />
          <Check checked={!!s.detail_pages} onChange={(v) => set({ detail_pages: v })} label={t('Own page per entry {path}', { path: `/${c.slug}/…` })} />
          <Check checked={!!s.indexable} onChange={(v) => set({ indexable: v })} label={t('Include in sitemap and site search')} />
        </div>
        <div className="grid2">
          <Field label={t('SEO title of the list')}>
            <Input value={s.seo_title} onChange={(v) => set({ seo_title: v })} />
          </Field>
          <Field label={t('SEO description of the list')}>
            <Input value={s.seo_description} onChange={(v) => set({ seo_description: v })} />
          </Field>
        </div>
        <button
          className="btn"
          disabled={!dirty}
          onClick={async () => {
            const out = await act(() => api.patch(`/api/site-collections/${c.id}`, { settings: s }), t('Saved'));
            if (out) {
              setDirty(false);
              await reload();
            }
          }}
        >
          {t('Save settings')}
        </button>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3>{t('Detail page template')}</h3>
        <p className="muted small">
          {t('This is what the page of each entry looks like. Texts in double curly braces are replaced by the entry’s values:')}
        </p>
        <div className="cms-tokens">
          {c.fields.map((f: any) => (
            <Copy key={f.key} text={`{{${f.key}}}`} label={`{{${f.key}}}`} />
          ))}
          {c.fields.some((f: any) => f.type === 'product') && <span className="muted small">{t('Product fields:')} {c.fields.filter((f: any) => f.type === 'product').map((f: any) => `{{${f.key}.name}} {{${f.key}.price}} {{${f.key}.url}}`).join(' ')}</span>}
        </div>
        {!first ? (
          <p className="muted">{t('Create a page first.')}</p>
        ) : (
          <SiteEditor
            key={`${ver}-${std.data ? 1 : 0}`}
            page={{ id: `detail-${c.id}`, name: t('{name} – detail page', { name: c.name }), blocks: c.detail_blocks?.length ? c.detail_blocks : (std.data?.blocks ?? []) }}
            funnel={funnel}
            component
            onSaved={() => void reload()}
            endpoints={{
              save: `/api/site-collections/${c.id}`,
              key: 'detail_blocks',
              preview: `/api/site-collections/${c.id}/preview`,
              previewBody: (blocks) => ({ detail_blocks: blocks, kind: 'detail' }),
            }}
            extra={
              <button
                className="btn secondary"
                onClick={async () => {
                  if (!confirmAsk(t('Reset the detail page to the default template?'))) return;
                  if (await act(() => api.patch(`/api/site-collections/${c.id}`, { detail_blocks: std.data?.blocks ?? [] }), t('Reset'))) {
                    await reload();
                    setVer((n) => n + 1);
                  }
                }}
              >
                {t('Default template')}
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}
