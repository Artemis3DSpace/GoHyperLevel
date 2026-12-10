import { useState } from 'react';
import { serverText } from '../i18n';
import { Badge, Field, Input, Tabs, act, confirmAsk, toastError } from '../ui';
import { sizeLabel, type Conn, type SourceInfo, type UFile, type UmzugApi } from './umzug-format';

/** Step 2 of the switch-over: connect via API key or upload export files. */

export function UmzugConnect({
  api,
  src,
  conn,
  files,
  fileKinds,
  maxMb,
  mode,
  onMode,
  selected,
  onSelected,
  onChanged,
  onNext,
}: {
  api: UmzugApi;
  src: SourceInfo;
  conn: Conn | undefined;
  files: UFile[];
  fileKinds: { key: string; label: string }[];
  maxMb: number;
  mode: 'api' | 'file';
  onMode: (m: 'api' | 'file') => void;
  selected: string[];
  onSelected: (ids: string[]) => void;
  onChanged: () => void;
  onNext: () => void;
}) {
  const [creds, setCreds] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [reconnect, setReconnect] = useState(false);
  const connected = !!conn?.connected && !reconnect;
  const ready = src.credentials.every((c) => c.optional || (creds[c.key] ?? '').trim());

  const connect = async () => {
    setBusy('connect');
    const r = await act(() => api.put(`/api/umzug/connections/${src.key}`, creds), `${src.label} is connected`);
    setBusy('');
    if (r) {
      setCreds({});
      setReconnect(false);
      onChanged();
    }
  };
  const disconnect = async () => {
    if (!confirmAsk(`Disconnect from ${src.label}? The stored key will be deleted — data already imported stays.`)) return;
    await act(() => api.del(`/api/umzug/connections/${src.key}`), 'Disconnected');
    onChanged();
  };

  const upload = async (list: File[], kind: string) => {
    if (!list.length) return;
    setBusy(`up-${kind}`);
    const added: string[] = [];
    for (const file of list) {
      if (file.size > maxMb * 1024 * 1024) {
        toastError(new Error(`“${file.name}” is larger than ${maxMb} MB`));
        continue;
      }
      const r = await act(() => api.upload(src.key, file, kind));
      if (r?.id) added.push(r.id);
    }
    setBusy('');
    if (added.length) {
      onSelected([...selected, ...added]);
      onChanged();
    }
  };
  const remove = async (f: UFile) => {
    if (!(await act(() => api.del(`/api/umzug/files/${f.id}`)))) return;
    onSelected(selected.filter((x) => x !== f.id));
    onChanged();
  };
  const setKind = async (f: UFile, kind: string) => {
    if (await act(() => api.patch(`/api/umzug/files/${f.id}`, { kind }))) onChanged();
  };

  return (
    <div className="um-connect" data-tour="um-connect">
      <Tabs
        tabs={[
          ['api', 'Connect with key'],
          ['file', 'Upload export file'],
        ]}
        value={mode}
        onChange={(m) => onMode(m as 'api' | 'file')}
      />
      {mode === 'api' ? (
        <div className="um-two">
          <div className="card">
            <h3>Connect {src.label}</h3>
            {connected ? (
              <>
                <p>
                  <Badge tone="green">connected</Badge> <strong>{conn?.label || conn?.account}</strong>
                  {conn?.hint && <span className="muted small"> · key {conn.hint}</span>}
                </p>
                <p className="muted small">The key is stored encrypted on your server and is only read for the switch-over.</p>
                <div className="um-actions">
                  <button className="btn" onClick={onNext} data-tour="um-next-preview">
                    Continue to preview
                  </button>
                  <button className="btn secondary" onClick={() => setReconnect(true)}>
                    Enter a different key
                  </button>
                  <button className="btn ghost" onClick={disconnect}>
                    Disconnect
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (ready && !busy) void connect();
                }}
              >
                {src.credentials.map((c) => (
                  <Field key={c.key} label={serverText(c.label)} hint={c.hint ? serverText(c.hint) : c.hint}>
                    <Input type={c.secret ? 'password' : 'text'} autoComplete="off" spellCheck={false} placeholder={c.placeholder} value={creds[c.key] ?? ''} onChange={(v) => setCreds({ ...creds, [c.key]: v })} />
                  </Field>
                ))}
                <div className="um-actions">
                  <button className="btn" type="submit" disabled={!ready || !!busy}>
                    {busy === 'connect' ? 'Checking …' : 'Connect and check'}
                  </button>
                  {reconnect && (
                    <button className="btn ghost" type="button" onClick={() => setReconnect(false)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
          <div className="card um-howto">
            <h3>How to get the key</h3>
            <ol>
              {src.howto.map((h) => (
                <li key={h}>{serverText(h)}</li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <div className="um-two">
          <div className="card" data-tour="um-upload">
            <h3>Upload files</h3>
            <p className="muted small">Up to {maxMb} MB per file. Files stay only on your server and are deleted after import.</p>
            <div className="um-exports">
              {src.exports.map((x) => (
                <div key={x.key} className="um-export">
                  <div>
                    <strong>{serverText(x.label)}</strong>
                    <div className="muted small">{serverText(x.describe)}</div>
                  </div>
                  <label className={`btn secondary${busy ? ' disabled' : ''}`}>
                    {busy === `up-${x.key}` ? 'Uploading …' : 'Choose file'}
                    <input type="file" hidden multiple disabled={!!busy} accept={x.accept.join(',')} onChange={(e) => {
                      const picked = Array.from(e.target.files ?? []);
                      e.target.value = '';
                      void upload(picked, x.key);
                    }} />
                  </label>
                </div>
              ))}
            </div>
            {files.length > 0 && (
              <div className="um-files">
                <h4>Ready files</h4>
                {files.map((f) => (
                  <div key={f.id} className="um-file">
                    <input type="checkbox" aria-label={`Use ${f.name}`} checked={selected.includes(f.id)} onChange={(e) => onSelected(e.target.checked ? [...selected, f.id] : selected.filter((x) => x !== f.id))} />
                    <div className="um-file-main">
                      <strong>{f.name}</strong>
                      <div className="muted small">
                        {sizeLabel(f.size)} · {f.rows ?? 0} rows{f.detected ? ` · detected: ${f.detected}` : ''}
                      </div>
                      {f.tables && f.tables.length > 0 && <div className="muted small um-cols">Columns: {f.tables[0].header.slice(0, 8).join(', ')}{f.tables[0].columns > 8 ? ' …' : ''}</div>}
                    </div>
                    <select aria-label={`Type of ${f.name}`} value={f.kind} onChange={(e) => void setKind(f, e.target.value)}>
                      {fileKinds.map((k) => (
                        <option key={k.key} value={k.key}>
                          {serverText(k.label)}
                        </option>
                      ))}
                    </select>
                    <button className="btn small ghost" onClick={() => void remove(f)} aria-label={`Delete ${f.name}`}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="um-actions">
              <button className="btn" disabled={!selected.length} onClick={onNext} data-tour="um-next-preview-file">
                Continue to preview
              </button>
            </div>
          </div>
          <div className="card um-howto">
            <h3>Which files work?</h3>
            <ul>
              {src.exports.map((x) => (
                <li key={x.key}>
                  <strong>{serverText(x.label)}</strong> ({x.accept.join(', ')}) – {serverText(x.describe)}
                </li>
              ))}
            </ul>
            <p className="muted small">File type is detected — if it is wrong, change it in the list.</p>
          </div>
        </div>
      )}
      <details className="um-limits">
        <summary>What does not come across</summary>
        <ul>
          {src.limits.map((l) => (
            <li key={l}>{serverText(l)}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
