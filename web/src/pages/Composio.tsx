import { useEffect, useMemo, useState } from 'react';
import { api, dt } from '../api';
import { Icon } from '../icons';
import { useSession } from '../session';
import { Badge, Check, CodeBox, Empty, Field, Input, MergeHint, Modal, PageHead, Select, Spinner, Tabs, TagInput, Textarea, act, confirmAsk, navigate, toast, toastError, useLoad } from '../ui';
import { IntegrationsCatalog } from './Integrations';
import { DirectConnectors } from './Connectors';
import { SignupLink } from '../referrals';
import { NangoApps, NangoSuggestions } from './Nango';
import { McpServers } from './McpServers';
import { PageSuspense, lazyPages } from '../lazy';

const { BooksSync } = lazyPages(() => import('./BooksSync'), 'BooksSync');

/**
 * Apps & Integrationen (sub-account): the integrations catalogue plus everything Composio – 250+
 * apps to connect, app events as workflow triggers, the allow-list for the AI and MCP – and the
 * direct connectors. Workflow step editors for app actions live here too.
 */

type Json = Record<string, any>;
interface Toolkit {
  slug: string;
  name: string;
  logo: string;
  description: string;
  categories: string[];
  tools_count: number;
  triggers_count: number;
  no_auth: boolean;
  managed_auth: boolean;
  connection: string | null;
}
interface Conn {
  id: string;
  toolkit: string;
  toolkit_name: string;
  logo: string;
  status: string;
  status_reason: string;
  scope: string;
  created_at: string;
}

const STATUS: Record<string, [string, 'green' | 'yellow' | 'red' | 'gray' | 'blue']> = {
  active: ['connected', 'green'],
  pending: ['connecting', 'blue'],
  expired: ['expired – reconnect', 'yellow'],
  failed: ['failed', 'red'],
  error: ['Error', 'red'],
  inactive: ['inactive', 'gray'],
  revoked: ['revoked', 'gray'],
};
const SOURCE: Record<string, string> = { agency: 'Agency key', location: 'own key for this sub-account', env: 'key from the server environment' };
const CONTACT_TARGETS: [string, string][] = [
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['first_name', 'First name'],
  ['last_name', 'Last name'],
  ['name', 'Name (will be shared)'],
  ['company', 'Company'],
  ['address', 'Address'],
  ['city', 'City'],
  ['postal_code', 'Postcode'],
  ['country', 'Country'],
  ['website', 'Website'],
  ['tags', 'Tags'],
];

const clip = (s: unknown, n: number) => {
  const t = String(s ?? '');
  return t.length > n ? `${t.slice(0, n)}…` : t;
};

function AppLogo({ src, name, size = 32 }: { src?: string; name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="cx-logo cx-logo-fallback" style={{ width: size, height: size }} aria-hidden>
        {name.slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return <img className="cx-logo" src={src} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
}

/** After Composio sends the browser back (?composio=ok|pending|error&app=…): toast once, clean the address. */
function useComposioReturn(onDone?: () => void) {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const st = q.get('composio');
    if (!st) return;
    if (st === 'ok') toast(`${q.get('app') ?? 'App'} connected`);
    else if (st === 'pending') toast(`${q.get('app') ?? 'App'}: connection still being checked – try “Refresh” shortly`);
    else toastError(q.get('msg') || 'Connection failed');
    history.replaceState(null, '', location.pathname);
    onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

async function connectApp(toolkit: string) {
  const r = await act(() => api.post<{ url: string }>('/api/composio/connections', { toolkit }));
  if (r?.url) location.href = r.url;
}

// --- dynamic form from an action's JSON schema --------------------------------------------------------

export function schemaType(s: Json | undefined): string {
  if (!s) return 'string';
  const t = Array.isArray(s.type) ? s.type.find((x: string) => x !== 'null') : s.type;
  if (t) return t;
  const alt = (s.anyOf ?? s.oneOf ?? []).find((x: Json) => x.type && x.type !== 'null');
  if (alt) return schemaType(alt);
  if (s.properties) return 'object';
  if (s.items) return 'array';
  return 'string';
}

/** Form for an action's inputs. Values stay text (merge fields allowed); the server converts them. */
export function SchemaForm({ schema, values, onChange, merge = true }: { schema: Json | undefined; values: Json; onChange: (v: Json) => void; merge?: boolean }) {
  const [more, setMore] = useState(false);
  const props = Object.entries<Json>(schema?.properties ?? {});
  const req = new Set<string>(schema?.required ?? []);
  const required = props.filter(([k]) => req.has(k));
  const optional = props.filter(([k]) => !req.has(k));
  if (!props.length) return <p className="muted small">This action needs no inputs.</p>;
  const set = (k: string, v: string) => onChange({ ...values, [k]: v });
  const field = ([k, s]: [string, Json]) => {
    const t = schemaType(s);
    const label = `${s.title || k}${req.has(k) ? ' *' : ''}`;
    const v = values?.[k] === undefined || values?.[k] === null ? '' : typeof values[k] === 'object' ? JSON.stringify(values[k]) : String(values[k]);
    const desc = s.description ? clip(s.description, 180) : '';
    if (Array.isArray(s.enum) && s.enum.length) return <Field key={k} label={label} hint={desc || undefined}><Select value={v} onChange={(x) => set(k, x)} placeholder="–" options={s.enum.map(String)} /></Field>;
    if (t === 'boolean') return <Field key={k} label={label} hint={desc || undefined}><Select value={v} onChange={(x) => set(k, x)} placeholder="–" options={[['true', 'Yes'], ['false', 'No']]} /></Field>;
    if (t === 'object' || t === 'array') {
      const hint = `${desc ? `${desc} – ` : ''}${t === 'array' ? 'one value per line or a JSON list' : 'as JSON'}`;
      return <Field key={k} label={label} hint={hint}><Textarea value={v} onChange={(x) => set(k, x)} rows={3} /></Field>;
    }
    const long = t === 'string' && /body|text|content|message|description|html|markdown|comment|note|summary/i.test(k);
    const ph = s.default !== undefined ? String(s.default) : Array.isArray(s.examples) && s.examples.length ? String(s.examples[0]) : t === 'integer' || t === 'number' ? 'Number' : '';
    return <Field key={k} label={label} hint={desc || undefined}>{long ? <Textarea value={v} onChange={(x) => set(k, x)} rows={4} placeholder={ph} /> : <Input value={v} onChange={(x) => set(k, x)} placeholder={ph} />}</Field>;
  };
  return (
    <div className="cx-form" data-tour="composio-form">
      {required.map(field)}
      {optional.length > 0 && (
        <>
          <button type="button" className="btn small ghost" onClick={() => setMore(!more)}>
            {more ? '▾' : '▸'} More fields ({optional.length})
          </button>
          {(more || optional.some(([k]) => values?.[k] !== undefined && values[k] !== '')) && optional.map(field)}
        </>
      )}
      {merge && <MergeHint />}
    </div>
  );
}

// --- Apps hub -----------------------------------------------------------------------------------------

export function AppsHub({ tab = 'catalog' }: { tab?: string }) {
  const value = ['catalog', 'composio', 'events', 'ai', 'direct', 'books', 'nango', 'mcp'].includes(tab) ? tab : 'catalog';
  return (
    <>
      <PageHead title="Apps & integrations" sub="Built-in integrations, 250+ apps via Composio, and direct connections — everything this sub-account has connected." />
      <Tabs
        tabs={[
          ['catalog', 'Catalogue'],
          ['composio', 'Composio apps'],
          ['events', 'App events'],
          ['ai', 'AI & MCP'],
          ['direct', 'Direct connections'],
          ['books', 'Accounting'],
          ['nango', 'Nango'],
          ['mcp', 'MCP servers'],
        ]}
        value={value}
        onChange={(t) => navigate(t === 'catalog' ? 'apps' : `apps/${t}`)}
      />
      {value === 'catalog' && (
        <IntegrationsCatalog
          agency={false}
          after={(q) => (
            <>
              <ComposioSuggestions q={q} />
              <NangoSuggestions q={q} />
            </>
          )}
        />
      )}
      {value === 'composio' && <ComposioApps />}
      {value === 'events' && <ComposioEvents />}
      {value === 'ai' && <ComposioAi />}
      {value === 'direct' && <DirectConnectors />}
      {value === 'books' && (
        <PageSuspense>
          <BooksSync />
        </PageSuspense>
      )}
      {value === 'nango' && <NangoApps />}
      {value === 'mcp' && <McpServers />}
    </>
  );
}

/** Under the native catalogue: matching Composio apps (or the most used ones), with logo and „Verbinden“. */
function ComposioSuggestions({ q }: { q: string }) {
  const st = useLoad(() => api.get<Json>('/api/composio'), []);
  const [list, setList] = useState<Toolkit[] | null>(null);
  const [err, setErr] = useState('');
  const term = q.trim();
  useEffect(() => {
    if (!st.data?.configured) return;
    const timer = setTimeout(() => {
      api
        .get<{ items: Toolkit[] }>(`/api/composio/toolkits${term.length >= 2 ? `?search=${encodeURIComponent(term)}` : ''}`)
        .then((r) => (setList(r.items.slice(0, 12)), setErr('')))
        .catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [term, st.data?.configured]);
  if (!st.data) return null;
  return (
    <div className="cx-suggest" data-tour="apps-composio-suggest">
      <h3 className="integ-h">
        <Icon name="apps" size={14} /> {term.length >= 2 ? `“${term}” via Composio` : '250+ more apps via Composio'}
      </h3>
      {!st.data.configured ? (
        <p className="muted small">
          Slack, Notion, HubSpot, Shopify, Google Sheets, Calendly & co. with managed sign-in: {st.data.is_admin ? 'enter a Composio key under Agency → Integrations → Set-up.' : 'the agency needs to set up Composio once.'}
        </p>
      ) : err ? (
        <p className="muted small">{err}</p>
      ) : !list ? (
        <Spinner />
      ) : list.length ? (
        <>
          <div className="cx-grid">
            {list.map((t) => (
              <ToolkitCard key={t.slug} t={t} />
            ))}
          </div>
          <p className="small">
            <a href="/app/apps/composio" onClick={(e) => (e.preventDefault(), navigate('apps/composio'))}>
              Browse all Composio apps →
            </a>
          </p>
        </>
      ) : (
        <p className="muted small">No Composio app found.</p>
      )}
    </div>
  );
}

function ToolkitCard({ t }: { t: Toolkit }) {
  const st = t.connection ? STATUS[t.connection] : null;
  return (
    <div className="card cx-tk">
      <div className="cx-tk-head">
        <AppLogo src={t.logo} name={t.name} />
        <div className="cx-tk-title">
          <strong>{t.name}</strong>
          <span className="muted small">{t.categories.slice(0, 2).join(' · ') || 'App'}</span>
        </div>
      </div>
      <p className="cx-tk-desc small">{clip(t.description, 120)}</p>
      <div className="cx-tk-foot">
        <span className="muted small">
          {t.tools_count} actions{t.triggers_count ? ` · ${t.triggers_count} events` : ''}
        </span>
        {t.no_auth ? (
          <Badge tone="blue">no sign-in</Badge>
        ) : st && t.connection === 'active' ? (
          <Badge tone={st[1]}>{st[0]}</Badge>
        ) : (
          <button className="btn small" onClick={() => void connectApp(t.slug)}>
            {t.connection ? 'Reconnect' : 'Connect'}
          </button>
        )}
      </div>
    </div>
  );
}

// --- Composio-Apps: key, connected apps, catalogue -------------------------------------------------------

function ComposioApps() {
  const st = useLoad(() => api.get<Json>('/api/composio'), []);
  useComposioReturn(() => void st.reload());
  if (st.error) return <Empty>{st.error}</Empty>;
  if (!st.data) return <Spinner />;
  return (
    <div className="cx">
      <ComposioKeyCard v={st.data} onChange={st.reload} />
      {st.data.configured && <Connections conns={st.data.connections} onChange={st.reload} />}
      {st.data.configured && <Catalogue />}
    </div>
  );
}

function ComposioKeyCard({ v, onChange }: { v: Json; onChange: () => void }) {
  const [key, setKey] = useState('');
  const [open, setOpen] = useState(false);
  const [test, setTest] = useState<Json | null>(null);
  return (
    <div className="card" data-tour="apps-composio-status">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Composio</h2>
        {v.configured ? <Badge tone="green">set up</Badge> : <Badge>not set up</Badge>}
      </div>
      <p className="muted small">
        Composio connects 250+ apps with managed sign-in (OAuth, API keys). This sub-account is Composio user <code>{v.user_id}</code> – its connections are separate from other sub-accounts.
      </p>
      {v.configured ? (
        <p className="small">
          Using: <strong>{SOURCE[v.source] ?? v.source}</strong> {v.key_hint && <code>{v.key_hint}</code>}
        </p>
      ) : (
        <p className="small">{v.is_admin ? 'Enter the key once for the agency (Agency → Integrations → Set-up) or here for this sub-account only.' : 'The agency has not set up Composio yet. Optionally you can enter your own key here.'}</p>
      )}
      <div className="row" style={{ gap: 6 }}>
        {v.configured && (
          <button className="btn small secondary" onClick={async () => setTest((await act(() => api.post('/api/composio/test'))) ?? null)}>
            Test connection
          </button>
        )}
        <button className="btn small ghost" onClick={() => setOpen(!open)}>
          {v.override ? 'Change own key' : 'Own key for this sub-account'}
        </button>
        {v.override && (
          <button className="btn small ghost" onClick={async () => confirmAsk('Remove own Composio key? Apps connected with it will then stop working.') && (await act(() => api.put('/api/composio/settings', { api_key: null }), 'Removed')) && onChange()}>
            Remove own key
          </button>
        )}
      </div>
      {test && (
        <p className="small">
          <Badge tone="green">OK</Badge> {test.auth_configs} auth configuration{test.auth_configs === 1 ? '' : 's'} in the Composio project
          {test.webhook ? (test.webhook.exists ? (test.webhook.ours ? ' · webhook points at HyperLevel' : ' · webhook points elsewhere (app events still arrive)') : ' · webhook is created on the first app event') : ''}
        </p>
      )}
      {open && (
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="grow">
            <Field label="Composio API key" hint={<>Composio → Settings → API Keys. Stored encrypted and never shown again. <SignupLink id="composio" /></>}>
              <Input type="password" value={key} onChange={setKey} autoComplete="off" placeholder={v.override ? `saved ${v.override_hint}` : 'ak_…'} />
            </Field>
          </div>
          <button
            className="btn"
            style={{ marginBottom: 12 }}
            disabled={!key}
            onClick={async () => {
              if (await act(() => api.put('/api/composio/settings', { api_key: key }), 'Saved')) (setKey(''), setOpen(false), onChange());
            }}
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}

function Connections({ conns, onChange }: { conns: Conn[]; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="card" data-tour="apps-composio-connected">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Connected apps</h2>
        <button
          className="btn small secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            if (await act(() => api.get('/api/composio/connections?refresh=1'), 'Status updated')) onChange();
            setBusy(false);
          }}
        >
          <Icon name="refresh" size={13} /> Refresh
        </button>
      </div>
      {conns.length ? (
        <div className="cx-conns">
          {conns.map((c) => {
            const s = STATUS[c.status] ?? [c.status, 'gray'];
            return (
              <div key={c.id} className="cx-conn">
                <AppLogo src={c.logo} name={c.toolkit_name} size={28} />
                <div className="cx-conn-main">
                  <strong>{c.toolkit_name}</strong>
                  <span className="muted small">
                    since {dt(c.created_at)}
                    {c.status_reason ? ` · ${clip(c.status_reason, 80)}` : ''}
                  </span>
                </div>
                <Badge tone={s[1]}>{s[0]}</Badge>
                {c.status !== 'active' && c.status !== 'pending' && (
                  <button className="btn small" onClick={() => void connectApp(c.toolkit)}>
                    Reconnect
                  </button>
                )}
                <button className="btn small ghost" onClick={async () => confirmAsk(`${c.toolkit_name} disconnect? The connection is also removed at Composio; workflows using this app will then fail.`) && (await act(() => api.del(`/api/composio/connections/${c.id}`), 'Disconnected')) && onChange()}>
                  Disconnect
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="muted">No app connected yet – search below and “Connect”.</p>
      )}
    </div>
  );
}

function Catalogue() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [items, setItems] = useState<Toolkit[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const cats = useLoad(() => api.get<{ id: string; name: string }[]>('/api/composio/categories').catch(() => []), []);
  const load = async (more = false) => {
    try {
      const p = new URLSearchParams();
      if (q.trim()) p.set('search', q.trim());
      if (cat) p.set('category', cat);
      if (more && cursor) p.set('cursor', cursor);
      const r = await api.get<{ items: Toolkit[]; next_cursor: string | null }>(`/api/composio/toolkits?${p}`);
      setItems(more ? [...(items ?? []), ...r.items] : r.items);
      setCursor(r.next_cursor);
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, cat]);
  return (
    <div className="card" data-tour="apps-composio-catalog">
      <h2>App catalogue</h2>
      <div className="integ-toolbar">
        <input type="search" placeholder="Search: Shopify, HubSpot, Typeform, Calendly …" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search Composio apps" />
        {(cats.data ?? []).length > 0 && (
          <div className="chips">
            <button className={`chip${cat === '' ? ' on' : ''}`} onClick={() => setCat('')}>
              All
            </button>
            {(cats.data ?? []).slice(0, 14).map((c) => (
              <button key={c.id} className={`chip${cat === c.id ? ' on' : ''}`} onClick={() => setCat(cat === c.id ? '' : c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {err ? (
        <Empty>{err}</Empty>
      ) : !items ? (
        <Spinner />
      ) : items.length ? (
        <>
          <div className="cx-grid">
            {items.map((t) => (
              <ToolkitCard key={t.slug} t={t} />
            ))}
          </div>
          {cursor && (
            <p style={{ textAlign: 'center' }}>
              <button className="btn secondary" onClick={() => void load(true)}>
                Load more
              </button>
            </p>
          )}
        </>
      ) : (
        <Empty>No app matches the search.</Empty>
      )}
    </div>
  );
}

// --- App-Ereignisse (triggers) ----------------------------------------------------------------------------

function ComposioEvents() {
  const st = useLoad(() => api.get<Json>('/api/composio'), []);
  const list = useLoad(() => api.get<{ webhook_url: string | null; items: Json[] }>('/api/composio/triggers'), []);
  const [adding, setAdding] = useState(false);
  const [log, setLog] = useState<Json | null>(null);
  const [mapping, setMapping] = useState<Json | null>(null);
  if (!st.data || !list.data) return <Spinner />;
  if (!st.data.configured) return <Empty>Set up Composio first (Composio apps tab).</Empty>;
  const active = (st.data.connections as Conn[]).filter((c) => c.status === 'active');
  return (
    <div className="cx">
      <div className="card" data-tour="apps-events">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>App events</h2>
          <button className="btn" disabled={!active.length} onClick={() => setAdding(true)} data-tour="apps-events-new">
            + App event
          </button>
        </div>
        <p className="muted small">
          A new Shopify order, Typeform response, Calendly booking or GitHub issue creates the contact (by email/phone) and starts workflows with the <strong>“App event (Composio)”</strong> trigger. All fields are available there as{' '}
          <code>{'{{event.<field>}}'}</code>.
        </p>
        {!active.length && <p className="small">Connect an app first (Composio apps tab).</p>}
        {list.data.items.length ? (
          <div className="cx-table">
            <table className="t">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      <div className="muted small">
                        {r.toolkit_name} · {r.trigger_slug}
                        {r.tags.length ? ` · Tags: ${r.tags.join(', ')}` : ''}
                      </div>
                      {r.last_error && <div className="small" style={{ color: 'var(--red)' }}>{r.last_error}</div>}
                    </td>
                    <td>{r.status === 'active' ? <Badge tone="green">active</Badge> : r.status === 'paused' ? <Badge>paused</Badge> : <Badge tone="red">Error</Badge>}</td>
                    <td className="small">
                      {r.events}× {r.last_event_at ? <span className="muted">· last {dt(r.last_event_at)}</span> : null}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                      <button className="btn small ghost" onClick={() => setLog(r)}>
                        Log
                      </button>
                      <button className="btn small ghost" onClick={() => setMapping(r)}>
                        Fields
                      </button>
                      <button className="btn small ghost" onClick={async () => (await act(() => api.patch(`/api/composio/triggers/${r.id}`, { status: r.status === 'active' ? 'paused' : 'active' }), r.status === 'active' ? 'Paused' : 'Active')) && list.reload()}>
                        {r.status === 'active' ? 'Pause' : 'Turn on'}
                      </button>
                      <button className="btn small ghost" onClick={async () => confirmAsk(`Delete “${r.name}”? The trigger is also removed at Composio.`) && (await act(() => api.del(`/api/composio/triggers/${r.id}`), 'Deleted')) && list.reload()}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No app event subscribed yet.</p>
        )}
        {list.data.webhook_url && (
          <p className="muted small">
            Composio delivers to <code>{list.data.webhook_url}</code> (signed; retries are detected).
          </p>
        )}
      </div>
      {adding && <NewTrigger conns={active} onClose={() => setAdding(false)} onDone={() => (setAdding(false), list.reload())} />}
      {log && <TriggerLog row={log} onClose={() => setLog(null)} />}
      {mapping && <TriggerMapping row={mapping} onClose={() => setMapping(null)} onDone={() => (setMapping(null), list.reload())} />}
    </div>
  );
}

function NewTrigger({ conns, onClose, onDone }: { conns: Conn[]; onClose: () => void; onDone: () => void }) {
  const [toolkit, setToolkit] = useState(conns[0]?.toolkit ?? '');
  const types = useLoad(() => (toolkit ? api.get<Json[]>(`/api/composio/triggers/types?toolkit=${encodeURIComponent(toolkit)}`) : Promise.resolve([])), [toolkit]);
  const [slug, setSlug] = useState('');
  const [config, setConfig] = useState<Json>({});
  const [tags, setTags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const type = (types.data ?? []).find((x) => x.slug === slug);
  return (
    <Modal
      title="Subscribe to app event"
      onClose={onClose}
      footer={
        <button
          className="btn"
          disabled={!slug || busy}
          onClick={async () => {
            setBusy(true);
            const r = await act(() => api.post('/api/composio/triggers', { toolkit, trigger_slug: slug, config, tags }), 'Subscribed – now pick the “App event (Composio)” trigger in the workflow');
            setBusy(false);
            if (r) onDone();
          }}
        >
          Subscribe
        </button>
      }
    >
      <Field label="App">
        <Select value={toolkit} onChange={(v) => (setToolkit(v), setSlug(''), setConfig({}))} options={conns.map((c) => [c.toolkit, c.toolkit_name] as [string, string])} />
      </Field>
      {types.error ? (
        <p className="muted">{types.error}</p>
      ) : !types.data ? (
        <Spinner />
      ) : types.data.length ? (
        <Field label="Event">
          <Select value={slug} onChange={(v) => (setSlug(v), setConfig({}))} placeholder="choose…" options={types.data.map((x) => [x.slug, x.name] as [string, string])} />
        </Field>
      ) : (
        <p className="muted">This app has no events at Composio.</p>
      )}
      {type && (
        <>
          {type.description && <p className="muted small">{clip(type.description, 300)}</p>}
          <SchemaForm schema={type.config} values={config} onChange={setConfig} merge={false} />
          {type.instructions && <p className="muted small">{clip(type.instructions, 400)}</p>}
        </>
      )}
      <Field label="Tags for the contact (optional)">
        <TagInput value={tags} onChange={setTags} />
      </Field>
      <p className="muted small">Without a field mapping, HyperLevel finds email, phone and name in the event itself. You can set the mapping afterwards under “Fields”.</p>
    </Modal>
  );
}

function TriggerLog({ row, onClose }: { row: Json; onClose: () => void }) {
  const ev = useLoad(() => api.get<Json[]>(`/api/composio/triggers/${row.id}/events`), [row.id]);
  const [open, setOpen] = useState<string | null>(null);
  const LABEL: Record<string, [string, 'green' | 'yellow' | 'gray' | 'red']> = { ok: ['Contact + workflows', 'green'], no_contact: ['no contact', 'yellow'], ignored: ['ignored', 'gray'] };
  return (
    <Modal title={`Log: ${row.name}`} onClose={onClose} wide>
      {!ev.data ? (
        <Spinner />
      ) : ev.data.length ? (
        <table className="t">
          <tbody>
            {ev.data.map((e) => (
              <tr key={e.id}>
                <td className="small" style={{ whiteSpace: 'nowrap' }}>{dt(e.created_at)}</td>
                <td>
                  <Badge tone={(LABEL[e.status] ?? [e.status, 'gray'])[1]}>{(LABEL[e.status] ?? [e.status])[0]}</Badge> <span className="muted small">{e.detail}</span>
                  {open === e.id && <pre className="cx-pre">{JSON.stringify(e.payload, null, 2)}</pre>}
                </td>
                <td style={{ textAlign: 'right' }}>
                  {e.contact_id && (
                    <button className="btn small ghost" onClick={() => (onClose(), navigate(`contacts/${e.contact_id}`))}>
                      Contact
                    </button>
                  )}
                  <button className="btn small ghost" onClick={() => setOpen(open === e.id ? null : e.id)}>
                    Data
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>No event received yet.</Empty>
      )}
    </Modal>
  );
}

function TriggerMapping({ row, onClose, onDone }: { row: Json; onClose: () => void; onDone: () => void }) {
  const fields = useLoad(() => api.get<Json[]>('/api/custom-fields'), []);
  const [map, setMap] = useState<{ from: string; to: string }[]>(row.mapping ?? []);
  const [tags, setTags] = useState<string[]>(row.tags ?? []);
  const [sample, setSample] = useState('');
  const [preview, setPreview] = useState<Json | null>(null);
  const targets: [string, string][] = [...CONTACT_TARGETS, ...(fields.data ?? []).map((f) => [`custom.${f.key}`, `Field: ${f.label}`] as [string, string])];
  const run = async () => {
    let payload: unknown;
    if (sample.trim()) {
      try {
        payload = JSON.parse(sample);
      } catch {
        return toastError('Sample is not valid JSON');
      }
    }
    const r = await act(() => api.post(`/api/composio/triggers/${row.id}/preview`, { mapping: map, ...(payload ? { payload } : {}) }));
    if (r) setPreview(r);
  };
  return (
    <Modal
      title={`Fields: ${row.name}`}
      onClose={onClose}
      wide
      footer={
        <button className="btn" onClick={async () => (await act(() => api.patch(`/api/composio/triggers/${row.id}`, { mapping: map, tags }), 'Saved')) && onDone()}>
          Save
        </button>
      }
    >
      <p className="muted small">Empty = automatic (first email address, phone number and name in the event). Paths with dots, e.g. <code>customer.email</code> or <code>answers.0.email</code>.</p>
      {map.map((m, i) => (
        <div key={i} className="row" style={{ marginBottom: 6 }}>
          <div className="grow">
            <Input value={m.from} onChange={(v) => setMap(map.map((x, j) => (j === i ? { ...x, from: v } : x)))} placeholder="Path in the event" list="cx-paths" />
          </div>
          <div className="grow">
            <Select value={m.to} onChange={(v) => setMap(map.map((x, j) => (j === i ? { ...x, to: v } : x)))} placeholder="Contact field" options={targets} />
          </div>
          <button className="icon-btn" aria-label="Remove" onClick={() => setMap(map.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <datalist id="cx-paths">
        {(preview?.paths ?? []).map((p: Json) => (
          <option key={p.path} value={p.path}>
            {p.sample}
          </option>
        ))}
      </datalist>
      <button className="btn small secondary" onClick={() => setMap([...map, { from: '', to: 'email' }])}>
        + Mapping
      </button>
      <Field label="Tags for the contact">
        <TagInput value={tags} onChange={setTags} />
      </Field>
      <Field label="Sample event (optional, JSON)" hint="Empty = the last event received.">
        <Textarea value={sample} onChange={setSample} rows={4} />
      </Field>
      <button className="btn small secondary" onClick={() => void run()}>
        Preview
      </button>
      {preview && (
        <p className="small">
          {preview.ok ? <Badge tone="green">Contact</Badge> : <Badge tone="yellow">no contact</Badge>} <code>{JSON.stringify(preview.contact)}</code>
        </p>
      )}
    </Modal>
  );
}

// --- KI & MCP: allow-list, test, calls ----------------------------------------------------------------------

function ComposioAi() {
  const session = useSession();
  const st = useLoad(() => api.get<Json>('/api/composio'), []);
  const calls = useLoad(() => api.get<Json[]>('/api/composio/calls'), []);
  const [allow, setAllow] = useState<string[] | null>(null);
  useEffect(() => {
    if (st.data && allow === null) setAllow(st.data.allow ?? []);
  }, [st.data]);
  if (!st.data || allow === null) return <Spinner />;
  if (!st.data.configured) return <Empty>Set up Composio first (Composio apps tab).</Empty>;
  const active = (st.data.connections as Conn[]).filter((c) => c.status === 'active');
  const dirty = JSON.stringify(allow) !== JSON.stringify(st.data.allow ?? []);
  const orphan = allow.filter((a) => !a.endsWith(':*') && !active.some((c) => a.toLowerCase().startsWith(`${c.toolkit.replace(/-/g, '_')}_`)));
  return (
    <div className="cx">
      <div className="card" data-tour="apps-ai-allow">
        <h2>Permissions for AI & MCP</h2>
        <p className="muted small">
          Only these app actions may be run by the AI assistant (step “AI agent with apps”) and an MCP client such as Claude or Codex via <code>ghl_app_action</code>. Workflows with “Run app action” need no allow-list grant.
        </p>
        {active.length ? (
          active.map((c) => <AllowApp key={c.id} conn={c} allow={allow} setAllow={setAllow} />)
        ) : (
          <p className="muted">Connect an app first.</p>
        )}
        {orphan.length > 0 && (
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="muted small">Other grants:</span>
            {orphan.map((a) => (
              <span key={a} className="chip on">
                {a}
                <button className="icon-btn" aria-label={`Remove ${a}`} onClick={() => setAllow(allow.filter((x) => x !== a))}>
                  ✕
                </button>
              </span>
            ))}
          </div>
        )}
        <p>
          <button className="btn" disabled={!dirty} onClick={async () => (await act(() => api.put('/api/composio/allow', { allow }), 'Grants saved')) && st.reload()}>
            Save
          </button>
        </p>
      </div>
      <AiTest />
      <div className="card" data-tour="apps-ai-mcp">
        <h2>MCP: Claude & Codex across all apps</h2>
        <p className="muted small">
          HyperLevel’s MCP server (<code>{location.origin}/mcp</code>, key under Settings → API & webhooks or Agency → API & MCP) has the tool <code>ghl_app_action</code>: <code>mode: "search"</code> finds granted actions and their inputs, <code>mode: "execute"</code> runs one – always in the sub-account
          of the key or the passed <code>location_id</code>.
        </p>
        <CodeBox text={`{"location_id": "${session.locationId}", "mode": "execute", "tool": "SLACK_SEND_MESSAGE", "arguments": {"channel": "#sales", "text": "New lead!"}}`} />
      </div>
      <div className="card">
        <h2>Recent calls</h2>
        {calls.data?.length ? (
          <div className="cx-table">
            <table className="t">
              <tbody>
                {calls.data.slice(0, 25).map((c) => (
                  <tr key={c.id}>
                    <td className="small" style={{ whiteSpace: 'nowrap' }}>{dt(c.created_at)}</td>
                    <td>
                      <code>{c.tool}</code> <span className="muted small">via {({ workflow: 'workflow', ui: 'Surface', api: 'API', mcp: 'MCP', ai: 'AI' } as Json)[c.source] ?? c.source}</span>
                      {c.error && <div className="small" style={{ color: 'var(--red)' }}>{clip(c.error, 160)}</div>}
                    </td>
                    <td>{c.ok ? <Badge tone="green">OK</Badge> : <Badge tone="red">Error</Badge>}</td>
                    <td className="muted small">{c.ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No app action run yet.</p>
        )}
      </div>
    </div>
  );
}

function AllowApp({ conn, allow, setAllow }: { conn: Conn; allow: string[]; setAllow: (v: string[]) => void }) {
  const all = `${conn.toolkit}:*`;
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Json[] | null>(null);
  const mine = allow.filter((a) => !a.endsWith(':*'));
  const search = async () => {
    const r = await act(() => api.get<{ items: Json[] }>(`/api/composio/tools?toolkit=${encodeURIComponent(conn.toolkit)}&search=${encodeURIComponent(q)}`));
    if (r) setFound(r.items.slice(0, 15));
  };
  return (
    <div className="cx-allow">
      <div className="cx-allow-head">
        <AppLogo src={conn.logo} name={conn.toolkit_name} size={24} />
        <strong>{conn.toolkit_name}</strong>
        <Check checked={allow.includes(all)} onChange={(on) => setAllow(on ? [...allow, all] : allow.filter((a) => a !== all))} label="all actions" />
      </div>
      {!allow.includes(all) && (
        <>
          <div className="chips">
            {mine
              .filter((a) => a.toLowerCase().startsWith(`${conn.toolkit.replace(/-/g, '_')}_`))
              .map((a) => (
                <span key={a} className="chip on">
                  {a}
                  <button className="icon-btn" aria-label={`Remove ${a}`} onClick={() => setAllow(allow.filter((x) => x !== a))}>
                    ✕
                  </button>
                </span>
              ))}
          </div>
          <div className="row" style={{ alignItems: 'center', marginTop: 6 }}>
            <div className="grow">
              <Input value={q} onChange={setQ} placeholder="Search action, e.g. “send message”" onKeyDown={(e) => e.key === 'Enter' && void search()} />
            </div>
            <button className="btn small secondary" onClick={() => void search()}>
              Search
            </button>
          </div>
          {found && (
            <div className="cx-found">
              {found.length ? (
                found.map((t) => (
                  <div key={t.slug} className="cx-found-row">
                    <span>
                      <code>{t.slug}</code> <span className="muted small">{clip(t.description, 100)}</span>
                    </span>
                    {allow.includes(t.slug) ? (
                      <Badge tone="green">granted</Badge>
                    ) : (
                      <button className="btn small" onClick={() => setAllow([...allow, t.slug])}>
                        + Grant
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="muted small">Nothing found.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AiTest() {
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Json | null>(null);
  return (
    <div className="card" data-tour="apps-ai-test">
      <h2>Try AI with apps</h2>
      <p className="muted small">The AI assistant plans step by step, finds granted actions and runs them. Each step counts toward the AI monthly limit; actions take effect for real in the app.</p>
      <Field label="Task">
        <Textarea value={prompt} onChange={setPrompt} rows={3} placeholder="e.g. Send a short summary of today’s new leads to Slack #sales." />
      </Field>
      <button
        className="btn"
        disabled={!prompt.trim() || busy}
        onClick={async () => {
          setBusy(true);
          setRes((await act(() => api.post('/api/composio/ai', { prompt }))) ?? null);
          setBusy(false);
        }}
      >
        {busy ? 'Running …' : 'Apply'}
      </button>
      {res && (
        <div className="cx-agent">
          <ol className="small">
            {res.steps.map((s: Json, i: number) => (
              <li key={i}>
                <strong>{s.action === 'search' ? 'Search' : s.action === 'execute' ? `Action ${s.tool}` : 'Answer'}</strong> {s.ok === false && <Badge tone="red">Error</Badge>} <span className="muted">{clip(s.detail, 240)}</span>
              </li>
            ))}
          </ol>
          <p>{res.answer}</p>
        </div>
      )}
    </div>
  );
}

// --- Agentur → Integrationen → Einrichtung ----------------------------------------------------------------

export function ComposioAgencySetup() {
  const s = useLoad(() => api.get<Json>('/api/agency/composio'), []);
  const [key, setKey] = useState('');
  const [test, setTest] = useState<Json | null>(null);
  if (!s.data) return <Spinner />;
  const v = s.data;
  return (
    <div className="card" style={{ flex: '1 1 340px' }} data-tour="composio-agency">
      <h2>Composio (250+ apps) <SignupLink id="composio" /></h2>
      <p className="muted small">
        One project key from <a href="https://composio.dev" target="_blank" rel="noopener">composio.dev</a> for all sub-accounts: Slack, Notion, HubSpot, Shopify, Google Sheets & co. with managed sign-in. Each sub-account connects its own accounts; a sub-account can also use its own key.
      </p>
      <Field label="API key" hint="Composio → Settings → API Keys (project key). Stored encrypted.">
        <Input type="password" value={key} onChange={setKey} autoComplete="off" placeholder={v.key_set ? `•••••••• ${v.key_hint} (${v.source === 'env' ? 'from env' : 'saved'})` : 'ak_…'} />
      </Field>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn" disabled={!key} onClick={async () => (await act(() => api.put('/api/agency/composio', { api_key: key }), 'Saved')) && (setKey(''), s.reload())}>
          Save
        </button>
        {v.key_set && (
          <button className="btn secondary" onClick={async () => setTest((await act(() => api.post('/api/agency/composio/test'))) ?? null)}>
            Test connection
          </button>
        )}
        {v.key_set && v.source !== 'env' && (
          <button className="btn ghost" onClick={async () => confirmAsk('Remove the agency Composio key? Connected apps on sub-accounts will stop working.') && (await act(() => api.del('/api/agency/composio'), 'Removed')) && s.reload()}>
            Remove
          </button>
        )}
      </div>
      {test && (
        <p className="small">
          <Badge tone="green">connected</Badge> {test.auth_configs} auth configuration{test.auth_configs === 1 ? '' : 's'}
          {test.webhook ? (test.webhook.exists ? (test.webhook.ours ? ' · webhook points at HyperLevel' : ' · webhook points elsewhere') : ' · no webhook yet') : ''}
        </p>
      )}
      <p className="muted small">
        {v.connections} connected apps in {v.locations} sub-accounts{v.overrides ? ` · ${v.overrides} sub-account(s) with their own key` : ''}. App events arrive at <code>{v.webhook_url}</code> – HyperLevel sets up the webhook on the first subscription.
      </p>
    </div>
  );
}

// --- Workflow editor parts ----------------------------------------------------------------------------------

/** Step "Run app action (Composio)": app → action (searchable) → form from the action's schema → result mapping. */
export function ComposioActionStep({ step, set, customFields }: { step: Json; set: (p: Json) => void; customFields: Json[] }) {
  const conns = useLoad(() => api.get<Conn[]>('/api/composio/connections').catch(() => [] as Conn[]), []);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTerm(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);
  const toolkit = step.toolkit ?? '';
  const tools = useLoad(() => (toolkit ? api.get<{ items: Json[] }>(`/api/composio/tools?toolkit=${encodeURIComponent(toolkit)}${term ? `&search=${encodeURIComponent(term)}` : ''}`) : Promise.resolve({ items: [] })), [toolkit, term]);
  const tool = useLoad(() => (step.tool ? api.get<Json>(`/api/composio/tools/${encodeURIComponent(step.tool)}`) : Promise.resolve(null)), [step.tool]);
  const active = (conns.data ?? []).filter((c) => c.status === 'active');
  const map: { from: string; to: string }[] = step.map ?? [];
  const targets: [string, string][] = [...CONTACT_TARGETS.filter(([k]) => !['name', 'tags'].includes(k)), ...customFields.map((f) => [`custom.${f.key}`, `Field: ${f.label}`] as [string, string])];
  if (!conns.data) return <Spinner />;
  if (!active.length && !step.tool)
    return (
      <p className="muted">
        No app connected yet.{' '}
        <a href="/app/apps/composio" onClick={(e) => (e.preventDefault(), navigate('apps/composio'))}>
          Apps → Composio apps
        </a>
      </p>
    );
  return (
    <>
      <Field label="App">
        <Select value={toolkit} onChange={(v) => set({ toolkit: v, tool: '', arguments: {} })} placeholder="choose…" options={active.map((c) => [c.toolkit, c.toolkit_name] as [string, string])} />
      </Field>
      {toolkit && (
        <Field label="Action" hint={step.tool ? undefined : 'Search, e.g. “send”, “create”, “row”'}>
          <Input value={q} onChange={setQ} placeholder="Search action …" />
          <div className="cx-pick">
            {(tools.data?.items ?? []).slice(0, 30).map((t) => (
              <button key={t.slug} type="button" className={`cx-pick-row${t.slug === step.tool ? ' on' : ''}`} onClick={() => set({ tool: t.slug, arguments: {} })}>
                <strong>{t.name}</strong> <span className="muted small">{clip(t.description, 90)}</span>
              </button>
            ))}
            {tools.data && !tools.data.items.length && <span className="muted small">Nothing found.</span>}
          </div>
        </Field>
      )}
      {step.tool && (
        <>
          <p className="small">
            Selected: <code>{step.tool}</code> {tool.data && !tool.data.connected && <Badge tone="yellow">App not connected</Badge>}
          </p>
          {tool.error ? <p className="muted small">{tool.error}</p> : !tool.data ? <Spinner /> : <SchemaForm schema={tool.data.input_parameters} values={step.arguments ?? {}} onChange={(v) => set({ arguments: v })} />}
          <h4 className="integ-h">Map result (optional)</h4>
          <p className="muted small">
            Path in the result → contact field, e.g. <code>id</code> → custom field. Later steps read the result as <code>{'{{event.app_result.<path>}}'}</code>.
          </p>
          {map.map((m, i) => (
            <div key={i} className="row" style={{ marginBottom: 6 }}>
              <div className="grow">
                <Input value={m.from} onChange={(v) => set({ map: map.map((x, j) => (j === i ? { ...x, from: v } : x)) })} placeholder="e.g. data.id" />
              </div>
              <div className="grow">
                <Select value={m.to} onChange={(v) => set({ map: map.map((x, j) => (j === i ? { ...x, to: v } : x)) })} placeholder="Contact field" options={targets} />
              </div>
              <button className="icon-btn" aria-label="Remove" onClick={() => set({ map: map.filter((_, j) => j !== i) })}>
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn small secondary" onClick={() => set({ map: [...map, { from: '', to: '' }] })}>
            + Mapping
          </button>
          <p className="muted small">Errors (e.g. app declined) appear in the contact timeline; short Composio outages are retried automatically. “Stop on error” in the workflow settings then ends the workflow.</p>
        </>
      )}
    </>
  );
}

/** Step "KI-Agent mit Apps": a task for the AI that may use the allow-listed app actions. */
export function ComposioAiStep({ step, set, customFields }: { step: Json; set: (p: Json) => void; customFields: Json[] }) {
  return (
    <>
      <Field label="Task for the AI" hint="The AI may only use actions granted under Apps → AI & MCP.">
        <Textarea value={step.prompt} onChange={(v) => set({ prompt: v })} rows={5} placeholder="e.g. Create a HubSpot deal for {{contact.name}} ({{contact.email}}) and post it in Slack #sales." />
      </Field>
      <MergeHint />
      <Field label="Save answer in (optional)">
        <Select value={step.save_field} onChange={(v) => set({ save_field: v })} placeholder="do not save" options={customFields.map((f) => [`custom.${f.key}`, `Feld: ${f.label}`] as [string, string])} />
      </Field>
    </>
  );
}

/** Trigger filter for "App event (Composio)". */
export function ComposioTriggerFilter({ config, set }: { config: Json; set: (p: Json) => void }) {
  const list = useLoad(() => api.get<{ items: Json[] }>('/api/composio/triggers').catch(() => ({ items: [] as Json[] })), []);
  const items = list.data?.items ?? [];
  const opts = useMemo(() => items.map((r) => [r.id, `${r.toolkit_name}: ${r.name}`] as [string, string]), [items]);
  return (
    <>
      <Field label="App event">
        <Select value={config.subscription_id} onChange={(v) => set({ subscription_id: v })} placeholder="any app event" options={opts} />
      </Field>
      <p className="muted small">
        {items.length ? '' : 'No app event subscribed yet. '}
        <a href="/app/apps/events" onClick={(e) => (e.preventDefault(), navigate('apps/events'))}>
          Apps → App events
        </a>{' '}
        – event fields are available as <code>{'{{event.<field>}}'}</code>, plus <code>{'{{event.app}}'}</code> and <code>{'{{event.trigger}}'}</code>.
      </p>
    </>
  );
}
