import { useState } from 'react';
import { api, dt } from '../api';
import { useT } from '../i18n';
import { MoreFields } from '../areas/fields';
import { Badge, Check, Field, Input, Modal, Textarea, act, confirmAsk, toast, useLoad } from '../ui';

/**
 * Bewertungen → Video-Testimonials (modules/video-testimonials.ts, docs/reputation.md#video-testimonials; slot "reviews.panel"):
 * the collect page's link, the incoming videos (play, approve, reject, delete) and the embed code of the video wall.
 */

export function VideoTestimonialsPanel() {
  const t = useT('gaps');
  const data = useLoad(() => api.get<any>('/api/video-testimonials').catch(() => null), []);
  const [play, setPlay] = useState<any>(null);
  const [page, setPage] = useState<any>(null);
  if (!data.data) return null;
  const { page: p, items } = data.data;
  const status = async (id: string, s: string) => (await act(() => api.patch(`/api/video-testimonials/${id}`, { status: s }))) && data.reload();
  const label: Record<string, string> = { pending: t('new'), approved: t('approved'), rejected: t('rejected') };
  const copy = (s: string) => navigator.clipboard?.writeText(s).then(() => toast(t('Copied')));
  const embed = `<iframe src="${p.wall_url}" style="width:100%;min-height:480px;border:0" title="Testimonials" loading="lazy"></iframe>`; // i18n-ignore
  return (
    <div className="card" data-tour="video-testimonials">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>{t('Video testimonials')}</h2>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn small secondary" onClick={() => copy(p.url)}>
            {t('Copy collect page link')}
          </button>
          <button className="btn small secondary" onClick={() => setPage({ ...p })}>
            {t('Customise page')}
          </button>
        </div>
      </div>
      <p className="muted small">
        {t('Customers record a short video on their phone. It appears on the video wall only after you approve it.')}{' '}
        {!p.active && <Badge tone="yellow">{t('Collect page off')}</Badge>}
      </p>
      {items.length === 0 ? (
        <p className="muted small">{t('No videos yet – send the link after a successful job.')}</p>
      ) : (
        <table className="t">
          <tbody>
            {items.map((v: any) => (
              <tr key={v.id}>
                <td>
                  <strong>{v.name}</strong> <Badge tone={v.status === 'approved' ? 'green' : v.status === 'rejected' ? 'red' : 'yellow'}>{label[v.status] ?? v.status}</Badge>
                  {v.text && <div className="small">{v.text}</div>}
                  <div className="muted small">
                    {dt(v.created_at)} · {(v.size / 1048576).toFixed(1)} MB
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div className="actions" style={{ justifyContent: 'flex-end' }}>
                    <button className="btn small secondary" onClick={() => setPlay(v)}>
                      ▶ {t('View')}
                    </button>
                    {v.status !== 'approved' && (
                      <button className="btn small" onClick={() => status(v.id, 'approved')}>
                        {t('Approve')}
                      </button>
                    )}
                    {v.status !== 'rejected' && (
                      <button className="btn small secondary" onClick={() => status(v.id, 'rejected')}>
                        {t('Reject')}
                      </button>
                    )}
                    <button className="btn small secondary" aria-label={t('Delete video')} onClick={async () => confirmAsk(t('Delete {n}’s video for good?', { n: v.name })) && (await act(() => api.del(`/api/video-testimonials/${v.id}`))) && data.reload()}>
                      ✕
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <MoreFields id="video-testimonials-embed" label={t('Embed the video wall')}>
        <p className="small muted">{t('Shows every approved video – as an iframe on any website.')}</p>
        <pre className="small" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{embed}</pre>
        <button className="btn small secondary" onClick={() => copy(embed)}>
          {t('Copy code')}
        </button>
      </MoreFields>
      {play && (
        <Modal title={play.name} onClose={() => setPlay(null)}>
          <video controls autoPlay playsInline src={play.video_url} style={{ width: '100%', borderRadius: 8, background: '#000' }} />
          {play.email && <p className="small muted">{play.email}</p>}
        </Modal>
      )}
      {page && (
        <Modal
          title={t('Customise collect page')}
          onClose={() => setPage(null)}
          footer={
            <button className="btn" onClick={async () => (await act(() => api.put('/api/video-testimonials/page', { title: page.title, intro: page.intro, thank_you: page.thank_you, active: page.active }), t('Saved'))) && (setPage(null), data.reload())}>
              {t('Save')}
            </button>
          }
        >
          <Field label={t('Heading')}>
            <Input value={page.title} onChange={(v) => setPage({ ...page, title: v })} />
          </Field>
          <Field label={t('Introduction')}>
            <Textarea rows={3} value={page.intro} onChange={(v) => setPage({ ...page, intro: v })} />
          </Field>
          <MoreFields id="video-testimonials-page" values={[page.thank_you]}>
            <Field label={t('Thank-you text')}>
              <Input value={page.thank_you} onChange={(v) => setPage({ ...page, thank_you: v })} />
            </Field>
          </MoreFields>
          <Check checked={page.active} onChange={(v) => setPage({ ...page, active: v })} label={t('Collect page accepts videos')} />
        </Modal>
      )}
    </div>
  );
}
