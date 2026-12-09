import { useState } from 'react';
import { api, dt } from '../../api';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, Textarea, act, confirmAsk, toast, useLoad } from '../../ui';
import './site.css';
import { useT } from '../../i18n';

/** German labels (message ids of the sites catalog), shown through t(). */
const CODES: [string, string][] = [['301', '301 – permanent (Google adopts the new address)'], ['302', '302 – temporary'], ['307', '307 – temporary, method kept'], ['308', '308 – permanent, method kept']];

/** Redirects of a website: exact paths and wildcards (`/blog/*` → `/magazin/$1`), a tester, bulk import and the list of unknown paths. */
export function RedirectsTab({ funnel }: { funnel: any }) {
  const t = useT('sites');
  const r = useLoad(() => api.get<any>(`/api/funnels/${funnel.id}/redirects`), [funnel.id]);
  const [draft, setDraft] = useState({ source: '', target: '', code: '301', keep_query: true, note: '' });
  const [test, setTest] = useState({ path: '', out: null as any });
  const [importing, setImporting] = useState(false);
  const [text, setText] = useState('');
  const [edit, setEdit] = useState<any>(null);
  const d = r.data;
  if (!d) return r.error ? <Empty>{r.error}</Empty> : <Spinner />;

  const add = async (fields = draft) => {
    const row = await act(() => api.post(`/api/funnels/${funnel.id}/redirects`, { ...fields, code: Number(fields.code) }), t('Redirect created'));
    if (row) {
      setDraft({ source: '', target: '', code: '301', keep_query: true, note: '' });
      r.reload();
    }
  };

  return (
    <div className="site-tab" data-tour="site-redirects">
      <div className="card">
        <h3>{t('New redirect')}</h3>
        <p className="muted small">
          {/* i18n-ignore – the other <code> examples stay as they are */}
          {t('The source is a path of this website (')}<code>{t('/old-page')}</code>{t(') or a pattern with an asterisk at the end (')}<code>/blog/*</code>{t('). In the target,')} <code>$1</code> {t('(or')} <code>:splat</code>{t(') stands for what the asterisk matched:')} <code>/blog/*</code> → <code>{t('/magazine/$1')}</code>{t('. The target is a path or an https address.')}
        </p>
        <div className="grid3">
          <Field label={t('From (path)')}>
            <Input value={draft.source} onChange={(v) => setDraft({ ...draft, source: v })} placeholder={t('/old-page or /blog/*')} />
          </Field>
          <Field label={t('To (path or address)')}>
            <Input value={draft.target} onChange={(v) => setDraft({ ...draft, target: v })} placeholder={t('/new-page or https://…')} />
          </Field>
          <Field label={t('Type')}>
            <Select value={draft.code} onChange={(v) => setDraft({ ...draft, code: v })} options={CODES.map(([k, l]) => [k, t(l)] as [string, string])} />
          </Field>
        </div>
        <Check checked={draft.keep_query} onChange={(v) => setDraft({ ...draft, keep_query: v })} label={t('Keep the address parameters (?utm_source=…)')} />
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn" disabled={!draft.source || !draft.target} onClick={() => add()}>
            {t('Create')}
          </button>
          <button className="btn secondary" onClick={() => setImporting(true)}>
            {t('Import list')}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{t('Rules')}</h3>
          <span className="muted small">
            {t('{n} of {max} · the first match wins, exact paths before patterns', { n: d.rules.length, max: d.max })}
          </span>
        </div>
        {d.rules.length === 0 ? (
          <Empty>{t('No redirects yet.')}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="t rd-table">
              <thead>
                <tr>
                  <th>{t('From')}</th>
                  <th>{t('To')}</th>
                  <th>{t('Type')}</th>
                  <th>{t('Views')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.rules.map((x: any) => (
                  <tr key={x.id}>
                    <td>
                      <code>{x.source}</code> {x.wildcard && <Badge tone="blue">{t('Pattern')}</Badge>}
                      {x.page_conflict && (
                        <div className="warn small" role="note">
                          {t('There is a page with this path – the page takes precedence and the redirect does not apply.')}
                        </div>
                      )}
                    </td>
                    <td>
                      <code>{x.target}</code>
                    </td>
                    <td>{x.code}</td>
                    <td>
                      {x.hits}
                      {x.last_hit_at && <div className="muted small">{t('last {date}', { date: dt(x.last_hit_at) })}</div>}
                    </td>
                    <td className="nowrap">
                      <button className="btn small secondary" onClick={() => setEdit(x)}>
                        {t('Edit')}
                      </button>{' '}
                      <button className="icon-btn" aria-label={t('Delete redirect {path}', { path: x.source })} onClick={async () => confirmAsk(t('Delete the redirect from {path}?', { path: x.source })) && (await act(() => api.del(`/api/site-redirects/${x.id}`))) && r.reload()}>
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>{t('Test')}</h3>
        <div className="row" style={{ alignItems: 'end' }}>
          <div style={{ width: 320, maxWidth: '100%' }}>
            <Field label={t('Enter a path')}>
              <Input value={test.path} onChange={(v) => setTest({ path: v, out: null })} placeholder="/blog/mein-beitrag" onKeyDown={(e) => e.key === 'Enter' && test.path && act(() => api.post(`/api/funnels/${funnel.id}/redirects/test`, { path: test.path })).then((o) => o && setTest({ ...test, out: o }))} />
            </Field>
          </div>
          <button className="btn secondary" disabled={!test.path} onClick={async () => setTest({ ...test, out: await act(() => api.post(`/api/funnels/${funnel.id}/redirects/test`, { path: test.path })) })}>
            {t('Check')}
          </button>
        </div>
        {test.out && (
          <p role="status">
            {test.out.match ? (
              <>
                {t('Rule')} <code>{test.out.match.source}</code> ({test.out.match.code}{t(') redirects to')} <code>{test.out.url}</code>
              </>
            ) : (
              t('No rule matches – the page is served normally (or the 404 page is shown).')
            )}
          </p>
        )}
      </div>

      <div className="card" data-tour="site-misses">
        <div className="row" style={{ alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{t('Addresses not found')}</h3>
          <span className="grow" />
          {d.misses.length > 0 && (
            <button className="btn small ghost" onClick={async () => (await act(() => api.del(`/api/funnels/${funnel.id}/redirects/misses`))) && r.reload()}>
              {t('Clear list')}
            </button>
          )}
        </div>
        <p className="muted small">{t('Addresses visitors requested that do not exist – often old links. Redirect them with one click.')}</p>
        {d.misses.length === 0 ? (
          <p className="a11y-ok small">{t('Nothing open.')}</p>
        ) : (
          <ul className="rd-misses">
            {d.misses.map((m: any) => (
              <li key={m.path}>
                <code>{m.path}</code>
                <span className="muted small">
                  {t('{n}× · last {date}', { n: m.hits, date: dt(m.last_at) })}
                </span>
                <button className="btn small secondary" onClick={() => setDraft({ ...draft, source: m.path })}>
                  {t('Redirect …')}
                </button>
                <button className="icon-btn" aria-label={t('Remove {path} from the list', { path: m.path })} onClick={async () => (await act(() => api.del(`/api/funnels/${funnel.id}/redirects/misses?path=${encodeURIComponent(m.path)}`))) && r.reload()}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {importing && (
        <Modal
          title={t('Import redirects')}
          onClose={() => setImporting(false)}
          footer={
            <button
              className="btn"
              disabled={!text.trim()}
              onClick={async () => {
                const out = await act(() => api.post(`/api/funnels/${funnel.id}/redirects/import`, { text }));
                if (!out) return;
                toast(out.errors.length ? t('{created} created, {skipped} skipped, {errors} errors', { created: out.created, skipped: out.skipped, errors: out.errors.length }) : t('{created} created, {skipped} skipped', { created: out.created, skipped: out.skipped }));
                if (out.errors.length) toast(out.errors.slice(0, 3).join(' · '));
                else setImporting(false);
                r.reload();
              }}
            >
              {t('Import')}
            </button>
          }
        >
          <p className="muted small">
            {t('One redirect per line:')} <code>{t('/old /new')}</code> {t('or')} <code>{t('/old /new 302')}</code> {t('(comma or tab work too, for example from a spreadsheet). Lines starting with')} <code>#</code> {t('are comments.')}
          </p>
          <Textarea className="mono" rows={12} value={text} onChange={setText} placeholder={t('/old-page /new-page\n/blog/* /magazine/$1 301\n/offer https://example.com/offer 302')} />
        </Modal>
      )}

      {edit && (
        <Modal
          title={t('Edit redirect')}
          onClose={() => setEdit(null)}
          footer={
            <button
              className="btn"
              onClick={async () => {
                const out = await act(() => api.patch(`/api/site-redirects/${edit.id}`, { source: edit.source, target: edit.target, code: Number(edit.code), keep_query: edit.keep_query, note: edit.note }), t('Saved'));
                if (out) (setEdit(null), r.reload());
              }}
            >
              {t('Save')}
            </button>
          }
        >
          <Field label={t('From')}>
            <Input value={edit.source} onChange={(v) => setEdit({ ...edit, source: v })} />
          </Field>
          <Field label={t('To')}>
            <Input value={edit.target} onChange={(v) => setEdit({ ...edit, target: v })} />
          </Field>
          <Field label={t('Type')}>
            <Select value={String(edit.code)} onChange={(v) => setEdit({ ...edit, code: v })} options={CODES.map(([k, l]) => [k, t(l)] as [string, string])} />
          </Field>
          <Check checked={edit.keep_query} onChange={(v) => setEdit({ ...edit, keep_query: v })} label={t('Keep the address parameters')} />
          <Field label={t('Note')}>
            <Input value={edit.note} onChange={(v) => setEdit({ ...edit, note: v })} />
          </Field>
        </Modal>
      )}
    </div>
  );
}
