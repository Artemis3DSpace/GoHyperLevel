import { useState } from 'react';
import { ago, api } from '../api';
import { Badge, Check, CodeBox, Field, Input, Spinner, act, useLoad } from '../ui';
import { SignupLink } from '../referrals';

/** Agency → Integrations: one-way mirror of the CRM into Supabase. */
export function SupabaseMirror() {
  const s = useLoad(() => api.get<any>('/api/agency/supabase'), []);
  const [url, setUrl] = useState<string | null>(null);
  const [key, setKey] = useState('');
  const [showSql, setShowSql] = useState(false);
  if (!s.data) return <Spinner />;
  const v = s.data;
  const st = v.state ?? {};
  const save = async (patch: any) => (await act(() => api.patch('/api/agency/supabase', patch), 'Saved')) && (setKey(''), setUrl(null), s.reload());
  return (
    <div className="card" data-tour="supabase">
      <h2>Supabase mirror <SignupLink id="supabase" /></h2>
      <p className="muted small">
        Continuously mirror projects, contacts, deals, tasks, invoices and documents into your Supabase (tables <code>ghl_*</code>) so other projects and the Supabase MCP can use them. Changes every 10 minutes; a full sync including deletions overnight.
      </p>
      <div className="grid2">
        <Field label="Supabase URL">
          <Input value={url ?? v.url} onChange={setUrl} placeholder="https://db.your-domain.com" />
        </Field>
        <Field label="Service-role key" hint="Supabase → Settings → API (stored encrypted)">
          <Input type="password" value={key} onChange={setKey} placeholder={v.key_set ? '•••••••• (saved)' : ''} autoComplete="off" />
        </Field>
      </div>
      <Check checked={v.enabled} onChange={(enabled) => save({ enabled })} label="Mirror active" />
      <p className="actions">
        <button className="btn" onClick={() => save({ url: url ?? v.url, ...(key ? { service_key: key } : {}), enabled: true })}>
          Save & test
        </button>
        <button className="btn secondary" disabled={!v.enabled} onClick={async () => (await act(() => api.post('/api/agency/supabase/sync', { full: true }), 'Synced')) && s.reload()}>
          Sync everything now
        </button>
        <button className="btn ghost" onClick={() => setShowSql(!showSql)}>
          {showSql ? 'Hide SQL' : 'SQL for the tables'}
        </button>
      </p>
      {st.last_run && (
        <p className="small">
          {st.last_error ? <Badge tone="red">Error</Badge> : <Badge tone="green">ok</Badge>} Last sync {ago(st.last_run)}
          {st.last_full ? ` · full ${ago(st.last_full)}` : ''}
          {st.last_error ? <span style={{ color: 'var(--red)' }}> · {st.last_error}</span> : ''}
          {st.counts && !st.last_error && (
            <span className="muted">
              {' · '}
              {Object.entries(st.counts)
                .map(([k, n]) => `${String(k).replace('ghl_', '')} ${n}`)
                .join(', ')}
            </span>
          )}
        </p>
      )}
      {showSql && (
        <>
          <p className="muted small">Run once in the Supabase SQL editor (or via Supabase MCP “apply_migration”):</p>
          <CodeBox text={v.sql} />
        </>
      )}
    </div>
  );
}
