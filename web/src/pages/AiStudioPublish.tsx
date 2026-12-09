import { useState } from 'react';
import { api } from '../api';
import { useT } from '../i18n';
import { Field, Input, Link, Modal, Spinner, act, useLoad } from '../ui';

/** AI Studio extras (docs/ai-studio.md): the empty state without an AI key, the example prompts and the publish dialog. */

/** Three starting points: the prompt fills the chat of a new project. */
export const EXAMPLES: { id: string; title: string; stack: 'react' | 'html'; prompt: string }[] = [
  { id: 'landing', title: 'Landing page', stack: 'html', prompt: 'Build a modern landing page for a café with a hero section, three offers, opening hours, testimonials and a contact button.' },
  { id: 'booking', title: 'Booking widget', stack: 'react', prompt: 'Build a booking widget: pick a service, choose a date and a free time slot, enter name and email, and finish with a summary to confirm.' },
  { id: 'calculator', title: 'Calculator app', stack: 'react', prompt: 'Build a small price calculator: choose quantity and package, an optional express surcharge, a discount from 10 pieces, and show net, VAT and gross live.' },
];

/** Shown instead of the chat's promise when no text connection is set up. */
export function ConnectKey() {
  const t = useT('aistudio');
  return (
    <div className="card studio-connect" data-tour="studio-connect">
      <b>{t('Connect your Claude, OpenAI or OpenRouter key')}</b>
      <p className="muted small">{t('AI Studio works with your own AI provider: you pay them directly and see the cost of every request here.')}</p>
      <Link to="settings/ai-providers" className="btn primary">
        {t('Go to AI providers')}
      </Link>
    </div>
  );
}

export function Examples({ onPick }: { onPick: (e: (typeof EXAMPLES)[number]) => void }) {
  const t = useT('aistudio');
  return (
    <div className="studio-examples" data-tour="studio-examples">
      {EXAMPLES.map((e) => (
        <button key={e.id} className="card studio-example" onClick={() => onPick(e)}>
          <b>{t(e.title)}</b>
          <span className="muted small">{t(e.prompt)}</span>
        </button>
      ))}
    </div>
  );
}

export function PublishDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT('aistudio');
  const st = useLoad(() => api.get<any>(`/api/ai-studio/projects/${id}/publish`), [id]);
  const [slug, setSlug] = useState<string | null>(null);
  const [domain, setDomain] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const s = st.data;
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    if (await act(fn, ok)) st.reload();
    setBusy(false);
  };
  const publish = () => run(() => api.post(`/api/ai-studio/projects/${id}/publish`, { slug: slug ?? s?.slug ?? '', ...(domain !== null ? { domain } : {}) }), s?.published ? t('Republished') : t('Published'));
  const unpublish = () => run(() => api.del(`/api/ai-studio/projects/${id}/publish`), t('Taken offline'));
  return (
    <Modal
      title={t('Publish')}
      onClose={onClose}
      footer={
        <>
          {s?.published && (
            <button className="danger" disabled={busy} onClick={unpublish}>
              {t('Take offline')}
            </button>
          )}
          <button className="primary" disabled={busy || !s} onClick={publish}>
            {busy ? t('Working …') : s?.published ? t('Republish') : t('Publish')}
          </button>
        </>
      }
    >
      {!s ? (
        <Spinner />
      ) : (
        <>
          {s.published && (
            <p data-tour="studio-public-url">
              {t('Public at')}{' '}
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.url}
              </a>
            </p>
          )}
          <Field label={t('Address')} hint={t('The app lives at /apps/<address>/ – static files, no cookies, a strict security policy.')}>
            <Input value={slug ?? s.slug ?? ''} onChange={setSlug} placeholder={t('automatic from the name')} />
          </Field>
          <Field label={t('Custom domain (optional)')} hint={t('Point the domain’s DNS to this server; the certificate is issued automatically when Caddy runs with on-demand TLS.')}>
            <Input value={domain ?? s.domain ?? ''} onChange={setDomain} placeholder="app.example.com" />
          </Field>
          <p className="muted small">{t('Publishing rebuilds the project and replaces the public version. Later changes show only after you publish again.')}</p>
        </>
      )}
    </Modal>
  );
}
