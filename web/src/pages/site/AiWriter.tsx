import { useEffect, useState } from 'react';
import { Icon } from '../../icons';
import { api } from '../../api';
import { Field, Input, Modal, Textarea, act } from '../../ui';
import { useT } from '../../i18n';
import { Bubble, CostLine, RadioCards, Working, type Estimate } from './ai-kit';

/**
 * The AI writer for blog posts and e-mail text blocks – the Funnel & Website AI's service (same model routing, cost estimate and
 * monthly limit). `AiWriteButton` opens a small dialog; the text goes back through `onText` and lands unsaved in the editor.
 */

export interface Written {
  title?: string;
  excerpt?: string;
  text: string;
}

export function AiWriteButton({ kind, topic, current, onText }: { kind: 'blog' | 'email'; topic?: string; current?: string; onText(r: Written): void }) {
  const t = useT('siteai');
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn small ai secondary" onClick={() => setOpen(true)}>
        <Icon name="ai" size={14} /> {kind === 'blog' ? t('Write with AI') : t('Text with AI')}
      </button>
      {open && <AiWriter kind={kind} topic={topic ?? ''} current={current ?? ''} onClose={() => setOpen(false)} onText={(r) => (onText(r), setOpen(false))} />}
    </>
  );
}

function AiWriter({ kind, topic: start, current, onClose, onText }: { kind: 'blog' | 'email'; topic: string; current: string; onClose(): void; onText(r: Written): void }) {
  const t = useT('siteai');
  const [topic, setTopic] = useState(start);
  const [instruction, setInstruction] = useState('');
  const [length, setLength] = useState('mittel');
  const [address, setAddress] = useState('there');
  const [language, setLanguage] = useState('de');
  const [revise, setRevise] = useState(!!current.trim());
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<(Written & { cost_usd: number }) | null>(null);
  const [est, setEst] = useState<Estimate | null>(null);
  useEffect(() => {
    api.post<Estimate>('/api/site-ai/estimate', { mode: 'page', prompt: topic }).then(setEst, () => setEst(null));
  }, []);
  const write = async () => {
    setBusy(true);
    const r = await act(() => api.post<Written & { cost_usd: number }>('/api/site-ai/write', { kind, topic, instruction, length, address, language, current: revise ? current : '' }));
    setBusy(false);
    if (r) setOut(r);
  };
  return (
    <Modal
      title={kind === 'blog' ? t('Blog post with AI') : t('E-mail text with AI')}
      onClose={onClose}
      className="ai-scope"
      footer={
        out ? (
          <>
            <button className="btn secondary" disabled={busy} onClick={write}>
              {t('Write again')}
            </button>
            <button className="btn ai" onClick={() => onText(out)}>
              {t('Apply')}
            </button>
          </>
        ) : (
          <button className="btn ai" disabled={busy || (!topic.trim() && !instruction.trim() && !revise)} onClick={write}>
            <Icon name="ai" size={15} /> {t('Write')}
          </button>
        )
      }
    >
      {!out ? (
        <>
          <Bubble>
            <p>{kind === 'blog' ? t('What should the post be about? I write it with subheadings – facts I do not know I mark as [placeholder].') : t('What is the e-mail about? I write the text of this block – placeholders like {{contact.first_name|du}} stay.')}</p>
          </Bubble>
          <Field label={t('Topic')}>
            <Input value={topic} onChange={setTopic} autoFocus placeholder={kind === 'blog' ? t('e.g. painting walls in autumn') : t('e.g. thanks for your enquiry')} />
          </Field>
          <Field label={t('Anything else that matters (optional)')}>
            <Textarea value={instruction} onChange={setInstruction} rows={2} />
          </Field>
          {current.trim() && (
            <RadioCards
              name="ai-revise"
              label={t('Current text')}
              small
              value={revise ? 'revise' : 'new'}
              onChange={(v) => setRevise(v === 'revise')}
              options={[
                { value: 'revise', title: t('Revise'), text: t('the current text') },
                { value: 'new', title: t('Write again'), text: t('without the current text') },
              ]}
            />
          )}
          {kind === 'blog' && <RadioCards name="ai-length" label={t('Length')} small value={length} onChange={setLength} options={[{ value: 'kurz', title: t('Short'), text: t('about 400 words') }, { value: 'mittel', title: t('Medium'), text: t('about 800 words') }, { value: 'lang', title: t('Long'), text: t('about 1500 words') }]} />}
          <div className="grid2">
            <RadioCards name="ai-waddr" label={t('Form of address')} small value={address} onChange={setAddress} options={[{ value: 'there', title: t('Informal (du)') }, { value: 'sie', title: t('Formal (Sie)') }]} />
            <RadioCards name="ai-wlang" label={t('Language')} small value={language} onChange={setLanguage} options={[{ value: 'de', title: t('German') }, { value: 'en', title: t('English') }]} />
          </div>
          <CostLine estimate={est} />
        </>
      ) : (
        <>
          {out.title && <h3 style={{ margin: '0 0 4px' }}>{out.title}</h3>}
          {out.excerpt && <p className="muted">{out.excerpt}</p>}
          <pre className="ai-bubble" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', maxHeight: 360, overflow: 'auto' }}>
            {out.text}
          </pre>
        </>
      )}
      {busy && <Working text={t('Writing …')} />}
    </Modal>
  );
}
