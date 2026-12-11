import { useState } from 'react';
import { ago, api, dt } from '../api';
import { Icon } from '../icons';
import { useSession } from '../session';
import { Badge, Copy, Empty, Field, Input, MergeHint, Modal, Select, Spinner, Tabs, Textarea, act, confirmAsk, toast, useLoad } from '../ui';
import { AgencyAiProvider } from './AiProvider';
import { SignupLink } from '../referrals';

/**
 * „KI-Werkzeuge verbinden“: Codex, Claude Code, Cursor (key + copy-paste setup), ChatGPT and Claude.ai
 * (OAuth, no key), connection test, keys with „zuletzt benutzt“, connected apps and – per sub-account –
 * GitHub for Codex. The same page exists for the agency (agency keys, admins only).
 */

const TOOLS: [string, string][] = [
  ['codex', 'Codex (CLI, IDE extension)'],
  ['claude-code', 'Claude Code'],
  ['cursor', 'Cursor'],
  ['other', 'Other AI tool'],
];
const TOOL_LABEL: Record<string, string> = { codex: 'Codex', 'claude-code': 'Claude Code', cursor: 'Cursor', other: 'Other' };
const KEY_PLACEHOLDER = '<YOUR-KEY>';

/** A copyable multi-line snippet. */
function Snippet({ text, label }: { text: string; label?: string }) {
  return (
    <div className="snippet">
      {label && <div className="snippet-label">{label}</div>}
      <pre>
        <code>{text}</code>
      </pre>
      <div className="snippet-copy">
        <Copy text={text} />
      </div>
    </div>
  );
}

export function codexToml(mcpUrl: string) {
  return `# ~/.codex/config.toml\n[mcp_servers.gohigh]\nurl = "${mcpUrl}"\nbearer_token_env_var = "GOHIGH_API_KEY"`;
}

function agentsMd(o: { brand: string; mcpUrl: string; agency: boolean; locName?: string; locId?: string }) {
  const scope = o.agency
    ? `The connection applies to the whole agency: each project is a sub-account – location_id comes from \`ghl_list_projects\`.`
    : `The connection applies only to the sub-account “${o.locName ?? ''}” (location_id \`${o.locId ?? ''}\`); other sub-accounts are not reachable.`;
  return `## ${o.brand} (CRM) via MCP

The CRM for this project runs in ${o.brand}. The MCP server \`gohigh\` (${o.mcpUrl}) is connected.
${scope}

- Read the project brief first: \`ghl_list_projects\`, \`ghl_get_project\` (goals, links, repos, metrics).
- Contacts & deals: \`ghl_search_contacts\`, \`ghl_get_contact\`, \`ghl_upsert_contact\`, \`ghl_list_opportunities\`, \`ghl_create_opportunity\`, \`ghl_update_opportunity\`.
- Tasks: \`ghl_list_tasks\`, \`ghl_create_task\`, \`ghl_complete_task\`.
- Inbox: \`ghl_list_conversations\`, \`ghl_get_conversation\`; \`ghl_send_message\` sends for real – ask first.
- Content: \`ghl_create_social_post\` and \`ghl_create_blog_post\` create drafts.
- Link work: record this Codex task or Claude session on the project with \`ghl_update_project\` (\`codex_sessions\` / \`claude_sessions\`).

Rules: write tools take effect immediately and are logged. Never commit the key – it lives in the environment variable \`GOHIGH_API_KEY\` (or the connection uses OAuth).`;
}

/** Copy-paste setup for every tool; with a fresh key it is filled in. */
function SetupGuide({ mcpUrl, apiKey, agency, tour }: { mcpUrl: string; apiKey?: string; agency: boolean; tour?: boolean }) {
  const session = useSession();
  const [tab, setTab] = useState('codex');
  const key = apiKey || KEY_PLACEHOLDER;
  const loc = session.locations.find((l) => l.id === session.locationId);
  const brand = session.branding.name || 'HyperLevel';
  return (
    <div data-tour={tour ? 'ai-tools-setup' : undefined}>
      <Tabs
        tabs={[
          ['codex', 'Codex'],
          ['claude-code', 'Claude Code'],
          ['cursor', 'Cursor'],
          ['chatgpt', 'ChatGPT'],
          ['claude-ai', 'Claude.ai'],
          ['agents-md', 'AGENTS.md'],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'codex' && (
        <>
          <p className="small">
            Applies to the <strong>Codex CLI</strong> and the <strong>Codex extension</strong> in VS Code, Cursor & Co. – both read <code>~/.codex/config.toml</code>.
          </p>
          <Snippet label="1. Add to ~/.codex/config.toml" text={codexToml(mcpUrl)} />
          <Snippet label="2. Set the key as an environment variable (e.g. in ~/.zshrc or ~/.bashrc)" text={`export GOHIGH_API_KEY="${key}"`} />
          <Snippet label="Or everything via command" text={`codex mcp add gohigh --url ${mcpUrl} --bearer-token-env-var GOHIGH_API_KEY`} />
          <Snippet label="Without key (browser sign-in via OAuth)" text={`codex mcp add gohigh --url ${mcpUrl}\ncodex mcp login gohigh`} />
          <p className="muted small">Check: <code>codex mcp list</code> – in Codex ask e.g. “Which tasks are open in {brand}?”.</p>
        </>
      )}
      {tab === 'claude-code' && (
        <>
          <Snippet label="In the terminal" text={`claude mcp add --transport http gohigh ${mcpUrl} --header "Authorization: Bearer ${key}"`} />
          <p className="muted small">
            With <code>--scope project</code>, the connection goes in the repo’s <code>.mcp.json</code> – do not commit the key. Without <code>--header</code>, Claude Code signs in via OAuth (<code>/mcp</code> → “Authenticate”).
          </p>
        </>
      )}
      {tab === 'cursor' && (
        <>
          <Snippet label="~/.cursor/mcp.json (or .cursor/mcp.json in the project)" text={JSON.stringify({ mcpServers: { gohigh: { url: mcpUrl, headers: { Authorization: `Bearer ${key}` } } } }, null, 2)} />
          <p className="muted small">Then enable the “gohigh” server in Cursor under Settings → MCP. Do not commit project files that contain the key.</p>
        </>
      )}
      {tab === 'chatgpt' && (
        <ol className="steps small">
          <li>ChatGPT → Settings → <strong>Apps & connectors</strong> → Advanced → turn on <strong>Developer mode</strong>.</li>
          <li>
            “Create” (connector/app): name <strong>{brand}</strong>, MCP server URL <code>{mcpUrl}</code>, authentication <strong>OAuth</strong>.
          </li>
          <li>ChatGPT opens the {brand} sign-in: log in, choose {agency ? 'Agency or sub-account' : 'Sub-account'}, “Allow”.</li>
          <li>In chat use “+” → developer mode to pick the connector. Disconnect under “Connected apps”.</li>
        </ol>
      )}
      {tab === 'claude-ai' && (
        <ol className="steps small">
          <li>Claude.ai (or Claude Desktop) → Settings → <strong>Connectors</strong> → “Add custom connector”.</li>
          <li>
            Name <strong>{brand}</strong>, URL <code>{mcpUrl}</code> – no client ID/secret (the app registers itself).
          </li>
          <li>“Connect” → {brand} sign-in → {agency ? 'Agency or sub-account' : 'Sub-account'} → “Allow”.</li>
          <li>In chat, under “Search and tools”, switch the connector on.</li>
        </ol>
      )}
      {tab === 'agents-md' && (
        <>
          <p className="small">Put this in your repos’ <code>AGENTS.md</code> (Codex) or <code>CLAUDE.md</code> (Claude Code) – so the agent knows what the {brand} tools can do:</p>
          <Snippet text={agentsMd({ brand, mcpUrl, agency, locName: loc?.name, locId: loc?.id })} />
        </>
      )}
    </div>
  );
}

function TestResult({ r }: { r: any }) {
  if (!r) return null;
  return r.ok ? (
    <p className="ai-test ok">
      <Icon name="ok" /> Connected to {r.server} · protocol {r.protocol} · {r.tools} tools ({r.sample.slice(0, 4).join(', ')} …) · {r.ms} ms
    </p>
  ) : (
    <p className="ai-test err">
      Error at {r.step}: {r.error}
    </p>
  );
}

function TestConnection({ agency }: { agency: boolean }) {
  const [key, setKey] = useState('');
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="card" data-tour="ai-tools-test">
      <h2>Test connection</h2>
      <p className="muted small">Sends a real MCP “initialize” and “tools/list” to this instance with the key – just like Codex or Claude Code.</p>
      <div className="row">
        <div className="grow">
          <Input type="password" autoComplete="off" value={key} onChange={setKey} placeholder={agency ? 'pghla_… or pghl_…' : 'pghl_…'} />
        </div>
        <button
          className="btn secondary"
          disabled={!key.trim() || busy}
          onClick={async () => {
            setBusy(true);
            setRes(await act(() => api.post(agency ? '/api/agency/ai-tools/test' : '/api/ai-tools/test', { key: key.trim() })));
            setBusy(false);
          }}
        >
          Test
        </button>
      </div>
      <TestResult r={res} />
    </div>
  );
}

function NewKeyModal({ created, mcpUrl, agency, onClose }: { created: any; mcpUrl: string; agency: boolean; onClose: () => void }) {
  const [res, setRes] = useState<any>(null);
  return (
    <Modal title={`${created.name} – set up now`} onClose={onClose} wide>
      <p>
        The key is shown <strong>only this once</strong> — set it up now or save it in a password manager.{' '}
        {agency ? (created.scope === 'read' ? <Badge>Agency · read only</Badge> : <Badge tone="purple">Agency · read & write</Badge>) : <Badge tone="blue">this sub-account only</Badge>}
      </p>
      <Snippet text={created.key} />
      <p>
        <button className="btn secondary" onClick={async () => setRes(await act(() => api.post(agency ? '/api/agency/ai-tools/test' : '/api/ai-tools/test', { key: created.key })))}>
          Test connection
        </button>
      </p>
      <TestResult r={res} />
      <SetupGuide mcpUrl={mcpUrl} apiKey={created.key} agency={agency} />
    </Modal>
  );
}

export function AiTools({ agency = false }: { agency?: boolean }) {
  const session = useSession();
  const base = agency ? '/api/agency/ai-tools' : '/api/ai-tools';
  const data = useLoad(() => api.get<any>(base), [session.locationId, agency]);
  const [tool, setTool] = useState('codex');
  const [label, setLabel] = useState('');
  const [scope, setScope] = useState('write');
  const [created, setCreated] = useState<any>(null);
  if (!data.data) return data.error ? <Empty>{data.error}</Empty> : <Spinner />;
  const d = data.data;
  const loc = session.locations.find((l) => l.id === session.locationId);
  const brand = session.branding.name || 'HyperLevel';
  return (
    <div className="ai-tools">
      <div className="card ai-tools-intro" data-tour="ai-tools-intro">
        <Icon name="aiTools" size={22} />
        <div className="grow">
          <h2>Connect AI tools</h2>
          <p className="muted small">
            {agency
              ? `Codex, Claude Code, Cursor, ChatGPT or Claude.ai work directly with ${brand}: all projects, contacts, deals, tasks, inbox, reports. Agency keys apply to all sub-accounts.`
              : `Codex, Claude Code, Cursor, ChatGPT or Claude.ai work directly with “${loc?.name ?? 'this sub-account'}”: contacts, deals, tasks, inbox, content — this sub-account only. Every change is logged.`}
          </p>
          <div className="ai-tools-url">
            <span className="muted small">MCP address</span>
            <code>{d.mcp_url}</code>
            <Copy text={d.mcp_url} />
          </div>
        </div>
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="card" style={{ flex: '1 1 340px' }} data-tour="ai-tools-new">
          <h2>
            <Icon name="key" size={18} /> With a key: Codex, Claude Code, Cursor
          </h2>
          <p className="muted small">One click creates a key per tool and device — so you can see what was used when, and revoke individually.</p>
          <div className="grid2">
            <Field label="Tool">
              <Select value={tool} onChange={setTool} options={TOOLS} />
            </Field>
            <Field label="Device / purpose">
              <Input value={label} onChange={setLabel} placeholder="e.g. Laptop" maxLength={60} />
            </Field>
          </div>
          {agency && (
            <Field label="Permissions" hint="Agency keys apply to all sub-accounts.">
              <Select value={scope} onChange={setScope} options={[['write', 'Read & write'], ['read', 'Read only']]} />
            </Field>
          )}
          <button
            className="btn"
            data-tour="ai-tools-create"
            onClick={async () => {
              const r = await act(() => api.post(`${base}/keys`, { tool, label: label.trim() || 'Laptop', ...(agency ? { scope } : {}) }));
              if (r) {
                setCreated(r);
                setLabel('');
                data.reload();
              }
            }}
          >
            {agency ? 'Create agency key' : 'Create key'}
          </button>
          {!agency && <p className="muted small">The key applies only to this sub-account.{session.user.role === 'admin' ? ' Agency keys for all sub-accounts are under Agency → AI tools.' : ''}</p>}
        </div>
        <div className="card" style={{ flex: '1 1 340px' }} data-tour="ai-tools-oauth">
          <h2>
            <Icon name="consent" size={18} /> Without a key: ChatGPT & Claude.ai
          </h2>
          <p className="muted small">
            ChatGPT (connectors in developer mode), Claude.ai connectors and <code>codex mcp login</code> sign in via <strong>OAuth</strong>: just enter the MCP address, then the {brand} sign-in opens. There you choose{' '}
            {agency ? 'the sub-account or the whole agency' : 'the sub-account'} and whether the app may only read.
          </p>
          <p className="muted small">Access expires after one hour and is renewed by the app; you can disconnect anytime under “Connected apps” below.</p>
        </div>
      </div>

      <div className="card">
        <h2>Setup</h2>
        <SetupGuide mcpUrl={d.mcp_url} agency={agency} tour />
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="card" style={{ flex: '1 1 380px' }} data-tour="ai-tools-keys">
          <h2>Keys</h2>
          {d.keys.length ? (
            <div className="table-wrap">
              <table className="t">
                <tbody>
                  {d.keys.map((k: any) => (
                    <tr key={k.id}>
                      <td>
                        <strong>{k.name}</strong> {k.tool && <Badge tone="blue">{TOOL_LABEL[k.tool] ?? k.tool}</Badge>} {agency && <Badge tone={k.scope === 'read' ? 'gray' : 'purple'}>{k.scope === 'read' ? 'read' : 'write'}</Badge>}
                        <div className="muted small">
                          <span className="mono">{k.prefix}…</span> · created {dt(k.created_at)} · last used {k.last_used_at ? ago(k.last_used_at) : 'never'}
                        </div>
                      </td>
                      <td className="actions">
                        <button className="btn small ghost" onClick={async () => confirmAsk(`Revoke key “${k.name}”? Tools using this key lose access immediately.`) && (await act(() => api.del(`${base}/keys/${k.id}`), 'Revoke')) && data.reload()}>
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No keys yet.</Empty>
          )}
        </div>
        <div className="card" style={{ flex: '1 1 380px' }} data-tour="ai-tools-apps">
          <h2>Connected apps (OAuth)</h2>
          {d.apps.length ? (
            <div className="table-wrap">
              <table className="t">
                <tbody>
                  {d.apps.map((a: any) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.client_name}</strong> <Badge tone={a.access === 'read' ? 'gray' : 'purple'}>{a.access === 'read' ? 'read only' : 'read & write'}</Badge>
                        <div className="muted small">
                          {a.known ?? a.redirect_host} · granted by {a.user_name} {ago(a.created_at)} · last used {a.last_used_at ? ago(a.last_used_at) : 'never'}
                        </div>
                      </td>
                      <td className="actions">
                        <button className="btn small ghost" onClick={async () => confirmAsk(`Disconnect “${a.client_name}”? The app loses access immediately.`) && (await act(() => api.del(`${base}/apps/${a.id}`), 'Disconnected')) && data.reload()}>
                          Disconnect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No app connected via OAuth yet.</Empty>
          )}
        </div>
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 380px' }}>
          <TestConnection agency={agency} />
        </div>
        <div style={{ flex: '1 1 380px' }}>{agency ? <AgencyAiProvider /> : <GithubCodex />}</div>
      </div>

      {created && <NewKeyModal created={created} mcpUrl={d.mcp_url} agency={agency} onClose={() => setCreated(null)} />}
    </div>
  );
}

/** GitHub token + default repository for the workflow action „GitHub-Issue für Codex anlegen“. */
export function GithubCodex() {
  const s = useLoad(() => api.get<any>('/api/github-codex/settings'), []);
  const [token, setToken] = useState('');
  const [repo, setRepo] = useState<string | null>(null);
  if (!s.data) return s.error ? <Empty>{s.error}</Empty> : <Spinner />;
  const save = async (patch: any) => {
    const r = await act(() => api.put('/api/github-codex/settings', patch), 'Saved');
    if (r) (s.setData(r), setToken(''), setRepo(null));
  };
  return (
    <div className="card" data-tour="ai-tools-github">
      <h2>
        <Icon name="github" size={18} /> GitHub for Codex <SignupLink id="github" />
      </h2>
      <p className="muted small">
        For the workflow action “Create GitHub issue for Codex”: It creates an issue with the contact context and a line <code>@codex …</code> — Codex takes it on as a task. The Codex GitHub integration must be enabled in the repository.
      </p>
      <Field label="GitHub token" hint="Fine-grained token with “Issues: read & write” for the desired repositories. Stored encrypted and never shown again.">
        {s.data.token_set && !token ? (
          <div className="row" style={{ alignItems: 'center' }}>
            <Badge tone="green">stored {s.data.token_hint}</Badge>
            <button className="btn small secondary" onClick={() => setToken(' ')}>
              Replace
            </button>
            <button className="btn small secondary" onClick={() => confirmAsk('Remove token?') && save({ token: null })}>
              Remove
            </button>
          </div>
        ) : (
          <Input type="password" autoComplete="off" value={token.trim()} onChange={setToken} placeholder="github_pat_…" />
        )}
      </Field>
      <Field label="Default repository">
        <Input value={repo ?? s.data.default_repo} onChange={setRepo} placeholder="owner/repository" />
      </Field>
      <div className="row">
        <button className="btn" onClick={() => save({ ...(token.trim() ? { token: token.trim() } : {}), ...(repo !== null ? { default_repo: repo } : {}) })}>
          Save
        </button>
        <button
          className="btn secondary"
          disabled={!s.data.token_set}
          onClick={async () => {
            const r = await act(() => api.post('/api/github-codex/test', {}));
            if (r) toast(`Access OK: ${r.repo}`);
          }}
        >
          Check access
        </button>
      </div>
    </div>
  );
}

/** Workflow step „GitHub-Issue für Codex anlegen“. */
export function GithubIssueStep({ step, set }: { step: any; set: (p: any) => void }) {
  const s = useLoad(() => api.get<any>('/api/github-codex/settings'), []);
  return (
    <>
      {s.data && !s.data.token_set && <p className="muted small">First store a token under Settings → AI tools → “GitHub for Codex”.</p>}
      <Field label="Repository" hint={`owner/name — empty = default${s.data?.default_repo ? ` (${s.data.default_repo})` : ''}. Codex must be active there via the GitHub integration.`}>
        <Input value={step.repo} onChange={(v) => set({ repo: v })} placeholder={s.data?.default_repo || 'acme/website'} />
      </Field>
      <Field label="Title">
        <Input value={step.title} onChange={(v) => set({ title: v })} placeholder="Bug reported by {{contact.first_name}}" />
      </Field>
      <Field label="Description (optional)" hint="Contact, email, company and a link to the contact are attached automatically.">
        <Textarea value={step.body} onChange={(v) => set({ body: v })} rows={4} />
      </Field>
      <Field label="Coding agent">
        <Select value={step.agent ?? 'codex'} onChange={(v) => set({ agent: v })} options={[['codex', '@codex'], ['claude', '@claude']]} />
      </Field>
      <Field label="Brief for the agent" hint="Appears in the issue as a “@codex …” or “@claude …” line — the agent then takes the issue as a task.">
        <Textarea value={step.prompt} onChange={(v) => set({ prompt: v })} rows={3} placeholder="Please find and fix the bug and open a pull request." />
      </Field>
      <Field label="Labels (optional, comma-separated)">
        <Input value={step.labels} onChange={(v) => set({ labels: v })} placeholder="bug, customer" />
      </Field>
      <MergeHint />
    </>
  );
}
