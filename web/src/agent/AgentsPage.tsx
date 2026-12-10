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
const VIS: Record<string, string> = { private: 'Only me', team: 'Agentur-Team', location: 'Alle im Sub-Account' };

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
          <Plus size={15} /> Neuer Agent
        </button>
        <button className="btn ai" onClick={() => setAiCreate(true)} data-tour="agents-ai">
          <Icon name="ai" size={15} /> Mit KI erstellen
        </button>
        <button className="btn secondary" onClick={() => navigate('agents/templates')}>
          Aus Vorlage
        </button>
        <button className="btn secondary" onClick={() => setImporting(true)}>
          <Upload size={15} /> Importieren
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
                <span className="muted small">Eingebaut · {MODE_LABEL[d.mode]}</span>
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
                  {a.owner_id !== undefined && !a.can_edit ? ` · von ${a.owner}` : ''}
                </span>
              </div>
            </div>
            <div className="agent-card-desc">{a.description || <span className="muted">Keine Rolle beschrieben.</span>}</div>
            <div className="row small muted">
              {a.schedules?.length ? <Badge tone="blue">{a.schedules.length} Zeitplan</Badge> : null}
              {a.responder?.enabled ? <Badge tone="purple">Auto-Antwort: {a.responder.channels.join(', ')}</Badge> : null}
              {a.tools ? <Badge>{a.tools.length} Werkzeuge</Badge> : <Badge>alle Werkzeuge</Badge>}
            </div>
            <div className="agent-card-actions">
              <button className="btn small" onClick={() => openAgent(a.id)}>
                <MessageSquare size={13} /> Chat
              </button>
              {a.can_edit && (
                <button className="btn small secondary" onClick={() => setEdit(a)}>
                  Bearbeiten
                </button>
              )}
              <button
                className="btn small secondary"
                onClick={async () => {
                  const c = await act(() => api.post(`/api/agents/${a.id}/clone`), 'Copy created');
                  if (c) void list.reload();
                }}
              >
                Klonen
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
          Importieren
        </button>
      }
    >
      <Field label="Exportierte Datei (.agent.json)">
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
      <p className="muted">Fertige KI-Mitarbeiter mit passenden Werkzeugen, Anweisungen und Startfragen. Danach kannst du alles anpassen.</p>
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
            {t.suggestion && <div className="small muted">Idee: {t.suggestion}</div>}
            <div className="agent-card-actions">
              <button
                className="btn small"
                data-tour="template-use"
                onClick={async () => {
                  const a = await act(() => api.post('/api/agents', { template: t.key }), `„${t.name}“ angelegt`);
                  if (a) setEdit(a);
                }}
              >
                Verwenden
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
            <button className="btn" onClick={async () => (await act(() => api.post(`/api/agent/approvals/${p.id}`, { approve: true }), 'app.entity.publish.publishDataTransferProperty.executedOperation')) && list.reload()}>
              Run
            </button>
            <button className="btn secondary" onClick={async () => (await act(() => api.post(`/api/agent/approvals/${p.id}`, { approve: false }), 'Rejected')) && list.reload()}>
              Ablehnen
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

const LEGAL =
  'ChatGPT- and Claude-Abos (Plus, Pro, Max) are for the persönliche Nutzung in the Apps the Anbieter gedacht. HyperLevel nutzt sie nur on the offiziellen Wegen: as Werkzeug in ChatGPT/Claude (Konnektor, Custom GPT) or over the offiziellen CLIs on your eigenen Rechner. HyperLevel speichert no Abo-Zugangsdaten. for Automationen, Teams and Kunden please API-Schlüssel (KI-Anbieter) nutzen.';

function ConnectInfo() {
  const session = useSession();
  const info = useLoad(() => api.get('/api/agent/connect'), []);
  const keys = useLoad(() => api.get<any[]>('/api/agent/gpt-actions/keys'), []);
  const tools = useLoad(() => api.get<any[]>('/api/agent/gpt-actions/tools'), []);
  const [creating, setCreating] = useState(false);
  const [sel, setSel] = useState<string[] | null>(null);
  const [allowWrite, setAllowWrite] = useState(false);
  const [name, setName] = useState('Mein HyperLevel-GPT');
  const [fresh, setFresh] = useState<any>(null);
  if (!info.data) return <Spinner />;
  const i = info.data;
  const chosen = sel ?? (tools.data ?? []).filter((t) => t.default).map((t) => t.name);
  return (
    <>
      <div className="card" data-tour="agent-connector">
        <h2>1. HyperLevel als Werkzeug in ChatGPT oder Claude (empfohlen)</h2>
        <p>
          Du chattest in <strong>ChatGPT</strong> oder <strong>Claude.ai</strong> mit deinem eigenen Abo – HyperLevel ist dort ein Konnektor (MCP, Anmeldung per OAuth). Die Einrichtung steht auf der Seite{' '}
          <a href={`/app/${i.ai_tools_page}`} onClick={(e) => (e.preventDefault(), navigate(i.ai_tools_page))}>
            KI-Werkzeuge
          </a>
          .
        </p>
        <Field label="Konnektor-Adresse (MCP-Server)">
          <CodeBox text={i.mcp_url} />
        </Field>
        <ol className="agent-steps small">
          <li>ChatGPT: Einstellungen → Apps & Konnektoren → Entwicklermodus → „Erstellen“ → URL einfügen, Authentifizierung OAuth.</li>
          <li>Claude.ai: Einstellungen → Konnektoren → „Benutzerdefinierten Konnektor hinzufügen“ → URL einfügen.</li>
          <li>Bei HyperLevel anmelden, Sub-Account wählen, „Zulassen“ – fertig. Die KI kann dann Kontakte suchen, Deals pflegen, Aufgaben anlegen … mit deinen Rechten.</li>
        </ol>
        {!i.oauth && <p className="muted small">Hinweis: Auf diesem Server ist OAuth für MCP nicht aktiv – dann mit einem Schlüssel (KI-Werkzeuge) verbinden.</p>}
      </div>
      <div className="card" data-tour="agent-gpt-actions">
        <h2>2. Eigener Custom GPT mit HyperLevel-Aktionen</h2>
        <p className="small">In ChatGPT unter „GPTs erstellen“ → Konfigurieren → „Aktion erstellen“: das Schema per URL importieren, Authentifizierung „API-Schlüssel“ → Typ „Bearer“ und den Schlüssel von hier eintragen. ChatGPT fragt vor jeder Aktion, die etwas ändert.</p>
        {!i.gpt_actions.enabled && <p className="muted">Custom-GPT-Aktionen sind für diese Agentur ausgeschaltet.</p>}
        {fresh && (
          <div className="card" style={{ background: 'var(--brand-soft)' }}>
            <strong>Key – shown only now:</strong>
            <CodeBox text={fresh.key} />
            <Field label="Schema-URL for „from URL import“">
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
                <th>Werkzeuge</th>
                <th>Rechte</th>
                <th>Zuletzt</th>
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
                    <Copy text={k.openapi_url} label="Schema-URL" />{' '}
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
                Anlegen
              </button>
            }
          >
            <Field label="Name">
              <Input value={name} onChange={setName} />
            </Field>
            <Check checked={allowWrite} onChange={setAllowWrite} label="May change (contacts, tasks, deals …) – otherwise read only" />
            <p className="muted small">Höchstens {i.gpt_actions.max_operations} Aktionen (Grenze von ChatGPT). Versenden/Delete gibt nur ein Agentur-Admin frei.</p>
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
        <h2>3. Mit deinem Abo direkt hier im Chat</h2>
        <p className="small">
          Experimentell: Die <a href="/app/agents/bridge" onClick={(e) => (e.preventDefault(), navigate('agents/bridge'))}>lokale Bridge</a> startet Codex CLI (ChatGPT-Abo) oder Claude Code (Claude-Abo) auf deinem Rechner und streamt die Antwort in diesen Chat.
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
      <Check checked={!!s.data.bridge_enabled} onChange={(v) => void save({ bridge_enabled: v })} label="Lokale Bridge erlauben (experimentell)" tour="agent-bridge-toggle" />
      <Check checked={s.data.gpt_actions_enabled !== false} onChange={(v) => void save({ gpt_actions_enabled: v })} label="Custom-GPT-Aktionen erlauben" />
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
          <Laptop size={18} style={{ verticalAlign: -3 }} /> Mit deinem eigenen Abo (lokale Bridge)
        </h2>
        <p>
          <Badge tone="yellow">Experimentell</Badge> <strong>Läuft auf deinem Rechner mit deinem eigenen Abo – nur für dich selbst.</strong>
        </p>
        <p className="small">
          Die Bridge ist ein kleines Node-Skript ohne Abhängigkeiten. Sie hält eine ausgehende Verbindung zu HyperLevel (keine offenen Ports), nimmt deine Chat-Aufträge an und startet die offizielle CLI, bei der du schon angemeldet bist: <strong>Codex CLI</strong> („Sign in with ChatGPT“, Plus/Pro) oder <strong>Claude Code</strong> (Claude Pro/Max). Die CLI arbeitet nur mit den HyperLevel-Werkzeugen – mit deinen Rechten und Bestätigungen hier im Chat. Deine Abo-Anmeldung verlässt deinen Rechner nie.
        </p>
        {!st.data.enabled ? (
          <p className="muted">{session.user.role === 'admin' ? 'Erst unter „In ChatGPT & Claude“ → „Lokale Bridge erlauben“ einschalten.' : 'the Bridge is for diese Agentur not freigeschaltet – frag deinen Agentur-Admin.'}</p>
        ) : (
          <>
            <ol className="agent-steps small">
              <li>
                Node.js 18+ und <strong>Codex CLI</strong> (<code>npm i -g @openai/codex</code>, dann <code>codex login</code>) oder <strong>Claude Code</strong> (<code>npm i -g @anthropic-ai/claude-code</code>, dann <code>claude</code> und anmelden) installieren.
              </li>
              <li>
                Skript laden: <a href={st.data.script_url}>gohigh-bridge.mjs herunterladen</a>
              </li>
              <li>
                Koppeln:{' '}
                <button
                  className="btn small"
                  onClick={async () => {
                    const r = await act(() => api.post('/api/agent/bridge/code', {}));
                    if (r) setCode(r);
                  }}
                  data-tour="agent-bridge-code"
                >
                  Einmal-Code erzeugen
                </button>
                {code && (
                  <div style={{ marginTop: 8 }}>
                    <CodeBox text={code.command} />
                    <span className="muted small">Valid until {dt(code.expires_at)}.</span>
                  </div>
                )}
              </li>
              <li>
                Starten: <code>node gohigh-bridge.mjs</code> – laufen lassen, solange du sie nutzen willst. Im Chat dann oben als Modell „Mein Abo über die Bridge“ wählen.
              </li>
            </ol>
            <h3>Your devices</h3>
            {!st.data.devices.length && <p className="muted small">No device paired yet.</p>}
            {st.data.devices.map((d: any) => (
              <div key={d.id} className="row" style={{ alignItems: 'center', marginBottom: 6 }}>
                <Badge tone={d.online ? 'green' : 'gray'}>{d.online ? 'connected' : 'offline'}</Badge>
                <strong>{d.name}</strong>
                <span className="muted small">zuletzt {d.last_seen_at ? ago(d.last_seen_at) : '–'}</span>
                <Select value={d.cli} onChange={async (v) => (await act(() => api.patch(`/api/agent/bridge/devices/${d.id}`, { cli: v }))) && st.reload()} options={[['claude', 'Claude Code'], ['codex', 'Codex CLI']]} />
                <button className="btn small ghost" onClick={async () => confirmAsk('Remove device?') && (await act(() => api.del(`/api/agent/bridge/devices/${d.id}`))) && st.reload()}>
                  Entfernen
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
  const usd = (v: number) => `${(v ?? 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} $`;
  const saveSettings = async (patch: any) => {
    const r = await act(() => api.put('/api/agent/settings', patch), 'Saved');
    if (r) s.setData({ ...s.data, ...r });
  };
  return (
    <>
      <SortableGrid id="agents.kpis" className="agent-kpis">
        <Stat label="KI-Agent diesen Monat" value={usd(d.agent.cost_usd)} sub={`${d.agent.calls} Modell-Aufrufe · ${d.agent.tokens.toLocaleString('de-DE')} Tokens`} tour="agent-usage" />
        <Stat label="Alle KI-Aufrufe" value={usd(d.total.cost_usd)} sub={`Monatslimit ${usd(d.limit_usd)}`} />
      </SortableGrid>
      <p className="muted small">Agent-Aufrufe zählen auf das Monatslimit des KI-Assistenten (Einstellungen → KI-Assistent). Kosten je Verbindung siehst du unter KI-Anbieter.</p>
      <SortableGrid id="agents.costs" className="grid2">
        <div className="card">
          <h3>Je Agent</h3>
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
          <h3>Je Person</h3>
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
          <Check checked={s.data.enabled !== false} onChange={(v) => void saveSettings({ enabled: v })} label="KI-Agent im Sub-Account einschalten" />
          <Field label="Modus des eingebauten HyperLevel Agent">
            <Select value={s.data.default_mode} onChange={(v) => void saveSettings({ default_mode: v })} options={Object.entries(MODE_LABEL)} />
          </Field>
          <Check checked={!!s.data.web_fetch} onChange={(v) => void saveSettings({ web_fetch: v })} label="HyperLevel agent may read public web pages" />
        </div>
      )}
      <div className="card">
        <h3>Letzte runs</h3>
        <table className="agent-table-plain">
          <thead>
            <tr>
              <th>Wann</th>
              <th>Agent</th>
              <th>Weg</th>
              <th>Status</th>
              <th>Schritte</th>
              <th>Kosten</th>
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
    ['agents', 'Agenten'],
    ['templates', 'Templates'],
    ['approvals', 'Approvals'],
    ['connect', 'In ChatGPT & Claude'],
    ['bridge', 'With your subscription'],
    ...(can(session, 'settings') ? ([['models', 'Modelle'], ['tests', 'Prompt tests']] as [string, string][]) : []),
    ['usage', 'Nutzung'],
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
