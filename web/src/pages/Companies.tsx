import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../icons';
import { api, d, dt, euro, name } from '../api';
import { CanvasPin } from '../canvas/pin';
import { useT } from '../i18n';
import { Badge, Check, Empty, Field, Input, Link, Modal, PageHead, Select, Spinner, Tabs, act, confirmAsk, navigate, toast, useLoad } from '../ui';
import {
  AssociationsPanel,
  ColumnsModal,
  CsvImportModal,
  FilterRows,
  LIFECYCLE,
  Notes,
  Pager,
  PropValue,
  PropertyCard,
  RecordTable,
  Timeline,
  ViewsBar,
  cleanFilters,
  useUsers,
  type FieldDef,
  type Filter,
  type ViewConfig,
} from './ObjectKit';
import { MoreFields, useSimple } from '../areas/fields';
import { COMPANY_COLUMNS, defaultColumns } from '../areas/easy-core';
import '../areas/easy-core.css';
import { SortableGrid } from '../sortable/Sortable';

/** Companies: list with filters, columns and saved views; company page with everything linked to it. */

const SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];
/** German labels are message ids – translate with `t()` where shown. */
export const COMPANY_STANDARD: FieldDef[] = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'domain', label: 'Domain', type: 'text' },
  { key: 'industry', label: 'Industry', type: 'text' },
  { key: 'size', label: 'Size', type: 'select', options: SIZES },
  { key: 'lifecycle_stage', label: 'Stage', type: 'select', options: Object.keys(LIFECYCLE), optionLabels: LIFECYCLE },
  { key: 'owner_id', label: 'Owner', type: 'user' },
  { key: 'phone', label: 'Phone', type: 'phone' },
  { key: 'website', label: 'Website', type: 'url' },
  { key: 'address', label: 'Address', type: 'text' },
  { key: 'postal_code', label: 'Postcode', type: 'text' },
  { key: 'city', label: 'City', type: 'text' },
  { key: 'country', label: 'Country', type: 'text' },
  { key: 'description', label: 'Description', type: 'textarea' },
];
const COMPUTED: FieldDef[] = [
  { key: 'contacts_count', label: 'Contacts', type: 'number' },
  { key: 'deals_count', label: 'Deals', type: 'number' },
  { key: 'deals_value', label: 'Deal value', type: 'currency' },
  { key: 'created_at', label: 'Created', type: 'datetime' },
  { key: 'updated_at', label: 'Changed', type: 'datetime' },
];
const VIEW_KEY = 'pghl_companies_view';

function localizeFields(t: (s: string) => string, extra: FieldDef[] = []): FieldDef[] {
  const map = (f: FieldDef): FieldDef => ({
    ...f,
    label: t(f.label),
    optionLabels: f.optionLabels ? Object.fromEntries(Object.entries(f.optionLabels).map(([k, v]) => [k, t(v)])) : f.optionLabels,
  });
  return [...COMPANY_STANDARD, ...COMPUTED, ...extra].map(map);
}

function useCompanySchema() {
  const meta = useLoad(() => api.get<any>('/api/properties?object=company'), []);
  const custom: FieldDef[] = (meta.data?.properties ?? []).map((p: any) => ({ ...p, key: p.key, type: p.type }));
  const groups: { key: string; label: string }[] = meta.data?.groups ?? [];
  return { custom, groups, ready: !!meta.data };
}

const stageTone = (s: string) => (s === 'customer' || s === 'evangelist' ? 'green' : s === 'opportunity' || s === 'sql' ? 'blue' : s === 'mql' || s === 'lead' ? 'yellow' : 'gray');

/** Stored company.source values (incl. legacy German) → display label for t(). */
const SOURCE_LABEL: Record<string, string> = {
  Kontakt: 'Contact',
  Contact: 'Contact',
  'E-Mail-Domain': 'Email domain',
  'Email domain': 'Email domain',
  'CSV-Import': 'CSV import',
  'CSV import': 'CSV import',
  API: 'API',
  Manual: 'Manual',
  Manuell: 'Manual',
};

function NewCompany({ onClose, onSaved }: { onClose: () => void; onSaved: (c: any) => void }) {
  const t = useT('companies');
  const users = useUsers();
  const [c, setC] = useState<any>({ name: '', domain: '', industry: '', size: '', lifecycle_stage: 'lead', owner_id: '', city: '', phone: '' });
  const save = async () => {
    const r = await act(() => api.post('/api/companies', { ...c, owner_id: c.owner_id || null }));
    if (r) {
      toast(r.created ? t('Company created') : t('Already exists ({domain}) – updated', { domain: r.domain }));
      onSaved(r);
    }
  };
  return (
    <Modal title={t('New company')} onClose={onClose} footer={<button className="btn" disabled={!c.name && !c.domain} onClick={save}>{t('Save')}</button>}>
      <div className="grid2">
        <Field label={`${t('Name')} *`} tour="company-name">
          <Input value={c.name} onChange={(v) => setC({ ...c, name: v })} autoFocus placeholder={t('Acme Ltd')} />
        </Field>
        <Field label={t('Domain')} hint={t('Contacts with this email domain are linked')} tour="company-domain">
          <Input value={c.domain} onChange={(v) => setC({ ...c, domain: v })} placeholder={t('acme.com')} />
        </Field>
        <Field label={t('Industry')}>
          <Input value={c.industry} onChange={(v) => setC({ ...c, industry: v })} />
        </Field>
        {/* Einfach-Modus: the rest behind "More fields" (Profi: inline, same order as always) */}
        <MoreFields id="company-new" values={[c.size, c.lifecycle_stage === 'lead' ? '' : c.lifecycle_stage, c.owner_id, c.city, c.phone]} count={5}>
        <Field label={t('Size')}>
          <Select value={c.size} onChange={(v) => setC({ ...c, size: v })} placeholder="–" options={SIZES} />
        </Field>
        <Field label={t('Stage')}>
          <Select value={c.lifecycle_stage} onChange={(v) => setC({ ...c, lifecycle_stage: v })} placeholder="–" options={Object.entries(LIFECYCLE).map(([k, l]) => [k, t(l)] as [string, string])} />
        </Field>
        <Field label={t('Owner')}>
          <Select value={c.owner_id} onChange={(v) => setC({ ...c, owner_id: v })} placeholder="–" options={users.map((u) => [u.id, u.name] as [string, string])} />
        </Field>
        <Field label={t('City')}>
          <Input value={c.city} onChange={(v) => setC({ ...c, city: v })} />
        </Field>
        <Field label={t('Phone')}>
          <Input value={c.phone} onChange={(v) => setC({ ...c, phone: v })} />
        </Field>
        </MoreFields>
      </div>
    </Modal>
  );
}

function CompanySettings({ onClose }: { onClose: () => void }) {
  const t = useT('companies');
  const s = useLoad(() => api.get<any>('/api/companies/settings'), []);
  const [busy, setBusy] = useState(false);
  const set = async (patch: any) => {
    const r = await act(() => api.put('/api/companies/settings', patch), t('Saved'));
    if (r) s.setData(r);
  };
  return (
    <Modal title={t('Company settings')} onClose={onClose}>
      {!s.data ? (
        <Spinner />
      ) : (
        <>
          <Check tour="companies-auto" checked={s.data.auto_associate} onChange={(v) => set({ auto_associate: v })} label={t('Automatically link contacts to companies by email domain (never for freemail like gmail.com)')} />
          <Check checked={s.data.create_from_domain} onChange={(v) => set({ create_from_domain: v })} label={t('Automatically create a company for unknown company domains')} />
          <Check checked={s.data.create_from_text} onChange={(v) => set({ create_from_text: v })} label={t('Create a company from the contact’s “Company” field and link it as primary')} />
          <p className="muted small">{t('The contact’s “Company” field always shows the primary company name – changing it makes that company primary.')}</p>
          <button
            className="btn secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await act(() => api.post('/api/companies/sync'));
              setBusy(false);
              if (r) toast(t('{contacts} contacts checked · {companies} companies', { contacts: r.contacts, companies: r.companies }));
            }}
          >
            <Icon name="refresh" /> {t('Match all contacts now')}
          </button>
        </>
      )}
    </Modal>
  );
}

function loadView(columns: string[]): ViewConfig & { id: string } {
  try {
    return { id: '', columns, filters: [], sort: '', q: '', ...JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? '{}') };
  } catch {
    return { id: '', columns, filters: [], sort: '', q: '' };
  }
}

export function Companies() {
  const t = useT('companies');
  const schema = useCompanySchema();
  const users = useUsers();
  // Einfach-Modus starts with four columns; "Columns" adds the rest (web/src/areas/easy-core.ts).
  const defaultCols = defaultColumns(COMPANY_COLUMNS, useSimple());
  const init = useMemo(() => loadView(defaultCols), []);
  const [q, setQ] = useState(init.q);
  const [filters, setFilters] = useState<Filter[]>(init.filters);
  const [columns, setColumns] = useState<string[]>(init.columns.length ? init.columns : defaultCols);
  const [sort, setSort] = useState(init.sort);
  const [view, setView] = useState(init.id);
  const [showFilters, setShowFilters] = useState(init.filters.length > 0);
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState<'' | 'new' | 'import' | 'columns' | 'settings'>('');
  const [debounced, setDebounced] = useState(q);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const fields: FieldDef[] = localizeFields(t, schema.custom.map((p) => ({ ...p, key: `custom.${p.key}` })));
  const active = cleanFilters(filters);
  const qs = `q=${encodeURIComponent(debounced)}&sort=${encodeURIComponent(sort)}${active.length ? `&filters=${encodeURIComponent(JSON.stringify(active))}` : ''}`;
  const list = useLoad(() => api.get<any>(`/api/companies?${qs}&limit=50&offset=${page * 50}`), [qs, page]);
  const current: ViewConfig = { columns, filters: active, sort, q };
  useEffect(() => {
    try {
      sessionStorage.setItem(VIEW_KEY, JSON.stringify({ ...current, id: view }));
    } catch {
      /* private mode */
    }
  }, [JSON.stringify(current), view]);

  const cell = (r: any, f: FieldDef) => {
    if (f.key === 'name')
      return (
        <>
          <strong>{r.name}</strong>
          {r.domain && <div className="muted small">{r.domain}</div>}
        </>
      );
    if (f.key === 'lifecycle_stage') return r.lifecycle_stage ? <Badge tone={stageTone(r.lifecycle_stage) as any}>{t(LIFECYCLE[r.lifecycle_stage] ?? r.lifecycle_stage)}</Badge> : <span className="muted">–</span>;
    if (f.key === 'owner_id') return r.owner_name ?? <span className="muted">–</span>;
    if (f.key === 'updated_at' || f.key === 'created_at') return <span className="muted">{d(r[f.key])}</span>;
    if (f.key.startsWith('custom.')) return <PropValue def={f} value={r.custom?.[f.key.slice(7)]} users={users} />;
    if (['contacts_count', 'deals_count', 'deals_value'].includes(f.key) && !r[f.key]) return <span className="muted">–</span>;
    return <PropValue def={f} value={r[f.key]} users={users} />;
  };

  return (
    <>
      <PageHead title={t('Companies')} sub={list.data ? t.plural(list.data.total, { one: '{n} companies', other: '{n} companies' }) : undefined}>
        <button className="btn secondary" data-tour="companies-settings" onClick={() => setModal('settings')} title={t('Settings')}>
          <Icon name="settings" />
        </button>
        <button className="btn secondary" onClick={() => setModal('import')}>
          {t('Import')}
        </button>
        <a className="btn secondary" href={`/api/companies/export.csv?${qs}&locationId=${encodeURIComponent(localStorage.getItem('pghl.location') ?? '')}`}>
          {t('Export')}
        </a>
        <button className="btn" data-tour="companies-new" onClick={() => setModal('new')}>
          + {t('Company')}
        </button>
      </PageHead>
      <ViewsBar
        object="company"
        current={current}
        active={view}
        onApply={(id, c) => {
          setView(id);
          setPage(0);
          setQ(c?.q ?? '');
          setFilters(c?.filters ?? []);
          setColumns(c?.columns?.length ? c.columns : defaultCols);
          setSort(c?.sort ?? '');
          setShowFilters(!!c?.filters?.length);
        }}
      />
      <div className="row list-tools" data-tour="companies-tools">
        <div className="grow">
          <Input value={q} onChange={(v) => (setQ(v), setPage(0))} placeholder={t('Name, domain, city, industry…')} />
        </div>
        <button className={`btn secondary${active.length ? ' has-count' : ''}`} onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}>
          <Icon name="filter" /> {t('Filters')}{active.length ? ` (${active.length})` : ''}
        </button>
        <button className="btn secondary" onClick={() => setModal('columns')}>
          <Icon name="columns" /> {t('Columns')}
        </button>
      </div>
      {showFilters && (
        <div className="card filter-card">
          <FilterRows fields={fields.filter((f) => f.type !== 'textarea')} value={filters} onChange={(f) => (setFilters(f), setPage(0))} users={users} />
        </div>
      )}
      {!list.data ? (
        <Spinner />
      ) : list.data.companies.length ? (
        <RecordTable fields={fields} columns={columns} rows={list.data.companies} cell={cell} sort={sort} onSort={(s) => (setSort(s), setPage(0))} onRow={(r) => navigate(`companies/${r.id}`)} />
      ) : (
        <Empty action={<button className="btn" onClick={() => setModal('new')}>{t('Create first company')}</button>}>{debounced || active.length ? t('No company matches the search and filters.') : t('No companies yet. Contacts with a company name or company email are linked automatically.')}</Empty>
      )}
      {list.data && <Pager total={list.data.total} page={page} size={50} onPage={setPage} />}
      {modal === 'new' && <NewCompany onClose={() => setModal('')} onSaved={(c) => navigate(`companies/${c.id}`)} />}
      {modal === 'import' && (
        <CsvImportModal
          title={t('Import companies (CSV)')}
          url="/api/companies/import"
          hint={t('Header row with e.g. name, domain, industry, size, phone, website, city – custom properties by their name. Same domain (otherwise same name) is updated instead of duplicated.')}
          placeholder={t('Name;Domain;Industry')}
          onClose={() => setModal('')}
          onDone={list.reload}
        />
      )}
      {modal === 'columns' && <ColumnsModal fields={fields} value={columns} onChange={setColumns} onClose={() => setModal('')} />}
      {modal === 'settings' && <CompanySettings onClose={() => setModal('')} />}
    </>
  );
}

function MergeModal({ company, onClose, onDone }: { company: any; onClose: () => void; onDone: () => void }) {
  const t = useT('companies');
  const [q, setQ] = useState(company.name.split(/\s+/)[0] ?? '');
  const [found, setFound] = useState<any[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => api.get<any>(`/api/companies?q=${encodeURIComponent(q)}&limit=8`).then((r) => setFound(r.companies.filter((c: any) => c.id !== company.id))), 200);
    return () => clearTimeout(timer);
  }, [q]);
  return (
    <Modal title={t('Merge companies')} onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>
        {t('The chosen company is merged into {name}: contacts, deals, notes and empty fields move here, then it is deleted.', { name: company.name })}
      </p>
      <Input value={q} onChange={setQ} placeholder={t('Search company…')} autoFocus />
      <div className="assoc-found" style={{ marginTop: 8 }}>
        {found.map((c) => (
          <button
            type="button"
            key={c.id}
            onClick={async () => {
              if (!confirmAsk(t('Merge “{from}” into “{to}”?', { from: c.name, to: company.name }))) return;
              if (await act(() => api.post(`/api/companies/${company.id}/merge`, { from_id: c.id }), t('Merged'))) onDone();
            }}
          >
            <strong>{c.name}</strong> <span className="muted small">{[c.domain, c.city, t('{n} contacts', { n: c.contacts_count })].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
        {!found.length && <span className="muted small">{t('No other company found.')}</span>}
      </div>
    </Modal>
  );
}

export function CompanyDetail({ id }: { id: string }) {
  const t = useT('companies');
  const c = useLoad(() => api.get<any>(`/api/companies/${id}`), [id]);
  const schema = useCompanySchema();
  const users = useUsers();
  const [edit, setEdit] = useState<Record<string, any> | null>(null);
  const [tab, setTab] = useState('activity');
  const [task, setTask] = useState({ title: '', due_at: '' });
  const [merge, setMerge] = useState(false);
  if (!c.data) return c.error ? <Empty>{c.error}</Empty> : <Spinner />;
  const co = c.data;
  const values = { ...co, ...Object.fromEntries(Object.entries(co.custom ?? {}).map(([k, v]) => [`custom.${k}`, v])) };
  const fields: FieldDef[] = localizeFields(
    t,
    schema.custom.map((p) => ({ ...p, key: `custom.${p.key}` })),
  ).filter((f) => !COMPUTED.some((x) => x.key === f.key));
  const save = async (v: Record<string, any>) => {
    const body: any = { custom: {} };
    for (const [k, val] of Object.entries(v)) {
      if (k.startsWith('custom.')) body.custom[k.slice(7)] = val;
      else body[k] = val;
    }
    const r = await act(() => api.patch(`/api/companies/${id}`, body), t('Saved'));
    if (r) c.reload();
    return r;
  };
  const openTasks = co.tasks.filter((taskRow: any) => !taskRow.done).length;
  return (
    <>
      <PageHead
        title={co.name}
        sub={
          <>
            {co.domain && (
              <a href={co.website || `https://${co.domain}`} target="_blank" rel="noreferrer noopener">
                {co.domain}
              </a>
            )}
            {co.domain ? ' · ' : ''}
            {co.lifecycle_stage && <Badge tone={stageTone(co.lifecycle_stage) as any}>{t(LIFECYCLE[co.lifecycle_stage])}</Badge>} {t('Created')} {dt(co.created_at)}
            {co.source ? ` · ${t('Source')}: ${t(SOURCE_LABEL[co.source] ?? co.source)}` : ''}
          </>
        }
      >
        <Link to="companies" className="btn secondary">
          ← {t('Companies')}
        </Link>
        <CanvasPin kind="company" id={id} name={co.name} />
        <button className="btn secondary" data-tour="company-merge" onClick={() => setMerge(true)}>
          {t('Merge')}
        </button>
        <button className="btn danger" onClick={async () => confirmAsk(t('Delete company? Contacts and deals are kept.')) && (await act(() => api.del(`/api/companies/${id}`), t('Deleted'))) && navigate('companies')}>
          {t('Delete')}
        </button>
      </PageHead>
      <SortableGrid id="company-stats" className="stats rec-stats" data-tour="company-stats">
        <div className="stat card">
          <div className="muted">{t('Contacts')}</div>
          <div className="stat-value">{co.contacts.length}</div>
        </div>
        <div className="stat card">
          <div className="muted">{t('Deal value')}</div>
          <div className="stat-value">{euro(co.deals_value)}</div>
          <div className="muted small">{t('{n} deals, excluding lost', { n: co.deals.length })}</div>
        </div>
        <div className="stat card">
          <div className="muted">{t('Open tasks')}</div>
          <div className="stat-value">{openTasks + co.contact_tasks.length}</div>
        </div>
      </SortableGrid>
      <div className="row rec-layout">
        <div className="rec-left">
          <PropertyCard id="company-props" title={t('Properties')} fields={fields} groups={schema.groups} values={values} edit={edit} setEdit={setEdit} users={users} onSave={save} />
        </div>
        <div className="rec-main">
          <div className="card" style={{ padding: 0 }} data-tour="company-activity">
            <div style={{ padding: '6px 14px 0' }}>
              <Tabs
                tabs={[
                  ['activity', t('Activity')],
                  ['notes', t('Notes ({n})', { n: co.notes.length })],
                  ['tasks', t('Tasks ({n})', { n: openTasks })],
                ]}
                value={tab}
                onChange={setTab}
              />
            </div>
            <div style={{ padding: '0 14px 14px' }}>
              {tab === 'activity' && (
                <>
                  <p className="muted small" style={{ marginTop: 0 }}>
                    {t('Company changes and activity from all linked contacts.')}
                  </p>
                  <Timeline items={co.timeline} />
                </>
              )}
              {tab === 'notes' && <Notes notes={co.notes} onAdd={(body) => act(() => api.post(`/api/companies/${id}/notes`, { body })).then((r) => (c.reload(), r))} onDelete={(nid) => act(() => api.del(`/api/record-notes/${nid}`)).then(c.reload)} />}
              {tab === 'tasks' && (
                <>
                  <div className="row">
                    <div className="grow">
                      <Input value={task.title} onChange={(v) => setTask({ ...task, title: v })} placeholder={t('New task for the company')} />
                    </div>
                    <div style={{ width: 170 }}>
                      <Input type="date" value={task.due_at} onChange={(v) => setTask({ ...task, due_at: v })} aria-label={t('Due on')} />
                    </div>
                    <button className="btn" disabled={!task.title} aria-label={t('Create task')} onClick={() => act(() => api.post(`/api/companies/${id}/tasks`, { ...task, due_at: task.due_at ? new Date(task.due_at).toISOString() : null })).then(() => (setTask({ title: '', due_at: '' }), c.reload()))}>
                      +
                    </button>
                  </div>
                  {co.tasks.map((taskRow: any) => (
                    <Check key={taskRow.id} checked={!!taskRow.done} onChange={(v) => act(() => api.patch(`/api/tasks/${taskRow.id}`, { done: v })).then(c.reload)} label={<span style={{ textDecoration: taskRow.done ? 'line-through' : '' }}>{taskRow.title} {taskRow.due_at && <span className="muted small">{t('until {date}', { date: d(taskRow.due_at) })}</span>}</span>} />
                  ))}
                  {co.contact_tasks.length > 0 && (
                    <>
                      <div className="prop-group" style={{ marginTop: 14 }}>
                        {t('Open tasks from contacts')}
                      </div>
                      {co.contact_tasks.map((taskRow: any) => (
                        <div key={taskRow.id} className="small" style={{ padding: '4px 0' }}>
                          {taskRow.title} · <Link to={`contacts/${taskRow.contact_id}`}>{name(taskRow)}</Link> {taskRow.due_at && <span className="muted">{t('until {date}', { date: d(taskRow.due_at) })}</span>}
                        </div>
                      ))}
                    </>
                  )}
                  {!co.tasks.length && !co.contact_tasks.length && <p className="muted">{t('No tasks.')}</p>}
                </>
              )}
            </div>
          </div>
        </div>
        <div className="rec-side">
          <AssociationsPanel type="company" id={id} title={t('Contacts, deals & more')} exclude={['task']} onChange={c.reload} />
        </div>
      </div>
      {merge && <MergeModal company={co} onClose={() => setMerge(false)} onDone={() => (setMerge(false), c.reload())} />}
    </>
  );
}
