import { useEffect, useState } from 'react';
import { api, ago } from '../api';
import { Icon } from '../icons';
import { Badge, Check, Empty, Field, Input, Link, Modal, Select, Spinner, TagInput, act, confirmAsk, toast, useLoad } from '../ui';
import { ScopeBadge, NAMES, usd } from './shared';
import { ProMark } from './badges';
import { STATUS_LABEL, type Health, type PluginBrief } from './Plugins';

/** Admin tabs of the Werkstatt: all plugins with health, policy, feature flags, core proposals. */

// --- all plugins ----------------------------------------------------------------------------------------------------------

interface AdminPlugin extends PluginBrief {
  health: Health;
  review: { verdict: string; version: string; created_at: string } | null;
  market_version: string;
}
const VERDICT: Record<string, { label: string; tone: 'green' | 'yellow' | 'red' }> = { pass: { label: 'passed', tone: 'green' }, warn: { label: 'with notes', tone: 'yellow' }, fail: { label: 'failed', tone: 'red' } };

export function AgencyTab() {
  const l = useLoad(() => api.get<{ plugins: AdminPlugin[] }>('/api/marktplatz/admin/plugins'), []);
  if (l.loading && !l.data) return <Spinner />;
  const list = l.data?.plugins ?? [];
  if (!list.length) return <Empty>No plugins have been installed at the agency yet.</Empty>;
  return (
    <div className="table-wrap" data-tour="wk-agency">
      <table>
        <thead>
          <tr>
            <th>Plugin</th>
            <th>Available for</th>
            <th>Installations</th>
            <th>Uses (30d)</th>
            <th>Errors (7d)</th>
            <th>Votes</th>
            <th>Check</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id}>
              <td>
                <Link to={`workshop/plugins/${p.id}`}>
                  <strong>{p.name}</strong>
                </Link>{' '}
                <span className="muted small">v{p.version}</span>
                {p.status !== 'active' && (
                  <>
                    {' '}
                    <Badge tone={p.status === 'killed' ? 'red' : 'purple'}>{STATUS_LABEL[p.status] ?? p.status}</Badge>
                  </>
                )}
                <div className="muted small">{p.owner?.user} {p.owner?.location ? `(${p.owner.location})` : ''}</div>
              </td>
              <td>
                <ScopeBadge scope={p.scope} />
              </td>
              <td>{p.health.installs}</td>
              <td>{p.health.usage_30d}</td>
              <td>{p.health.errors_7d > 0 ? <Badge tone="yellow">{p.health.errors_7d}</Badge> : 0}</td>
              <td>{p.health.votes}</td>
              <td>{p.review ? <Badge tone={VERDICT[p.review.verdict]?.tone ?? 'gray'}>{VERDICT[p.review.verdict]?.label ?? p.review.verdict}</Badge> : <span className="muted small">–</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- policy -------------------------------------------------------------------------------------------------------------------

interface Policy {
  who: 'admins' | 'team' | 'everyone';
  allow_users: string[];
  allow_locations: string[];
  repair_rounds: number;
  approval: boolean;
  budget_usd: number;
  budgets: Record<string, number>;
  allowed_hosts: string[];
  server_logic: 'script' | 'declarative' | 'off';
  kill: { errors: number; window_min: number; ratio: number; latency_ms: number; min_calls: number };
  core: { repo: string; agent: 'codex' | 'claude'; location_id: string };
  model_gate: { enabled: boolean; families: string[]; newer: boolean; extra: string[]; stage1_normal: boolean };
  second_opinion: boolean;
  trusted_keys: { id: string; label: string; public_key: string }[];
}
interface Sandbox {
  ok: boolean;
  reason?: string;
  node: string;
  netns: boolean;
  network?: 'namespace' | 'in-process';
  probe?: Record<string, unknown>;
}

function SandboxCard({ s }: { s: Sandbox }) {
  return (
    <div className="card" data-tour="wk-sandbox">
      <h3>Script sandbox</h3>
      {s.ok ? (
        <p>
          <Badge tone="green">bereit</Badge> Node {s.node} · Netzwerk:{' '}
          {s.network === 'namespace' ? 'own network namespace (highest level of isolation)' : 'solely due to the block in the process (in the rights model, the node does not block the network itself)'}
        </p>
      ) : (
        <p>
          <Badge tone="red">not available</Badge> {s.reason}
        </p>
      )}
      <p className="muted small">
        {s.ok ? 'Scripts run in their own process without file access, without sub-processes, and with memory and time limits; all data passes through the bridge, which checks the permissions.' : 'Without the sandbox, only declarative plugins (steps without code) will run. Plugins that use scripts cannot then be activated.'}
      </p>
      {s.probe && (
        <details>
          <summary>Check log</summary>
          <ul className="wk-entries">
            {Object.entries(s.probe).map(([k, v]) => (
              <li key={k}>
                <code>{k}</code>: {String(v)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function PolicyTab() {
  const l = useLoad(() => api.get<{ policy: Policy; defaults: Policy; gate_families: { id: string; label: string; patterns: string[] }[]; license: { pro: boolean; stub: boolean }; locations: { id: string; name: string; spent_usd: number }[]; users: { id: string; name: string; email: string; role: string; locations: string[] }[]; sandbox: Sandbox }>('/api/werkstatt/policy'), []);
  const [p, setP] = useState<Policy>();
  const [busy, setBusy] = useState(false);
  useEffect(() => void (l.data && setP(l.data.policy)), [l.data]);
  if (!p || !l.data) return <Spinner />;
  const set = (patch: Partial<Policy>) => setP({ ...p, ...patch });
  const save = async () => {
    setBusy(true);
    const r = await act(() => api.put<{ policy: Policy }>('/api/werkstatt/policy', p), 'Policy saved');
    setBusy(false);
    if (r) setP(r.policy);
  };
  return (
    <>
      <div className="card" data-tour="wk-policy">
        <h3>Who is allowed to commission building work?</h3>
        <Field label="Berechtigt">
          <Select
            value={p.who}
            onChange={(v) => set({ who: v as Policy['who'] })}
            options={[
              ['admins', 'Admins only (default)'],
              ['team', 'the Team (Personen with Zugriff on the Settings)'],
              ['everyone', 'All users of a sub-account'],
            ]}
          />
        </Field>
        <PickList
          title="Additional authorised persons"
          items={l.data.users.filter((u) => u.role !== 'admin').map((u) => ({ id: u.id, label: `${u.name} (${u.email}${u.locations.length ? ` · ${u.locations.join(', ')}` : ''})` }))}
          value={p.allow_users}
          onChange={(v) => set({ allow_users: v })}
          tour="wk-policy-users"
        />
        <PickList title="Additional authorised sub-accounts (all listed there)" items={l.data.locations.map((x) => ({ id: x.id, label: x.name }))} value={p.allow_locations} onChange={(v) => set({ allow_locations: v })} tour="wk-policy-locations" />
        <p className="muted small">
          
          Anyone with this box ticked is allowed to build – even if it says ‘Admins only’ at the top. Nothing changes for anyone else. Admins are always allowed to.
        </p>
        <Check checked={p.approval} onChange={(v) => set({ approval: v })} label="Requests from non-admins require approval from an admin (with notifications via the app, push notifications and email)" tour="wk-policy-approval" />
        <Field label="AI budget per sub-account and month (USD)" hint="All AI costs at the workshop (design, construction, modifications, testing) are included. Once it’s used up, nothing new can start.">
          <Input type="number" min={0} step={0.5} value={p.budget_usd} onChange={(v) => set({ budget_usd: Number(v) })} />
        </Field>
        <details>
          <summary>Custom budget per sub-account</summary>
          <div className="table-wrap">
            <table>
              <tbody>
                {l.data.locations.map((loc) => (
                  <tr key={loc.id}>
                    <td>{loc.name}</td>
                    <td className="muted small">this month {usd(loc.spent_usd)}</td>
                    <td style={{ width: 130 }}>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        placeholder={String(p.budget_usd)}
                        value={p.budgets[loc.id] ?? ''}
                        onChange={(e) => {
                          const next = { ...p.budgets };
                          if (e.target.value === '') delete next[loc.id];
                          else next[loc.id] = Number(e.target.value);
                          set({ budgets: next });
                        }}
                        aria-label={`Budget ${loc.name}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      <div className="card" data-tour="wk-model-policy">
        <h3>Minimum model for the {NAMES.werkstatt}</h3>
        <p className="muted small">
          
          Only top-of-the-range models can write and check code reliably. The {NAMES.werkstatt}  therefore only works with one of the following (including those following OpenRouter prefixes such as <code>anthropic/</code>). You can set which model to use under Settings → AI Provider → ‘Workshop’.
        </p>
        <Check checked={p.model_gate.enabled} onChange={(v) => set({ model_gate: { ...p.model_gate, enabled: v } })} label="Allow only top-of-the-range models (recommended)" tour="wk-gate-on" />
        {p.model_gate.enabled && (
          <>
            <div className="wk-pick" role="group" aria-label="Erlaubte Modell-Familien">
              {l.data.gate_families.map((f) => (
                <Check
                  key={f.id}
                  checked={p.model_gate.families.includes(f.id)}
                  onChange={(v) => set({ model_gate: { ...p.model_gate, families: v ? [...p.model_gate.families, f.id] : p.model_gate.families.filter((x) => x !== f.id) } })}
                  label={
                    <>
                      {f.label} <span className="muted small wk-pat">{f.patterns.join(' · ')}</span>
                    </>
                  }
                />
              ))}
            </div>
            <Check checked={p.model_gate.newer} onChange={(v) => set({ model_gate: { ...p.model_gate, newer: v } })} label="This also includes more recent versions of these families (e.g. GPT-7 Sol, Claude Opus 5.6, Fable 6)" />
            <Check checked={p.model_gate.stage1_normal} onChange={(v) => set({ model_gate: { ...p.model_gate, stage1_normal: v } })} label="Facilities (Level 1, without a code) may be planned and built using the standard model" />
            <Field label="Custom patterns" hint="Model IDs with * as a wildcard, case-insensitive, e.g. *my-model*. At least three fixed characters.">
              <TagInput value={p.model_gate.extra} onChange={(v) => set({ model_gate: { ...p.model_gate, extra: v } })} placeholder="Muster + Enter" />
            </Field>
          </>
        )}
        <p className="muted small">
          
          More computing time, better results: The {NAMES.werkstatt}  Never send a request below the ‘high’ reasoning level (Settings → AI provider → Reasoning level). If a model does not understand the level, the log will show what was sent instead.
        </p>
      </div>
      <div className="card">
        <h3>Plugins and security</h3>
        <Field label="Server logic (jobs and automation steps)" hint="Scripts run in the sandbox. ‘Declarative only’ allows only steps without code.">
          <Select
            value={p.server_logic}
            onChange={(v) => set({ server_logic: v as Policy['server_logic'] })}
            options={[
              ['script', 'Scripts and declarative steps'],
              ['declarative', 'Declarative steps only'],
              ['off', 'Off'],
            ]}
          />
        </Field>
        <Field label="External hosts that are permitted to use plugins" hint="Only names such as cdn.example.com. A plugin may only use hosts that it specifies in the manifest and that are listed here.">
          <TagInput value={p.allowed_hosts} onChange={(v) => set({ allowed_hosts: v })} placeholder="Host + Enter" />
        </Field>
        <Field label="AI correction rounds" hint="If the model returns an invalid response or fails a check, it receives an error and is allowed to try again a certain number of times (0–4). After that, the build is aborted with a readable message; the log is retained.">
          <Input type="number" min={0} max={4} value={p.repair_rounds} onChange={(v) => set({ repair_rounds: Number(v) })} />
        </Field>
        <h4>Kill switch</h4>
        <div className="row">
          <Field label="Error">
            <Input type="number" min={3} value={p.kill.errors} onChange={(v) => set({ kill: { ...p.kill, errors: Number(v) } })} />
          </Field>
          <Field label="in minutes">
            <Input type="number" min={1} value={p.kill.window_min} onChange={(v) => set({ kill: { ...p.kill, window_min: Number(v) } })} />
          </Field>
          <Field label="Anteil aller Aufrufe (0,1–1)">
            <Input type="number" min={0.1} max={1} step={0.1} value={p.kill.ratio} onChange={(v) => set({ kill: { ...p.kill, ratio: Number(v) } })} />
          </Field>
        </div>
        <div className="row">
          <Field label="Average response time (ms, 0 = off)">
            <Input type="number" min={0} step={500} value={p.kill.latency_ms} onChange={(v) => set({ kill: { ...p.kill, latency_ms: Number(v) } })} />
          </Field>
          <Field label="at the earliest after … views">
            <Input type="number" min={3} value={p.kill.min_calls} onChange={(v) => set({ kill: { ...p.kill, min_calls: Number(v) } })} />
          </Field>
        </div>
        <p className="muted small">
          Ab {p.kill.errors} Fehlern in {p.kill.window_min}  minutes (and at least {Math.round(p.kill.ratio * 100)} % aller Aufrufe){p.kill.latency_ms ? `, or if the responses take longer than ${p.kill.latency_ms} ms on average (from the ${p.kill.min_calls}th call onwards)` : ''}  the plugin will be automatically deactivated. Admins and the author will be notified (via the app, push notification or email) and can revert to the previous version with a single click.
        </p>
        <Check checked={p.second_opinion} onChange={(v) => set({ second_opinion: v })} label={<>Before publishing, seek a second opinion from another leading expert <ProMark />  (only if a second model has been set up for this: AI provider → ‘Workshop: Second opinion’)</>} />
      </div>
      <div className="card" data-tour="wk-trusted-keys">
        <h3>Signierte Plugins</h3>
        <p className="muted small">
          
          Plugin packages may be signed using Ed25519. HyperLevel’s keys are pre-installed; here you can enter the public keys of other publishers whose packages are considered ‘signed’. Anything without a valid signature is ‘unverified’ and will only be installed upon explicit confirmation. Installing signed plugins is a Pro feature <ProMark />.
        </p>
        {p.trusted_keys.map((k, i) => (
          <div className="row" key={k.id} style={{ alignItems: 'center' }}>
            <span className="grow">
              <strong>{k.label}</strong> <code className="small">{k.id}</code>
            </span>
            <button className="btn ghost small" onClick={() => set({ trusted_keys: p.trusted_keys.filter((_, j) => j !== i) })}>
              Remove
            </button>
          </div>
        ))}
        <NewKey onAdd={(k) => set({ trusted_keys: [...p.trusted_keys, k] })} />
      </div>
      <div className="card">
        <h3>Core features (Stage 3)</h3>
        <div className="row">
          <Field label="GitHub repository" hint="owner/name">
            <Input value={p.core.repo} onChange={(v) => set({ core: { ...p.core, repo: v } })} placeholder="acme/gohigh" />
          </Field>
          <Field label="Coding agent">
            <Select value={p.core.agent} onChange={(v) => set({ core: { ...p.core, agent: v as 'codex' | 'claude' } })} options={[['codex', '@codex'], ['claude', '@claude']]} />
          </Field>
          <Field label="Sub-account with GitHub access" hint="Settings → KI-Werkzeuge → GitHub">
            <Select value={p.core.location_id} onChange={(v) => set({ core: { ...p.core, location_id: v } })} options={l.data.locations.map((x) => [x.id, x.name] as [string, string])} placeholder="automatic" />
          </Field>
        </div>
      </div>
      <div className="actions" style={{ margin: '14px 0' }}>
        <button className="btn" disabled={busy} onClick={save}>
          
          Save
        </button>
      </div>
      <SandboxCard s={l.data.sandbox} />
    </>
  );
}

// --- feature flags -------------------------------------------------------------------------------------------------------------

interface Flag {
  name: string;
  description: string;
  stage: 'off' | 'private' | 'location' | 'percent' | 'all';
  percent: number;
  users: string[];
  locations: string[];
  on_for_me: boolean;
  updated_at: string;
}
interface FlagData {
  stages: [string, string][];
  pro_stages?: string[];
  license?: { pro: boolean };
  flags: Flag[];
  users: { id: string; name: string; email: string }[];
  sub_accounts: { id: string; name: string }[];
}

function NewKey({ onAdd }: { onAdd: (k: { id: string; label: string; public_key: string }) => void }) {
  const [id, setId] = useState('');
  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  return (
    <details>
      <summary>Add key</summary>
      <div className="row">
        <Field label="ID" hint="a-z, 0-9, . _ -">
          <Input value={id} onChange={setId} placeholder="acme-2026" />
        </Field>
        <Field label="Name">
          <Input value={label} onChange={setLabel} placeholder="Acme GmbH" />
        </Field>
      </div>
      <Field label="Public key" hint="base64 (SPKI) or PEM – from “node scripts/werkstatt-sign.mjs keygen”">
        <Input value={key} onChange={setKey} />
      </Field>
      <button className="btn secondary small" disabled={!id.trim() || key.trim().length < 20} onClick={() => (onAdd({ id: id.trim(), label: label.trim(), public_key: key.trim() }), setId(''), setLabel(''), setKey(''))}>
        
        Add (then save)
      </button>
    </details>
  );
}

export function FlagsTab() {
  const l = useLoad(() => api.get<FlagData>('/api/flags'), []);
  const [edit, setEdit] = useState<Flag | 'new'>();
  if (l.loading && !l.data) return <Spinner />;
  const d = l.data;
  if (!d) return null;
  return (
    <>
      <p className="muted">
        
        Core features are being rolled out in stages: first for selected users (private), then for selected sub-accounts, then for a percentage of all sub-accounts, and finally for everyone. New features are launched with the setting turned off.
      </p>
      <div className="actions" style={{ justifyContent: 'flex-end', marginBottom: 10 }}>
        <button className="btn secondary" onClick={() => setEdit('new')}>
          Neues Flag
        </button>
      </div>
      {!d.flags.length ? (
        <Empty>No functions with flags yet. Core functions create their own flags (<code>app.services.flags.define</code>).</Empty>
      ) : (
        <div className="table-wrap" data-tour="wk-flags">
          <table>
            <thead>
              <tr>
                <th>Feature</th>
                <th>Stage</th>
                <th>For me</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {d.flags.map((f) => (
                <tr key={f.name}>
                  <td>
                    <code>{f.name}</code>
                    <div className="muted small">{f.description}</div>
                  </td>
                  <td>
                    {d.stages.find(([k]) => k === f.stage)?.[1] ?? f.stage}
                    {f.stage === 'percent' && ` · ${f.percent} %`}
                    {d.pro_stages?.includes(f.stage) && <ProMark />}
                    <div className="muted small">
                      {f.users.length} Personen · {f.locations.length} Sub-Accounts
                    </div>
                  </td>
                  <td>{f.on_for_me ? <Badge tone="green">an</Badge> : <Badge tone="gray">off</Badge>}</td>
                  <td>
                    <button className="btn secondary small" onClick={() => setEdit(f)}>
                      
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <FlagModal flag={edit === 'new' ? undefined : edit} data={d} onClose={() => setEdit(undefined)} onDone={() => (setEdit(undefined), void l.reload())} />}
    </>
  );
}

function PickList({ title, items, value, onChange, tour }: { title: string; items: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; tour?: string }) {
  const [q, setQ] = useState('');
  const shown = items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <Field label={`${title} (${value.length})`} tour={tour}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtern …" />
      <div className="wk-pick">
        {shown.map((i) => (
          <Check key={i.id} checked={value.includes(i.id)} onChange={(on) => onChange(on ? [...value, i.id] : value.filter((x) => x !== i.id))} label={i.label} />
        ))}
      </div>
    </Field>
  );
}

function FlagModal({ flag, data, onClose, onDone }: { flag?: Flag; data: FlagData; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(flag?.name ?? '');
  const [desc, setDesc] = useState(flag?.description ?? '');
  const [stage, setStage] = useState<string>(flag?.stage ?? 'off');
  const [percent, setPercent] = useState(flag?.percent ?? 10);
  const [users, setUsers] = useState<string[]>(flag?.users ?? []);
  const [locs, setLocs] = useState<string[]>(flag?.locations ?? []);
  const save = async () => {
    const body = { description: desc, stage, percent, users, locations: locs };
    const r = await act(() => (flag ? api.put(`/api/flags/${flag.name}`, body) : api.post('/api/flags', { name, ...body })), 'Saved');
    if (r) onDone();
  };
  return (
    <Modal
      title={flag ? `Flag ${flag.name}` : 'Neues Flag'}
      onClose={onClose}
      footer={
        <>
          {flag && (
            <button className="btn danger" style={{ marginRight: 'auto' }} onClick={() => confirmAsk('Delete flag? The feature will count as switched off afterwards.') && act(() => api.del(`/api/flags/${flag.name}`), 'Deleted').then((x) => x && onDone())}>
              
              Delete
            </button>
          )}
          <button className="btn secondary" onClick={onClose}>
            
            Cancel
          </button>
          <button className="btn" onClick={save}>
            
            Save
          </button>
        </>
      }
    >
      {!flag && (
        <Field label="Name" hint="a–z, 0–9, Punkt, Unterstrich, Bindestrich">
          <Input value={name} onChange={setName} placeholder="core.mein-feature" />
        </Field>
      )}
      <Field label="Description">
        <Input value={desc} onChange={setDesc} />
      </Field>
      <Field label="Stage" hint="Each level builds on the one before it.">
        <Select value={stage} onChange={setStage} options={data.stages.map(([k, l]) => [k, data.pro_stages?.includes(k) ? `${l} (Pro)` : l] as [string, string])} />
        {data.pro_stages?.includes(stage) && data.license && !data.license.pro && <p className="muted small">The rollout by percentage is a Pro feature – we don’t have the licence for that here.</p>}
      </Field>
      {stage === 'percent' && (
        <Field label={`Share of sub-accounts: ${percent}%`} hint="Stable: whoever is in stays in, even if the share increases.">
          <input type="range" min={0} max={100} value={percent} onChange={(e) => setPercent(Number(e.target.value))} />
        </Field>
      )}
      {stage !== 'off' && stage !== 'all' && <PickList title="Selected individuals" items={data.users.map((u) => ({ id: u.id, label: `${u.name} (${u.email})` }))} value={users} onChange={setUsers} />}
      {(stage === 'location' || stage === 'percent') && <PickList title="Selected sub-accounts" items={data.sub_accounts.map((s) => ({ id: s.id, label: s.name }))} value={locs} onChange={setLocs} />}
    </Modal>
  );
}

// --- core proposals ------------------------------------------------------------------------------------------------------------

interface CoreRow {
  id: string;
  plugin_id: string;
  plugin: string;
  status: string;
  repo: string;
  agent: string;
  title: string;
  spec: string;
  issue_number: number | null;
  issue_url: string;
  flag: string;
  prs: { number: number; url: string; state: string; merged: boolean; title?: string }[];
  target_version: string;
  shipped_version: string;
  core_action: 'migrate' | 'retire';
  error: string;
  last_checked_at: string | null;
  created_at: string;
  health: Health | null;
}
const CORE_STATUS: Record<string, { label: string; tone: 'gray' | 'blue' | 'yellow' | 'green' | 'purple' | 'red' }> = {
  spec: { label: 'Specification complete', tone: 'gray' },
  issue_open: { label: 'Issue offen', tone: 'blue' },
  in_progress: { label: 'Pull Request in Arbeit', tone: 'yellow' },
  merged: { label: 'merged – awaiting dispatch', tone: 'purple' },
  shipped: { label: NAMES.inCore, tone: 'green' },
  closed: { label: 'closed', tone: 'red' },
};

export function CoreTab() {
  const l = useLoad(() => api.get<{ proposals: CoreRow[]; core: { repo: string; agent: string }; github: boolean }>('/api/werkstatt/core'), []);
  if (l.loading && !l.data) return <Spinner />;
  const d = l.data;
  if (!d) return null;
  return (
    <>
      <p className="muted">
        
        Popular plugins can be used as {NAMES.stage3}  are proposed: The AI generates a specification based on the request, plugin code and usage data; this is then used to create a GitHub issue for {d.core.agent === 'claude' ? '@claude' : '@codex'}. If the function appears in the core, the plugin is considered to be “{NAMES.inCore}“.
      </p>
      {!d.github && <div className="card notice-card">GitHub hasn’t been set up yet (Settings → AI Tools → GitHub for Codex). Suggestions will still appear; you can create the issue later.</div>}
      {!d.proposals.length ? (
        <Empty tour="wk-core-empty">No suggestions yet. Open a plugin and select ‘Suggest as a core feature’.</Empty>
      ) : (
        <div className="wk-list" data-tour="wk-core-list">
          {d.proposals.map((r) => (
            <CoreCard key={r.id} r={r} onChange={() => void l.reload()} />
          ))}
        </div>
      )}
    </>
  );
}

function CoreCard({ r, onChange }: { r: CoreRow; onChange: () => void }) {
  const [target, setTarget] = useState(r.target_version);
  const [action, setAction] = useState<string>(r.core_action);
  const [ship, setShip] = useState(false);
  const st = CORE_STATUS[r.status] ?? { label: r.status, tone: 'gray' as const };
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    if (await act(fn, ok)) onChange();
  };
  return (
    <div className="card wk-core">
      <div className="row" style={{ alignItems: 'baseline' }}>
        <div className="grow">
          <strong>{r.title}</strong>
          <div className="muted small">
            Plugin <Link to={`workshop/plugins/${r.plugin_id}`}>{r.plugin}</Link> · {ago(r.created_at)} · Flag <code>{r.flag}</code>
          </div>
        </div>
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>
      {r.issue_url && (
        <p className="small">
          <a href={r.issue_url} target="_blank" rel="noreferrer noopener">
            {r.repo}#{r.issue_number}
          </a>{' '}
          {r.prs.map((x) => (
            <span key={x.number}>
              {' · '}
              <a href={x.url} target="_blank" rel="noreferrer noopener">
                PR #{x.number}
              </a>{' '}
              ({x.merged ? 'gemerged' : x.state === 'open' ? 'open' : 'closed'})
            </span>
          ))}
          {r.last_checked_at && <span className="muted">  · checked {ago(r.last_checked_at)}</span>}
        </p>
      )}
      {r.error && <p className="small" style={{ color: 'var(--red)' }}>{r.error}</p>}
      <details>
        <summary>Specification</summary>
        <pre className="wk-spec">{r.spec}</pre>
      </details>
      {r.status !== 'shipped' && (
        <div className="row" style={{ alignItems: 'flex-end', marginTop: 8 }}>
          <Field label="Coming in version" hint="e.g. 0.0.30">
            <Input value={target} onChange={setTarget} placeholder="0.0.30" />
          </Field>
          <Field label="When delivered">
            <Select value={action} onChange={setAction} options={[['migrate', 'Switch off plugin, keep data'], ['retire', 'Remove plugin and installations']]} />
          </Field>
          <button className="btn secondary small" onClick={() => run(() => api.put(`/api/werkstatt/core/${r.id}`, { target_version: target, core_action: action }), 'Saved')}>
            
            Save
          </button>
        </div>
      )}
      <div className="actions" style={{ marginTop: 8 }}>
        {!r.issue_number && r.status !== 'shipped' && (
          <button
            className="btn small"
            onClick={async () => {
              const x = await act(() => api.post<{ issue_error?: string }>(`/api/werkstatt/core/${r.id}/issue`));
              if (x?.issue_error) toast(x.issue_error);
              else if (x) toast('Issue created');
              onChange();
            }}
          >
            
            Create a GitHub issue
          </button>
        )}
        {r.issue_number && r.status !== 'shipped' && (
          <button className="btn secondary small" onClick={() => run(() => api.post(`/api/werkstatt/core/${r.id}/refresh`), 'Status updated')}>
            
            Check status
          </button>
        )}
        {r.status !== 'shipped' && (
          <button className="btn secondary small" onClick={() => setShip(true)}>
            
            Mark as delivered
          </button>
        )}
        <button className="btn ghost small" onClick={() => confirmAsk('Remove proposal?') && run(() => api.del(`/api/werkstatt/core/${r.id}`), 'Removed')}>
          Remove
        </button>
      </div>
      {ship && <ShipModal r={r} action={action} onClose={() => setShip(false)} onDone={() => (setShip(false), onChange())} />}
    </div>
  );
}

function ShipModal({ r, action, onClose, onDone }: { r: CoreRow; action: string; onClose: () => void; onDone: () => void }) {
  const [version, setVersion] = useState(r.target_version);
  return (
    <Modal
      title={`Mark “${r.plugin}” as included in core`}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            
            Cancel
          </button>
          <button className="btn" disabled={!/^\d+\.\d+\.\d+$/.test(version)} onClick={async () => (await act(() => api.post(`/api/werkstatt/core/${r.id}/ship`, { version, action }), 'Marked as ‘included in the core’')) && onDone()}>
            
            Confirm
          </button>
        </>
      }
    >
      <p>
        
        From this version onwards, the feature is a permanent part of the product. {action === 'retire' ? 'The plugin and all installations have been removed.' : 'The plugin is disabled everywhere; the data is retained.'}  Everyone who had installed it will be notified.
      </p>
      <Field label="Shipped in version">
        <Input value={version} onChange={setVersion} placeholder="0.0.30" />
      </Field>
    </Modal>
  );
}

/** From the plugin page: spec + GitHub issue for a coding agent. */
export function CoreProposalModal({ plugin, onClose, onDone }: { plugin: { id: string; name: string }; onClose: () => void; onDone: () => void }) {
  const pol = useLoad(() => api.get<{ policy: Policy }>('/api/werkstatt/policy'), []);
  const [agent, setAgent] = useState('');
  const [repo, setRepo] = useState('');
  const gh = useLoad(() => api.get<{ ready: boolean; hint: string }>(`/api/werkstatt/core/github?repo=${encodeURIComponent(repo)}`).catch(() => null), [repo]);
  const [target, setTarget] = useState('');
  const [action, setAction] = useState('migrate');
  const [issue, setIssue] = useState(true);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const r = await act(() => api.post<{ issue_error?: string; issue_url?: string }>(`/api/werkstatt/plugins/${plugin.id}/core-proposal`, { agent: agent || undefined, repo: repo || undefined, target_version: target || undefined, core_action: action, create_issue: issue && !!gh.data?.ready }));
    setBusy(false);
    if (r) {
      if (r.issue_error) toast(`Specification saved – issue not created: ${r.issue_error}`);
      else toast(r.issue_url ? 'Specification created and issue filed' : 'Specification created');
      onDone();
    }
  };
  const d = pol.data?.policy.core;
  return (
    <Modal
      title={`Suggest “${plugin.name}” as ${NAMES.stage3}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            
            Cancel
          </button>
          <button className="btn" disabled={busy} onClick={go}>
            <Icon name="rocket" size={14} /> {busy ? 'Specification is being drawn up …' : 'Suggest'}
          </button>
        </>
      }
    >
      <p className="muted small">The AI generates a specification based on the requirements, the plugin code and the usage data. This creates a GitHub issue for the coding agent, where the pull request is generated. This uses up some of the AI budget.</p>
      <div className="row">
        <Field label="Coding agent">
          <Select value={agent} onChange={setAgent} options={[['codex', '@codex'], ['claude', '@claude']]} placeholder={`Default (${d?.agent === 'claude' ? '@claude' : '@codex'})`} />
        </Field>
        <Field label="Repository" hint="owner/name">
          <Input value={repo} onChange={setRepo} placeholder={d?.repo || 'from Policy'} />
        </Field>
      </div>
      <div className="row">
        <Field label="Planned version (optional)">
          <Input value={target} onChange={setTarget} placeholder="0.0.30" />
        </Field>
        <Field label="When delivered">
          <Select value={action} onChange={setAction} options={[['migrate', 'Switch off plugin, keep data'], ['retire', 'Remove plugin and installations']]} />
        </Field>
      </div>
      {gh.data && !gh.data.ready && (
        <div className="card notice-card" data-tour="wk-github-hint">
          {gh.data.hint}
        </div>
      )}
      <Check checked={issue && !!gh.data?.ready} onChange={setIssue} label="Create a GitHub issue straight away" />
    </Modal>
  );
}

