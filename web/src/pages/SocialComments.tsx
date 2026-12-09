import { useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { useT } from '../i18n';
import { Badge, Check, Input, Textarea, act, useLoad } from '../ui';

/**
 * Social comments in Konversationen (modules/social-comments.ts): under each comment the public reply (with an AI suggestion) and
 * hide/show – slot "inbox.message"; and the card under Einstellungen → Kanäle that says which platforms are read – slot
 * "channels.meta".
 */

export function CommentActions({ message, onChanged }: { message: any; onChanged: () => void }) {
  const t = useT('socialcomments');
  const c = message.comment;
  const [text, setText] = useState<string>(c?.suggestion ?? '');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  if (!c) return null;
  const run = async (what: string, fn: () => Promise<any>, ok?: string) => {
    setBusy(what);
    const r = await act(fn, ok);
    setBusy('');
    return r;
  };
  return (
    <div className="comment-actions" data-tour="inbox-comment">
      <div className="muted small">
        {c.platform_label}
        {c.hidden && (
          <>
            {' · '}
            <Badge tone="yellow">{t('hidden')}</Badge>
          </>
        )}
        {c.permalink && (
          <>
            {' · '}
            <a href={c.permalink} target="_blank" rel="noopener noreferrer">
              {t('Open post')}
            </a>
          </>
        )}
      </div>
      {c.reply ? (
        <div className="muted small">
          <Icon name="send" size={12} /> {t('Replied publicly {when}', { when: dt(c.replied_at) })}
        </div>
      ) : open ? (
        <div style={{ marginTop: 6 }}>
          <Textarea value={text} onChange={setText} rows={3} maxLength={c.limit} aria-label={t('Public reply')} placeholder={t('Public reply under the comment …')} />
          <div className="actions">
            <button
              className="btn small"
              disabled={!text.trim() || !!busy}
              onClick={async () => {
                if (await run('reply', () => api.post(`/api/social-comments/${c.id}/reply`, { text }), t('Reply published'))) (setOpen(false), onChanged());
              }}
            >
              {busy === 'reply' ? t('Sending…') : t('Reply publicly')}
            </button>
            <button className="btn small secondary" onClick={() => setOpen(false)}>
              {t('Cancel')}
            </button>
            <small className="muted">
              {text.length} / {c.limit}
            </small>
          </div>
        </div>
      ) : null}
      <div className="actions" style={{ marginTop: 4, flexWrap: 'wrap' }}>
        {!c.reply && !open && (
          <button className="btn small secondary" onClick={() => setOpen(true)}>
            {t('Reply')}
          </button>
        )}
        {!c.reply && (
          <button
            className="btn small secondary ai-btn"
            disabled={!!busy}
            onClick={async () => {
              const r = await run('ai', () => api.post(`/api/social-comments/${c.id}/suggest`, {}));
              if (r) (setText(r.text), setOpen(true));
            }}
          >
            <Icon name="sparkles" size={14} /> {busy === 'ai' ? t('Writing…') : t('AI suggestion')}
          </button>
        )}
        {c.can_hide && (
          <button className="btn small secondary" disabled={!!busy} onClick={async () => (await run('hide', () => api.post(`/api/social-comments/${c.id}/hide`, { hidden: !c.hidden }), c.hidden ? t('Visible again') : t('Hidden'))) && onChanged()}>
            <Icon name={c.hidden ? 'eye' : 'eyeOff'} size={14} /> {c.hidden ? t('Show') : t('Hide')}
          </button>
        )}
      </div>
    </div>
  );
}

export function SocialCommentsSettings() {
  const t = useT('socialcomments');
  const s = useLoad(() => api.get('/api/social-comments/settings').catch(() => null), []);
  const [org, setOrg] = useState<string | null>(null);
  if (!s.data) return null;
  const d = s.data;
  const save = async (patch: Record<string, unknown>) => {
    const r = await act(() => api.put('/api/social-comments/settings', patch), t('Saved'));
    if (r) s.setData(r);
  };
  const src = d.sources;
  return (
    <div className="card" data-tour="social-comments-settings">
      <h2>
        <Icon name="quote" size={18} /> {t('Comments in the inbox')}
      </h2>
      <p className="muted small">{t('Comments under your posts land in Conversations as the channel “Comments” – with a public reply, hide and an AI suggestion.')}</p>
      <Check checked={d.meta} onChange={(v) => save({ meta: v })} label={t('Facebook and Instagram (Meta webhook: page “feed”, Instagram “comments”)')} />
      <div className="muted small" style={{ marginLeft: 26 }}>
        {src.facebook.available || src.instagram.available ? [...src.facebook.accounts, ...src.instagram.accounts].join(' · ') : t('Connect a page above first.')}
      </div>
      <Check checked={d.youtube} onChange={(v) => save({ youtube: v })} label={t('YouTube (through a Nango connection, every 15 minutes)')} />
      {!src.youtube.available && <div className="muted small" style={{ marginLeft: 26 }}>{t('No active YouTube connection under Apps → Nango.')}</div>}
      <Check checked={d.linkedin} onChange={(v) => save({ linkedin: v, linkedin_org: org ?? d.linkedin_org })} label={t('LinkedIn company page (through Nango, every 15 minutes)')} />
      <div style={{ marginLeft: 26, maxWidth: 360 }}>
        <Input value={org ?? d.linkedin_org} onChange={setOrg} onBlur={() => org !== null && org !== d.linkedin_org && save({ linkedin_org: org })} placeholder={t('Organisation ID, e.g. 12345678')} aria-label={t('LinkedIn organisation')} />
        {!src.linkedin.available && <div className="muted small">{t('No active LinkedIn connection under Apps → Nango.')}</div>}
      </div>
      {(d.last_poll_at || d.last_error) && (
        <p className="muted small">
          {d.last_poll_at && t('Last fetched {when}', { when: dt(d.last_poll_at) })}
          {d.last_error && <span style={{ color: 'var(--red)' }}> · {d.last_error}</span>}
        </p>
      )}
    </div>
  );
}
