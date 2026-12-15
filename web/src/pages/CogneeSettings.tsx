import { useEffect, useState } from 'react';
import { api, dt } from '../api';
import { Icon } from '../icons';
import { useSession } from '../session';
import { Badge, Check, Empty, Field, Link, Spinner, Textarea, act, confirmAsk, useLoad } from '../ui';
import { Note, PostureBadge, PurgeDialog, type Json } from './CogneeKit';
import './cognee.css';

/**
 * Einstellungen → Gedächtnis (docs/cognee.md): ask the memory, decide what the sub-account shares (opt-in, per data type, with
 * redaction), the governance status (what is shared, counts, last sync, errors, access control of the server, the last
 * actions from the audit log) and the notes people asked it to remember.
 */

export function CogneeSettings() {
  const info = useLoad(() => api.get<Json>('/api/cognee/info'), []);
  const cfg = useLoad(() => api.get<Json>('/api/cognee/admin/settings'), []);
  const status = useLoad(() => api.get<Json>('/api/cognee/admin/status'), []);
  const session = useSession();
  const [purge, setPurge] = useState<string[] | null>(null);
  const reload = () => {
    void info.reload();
    void cfg.reload();
    void status.reload();
  };
  // The sync runs in the background: look again every few seconds while the page is open.
  useEffect(() => {
    const t = window.setInterval(() => void status.reload(), 10_000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!info.data || !cfg.data || !status.data) return <Spinner />;
  const labels: Record<string, string> = Object.fromEntries((cfg.data.catalog as Json[]).map((c) => [c.key, c.label]));
  return (
    <>
      <div className="card" data-tour="cognee-intro">
        <h2>Knowledge memory (Cognee)</h2>
        <p className="muted small">
          A knowledge graph based on what this sub-account shares — for queries such as (“How does our onboarding work?”), for the AI agent and for MCP clients such as Claude. Only the information you explicitly enable below will be shared; the default setting is <strong>off</strong>. This data is stored on the agency’s Cognee server, separated into this sub-account’s own datasets. Everything sent, searched or deleted is recorded in the log (counts only, never content).
        </p>
        {!cfg.data.connection.configured && (
          <Note level="warning">
            The agency has not set up the Cognee server yet.{' '}
            {session.user.role === 'admin' ? <Link to="agency/integrations/setup">Set up now</Link> : 'Please ask them — until then nothing is transferred.'}
          </Note>
        )}
      </div>
      {info.data.can_ask && <Ask info={info.data} />}
      <Opt cfg={cfg.data} status={status.data} onSaved={(r) => (r.offer_delete.length ? setPurge(r.offer_delete) : undefined, reload())} />
      <Status status={status.data} labels={labels} onChange={reload} onPurge={(types) => setPurge(types)} />
      {info.data.can_remember && <Memories onChange={reload} />}
      {purge && (
        <PurgeDialog
          types={purge}
          labels={labels}
          url="/api/cognee/admin/purge"
          onClose={() => {
            setPurge(null);
            reload();
          }}
        />
      )}
    </>
  );
}

// --- "Ask about memory" ------------------------------------------------------------------------------------------------------

function Source({ link, title }: { link: string; title: string }) {
  if (link.startsWith('/app/')) return <Link to={link}>{title}</Link>;
  if (/^https:\/\//.test(link))
    return (
      <a href={link} target="_blank" rel="noopener noreferrer">
        {title}
      </a>
    );
  return <strong>{title}</strong>;
}

function Ask({ info }: { info: Json }) {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState(false);
  const [r, setR] = useState<Json | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!q.trim()) return;
    setBusy(true);
    const out = await act(() => api.get<Json>(`/api/cognee/recall?q=${encodeURIComponent(q.trim())}${answer ? '&mode=answer' : ''}`));
    setBusy(false);
    if (out) setR(out);
  };
  return (
    <div className="card" data-tour="cognee-ask">
      <h2>Ask memory</h2>
      <form
        className="cg-ask"
        onSubmit={(e) => {
          e.preventDefault();
          void go();
        }}
      >
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Question or keywords, e.g. How does the onboarding call work?" aria-label="Question to memory" maxLength={500} />
        <button className="btn" disabled={busy || !q.trim()}>
          <Icon name="search" size={14} /> {busy ? 'Searching…' : 'Ask'}
        </button>
      </form>
      <Check checked={answer} onChange={setAnswer} label="Generate a response (uses the Cognee server’s language model and may incur costs there)" />
      <p className="muted small">Searches: {info.types.map((t: Json) => t.label).join(', ')}. Results only show matches from areas you have access to.</p>
      {r?.answer && <div className="cg-answer">{r.answer}</div>}
      {r && !r.results.length && <Empty>{r.note ?? 'No results found.'}</Empty>}
      {r && r.results.length > 0 && (
        <ul className="cg-hits">
          {r.results.map((h: Json, i: number) => (
            <li key={`${h.type}-${i}`} className="cg-hit">
              <div className="cg-hit-head">
                <Badge tone="blue">{h.type_label}</Badge>
                <Source link={h.link} title={h.title} />
              </div>
              <p className="small">{h.snippet}</p>
            </li>
          ))}
        </ul>
      )}
      {r?.note && r.results.length > 0 && <p className="muted small">{r.note}</p>}
    </div>
  );
}

// --- what is shared ---------------------------------------------------------------------------------------------------------------

function Opt({ cfg, status, onSaved }: { cfg: Json; status: Json; onSaved: (r: Json) => void }) {
  const [d, setD] = useState<Json>({ enabled: cfg.enabled, types: cfg.types, redact: cfg.redact, members_ask: cfg.members_ask });
  useEffect(() => setD({ enabled: cfg.enabled, types: cfg.types, redact: cfg.redact, members_ask: cfg.members_ask }), [cfg]);
  const items: Record<string, number> = Object.fromEntries((status.types as Json[]).map((t) => [t.key, t.items]));
  const dirty = JSON.stringify(d) !== JSON.stringify({ enabled: cfg.enabled, types: cfg.types, redact: cfg.redact, members_ask: cfg.members_ask });
  const maySwitchOn = cfg.connection.locations_may_enable;
  const personalOn = (cfg.catalog as Json[]).filter((c) => c.personal && d.types[c.key]);
  return (
    <div className="card" data-tour="cognee-types">
      <h2>What is being shared</h2>
      <Check checked={d.enabled} onChange={(x) => setD({ ...d, enabled: x })} label={<strong>Enable knowledge memory for this sub-account</strong>} tour="cognee-enable" />
      {!maySwitchOn && !cfg.enabled && <p className="muted small">The agency turns memory on itself — ask them.</p>}
      <div className="cg-types" style={{ opacity: d.enabled ? 1 : 0.55 }}>
        {(cfg.catalog as Json[]).map((c) => (
          <div key={c.key} className={`cg-type${d.enabled && d.types[c.key] ? ' on' : ''}`}>
            <div className="cg-type-head">
              <Check checked={!!d.types[c.key]} onChange={(x) => setD({ ...d, types: { ...d.types, [c.key]: x } })} label={c.label} />
              {c.personal && <Badge tone="yellow">personal data</Badge>}
              {items[c.key] > 0 && <span className="muted small">{items[c.key]} in Cognee</span>}
            </div>
            <p className="muted small" style={{ margin: '2px 0 0 26px' }}>
              {c.description}
              {c.warning && <> <strong>{c.warning}</strong></>}
            </p>
            {d.types[c.key] && (
              <div className="cg-type-sub">
                <Check checked={!!d.redact[c.key]} onChange={(x) => setD({ ...d, redact: { ...d.redact, [c.key]: x } })} label="Redact email addresses, phone numbers and IBANs before sending" />
              </div>
            )}
          </div>
        ))}
      </div>
      <Check checked={d.members_ask} onChange={(x) => setD({ ...d, members_ask: x })} label="Members (client logins) may query memory — only areas they can access" />
      {d.enabled && personalOn.length > 0 && <Note level="warning">Personal data is shared: {personalOn.map((c) => c.label).join(', ')}. Data processing and the legal basis should be clarified. If a person is deleted in accordance with the GDPR, HyperLevel will also delete their data in Cognee.</Note>}
      <p className="muted small">Redaction is a safeguard, not anonymisation: names and free text remain. Anyone who subsequently enables or disables redaction will resend everything to the data subjects and replace the old version.</p>
      <button
        className="btn"
        disabled={!dirty}
        onClick={async () => {
          const r = await act(() => api.put<Json>('/api/cognee/admin/settings', { enabled: d.enabled, types: d.types, redact: d.redact, members_ask: d.members_ask }), 'Saved');
          if (r) onSaved(r);
        }}
        data-tour="cognee-save"
      >
        Save
      </button>
    </div>
  );
}

// --- the governance status ----------------------------------------------------------------------------------------------------------

function phaseBadge(t: Json) {
  if (!t.active) return t.has_data ? <Badge tone="yellow">off – data still in Cognee</Badge> : <Badge>off</Badge>;
  if (t.last_error) return <Badge tone="red">Error</Badge>;
  if (t.phase === 'cognify') return <Badge tone="blue">Knowledge graph is being built</Badge>;
  if (t.retry_at) return <Badge tone="yellow">waiting</Badge>;
  return t.last_sync_at ? <Badge tone="green">up to date</Badge> : <Badge tone="blue">Awaiting the first synchronisation</Badge>;
}

const ACTIONS: Record<string, string> = {
  'cognee.push': 'Sent',
  'cognee.search': 'Queried',
  'cognee.delete': 'Deleted',
  'cognee.erase': 'GDPR',
  'cognee.purge': 'Purge started',
  'cognee.settings': 'Approvals',
  'cognee.remember': 'Remembered',
  'cognee.forget': 'Forgotten',
  'cognee.sync': 'Sync',
};

function Status({ status, labels, onChange, onPurge }: { status: Json; labels: Record<string, string>; onChange: () => void; onPurge: (types: string[]) => void }) {
  const leftovers = (status.types as Json[]).filter((t) => !t.active && t.has_data);
  return (
    <div className="card" data-tour="cognee-status">
      <h2>
        Status <PostureBadge state={status.access_control.state} />
      </h2>
      {(status.warnings as Json[]).map((w, i) => (
        <Note key={i} level={w.level}>
          {w.text}
        </Note>
      ))}
      <p className="muted small">
        {status.access_control.hint}
        {status.access_control.checked_at ? ` (checked ${dt(status.access_control.checked_at)})` : ''}
      </p>
      <div className="table-wrap">
        <table className="t cg-status">
          <thead>
            <tr>
              <th>Data</th>
              <th>State</th>
              <th>Entries</th>
              <th>Last sync</th>
              <th>Dataset in Cognee</th>
            </tr>
          </thead>
          <tbody>
            {(status.types as Json[]).map((t) => (
              <tr key={t.key}>
                <td>
                  {t.label}
                  {t.redact && t.active && <div className="muted small">redacted</div>}
                </td>
                <td>
                  {phaseBadge(t)}
                  {t.last_error && <div className="small" style={{ color: 'var(--red)', maxWidth: 360 }}>{t.last_error}</div>}
                  {t.retry_at && <div className="muted small">next attempt {dt(t.retry_at)}</div>}
                  {t.skipped > 0 && <div className="muted small">{t.skipped} entry/entries rejected by Cognee</div>}
                </td>
                <td>{t.items}</td>
                <td>{t.last_sync_at ? dt(t.last_sync_at) : '–'}</td>
                <td>
                  <code>{t.dataset}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cg-actions">
        <button
          className="btn secondary"
          disabled={!status.enabled}
          onClick={async () => {
            if (await act(() => api.post('/api/cognee/admin/sync', {}), 'Sync started')) window.setTimeout(onChange, 1500);
          }}
        >
          <Icon name="refresh" size={14} /> Sync now
        </button>
        <button
          className="btn secondary"
          disabled={!status.enabled}
          title="Checks every record once more – unchanged records cost nothing"
          onClick={async () => {
            if (confirmAsk('Resync everything? Every shared record is checked again; only changes are sent.') && (await act(() => api.post('/api/cognee/admin/sync', { full: true }), 'Full sync started'))) window.setTimeout(onChange, 1500);
          }}
        >
          Resync everything
        </button>
        {leftovers.length > 0 && (
          <button className="btn danger" onClick={() => onPurge(leftovers.map((t) => t.key))} data-tour="cognee-purge">
            <Icon name="trash" size={14} /> Delete data in Cognee …
          </button>
        )}
      </div>
      {status.pending_deletions > 0 && <p className="muted small">{status.pending_deletions} deletions are queued for Cognee (HyperLevel retries automatically on errors).</p>}
      {leftovers.length > 0 && <p className="muted small">Still in Cognee, but no longer enabled: {leftovers.map((t) => labels[t.key] ?? t.key).join(', ')}.</p>}
      <h3 style={{ margin: '14px 0 2px' }}>Recent activity</h3>
      {(status.audit as Json[]).length === 0 ? (
        <p className="muted small">Nothing yet. The full log is under Settings → API &amp; Webhooks or Agency → Log (actions “cognee…”).</p>
      ) : (
        <ul className="cg-log small">
          {(status.audit as Json[]).map((a, i) => (
            <li key={i}>
              <time>{dt(a.at)}</time>
              <span>
                <strong>{ACTIONS[a.action] ?? a.action}:</strong> {a.summary}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// --- remembered notes --------------------------------------------------------------------------------------------------------------------

function Memories({ onChange }: { onChange: () => void }) {
  const list = useLoad(() => api.get<Json[]>('/api/cognee/memories'), []);
  const [text, setText] = useState('');
  return (
    <div className="card" data-tour="cognee-memories">
      <h2>Remembered notes</h2>
      <p className="muted small">What you write here goes into memory and can be found — including by the AI agent (tool “ghl_memory_remember”). Do not enter passwords or credentials.</p>
      <Field label="New note">
        <Textarea value={text} onChange={setText} rows={3} maxLength={4000} placeholder="e.g. Invoices always go to Accounting, never to Executive Management." />
      </Field>
      <button
        className="btn"
        disabled={!text.trim()}
        onClick={async () => {
          if (await act(() => api.post('/api/cognee/remember', { text: text.trim() }), 'Remembered')) {
            setText('');
            void list.reload();
            onChange();
          }
        }}
      >
        Merken
      </button>
      {!list.data ? (
        <Spinner />
      ) : (
        list.data.map((m) => (
          <div key={m.id} className="cg-mem">
            <div>
              <p>{m.text}</p>
              <span className="muted small">
                {dt(m.created_at)}
                {m.created_by_name ? ` · ${m.created_by_name}` : ''} · {m.synced ? 'in memory' : 'transferring'}
              </span>
            </div>
            <button
              className="btn small ghost danger-text"
              onClick={async () => {
                if (!confirmAsk('Tueesen Note delete? Er is also in Cognee removed.')) return;
                if (await act(() => api.del(`/api/cognee/memories/${m.id}`), 'Deleted')) {
                  void list.reload();
                  onChange();
                }
              }}
            >
              <Icon name="trash" size={13} /> Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
}

