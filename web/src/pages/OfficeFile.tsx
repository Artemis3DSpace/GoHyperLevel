import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, FileDown, Lock, Pencil, Save, Sparkles, Trash2, Upload } from 'lucide-react';
import './office.css';
import { ApiError, ago, api, currentLocation, dt } from '../api';
import { useT } from '../i18n';
import { useSession } from '../session';
import { Badge, Field, Input, Link, Modal, Spinner, Tabs, Textarea, act, confirmAsk, navigate, toast, toastError, useLoad } from '../ui';
import { ACCEPT, MIME, postBytes, sizeLabel, type OfficeComment, type OfficeDetail, type OfficeStatus, type OfficeVersion } from './office-kit';
import { OfficeEditor, type EditorHandle } from './OfficeEditor';
import { Faces, KindIcon, SetupNote, kindOne, useOpenBy } from './OfficeParts';

/**
 * One Office file: open it in the browser editor – to edit (with the edit lock, renewed while open and released on "Done") or
 * read-only –, versions with restore, comments with @mentions, links, and "Edit with AI", which hands the request to the
 * HyperLevel Agent (its office tools save the result as a new version; confirmations happen in the agent panel).
 */

type Mode = 'closed' | 'edit' | 'read';

function authorText(v: OfficeVersion, t: ReturnType<typeof useT>) {
  if (v.author_kind === 'agent' && !v.author_name.startsWith('AI agent') && !v.author_name.endsWith('(KI-App)')) return t('AI agent (on behalf of {name})', { name: v.author_name });
  return v.author_name || t('Unknown');
}

function RenameDialog({ file, onClose, onDone }: { file: OfficeDetail; onClose: () => void; onDone: () => void }) {
  const t = useT('office');
  const [name, setName] = useState(file.name.replace(/\.[a-z]+$/i, ''));
  const save = async () => {
    const r = await act(() => api.patch(`/api/office/files/${file.id}`, { name }), t('Renamed'));
    if (r) (onDone(), onClose());
  };
  return (
    <Modal
      title={t('Rename')}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            {t('Cancel')}
          </button>
          <button className="btn" onClick={save} disabled={!name.trim()}>
            {t('Save')}
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label={t('Name')}>
          <Input value={name} onChange={setName} autoFocus maxLength={150} />
        </Field>
      </form>
    </Modal>
  );
}

function Versions({ file, onChange }: { file: OfficeDetail; onChange: () => void }) {
  const t = useT('office');
  const restore = async (v: OfficeVersion) => {
    if (!confirmAsk(t('Restore version {n}? It is saved as the new version {next} – nothing is lost.', { n: v.version, next: file.version + 1 }))) return;
    if (await act(() => api.post(`/api/office/files/${file.id}/versions/${v.version}/restore`), t('Restored'))) onChange();
  };
  return (
    <ol className="of-versions" data-tour="office-versions">
      {file.versions.map((v) => (
        <li key={v.id} className={v.version === file.version ? 'cur' : ''}>
          <div className="of-v-head">
            <strong>v{v.version}</strong> {v.version === file.version && <Badge tone="green">{t('current')}</Badge>} {v.author_kind === 'agent' && <Badge tone="purple">{t('AI')}</Badge>}
            <span className="muted small">{dt(v.created_at)}</span>
          </div>
          <div className="small">
            {authorText(v, t)} · {sizeLabel(v.size)}
          </div>
          {v.message && (
            <div className="muted small">
              {v.message === 'Neu angelegt'
                ? t('Newly created')
                : v.message.replace(/^Version (\d+) wiederhergestellt$/, 'Restored version $1')}
            </div>
          )}
          <div className="of-v-actions">
            <a className="btn small secondary" href={`/api/office/files/${file.id}/download?version=${v.version}&locationId=${encodeURIComponent(currentLocation())}`} download>
              <Download size={14} aria-hidden="true" /> {t('Download')}
            </a>
            {v.version !== file.version && (
              <button className="btn small secondary" onClick={() => restore(v)}>
                {t('Restore')}
              </button>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Comments({ file }: { file: OfficeDetail }) {
  const t = useT('office');
  const session = useSession();
  const list = useLoad<OfficeComment[]>(() => api.get(`/api/office/files/${file.id}/comments`), [file.id]);
  const team = useLoad<{ id: string; name: string }[]>(() => api.get('/api/office/people'), []);
  const [body, setBody] = useState('');
  const [toVersion, setToVersion] = useState(false);
  const send = async () => {
    if (!body.trim()) return;
    const r = await act(() => api.post(`/api/office/files/${file.id}/comments`, { body, ...(toVersion ? { version: file.version } : {}) }), t('Comment saved'));
    if (r) {
      setBody('');
      void list.reload();
    }
  };
  const all = list.data ?? [];
  return (
    <div className="of-comments" data-tour="office-comments">
      {!all.length && <p className="muted small">{t('No comments yet.')}</p>}
      {all.map((c) => (
        <div key={c.id} className={`of-comment${c.resolved_at ? ' done' : ''}${c.parent_id ? ' reply' : ''}`}>
          <div className="of-v-head">
            <strong>{c.author_name}</strong> {c.version && <Badge>{`v${c.version}`}</Badge>} <span className="muted small">{ago(c.created_at)}</span>
          </div>
          <p>{c.body}</p>
          <div className="of-v-actions">
            <button className="btn small secondary" onClick={async () => (await act(() => api.patch(`/api/office/files/${file.id}/comments/${c.id}`, { resolved: !c.resolved_at }))) && list.reload()}>
              {c.resolved_at ? t('Reopen') : t('Done')}
            </button>
            {(c.author_id === session.user.id || session.user.role === 'admin') && (
              <button className="btn small secondary" aria-label={t('Delete comment')} onClick={async () => confirmAsk(t('Delete the comment?')) && (await act(() => api.del(`/api/office/files/${file.id}/comments/${c.id}`))) && list.reload()}>
                <Trash2 size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ))}
      <Field label={t('New comment')} hint={t('Mention somebody from the team with @Name: {names}', { names: (team.data ?? []).map((u) => u.name).slice(0, 6).join(', ') })}>
        <Textarea value={body} onChange={setBody} rows={3} maxLength={4000} />
      </Field>
      <label className="of-check">
        <input type="checkbox" checked={toVersion} onChange={(e) => setToVersion(e.target.checked)} /> {t('On version {n}', { n: file.version })}
      </label>
      <button className="btn" onClick={send} disabled={!body.trim()}>
        {t('Comment')}
      </button>
    </div>
  );
}

function AiBox({ file, status, lockedByOther }: { file: OfficeDetail; status: OfficeStatus; lockedByOther: string | null }) {
  const t = useT('office');
  const [text, setText] = useState('');
  const one = kindOne(t)[file.kind];
  const send = () => {
    const prompt = t('Edit the Office file “{name}” ({one}, ID {id}, currently version {v}) with the Office tools (first ghl_office_read, then ghl_office_edit with base_version {v}): {wish}', { name: file.name, one, id: file.id, v: file.version, wish: text.trim() });
    window.dispatchEvent(new CustomEvent('pghl:agent', { detail: { prompt } }));
    setText('');
  };
  return (
    <div className="of-ai" data-tour="office-ai">
      <p className="muted small">{t('Describe what the AI agent should change in the file. It saves the result as a new version – you can always go back.')}</p>
      {!status.engines[file.kind] && <p className="of-note small">{t('Without the Office engine the agent can only read the file, not change it.')}</p>}
      {lockedByOther && <p className="of-note small">{t('{name} is editing the file right now – the agent’s changes are refused until the lock is free.', { name: lockedByOther })}</p>}
      <Textarea value={text} onChange={setText} rows={4} placeholder={t('e.g. “Replace the price in the quote with €4,900 and make the heading bold”')} aria-label={t('Request to the AI agent')} maxLength={2000} />
      <button className="btn" disabled={!text.trim()} onClick={send}>
        <Sparkles size={16} aria-hidden="true" /> {t('Hand to the AI agent')}
      </button>
    </div>
  );
}

function LinksPanel({ file, onChange }: { file: OfficeDetail; onChange: () => void }) {
  const t = useT('office');
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<{ contacts: any[]; opportunities: any[] } | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) return setHits(null);
    const timer = setTimeout(() => api.get(`/api/search?q=${encodeURIComponent(q.trim())}`).then(setHits).catch(() => setHits(null)), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const link = async (patch: Record<string, string | null>) => {
    if (await act(() => api.patch(`/api/office/files/${file.id}`, patch), t('Link saved'))) {
      setQ('');
      onChange();
    }
  };
  return (
    <div className="of-links">
      <dl>
        <dt>{t('Contact')}</dt>
        <dd>
          {file.contact_id ? (
            <>
              <Link to={`contacts/${file.contact_id}`}>{file.contact_name || t('Contact')}</Link>{' '}
              <button className="btn small secondary" onClick={() => link({ contact_id: null })}>
                {t('Unlink')}
              </button>
            </>
          ) : (
            '–'
          )}
        </dd>
        <dt>{t('Deal')}</dt>
        <dd>
          {file.deal_id ? (
            <>
              <Link to={`opportunities/${file.deal_id}`}>{file.deal_name || t('Deal')}</Link>{' '}
              <button className="btn small secondary" onClick={() => link({ deal_id: null })}>
                {t('Unlink')}
              </button>
            </>
          ) : (
            '–'
          )}
        </dd>
        {file.project_id && (
          <>
            <dt>{t('Project')}</dt>
            <dd>
              <Link to={`pm/${file.project_id}`}>{file.project_name || t('Project')}</Link>
            </dd>
          </>
        )}
        <dt>{t('Created')}</dt>
        <dd>
          {dt(file.created_at)} · {file.created_by_name}
        </dd>
      </dl>
      <Field label={t('Link to a contact or deal')}>
        <Input value={q} onChange={setQ} placeholder={t('Search name or e-mail …')} />
      </Field>
      {hits && (
        <div className="of-hits">
          {hits.contacts?.slice(0, 5).map((c) => (
            <button key={c.id} className="btn small secondary" onClick={() => link({ contact_id: c.id })}>
              {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email}
            </button>
          ))}
          {hits.opportunities?.slice(0, 5).map((o) => (
            <button key={o.id} className="btn small secondary" onClick={() => link({ deal_id: o.id })}>
              {o.name}
            </button>
          ))}
          {!hits.contacts?.length && !hits.opportunities?.length && <span className="muted small">{t('Nothing found.')}</span>}
        </div>
      )}
    </div>
  );
}

export function OfficeFile({ id }: { id: string }) {
  const t = useT('office');
  const session = useSession();
  const file = useLoad<OfficeDetail>(() => api.get(`/api/office/files/${id}`), [id]);
  const status = useLoad<OfficeStatus>(() => api.get('/api/office/status'), []);
  const [mode, setMode] = useState<Mode>('closed');
  const [tab, setTab] = useState('versions');
  const [rename, setRename] = useState(false);
  const editor = useRef<EditorHandle>(null);
  const upload = useRef<HTMLInputElement>(null);
  const openBy = useOpenBy(id);
  const f = file.data;
  const s = status.data;
  const lock = f?.lock ?? null;
  const mine = !!lock && lock.user_id === session.user.id;
  const lockedByOther = lock && !mine ? lock.user_name : null;

  const reload = useCallback(() => void file.reload(), [file.reload]); // eslint-disable-line react-hooks/exhaustive-deps

  // While editing: renew the lock, release it when leaving (also when the tab closes).
  useEffect(() => {
    if (mode !== 'edit' || !s) return;
    const renew = setInterval(() => {
      api.post(`/api/office/files/${id}/lock`).catch((e) => {
        if (e instanceof ApiError && e.status === 423) {
          toastError(e);
          setMode('read');
        }
      });
    }, s.lock_renew_ms);
    const release = () => {
      void fetch(`/api/office/files/${id}/lock`, { method: 'DELETE', keepalive: true, headers: { 'x-pghl': '1', 'x-location-id': currentLocation() } });
    };
    window.addEventListener('pagehide', release);
    return () => {
      clearInterval(renew);
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [mode, id, s]);

  if (file.error) return <p className="error">{file.error}</p>;
  if (!f || !s) return <Spinner />;

  const startEdit = async () => {
    try {
      await api.post(`/api/office/files/${id}/lock`);
      setMode('edit');
      reload();
    } catch (e) {
      if (e instanceof ApiError && e.status === 423 && confirmAsk(`${e.message}\n\n${t('Open read-only now?')}`)) setMode('read');
      else if (!(e instanceof ApiError && e.status === 423)) toastError(e);
    }
  };
  const done = () => {
    setMode('closed');
    setTimeout(reload, 300);
  };
  const uploadVersion = async (list: FileList | null) => {
    const one = list?.[0];
    if (upload.current) upload.current.value = '';
    if (!one) return;
    try {
      await postBytes(`/api/office/files/${id}/versions`, one, { message: t('New draft uploaded: {name}', { name: one.name }) });
      toast(t('Saved as a new version'));
      reload();
    } catch (e) {
      toastError(e);
    }
  };
  const exportPdf = async () => {
    const r = await act(() => api.post<{ id: string }>(`/api/office/files/${id}/export-pdf`, {}), t('PDF created'));
    if (r) navigate(`office/${r.id}`);
  };
  const remove = async () => {
    if (!confirmAsk(t('Delete “{name}” with all {n} versions?', { name: f.name, n: f.versions.length }))) return;
    if (await act(() => api.del(`/api/office/files/${id}`), t('Deleted'))) navigate('office');
  };
  const editorReady = s.editors[f.kind];
  const others = openBy.filter((p) => p.user_id !== session.user.id);

  return (
    <div className={`of-page of-file${mode !== 'closed' ? ' editing' : ''}`}>
      <div className="of-head">
        <Link to="office" className="btn small secondary" label={t('Back to all files')}>
          <ArrowLeft size={14} aria-hidden="true" /> {t('All files')}
        </Link>
        <h1 className="of-title">
          <KindIcon kind={f.kind} size={22} /> {f.name}
          <button className="icon-btn" onClick={() => setRename(true)} aria-label={t('Rename')} title={t('Rename')}>
            <Pencil size={15} aria-hidden="true" />
          </button>
        </h1>
        <span className="of-meta">
          <Badge>{`v${f.version}`}</Badge> {lock && <Badge tone={mine ? 'green' : 'yellow'}>{mine ? t('Checked out by you') : t('{name} is editing – read-only', { name: lock.user_name })}</Badge>}{' '}
          <Faces list={others} label={t('Open right now by {names}', { names: others.map((p) => p.name).join(', ') })} />
        </span>
        <div className="of-actions">
          {mode === 'closed' && editorReady && (
            <>
              <button className="btn" onClick={startEdit} disabled={!!lockedByOther} data-tour="office-edit">
                <Pencil size={16} aria-hidden="true" /> {t('Edit')}
              </button>
              <button className="btn secondary" onClick={() => setMode('read')}>
                <Lock size={16} aria-hidden="true" /> {t('Open read-only')}
              </button>
            </>
          )}
          {mode === 'edit' && (
            <>
              <button className="btn" onClick={() => editor.current?.save()} title={t('Saves in the editor (like Ctrl+S) – as a new version')}>
                <Save size={16} aria-hidden="true" /> {t('Save')}
              </button>
              <button className="btn secondary" onClick={done}>
                {t('Done')}
              </button>
            </>
          )}
          {mode === 'read' && (
            <button className="btn secondary" onClick={done}>
              {t('Close')}
            </button>
          )}
          <a className="btn secondary" href={`/api/office/files/${id}/download?locationId=${encodeURIComponent(currentLocation())}`} download>
            <Download size={16} aria-hidden="true" /> {t('Download')}
          </a>
          <button className="btn secondary" onClick={() => upload.current?.click()} disabled={!!lockedByOther}>
            <Upload size={16} aria-hidden="true" /> {t('Upload new version')}
          </button>
          <input ref={upload} type="file" hidden accept={ACCEPT.split(',').filter((x) => x.includes(f.kind) || x === MIME[f.kind]).join(',')} onChange={(e) => void uploadVersion(e.target.files)} aria-label={t('Upload new version')} />
          {f.kind !== 'pdf' && s.engines[f.kind] && (
            <button className="btn secondary" onClick={exportPdf}>
              <FileDown size={16} aria-hidden="true" /> {t('As PDF')}
            </button>
          )}
          <button className="btn secondary danger-text" onClick={remove} disabled={!!lockedByOther} aria-label={t('Delete file')}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      {!editorReady && <SetupNote status={s} />}
      {mode === 'edit' && f.kind === 'pptx' && !s.engines.pptx && <p className="of-note small">{t('To save, choose “File → Export → PowerPoint Presentation (.pptx)” (the editor’s menu) in the editor – without the Office engine HyperLevel cannot convert the editor’s own format.')}</p>}
      <div className="of-body">
        <div className="of-main">
          {mode !== 'closed' && editorReady ? (
            <OfficeEditor ref={editor} file={f} status={s} readonly={mode === 'read'} onSaved={reload} onExported={() => toast(t('You find it in the file list'))} />
          ) : (
            <div className="of-placeholder card">
              <KindIcon kind={f.kind} size={42} />
              <p>
                <strong>{f.name}</strong>
              </p>
              <p className="muted small">
                {t('Version {v} · {size} · last changed {when} by {who}', { v: f.version, size: sizeLabel(f.size), when: ago(f.updated_at), who: f.updated_by_name })}
              </p>
              {editorReady ? (
                <p className="muted small">{lockedByOther ? t('{name} is editing the file right now. You can open it read-only.', { name: lockedByOther }) : t('“Edit” opens the editor in the browser and locks the file for others until you click “Done”.')}</p>
              ) : (
                <p className="muted small">{t('The editor is not installed on this server – download, edit and upload as a new version, or ask the AI agent.')}</p>
              )}
            </div>
          )}
        </div>
        <aside className="of-side" aria-label={t('Versions, comments and AI')}>
          <Tabs
            tabs={[
              ['versions', t('Versions')],
              ['comments', f.open_comments ? t('Comments ({n})', { n: f.open_comments }) : t('Comments')],
              ['ai', t('Edit with AI')],
              ['links', t('Details')],
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'versions' && <Versions file={f} onChange={reload} />}
          {tab === 'comments' && <Comments file={f} />}
          {tab === 'ai' && <AiBox file={f} status={s} lockedByOther={lockedByOther} />}
          {tab === 'links' && <LinksPanel file={f} onChange={reload} />}
        </aside>
      </div>
      {rename && <RenameDialog file={f} onClose={() => setRename(false)} onDone={reload} />}
    </div>
  );
}
