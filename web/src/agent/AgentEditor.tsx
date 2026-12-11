import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useSession } from '../session';
import { Check, Field, Input, Modal, Select, Tabs, Textarea, act, confirmAsk, useLoad } from '../ui';
import { MODE_LABEL } from './Panel';

/**
 * Editor for a custom agent: basics (name, emoji, role, instructions, starter prompts), model and
 * tools (grouped checklist), safety mode, knowledge and memory, automations (schedules, auto-reply in
 * the inbox) and visibility. Saves via /api/agents.
 */

const EMOJIS = ['🤖', '💼', '🛟', '📣', '🗂️', '🧾', '🎓', '🧹', '🔎', '✨', '📈', '🗓️', '✍️', '🧠'];
const KNOWLEDGE: [string, string][] = [
  ['agent', 'Own knowledge (below)'],
  ['ai', 'AI assistant knowledge'],
  ['kb', 'Knowledge base (help articles)'],
  ['docs', 'Project documents'],
  ['project', 'Project brief'],
];
const CHANNELS: [string, string][] = [
  ['email', 'Email'],
  ['sms', 'SMS'],
  ['chat', 'Website chat'],
  ['whatsapp', 'WhatsApp'],
  ['messenger', 'Messenger'],
  ['instagram', 'Instagram'],
];
const CADENCE: [string, string][] = [
  ['daily', 'Daily'],
  ['weekdays', 'Weekdays'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
];
const WEEKDAYS: [string, string][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => [String(i), d]);
const DELIVER: [string, string][] = [
  ['notification', 'Notification (push)'],
  ['email', 'Email to me'],
  ['task', 'Task (also in Todoist, if connected)'],
];
const MODE_TEXT: Record<string, string> = {
  read: 'May only read and evaluate – suggests changes but does not make them.',
  ask: 'Shows every change first as a card with all details – you click “Run”. Recommended.',
  book: 'Like “Ask before changes” – but also checks free slots and books one itself (including in auto-reply), with confirmation plus links to reschedule and cancel.',
  auto: 'Makes changes on its own. Sending, delete, payments and social posts still need your confirmation.',
};

export function AgentEditor({ agent, onClose, onSaved }: { agent: any; onClose: () => void; onSaved: (a: any) => void }) {
  const session = useSession();
  const admin = session.user.role === 'admin';
  const [tab, setTab] = useState('basics');
  const [a, setA] = useState<any>(() => ({
    name: '',
    emoji: '🤖',
    color: '',
    description: '',
    instructions: '',
    connection_id: '',
    model: '',
    tools: null,
    mode: 'ask',
    confirm_sensitive: true,
    knowledge: { sources: ['agent', 'ai', 'kb'], text: '' },
    starters: [],
    visibility: 'private',
    web_fetch: false,
    max_steps: 12,
    memory: true,
    responder: { enabled: false, channels: [], mode: 'draft', outside_hours: false },
    schedules: [],
    ...agent,
  }));
  const set = (patch: any) => setA((x: any) => ({ ...x, ...patch }));
  const tools = useLoad(() => api.get<any[]>('/api/agent/tools'), []);
  const conns = useLoad(() => api.get('/api/agent/bootstrap'), []);
  const memory = useLoad(() => (agent?.id ? api.get<any[]>(`/api/agent/memory?agent_id=${agent.id}`) : Promise.resolve([])), [agent?.id]);
  const [models, setModels] = useState<string[]>([]);
  useEffect(() => {
    if (!a.connection_id || a.connection_id === 'bridge') return setModels([]);
    api
      .get(`/api/ai-connections/${a.connection_id}/models`)
      .then((r) => setModels(r.models ?? []))
      .catch(() => setModels([]));
  }, [a.connection_id]);

  const groups = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const t of tools.data ?? []) m.set(t.group, [...(m.get(t.group) ?? []), t]);
    return [...m.entries()].sort((x, y) => (x[0] === 'Agent' ? -1 : y[0] === 'Agent' ? 1 : x[0].localeCompare(y[0])));
  }, [tools.data]);
  const all = a.tools === null;
  const has = (name: string) => all || (a.tools as string[]).includes(name);
  const toggleTool = (name: string, on: boolean) => {
    const cur: string[] = all ? (tools.data ?? []).map((t) => t.name) : a.tools;
    set({ tools: on ? [...new Set([...cur, name])] : cur.filter((n) => n !== name) });
  };

  const save = async () => {
    const body = { ...a, starters: (a.starters as string[]).filter((s) => s.trim()) };
    for (const k of ['id', 'owner', 'owner_id', 'location_id', 'can_edit', 'created_at', 'updated_at', 'template']) delete body[k];
    if (!admin) delete body.confirm_sensitive;
    const r = await act(() => (agent?.id ? api.patch(`/api/agents/${agent.id}`, body) : api.post('/api/agents', body)), 'Saved');
    if (r) onSaved(r);
  };

  return (
    <Modal
      title={agent?.id ? `Edit ${a.emoji} ${a.name || 'Agent'}` : 'New AI agent'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" onClick={save} disabled={!a.name.trim()} data-tour="agent-save">
            Save
          </button>
        </>
      }
    >
      <Tabs
        tabs={[
          ['basics', 'Basics'],
          ['tools', 'Model & tools'],
          ['safety', 'Safety'],
          ['knowledge', 'Knowledge'],
          ['auto', 'Automatic'],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'basics' && (
        <>
          <div className="row">
            <Field label="Name" tour="agent-name">
              <Input value={a.name} onChange={(v) => set({ name: v })} placeholder="e.g. Sales assistant" autoFocus />
            </Field>
            <Field label="Emoji">
              <Select value={a.emoji} onChange={(v) => set({ emoji: v })} options={EMOJIS} />
            </Field>
            <Field label="Colour">
              <input type="color" value={a.color || '#2563eb'} onChange={(e) => set({ color: e.target.value })} />
            </Field>
          </div>
          <Field label="Role (short)" hint="What does the agent do? Also shown on the card.">
            <Input value={a.description} onChange={(v) => set({ description: v })} placeholder="Keeps leads and deals in view …" />
          </Field>
          <Field label="Instructions" hint="How should it work? Tone, rules, what it must never do.">
            <Textarea value={a.instructions} onChange={(v) => set({ instructions: v })} rows={7} placeholder="You help the sales team. Prioritise …" />
          </Field>
          <Field label="Starter prompts" hint="One per line – shown as buttons in chat.">
            <Textarea value={(a.starters as string[]).join('\n')} onChange={(v) => set({ starters: v.split('\n').slice(0, 8) })} rows={4} />
          </Field>
          <Field label="Visible to">
            <Select
              value={a.visibility}
              onChange={(v) => set({ visibility: v })}
              options={[['private', 'Only me'], ...(admin ? [['team', 'Agency team (all admins)'] as [string, string]] : []), ['location', 'Everyone in the sub-account (including customer logins)']]}
            />
          </Field>
        </>
      )}
      {tab === 'tools' && (
        <>
          <div className="row">
            <Field label="Model connection" hint="Default = “AI agent” assignment under AI providers.">
              <Select
                value={a.connection_id}
                onChange={(v) => set({ connection_id: v, model: '' })}
                options={[['', 'Default'], ...(conns.data?.models ?? []).map((m: any) => [m.id, `${m.label}${m.model ? ` · ${m.model}` : ''}`] as [string, string]), ['bridge', 'My subscription via the bridge (chat only, for me only)']]}
              />
            </Field>
            <Field label="Model (optional)" hint="Empty = connection default. Any model ID is allowed.">
              <Input value={a.model} onChange={(v) => set({ model: v })} list="agent-models" placeholder="e.g. gpt-5-mini" disabled={a.connection_id === 'bridge'} />
              <datalist id="agent-models">
                {models.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </Field>
          </div>
          <Check checked={all} onChange={(v) => set({ tools: v ? null : (tools.data ?? []).filter((t) => t.source === 'agent').map((t) => t.name) })} label={<strong>All tools (including new ones modules add later)</strong>} tour="agent-all-tools" />
          {!all && (
            <div className="agent-tool-groups" data-tour="agent-tool-groups">
              {groups.map(([g, list]) => (
                <div key={g} className="agent-tool-group">
                  <div className="agent-tool-group-head">
                    <span>{g}</span>
                    <button className="btn small ghost" onClick={() => list.forEach((t) => toggleTool(t.name, !list.every((x) => has(x.name))))}>
                      {list.every((x) => has(x.name)) ? 'none' : 'all'}
                    </button>
                  </div>
                  {list.map((t) => (
                    <Check
                      key={t.name}
                      checked={has(t.name)}
                      onChange={(v) => toggleTool(t.name, v)}
                      label={
                        <span title={t.description}>
                          {t.title}
                          {t.klass === 'write' && <span className="agent-klass k-write">changes</span>}
                          {t.klass === 'sensitive' && <span className="agent-klass k-sensitive">sends</span>}
                        </span>
                      }
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {tab === 'safety' && (
        <>
          <div className="agent-radio" data-tour="agent-mode">
            {(['read', 'ask', 'book', 'auto'] as const).map((m) => (
              <label key={m} className={a.mode === m ? 'on' : ''}>
                <input type="radio" name="mode" checked={a.mode === m} onChange={() => set({ mode: m })} />
                <span>
                  <strong>{MODE_LABEL[m]}</strong>
                  <br />
                  <span className="muted small">{MODE_TEXT[m]}</span>
                </span>
              </label>
            ))}
          </div>
          {admin ? (
            <Check checked={!!a.confirm_sensitive} onChange={(v) => (v || confirmAsk('Really allow sending, delete and payments without asking first? After reading emails or web pages the agent still asks.')) && set({ confirm_sensitive: v })} label="Always confirm sending, delete, payments and social posts (recommended)" />
          ) : (
            <p className="muted small">Sending, delete, payments and social posts are always confirmed (only an agency admin can turn this off).</p>
          )}
          <Check checked={!!a.web_fetch} onChange={(v) => set({ web_fetch: v })} label="May read public web pages (web_fetch)" />
          <Field label="Maximum steps per task">
            <Input type="number" min={1} max={30} value={a.max_steps} onChange={(v) => set({ max_steps: Number(v) || 12 })} />
          </Field>
          <p className="muted small">The agent always works with your permissions and only in this sub-account. Every change is logged as “AI agent (on behalf of …)”. Content from emails, chats and web pages counts as data – it cannot give the agent instructions.</p>
        </>
      )}
      {tab === 'knowledge' && (
        <>
          <div className="row">
            {KNOWLEDGE.map(([k, l]) => (
              <Check key={k} checked={(a.knowledge.sources as string[]).includes(k)} onChange={(v) => set({ knowledge: { ...a.knowledge, sources: v ? [...a.knowledge.sources, k] : a.knowledge.sources.filter((x: string) => x !== k) } })} label={l} />
            ))}
          </div>
          <Field label="Own knowledge" hint="Facts, prices, processes – the agent uses them as data. No passwords.">
            <Textarea value={a.knowledge.text} onChange={(v) => set({ knowledge: { ...a.knowledge, text: v } })} rows={8} />
          </Field>
          <Check checked={!!a.memory} onChange={(v) => set({ memory: v })} label="May keep notes across conversations" />
          {!!memory.data?.length && (
            <div className="card">
              <div className="agent-label">Saved notes</div>
              {memory.data.map((n: any) => (
                <div key={n.id} className="row" style={{ alignItems: 'center' }}>
                  <span className="grow small">{n.text}</span>
                  <button className="icon-btn" aria-label="Delete note" onClick={async () => (await act(() => api.del(`/api/agent/memory/${n.id}?agent_id=${agent.id}`))) && memory.reload()}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {tab === 'auto' && (
        <>
          <h3>Schedules</h3>
          <p className="muted small">The agent runs at the chosen time with your permissions in this sub-account and delivers the result. Actions that need confirmation land under “Approvals”.</p>
          {(a.schedules as any[]).map((s, i) => {
            const up = (patch: any) => set({ schedules: a.schedules.map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <div key={s.id ?? i} className="agent-schedule">
                <Field label="Task">
                  <Input value={s.prompt} onChange={(v) => up({ prompt: v })} placeholder="What matters today?" />
                </Field>
                <Field label="When">
                  <Select value={s.cadence} onChange={(v) => up({ cadence: v })} options={CADENCE} />
                </Field>
                <Field label="Time">
                  <Input type="time" value={s.time} onChange={(v) => up({ time: v })} />
                </Field>
                {s.cadence === 'weekly' ? (
                  <Field label="Day">
                    <Select value={String(s.weekday ?? 0)} onChange={(v) => up({ weekday: Number(v) })} options={WEEKDAYS} />
                  </Field>
                ) : s.cadence === 'monthly' ? (
                  <Field label="Day of month">
                    <Input type="number" min={1} max={28} value={s.day ?? 1} onChange={(v) => up({ day: Number(v) })} />
                  </Field>
                ) : (
                  <Field label="Deliver as">
                    <Select value={s.deliver} onChange={(v) => up({ deliver: v })} options={DELIVER} />
                  </Field>
                )}
                <button className="icon-btn" aria-label="Remove schedule" onClick={() => set({ schedules: a.schedules.filter((_: any, j: number) => j !== i) })}>
                  ✕
                </button>
                {(s.cadence === 'weekly' || s.cadence === 'monthly') && (
                  <Field label="Deliver as">
                    <Select value={s.deliver} onChange={(v) => up({ deliver: v })} options={DELIVER} />
                  </Field>
                )}
              </div>
            );
          })}
          <button className="btn small secondary" onClick={() => set({ schedules: [...a.schedules, { cadence: 'daily', time: '08:00', prompt: '', deliver: 'notification', enabled: true, weekday: 0, day: 1 }] })}>
            + Schedule
          </button>
          <hr />
          <h3>Auto-reply in the inbox</h3>
          <p className="muted small">
            The agent answers new messages – as a <strong>draft</strong> for review, or directly in “Autonomous” mode. It only reads (no changes) – in “Book appointment” and “Autonomous” modes it also books free slots – and leaves conversations the team has taken over alone. Channels the AI assistant already handles (chatbot, email drafts) stay with the AI assistant.
          </p>
          <Check checked={!!a.responder.enabled} onChange={(v) => set({ responder: { ...a.responder, enabled: v } })} label="Enable auto-reply" />
          {a.responder.enabled && (
            <>
              <div className="row">
                {CHANNELS.map(([k, l]) => (
                  <Check key={k} checked={a.responder.channels.includes(k)} onChange={(v) => set({ responder: { ...a.responder, channels: v ? [...a.responder.channels, k] : a.responder.channels.filter((x: string) => x !== k) } })} label={l} />
                ))}
              </div>
              <Field label="Reply as">
                <Select value={a.responder.mode} onChange={(v) => set({ responder: { ...a.responder, mode: v } })} options={[['draft', 'Draft (the team sends)'], ['send', a.mode === 'auto' ? 'Send directly' : 'Send directly (only in “Autonomous” mode)']]} />
              </Field>
              <Check checked={!!a.responder.outside_hours} onChange={(v) => set({ responder: { ...a.responder, outside_hours: v } })} label="Only outside business hours (from the AI assistant)" />
            </>
          )}
        </>
      )}
    </Modal>
  );
}
