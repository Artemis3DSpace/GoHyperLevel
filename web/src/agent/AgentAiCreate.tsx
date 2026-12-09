import { useState } from 'react';
import { Icon } from '../icons';
import { api } from '../api';
import { Badge, Modal, Spinner, Textarea, act, useLoad } from '../ui';
import { useT } from '../i18n';
import { Bubble, Chips, Working, usd } from '../pages/site/ai-kit';

/**
 * KI-Agenten → "Create with AI" (Agent Studio's "Build with AI"): describe the agent, review the generated config (tools from
 * the real catalogue, knowledge, safety mode, schedule) and save it as a draft agent – private, schedule off.
 */

interface Result {
  run_id: string;
  config: { name: string; emoji: string; description: string; instructions: string; model: string; mode: string; max_steps: number; knowledge: { sources: string[] }; starters: string[]; schedule: { cadence: string; time: string; prompt: string; deliver: string } | null };
  tools: { name: string; title: string; klass: string; group: string }[];
  summary: string;
  notes: string[];
  warnings: string[];
  cost_usd: number;
  attempts: number;
}

export function AgentAiCreate({ onClose, onCreated }: { onClose(): void; onCreated(agent: any): void }) {
  const t = useT('siteai');
  const status = useLoad(() => api.get<{ ready: boolean; reason: string | null; provider: { label: string; model: string }; examples: string[] }>('/api/agent-ai/status'), []);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState('');
  const [res, setRes] = useState<Result | null>(null);
  const MODE: Record<string, string> = { read: t('Read only'), ask: t('Asks before changes'), auto: t('Autonomous') };
  const KNOW: Record<string, string> = { agent: t('Agent knowledge'), ai: t('AI assistant'), kb: t('Help articles'), docs: t('Documents'), project: t('Project profile') };
  const CAD: Record<string, string> = { daily: t('daily'), weekdays: t('on weekdays'), weekly: t('weekly'), monthly: t('monthly') };
  const generate = async () => {
    setBusy(t('Designing the agent …'));
    const r = await act(() => api.post<Result>('/api/agent-ai/generate', { prompt }));
    setBusy('');
    if (r) setRes(r);
  };
  const save = async () => {
    if (!res) return;
    const a = await act(() => api.post(`/api/agent-ai/runs/${res.run_id}/apply`, {}), t('Saved as a draft – private, schedule off'));
    if (a) onCreated(a);
  };
  return (
    <Modal
      title={t('Build an AI agent with AI')}
      onClose={onClose}
      wide
      className="ai-scope"
      footer={
        res ? (
          <>
            <button className="btn secondary" disabled={!!busy} onClick={generate}>
              {t('Design again')}
            </button>
            <button className="btn ai" disabled={!!busy} onClick={save}>
              {t('Save as draft')}
            </button>
          </>
        ) : (
          <button className="btn ai" disabled={!!busy || prompt.trim().length < 12 || !status.data?.ready} onClick={generate}>
            <Icon name="ai" size={15} /> {t('Design agent')}
          </button>
        )
      }
    >
      {!status.data ? (
        <Spinner />
      ) : !status.data.ready ? (
        <Bubble>
          <p>{t('The AI is not ready for this sub-account yet:')}</p>
          <p>
            <b>{status.data.reason}</b>
          </p>
        </Bubble>
      ) : !res ? (
        <>
          <Bubble>
            <p>{t('Describe your AI employee: what should it do, when, and what may it do? I pick the matching tools from the catalogue and suggest instructions, a safety mode and a schedule.')}</p>
          </Bubble>
          <Chips label={t('Suggestions')} items={status.data.examples.map((e, i) => [String(i), e])} onPick={(i) => setPrompt(status.data!.examples[Number(i)])} />
          <Textarea value={prompt} onChange={setPrompt} rows={4} autoFocus aria-label={t('Description of the agent')} />
          <div className="ai-cost">
            <span>
              {status.data.provider.label}
              {status.data.provider.model ? ` · ${status.data.provider.model}` : ''}
            </span>
          </div>
        </>
      ) : (
        <>
          <Bubble>
            <p>
              <b>
                {res.config.emoji} {res.config.name}
              </b>{' '}
              – {res.summary || res.config.description}
            </p>
            {res.notes.length > 0 && (
              <ul className="ai-notes">
                {res.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </Bubble>
          <div className="ai-label">{t('Instructions')}</div>
          <pre className="ai-bubble" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', maxHeight: 220, overflow: 'auto', margin: 0 }}>
            {res.config.instructions}
          </pre>
          <div className="ai-label">{t('Tools ({n})', { n: res.tools.length })}</div>
          <div className="ai-chips">
            {res.tools.map((x) => (
              <span key={x.name} className="ai-chip" title={x.name}>
                {x.title} <Badge tone={x.klass === 'read' ? 'gray' : x.klass === 'sensitive' ? 'red' : 'purple'}>{x.klass === 'read' ? t('reads') : x.klass === 'sensitive' ? t('sends/deletes') : t('changes')}</Badge>
              </span>
            ))}
          </div>
          <div className="ai-cost">
            <span>
              {t('Mode:')} <b>{MODE[res.config.mode] ?? res.config.mode}</b>
            </span>
            <span>
              {t('Steps:')} <b>{res.config.max_steps}</b>
            </span>
            <span>
              {t('Knowledge:')} <b>{res.config.knowledge.sources.map((s) => KNOW[s] ?? s).join(', ') || '–'}</b>
            </span>
            {res.config.model && (
              <span>
                {t('Model:')} <b>{res.config.model}</b>
              </span>
            )}
          </div>
          {res.config.schedule && (
            <p className="small">
              {t('Schedule (saved, but switched off):')} <b>{CAD[res.config.schedule.cadence] ?? res.config.schedule.cadence}</b> {res.config.schedule.time} – {res.config.schedule.prompt}
            </p>
          )}
          {res.warnings.length > 0 && (
            <ul className="ai-notes warn">
              {res.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <div className="ai-cost">
            <span>
              {t('Cost:')} <b>{usd(res.cost_usd)}</b>
            </span>
            {res.attempts > 1 && <span>{t('{n} attempts', { n: res.attempts })}</span>}
          </div>
        </>
      )}
      {busy && <Working text={busy} />}
    </Modal>
  );
}
