import { Suspense, useState } from 'react';
import { Bot, Download, Laptop, MessageSquare, Plus, Upload } from 'lucide-react';
import { ago, api, dt } from '../api';
import { Icon } from '../icons';
import { useSession, can } from '../session';
import { Slot } from '../slots';
import { Badge, Check, CodeBox, Copy, Empty, Field, Input, Modal, PageHead, Select, Spinner, Stat, Tabs, Textarea, act, confirmAsk, navigate, toast, useLoad } from '../ui';
import { AgentEditor } from './AgentEditor';
import { MODE_LABEL } from './Panel';
import { AiConnections } from '../pages/AiConnections';
import { lazyPages } from '../lazy';
import './agent.css';
import { SortableGrid } from '../sortable/Sortable';

// "Create with AI" (docs/agent.md#build-with-ai) – a chunk of its own.
const { AgentAiCreate } = lazyPages(() => import('./AgentAiCreate'), 'AgentAiCreate');

/**
 * „KI-Agenten“: your own AI co-workers (like Custom GPTs) with a template gallery, approvals from
 * automations, how to use HyperLevel from ChatGPT/Claude with your subscription (connector, Custom GPT
 * actions, local bridge), models (KI-Anbieter) and usage.
 */

const openAgent = (agentId: string | null, prompt?: string) => window.dispatchEvent(new CustomEvent('pghl:agent', { detail: { agentId, prompt, reload: true } }));
const VIS: Record<string, string> = { private: 'Only me', team: 'Agency team', location: 'Everyone in the sub-account' };

function AgentList() {
  const list = useLoad(() => api.get<any[]>('/api/agents'), []);
  const boot = useLoad(() => api.get('/api/agent/bootstrap'), []);
  const [edit, setEdit] = useState<any | null>(null);
  const [importing, setImporting] = useState(false);
  const [aiCreate, setAiCreate] = useState(false);
  const download = async (a: any) => {
    const data = await act(() => api.get(`/api/agents/${a.id}/export`));
    if (!data) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${a.name.replace(/[^\wäöüÄÖÜß-]+/g, '-')}.agent.json`;
    link.click();
    URL.revokeObjectURL(url);
  };
  if (!list.data) return <Spinner />;
  const d = boot.data?.default_agent;
  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <button className="btn" onClick={() => setEdit({})} data-tour="agents-new">
          <Plus size={15} /> New agent
        </button>
        <button className="btn ai" onClick={() => setAiCreate(true)} data-tour="agents-ai">
          <Icon name="ai" size={15} /> Create with AI
        </button>
        <button className="btn secondary" onClick={() => navigate('agents/templates')}>
          From template
        </button>
        <button className="btn secondary" onClick={() => setImporting(true)}>
          <Upload size={15} /> Import
        </button>
      </div>
      {boot.data && !boot.data.connection && !(boot.data.models ?? []).length && (
        <div className="card" style={{ marginBottom: 14 }}>
          <strong>No AI model connected yet.</strong> Add a key under <a href="/app/settings/ai-providers" onClick={(e) => (e.preventDefault(), navigate('settings/ai-providers'))}>AI providers (BYOK)</a> – OpenAI, Anthropic, Gemini, OpenRouter, Groq, Mistral, a local model (Ollama) … – or use your ChatGPT/Claude subscription via the <a href="/app/agents/bridge" onClick={(e) => (e.preventDefault(), navigate('agents/bridge'))}>Bridge</a>.
        </div>
      )}
      <SortableGrid id="agents-list" className="agents-grid" data-tour="agents-list">
        {d && (
          <div className="card">
            <div className="agent-card-head">
              <span className="agent-card-avatar">{d.emoji}</span>
              <div>
                <h3>{d.name}</h3>
                <span className="muted small">Built-in · {MODE_LABEL[d.mode]}</span>
              </div>
            </div>
            <div className="agent-card-desc">{d.description}</div>
            <div className="agent-card-actions">
              <button className="btn small" onClick={() => openAgent(null)}>
                <MessageSquare size={13} /> Chat
              </button>
            </div>
          </div>
        )}
        {list.data.map((a) => (
          <div key={a.id} className="card" data-tour="agent-card">
            <div className="agent-card-head">
              <span className="agent-card-avatar" style={a.color ? { background: `${a.color}22` } : undefined}>
                {a.emoji}
              </span>
              <div style={{ minWidth: 0 }}>
                <h3>{a.name}</h3>
                <span className="muted small">
                  {MODE_LABEL[a.mode]} · {VIS[a.visibility]}
                  {a.owner_id !== undefined && !a.can_edit ? ` · by ${a.owner}` : ''}
                </span>
              </div>
            </div>
            <div className="agent-card-desc">{a.description || <span className="muted">No role described.</span>}</div>
            <div className="row small muted">
              {a.schedules?.length ? <Badge tone="blue">{a.schedules.length} schedule{a.schedules.length === 1 ? '' : 's'}</Badge> : null}
              {a.responder?.enabled ? <Badge tone="purple">Auto-reply: {a.responder.channels.join(', ')}</Badge> : null}
              {a.tools ? <Badge>{a.tools.length} tools</Badge> : <Badge>all tools</Badge>}
            </div>
            <div className="agent-card-actions">
              <button className="btn small" onClick={() => openAgent(a.id)}>
                <MessageSquare size={13} /> Chat
              </button>
              {a.can_edit && (
                <button className="btn small secondary" onClick={() => setEdit(a)}>
                  Edit
                </button>
              )}
              <button
                className="btn small secondary"
                onClick={async () => {
                  const c = await act(() => api.post(`/api/agents/${a.id}/clone`), 'Copy created');
                  if (c) void list.reload();
                }}
              >
                Clone
              </button>
              <button className="btn small ghost" title="Export as JSON" onClick={() => void download(a)}>
                <Download size={13} />
              </button>
              {a.can_edit && (
                <button
                  className="btn small ghost"
                  onClick={async () => {
                    if (confirmAsk(`Delete “${a.name}”?`) && (await act(() => api.del(`/api/agents/${a.id}`), 'Deleted'))) void list.reload();
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </SortableGrid>
      {!list.data.length && <Empty>No agents of your own yet. Create one or pick a template – e.g. “Sales assistant” or “Support agent”.</Empty>}
      {edit && (
        <AgentEditor
          agent={edit}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            void list.reload();
            window.dispatchEvent(new CustomEvent('pghl:agent-changed'));
          }}
        />
      )}
      {aiCreate && (
        <Suspense fallback={null}>
          <AgentAiCreate onClose={() => setAiCreate(false)} onCreated={(a) => (setAiCreate(false), void list.reload(), setEdit(a))} />
        </Suspense>
      )}
      {importing && <ImportAgent onClose={() => setImporting(false)} onDone={() => (setImporting(false), void list.reload())} />}
    </>
  );
}

function ImportAgent({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  return (
    <Modal
      title="Import agent"
      onClose={onClose}
      footer={
        <button
          className="btn"
          disabled={!text.trim()}
          onClick={async () => {
            let data: any;
            try {
              data = JSON.parse(text);
            } catch {
              return toast('That is not valid JSON.');
            }
            if (await act(() => api.post('/api/agents/import', data), 'Imported')) onDone();
          }}
        >
          Import
        </button>
      }
    >
      <Field label="Exported file (.agent.json)">
        <input type="file" accept=".json,application/json" onChange={async (e) => setText((await e.target.files?.[0]?.text()) ?? '')} />
      </Field>
      <Field label="… or paste JSON">
        <Textarea value={text} onChange={setText} rows={8} />
      </Field>
      <p className="muted small">Visibility, model connection and auto-reply are not imported – the agent starts private.</p>
    </Modal>
  );
}

function Templates() {
  const list = useLoad(() => api.get<any[]>('/api/agents/templates'), []);
  const [edit, setEdit] = useState<any | null>(null);
  if (!list.data) return <Spinner />;
  return (
    <>
      <p className="muted">Ready-made AI co-workers with matching tools, instructions and starter prompts. You can adjust everything afterwards.</p>
      <div className="agents-grid" data-tour="agents-templates">
        {list.data.map((t) => (
          <div key={t.key} className="card agent-template" style={{ ['--tpl' as any]: t.color }}>
            <div className="agent-card-head">
              <span className="agent-card-avatar">{t.emoji}</span>
              <div>
                <h3>{t.name}</h3>
                <span className="muted small">{MODE_LABEL[t.mode]}</span>
              </div>
            </div>
            <div className="agent-card-desc">{t.description}</div>
            {t.suggestion && <div className="small muted">Idea: {t.suggestion}</div>}
            <div className="agent-card-actions">
              <button
                className="btn small"
                data-tour="template-use"
                onClick={async () => {
                  const a = await act(() => api.post('/api/agents', { template: t.key }), `“${t.name}” created`);
                  if (a) setEdit(a);
                }}
              >
                Use
              </button>
            </div>
          </div>
        ))}
      </div>
      {edit && <AgentEditor agent={edit} onClose={() => (setEdit(null), navigate('agents'))} onSaved={() => (setEdit(null), navigate('agents'))} />}
    </>
  );
}

function Approvals() {
  const list = useLoad(() => api.get<any[]>('/api/agent/approvals'), []);
  if (!list.data) return <Spinner />;
  return (
    <>
      <p className="muted">When agents run automatically (workflows, schedules, MCP), they do not execute anything that needs confirmation – it lands here. You see exactly what would happen.</p>
      {!list.data.length && <Empty>Nothing waiting for you.</Empty>}
      {list.data.map((p) => (
        <div key={p.id} className="card agent-confirm" style={{ marginBottom: 10 }}>
          <div className="agent-confirm-head">
            {p.agent} · {ago(p.created_at)}
          </div>
          <div className="agent-confirm-title">{p.summary}</div>
          <dl className="agent-args">
            {Object.entries(p.args ?? {}).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{typeof v === 'string' ? v : JSON.stringify(v)}</dd>
              </div>
            ))}
          </dl>
          <div className="row">
            <button className="btn" onClick={async () => (await act(() => api.post(`/api/agent/approvals/${p.id}`, { approve: true }), 'Executed')) && list.reload()}>
              Run
            </button>
            <button className="btn secondary" onClick={async () => (await act(() => api.post(`/api/agent/approvals/${p.id}`, { approve: false }), 'Rejected')) && list.reload()}>
              Reject
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

const LEGAL =
  'ChatGPT and Claude subscriptions (Plus, Pro, Max) are intended for personal use in the providers’ apps. HyperLevel only uses them through official channels: as a tool in ChatGPT/Claude (connector, Custom GPT) or via the official CLIs on your own machine. HyperLevel never stores subscription credentials. For automations, teams and customers, please use API keys (AI providers).';

function ConnectInfo() {
  const session = useSession();
  const info = useLoad(() => api.get('/api/agent/connect'), []);
  const keys = useLoad(() => api.get<any[]>('/api/agent/gpt-actions/keys'), []);
  const tools = useLoad(() => api.get<any[]>('/api/agent/gpt-actions/tools'), []);
  const [creating, setCreating] = useState(false);
  const [sel, setSel] = useState<string[] | null>(null);
  const [allowWrite, setAllowWrite] = useState(false);
  const [name, setName] = useState('My HyperLevel GPT');
  const [fresh, setFresh] = useState<any>(null);
  if (!info.data) return <Spinner />;
  const i = info.data;
  const chosen = sel ?? (tools.data ?? []).filter((t) => t.default).map((t) => t.name);
  return (
    <>
      <div className="card" data-tour="agent-connector">
        <h2>1. HyperLevel as a tool in ChatGPT or Claude (recommended)</h2>
        <p>
          You chat in <strong>ChatGPT</strong> or <strong>Claude.ai</strong> with your own subscription – HyperLevel is a connector there (MCP, OAuth sign-in). Set-up is on the{' '}
          <a href={`/app/${i.ai_tools_page}`} onClick={(e) => (e.preventDefault(), navigate(i.ai_tools_page))}>
            AI tools
          </a>{' '}
          page.
        </p>
        <Field label="Connector address (MCP server)">
          <CodeBox text={i.mcp_url} />
        </Field>
        <ol className="agent-steps small">
          <li>ChatGPT: Settings → Apps & connectors → Developer mode → “Create” → paste URL, authentication OAuth.</li>
          <li>Claude.ai: Settings → Connectors → “Add custom connector” → paste URL.</li>
          <li>Sign in to HyperLevel, choose a sub-account, “Allow” – done. The AI can then search contacts, update deals, create tasks … with your permissions.</li>
        </ol>
        {!i.oauth && <p className="muted small">Note: OAuth for MCP is not active on this server – connect with a key instead (AI tools).</p>}
      </div>
      <div className="card" data-tour="agent-gpt-actions">
        <h2>2. Your own Custom GPT with HyperLevel actions</h2>
        <p className="small">In ChatGPT under “Create a GPT” → Configure → “Create action”: import the schema by URL, authentication “API key” → type “Bearer” and paste the key from here. ChatGPT asks before every action that changes something.</p>
        {!i.gpt_actions.enabled && <p className="muted">Custom GPT actions are switched off for this agency.</p>}
        {fresh && (
          <div className="card" style={{ background: 'var(--brand-soft)' }}>
            <strong>Key – shown only now:</strong>
            <CodeBox text={fresh.key} />
            <Field label="Schema URL for “Import from URL”">
              <CodeBox text={fresh.openapi_url} />
            </Field>
          </div>
        )}
        {i.gpt_actions.enabled && (
          <button className="btn small" onClick={() => setCreating(true)}>
            Create key & schema
          </button>
        )}
        {!!keys.data?.length && (
          <table className="agent-table-plain" style={{ marginTop: 10 }}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Tools</th>
                <th>Permissions</th>
                <th>Last used</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {keys.data.map((k) => (
                <tr key={k.id}>
                  <td>
                    {k.name} <span className="muted small">{k.prefix}…</span>
                  </td>
                  <td>{k.tools.length}</td>
                  <td>{k.allow_sensitive ? 'also send' : k.allow_write ? 'read & change' : 'read only'}</td>
                  <td>{k.last_used_at ? ago(k.last_used_at) : '–'}</td>
                  <td>
                    <Copy text={k.openapi_url} label="Schema URL" />{' '}
                    <button className="btn small ghost" onClick={async () => confirmAsk('Delete this key? The GPT will lose access.') && (await act(() => api.del(`/api/agent/gpt-actions/keys/${k.id}`))) && keys.reload()}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {creating && (
          <Modal
            title="Key for a Custom GPT"
            onClose={() => setCreating(false)}
            wide
            footer={
              <button
                className="btn"
                onClick={async () => {
                  const r = await act(() => api.post('/api/agent/gpt-actions/keys', { name, tools: chosen, allow_write: allowWrite }));
                  if (r) {
                    setFresh(r);
                    setCreating(false);
                    void keys.reload();
                  }
                }}
              >
                Create
              </button>
            }
          >
            <Field label="Name">
              <Input value={name} onChange={setName} />
            </Field>
            <Check checked={allowWrite} onChange={setAllowWrite} label="May change (contacts, tasks, deals …) – otherwise read only" />
            <p className="muted small">At most {i.gpt_actions.max_operations} actions (ChatGPT limit). Sending/delete is only unlocked by an agency admin.</p>
            <div className="agent-tool-groups">
              {Object.entries(
                (tools.data ?? []).reduce((m: Record<string, any[]>, t) => ((m[t.group] ??= []).push(t), m), {}),
              ).map(([g, list]) => (
                <div key={g} className="agent-tool-group">
                  <div className="agent-tool-group-head">{g}</div>
                  {(list as any[]).map((t) => (
                    <Check key={t.name} checked={chosen.includes(t.name)} onChange={(v) => setSel(v ? [...chosen, t.name].slice(0, i.gpt_actions.max_operations) : chosen.filter((x) => x !== t.name))} label={<span>{t.title}{t.klass !== 'read' && <span className={`agent-klass k-${t.klass}`}>{t.klass === 'sensitive' ? 'sent' : 'changes'}</span>}</span>} />
                  ))}
                </div>
              ))}
            </div>
          </Modal>
        )}
      </div>
      <div className="card">
        <h2>3. With your subscription, directly in this chat</h2>
        <p className="small">
          Experimental: the <a href="/app/agents/bridge" onClick={(e) => (e.preventDefault(), navigate('agents/bridge'))}>local bridge</a> starts Codex CLI (ChatGPT subscription) or Claude Code (Claude subscription) on your machine and streams the reply into this chat.
        </p>
      </div>
      <p className="agent-legal">{LEGAL}</p>
      {session.user.role === 'admin' && <AgencySwitches />}
    </>
  );
}

function AgencySwitches() {
  const s = useLoad(() => api.get('/api/agent/agency-settings'), []);
  if (!s.data) return null;
  const save = async (patch: any) => {
    const r = await act(() => api.put('/api/agent/agency-settings', patch), 'Saved');
    if (r) s.setData(r);
  };
  return (
    <div className="card">
      <h3>For the whole agency (admin)</h3>
      <Check checked={!!s.data.bridge_enabled} onChange={(v) => void save({ bridge_enabled: v })} label="Allow local bridge (experimental)" tour="agent-bridge-toggle" />
      <Check checked={s.data.gpt_actions_enabled !== false} onChange={(v) => void save({ gpt_actions_enabled: v })} label="Allow Custom GPT actions" />
      <Check checked={s.data.web_fetch_allowed !== false} onChange={(v) => void save({ web_fetch_allowed: v })} label="Agents may read web pages (when enabled on the agent)" />
    </div>
  );
}

function Bridge() {
  const session = useSession();
  const st = useLoad(() => api.get('/api/agent/bridge'), []);
  const [code, setCode] = useState<any>(null);
  if (!st.data) return <Spinner />;
  return (
    <>
      <div className="card" data-tour="agent-bridge">
        <h2>
          <Laptop size={18} style={{ verticalAlign: -3 }} /> With your own subscription (local bridge)
        </h2>
        <p>
          <Badge tone="yellow">Experimental</Badge> <strong>Runs on your machine with your own subscription – for you only.</strong>
        </p>
        <p className="small">
          The bridge is a small Node script with no dependencies. It keeps an outbound connection to HyperLevel (no open ports), takes your chat requests and starts the official CLI you are already signed into: <strong>Codex CLI</strong> (“Sign in with ChatGPT”, Plus/Pro) or <strong>Claude Code</strong> (Claude Pro/Max). The CLI only uses HyperLevel tools – with your permissions and confirmations in this chat. Your subscription sign-in never leaves your machine.
        </p>
        {!st.data.enabled ? (
          <p className="muted">{session.user.role === 'admin' ? 'First enable it under “In ChatGPT & Claude” → “Allow local bridge”.' : 'The bridge is not enabled for this agency – ask your agency admin.'}</p>
        ) : (
          <>
            <ol className="agent-steps small">
              <li>
                Install Node.js 18+ and <strong>Codex CLI</strong> (<code>npm i -g @openai/codex</code>, then <code>codex login</code>) or <strong>Claude Code</strong> (<code>npm i -g @anthropic-ai/claude-code</code>, then <code>claude</code> and sign in).
              </li>
              <li>
                Download the script: <a href={st.data.script_url}>download gohigh-bridge.mjs</a>
              </li>
              <li>
                Pair:{' '}
                <button
                  className="btn small"
                  onClick={async () => {
                    const r = await act(() => api.post('/api/agent/bridge/code', {}));
                    if (r) setCode(r);
                  }}
                  data-tour="agent-bridge-code"
                >
                  Generate one-time code
                </button>
                {code && (
                  <div style={{ marginTop: 8 }}>
                    <CodeBox text={code.command} />
                    <span className="muted small">Valid until {dt(code.expires_at)}.</span>
                  </div>
                )}
              </li>
              <li>
                Start: <code>node gohigh-bridge.mjs</code> – leave it running while you want to use it. In chat, choose “My subscription via the bridge” as the model at the top.
              </li>
            </ol>
            <h3>Your devices</h3>
            {!st.data.devices.length && <p className="muted small">No device paired yet.</p>}
            {st.data.devices.map((d: any) => (
              <div key={d.id} className="row" style={{ alignItems: 'center', marginBottom: 6 }}>
                <Badge tone={d.online ? 'green' : 'gray'}>{d.online ? 'connected' : 'offline'}</Badge>
                <strong>{d.name}</strong>
                <span className="muted small">last seen {d.last_seen_at ? ago(d.last_seen_at) : '–'}</span>
                <Select value={d.cli} onChange={async (v) => (await act(() => api.patch(`/api/agent/bridge/devices/${d.id}`, { cli: v }))) && st.reload()} options={[['claude', 'Claude Code'], ['codex', 'Codex CLI']]} />
                <button className="btn small ghost" onClick={async () => confirmAsk('Remove device?') && (await act(() => api.del(`/api/agent/bridge/devices/${d.id}`))) && st.reload()}>
                  Remove
                </button>
              </div>
            ))}
          </>
        )}
      </div>
      <p className="agent-legal">{LEGAL}</p>
    </>
  );
}

function Usage() {
  const session = useSession();
  const u = useLoad(() => api.get('/api/agent/usage'), []);
  const s = useLoad(() => api.get('/api/agent/settings'), []);
  if (!u.data) return <Spinner />;
  const d = u.data;
  const usd = (v: number) => `${(v ?? 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} $`;
  const saveSettings = async (patch: any) => {
    const r = await act(() => api.put('/api/agent/settings', patch), 'Saved');
    if (r) s.setData({ ...s.data, ...r });
  };
  return (
    <>
      <SortableGrid id="agents.kpis" className="agent-kpis">
        <Stat label="AI agent this month" value={usd(d.agent.cost_usd)} sub={`${d.agent.calls} model calls · ${d.agent.tokens.toLocaleString('en-GB')} tokens`} tour="agent-usage" />
        <Stat label="All AI calls" value={usd(d.total.cost_usd)} sub={`Monthly limit ${usd(d.limit_usd)}`} />
      </SortableGrid>
      <p className="muted small">Agent calls count toward the AI assistant monthly limit (Settings → AI assistant). Costs per connection are under AI providers.</p>
      <SortableGrid id="agents.costs" className="grid2">
        <div className="card">
          <h3>By agent</h3>
          <table className="agent-table-plain">
            <tbody>
              {d.by_agent.map((a: any) => (
                <tr key={a.agent_id ?? 'default'}>
                  <td>{a.name}</td>
                  <td>{a.runs} runs</td>
                  <td>{usd(a.cost_usd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>By person</h3>
          <table className="agent-table-plain">
            <tbody>
              {d.by_user.map((a: any) => (
                <tr key={a.user_id}>
                  <td>{a.name}</td>
                  <td>{a.runs} runs</td>
                  <td>{usd(a.cost_usd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SortableGrid>
      {s.data && can(session, 'settings') && (
        <div className="card">
          <h3>Settings for this sub-account</h3>
          <Check checked={s.data.enabled !== false} onChange={(v) => void saveSettings({ enabled: v })} label="Enable AI agent in this sub-account" />
          <Field label="Mode of the built-in HyperLevel agent">
            <Select value={s.data.default_mode} onChange={(v) => void saveSettings({ default_mode: v })} options={Object.entries(MODE_LABEL)} />
          </Field>
          <Check checked={!!s.data.web_fetch} onChange={(v) => void saveSettings({ web_fetch: v })} label="HyperLevel agent may read public web pages" />
        </div>
      )}
      <div className="card">
        <h3>Recent runs</h3>
        <table className="agent-table-plain">
          <thead>
            <tr>
              <th>When</th>
              <th>Agent</th>
              <th>Channel</th>
              <th>Status</th>
              <th>Steps</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            {d.recent.map((r: any) => (
              <tr key={r.id}>
                <td>{dt(r.started_at)}</td>
                <td>{r.agent}</td>
                <td>{r.source}</td>
                <td>{r.error ? <span title={r.error}>{r.status}</span> : r.status}</td>
                <td>{r.steps}</td>
                <td>{usd(r.cost_usd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function AgentsPage({ tab = 'agents' }: { tab?: string }) {
  const session = useSession();
  const tabs: [string, string][] = [
    ['agents', 'Agents'],
    ['templates', 'Templates'],
    ['approvals', 'Approvals'],
    ['connect', 'In ChatGPT & Claude'],
    ['bridge', 'With your subscription'],
    ...(can(session, 'settings') ? ([['models', 'Models'], ['tests', 'Prompt tests']] as [string, string][]) : []),
    ['usage', 'Usage'],
  ];
  return (
    <>
      <PageHead title="AI agents" sub="Your AI team: gets CRM work done with your permissions – with confirmation before changes.">
        <button className="btn" onClick={() => openAgent(null)} data-tour="agents-chat">
          <Bot size={15} /> Open chat
        </button>
      </PageHead>
      <Tabs tabs={tabs} value={tab} onChange={(t) => navigate(t === 'agents' ? 'agents' : `agents/${t}`)} />
      {tab === 'agents' && <AgentList />}
      {tab === 'templates' && <Templates />}
      {tab === 'approvals' && <Approvals />}
      {tab === 'connect' && <ConnectInfo />}
      {tab === 'bridge' && <Bridge />}
      {tab === 'models' && <AiConnections />}
      {tab === 'tests' && <Slot name="agents.tests" />}
      {tab === 'usage' && <Usage />}
    </>
  );
}
