import { useState } from 'react';
import { api } from '../api';
import { Badge, Check, Copy, Field, Input, Link, Select, Textarea, act, confirmAsk, toast, useLoad } from '../ui';
import './quickwins.css';

/** "Suggest AI reply" for Google reviews: tone and brand voice settings, the suggest button and editable drafts. A suggestion is only ever a draft. */

export interface ReplyCfg {
  tone: string;
  formality: 'sie' | 'du';
  instructions: string;
  signature: string;
  auto_draft: boolean;
  tones: { id: string; label: string; hint: string }[];
  ai_problem: string | null;
}

/** Settings shared by every review row of the panel (one request). Null when the route is not available for this login. */
export function useReplyCfg() {
  return useLoad(() => api.get<ReplyCfg>('/api/google-reviews/reply-settings').catch(() => null), []);
}

/** Draft the team still has to read: written by the AI (on request or automatically) and not changed since. */
export const isAiDraft = (review: any, text: string) => (review.reply_draft_source === 'ai' || review.reply_draft_source === 'auto') && !!review.reply_draft && text === review.reply_draft;

/** Tone choice and the suggest button. `onText` gets the draft and the updated review. */
export function SuggestBar({ review, cfg, hasText, onText, label = 'Suggest AI reply' }: { review: any; cfg: ReplyCfg | null | undefined; hasText: boolean; onText: (text: string, review: any) => void; label?: string }) {
  const [tone, setTone] = useState('');
  const [busy, setBusy] = useState(false);
  if (!cfg) return null;
  const off = cfg.ai_problem;
  const run = async () => {
    if (hasText && !confirmAsk('Replace the text in the field with a new AI suggestion?')) return;
    setBusy(true);
    const r = await act(() => api.post(`/api/google-reviews/${review.id}/suggest-reply`, { tone: tone || cfg.tone }));
    setBusy(false);
    if (r) onText(r.text, r.review);
  };
  return (
    <span className="suggest-bar" data-tour="review-suggest">
      <button className="btn small secondary" disabled={busy || !!off} onClick={run} title={off ?? 'AI writes a draft in your company’s tone – you review and publish it yourself.'}>
        {busy ? 'Writing …' : label}
      </button>
      <select value={tone || cfg.tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone of the suggestion" title="Tone for this suggestion">
        {cfg.tones.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      {off && (
        <span className="muted small">
          {off} <Link to="settings/ai">Settings</Link>
        </span>
      )}
    </span>
  );
}

/** Reviews without a connected business profile cannot be answered here: the draft is edited and copied, then pasted at Google. */
export function DraftOnly({ review, cfg, onSaved }: { review: any; cfg: ReplyCfg | null | undefined; onSaved: (r: any) => void }) {
  const [text, setText] = useState<string>(review.reply_draft ?? '');
  const [open, setOpen] = useState(!!review.reply_draft);
  const [busy, setBusy] = useState(false);
  if (!cfg || review.reply_text) return null;
  const dirty = text.trim() !== (review.reply_draft ?? '').trim();
  const save = async () => {
    setBusy(true);
    const r = await act(() => api.put(`/api/google-reviews/${review.id}/reply-draft`, { text }), 'Draft saved');
    setBusy(false);
    if (r) onSaved(r);
  };
  const remove = async () => {
    const r = await act(() => api.del(`/api/google-reviews/${review.id}/reply-draft`));
    if (r) {
      setText('');
      setOpen(false);
      onSaved(r);
    }
  };
  if (!open)
    return (
      <div style={{ marginTop: 6 }}>
        <SuggestBar review={review} cfg={cfg} hasText={false} onText={(t, r) => (setText(t), setOpen(true), onSaved(r))} />
      </div>
    );
  return (
    <div className="g-reply g-draft">
      <div className="muted small">
        {isAiDraft(review, text) ? <Badge tone="purple">AI draft – please review</Badge> : <Badge>Draft</Badge>} Will not be published: copy the text and paste it on Google.
      </div>
      <Textarea value={text} onChange={setText} rows={4} aria-label="Draft reply" />
      <div className="actions" style={{ marginTop: 6 }}>
        <Copy text={text} label="Copy text" />
        <a className="btn small secondary" href={review.link} target="_blank" rel="noopener noreferrer">
          Reply on Google
        </a>
        <button className="btn small" disabled={busy || !dirty || !text.trim()} onClick={save}>
          Save draft
        </button>
        <SuggestBar review={review} cfg={cfg} hasText={!!text.trim()} label="New suggestion" onText={(t, r) => (setText(t), onSaved(r))} />
        <button className="btn small ghost" onClick={remove}>
          Discard
        </button>
      </div>
    </div>
  );
}

/** Tone, address, own hints, signature and the auto-draft switch. */
export function ReplySettingsPanel({ cfg, onSaved }: { cfg: ReplyCfg | null | undefined; onSaved: () => void }) {
  const [s, setS] = useState<Partial<ReplyCfg> | null>(null);
  const [busy, setBusy] = useState(false);
  if (!cfg) return null;
  const v: Partial<ReplyCfg> = { ...cfg, ...(s ?? {}) };
  const set = (patch: Partial<ReplyCfg>) => setS({ ...(s ?? {}), ...patch });
  const save = async () => {
    setBusy(true);
    const r = await act(() => api.put('/api/google-reviews/reply-settings', { tone: v.tone, formality: v.formality, instructions: v.instructions, signature: v.signature, auto_draft: v.auto_draft }), 'Saved');
    setBusy(false);
    if (r) {
      setS(null);
      onSaved();
    } else toast('Not saved');
  };
  return (
    <details className="reply-settings" data-tour="review-reply-settings">
      <summary>AI replies: tone and style</summary>
      <p className="muted small" style={{ marginTop: 6 }}>
        AI drafts replies in your company’s style (persona and facts from <Link to="settings/ai">Settings → AI Assistant</Link>). It never publishes automatically: you review, edit and send each reply.
      </p>
      <div className="grid2">
        <Field label="Tone">
          <Select value={v.tone} onChange={(x) => set({ tone: x })} options={cfg.tones.map((t) => [t.id, `${t.label} – ${t.hint}`] as [string, string])} />
        </Field>
        <Field label="Form of address">
          <Select value={v.formality} onChange={(x) => set({ formality: x as 'sie' | 'du' })} options={[['sie', 'Formal'], ['du', 'Informal (personal)']]} />
        </Field>
      </div>
      <Field label="Custom instructions (optional)" hint="e.g. ‘Never mention prices.’ or ‘Always offer a callback for critical reviews.’">
        <Textarea value={v.instructions} onChange={(x) => set({ instructions: x })} rows={3} maxLength={2000} />
      </Field>
      <Field label="Sign-off under every reply (optional)">
        <Input value={v.signature} onChange={(x) => set({ signature: x })} maxLength={300} placeholder="Kind regards, your team at Sample Company" />
      </Field>
      <Check checked={!!v.auto_draft} onChange={(x) => set({ auto_draft: x })} label="Automatically write a draft for new Google reviews (never published automatically)" />
      <div className="actions" style={{ marginTop: 8 }}>
        <button className="btn small" disabled={busy || !s} onClick={save}>
          Save
        </button>
      </div>
    </details>
  );
}
