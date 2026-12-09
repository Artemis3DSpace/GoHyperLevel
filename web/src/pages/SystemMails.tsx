import { useState } from 'react';
import { api, dt } from '../api';
import { useT } from '../i18n';
import { Badge, Field, Input, Modal, Textarea, act, confirmAsk, useLoad } from '../ui';

/** Agentur → Branding: own wording for the system mails (modules/system-mails.ts, docs/saas.md#system-mails; slot "agency.branding"). */
export function SystemMailsCard() {
  const t = useT('gaps');
  const list = useLoad(() => api.get<any[]>('/api/agency/system-mails'), []);
  const [edit, setEdit] = useState<any>(null);
  if (!list.data) return null;
  const save = async () => {
    if (!edit) return;
    if (await act(() => api.put(`/api/agency/system-mails/${edit.key}`, { subject: edit.subject, body: edit.body }), t('Saved'))) {
      setEdit(null);
      list.reload();
    }
  };
  return (
    <div className="card" data-tour="system-mails">
      <h2 style={{ marginTop: 0 }}>{t('System mail texts')}</h2>
      <p className="muted small">{t('Invitation, sign-in link and welcome mail in your own words. Without your version the standard text is used.')}</p>
      <table className="t">
        <tbody>
          {list.data.map((m) => (
            <tr key={m.key}>
              <td>
                {t(m.label)} {m.custom ? <Badge tone="blue">{t('own text')}</Badge> : <Badge>{t('Default')}</Badge>}
                {m.updated_at && <div className="muted small">{dt(m.updated_at)}</div>}
              </td>
              <td style={{ textAlign: 'right' }}>
                <div className="actions" style={{ justifyContent: 'flex-end' }}>
                  <button className="btn small secondary" onClick={() => setEdit({ ...m, subject: m.subject || m.default_subject, body: m.body || m.default_body })}>
                    {t('Customise')}
                  </button>
                  {m.custom && (
                    <button className="btn small secondary" onClick={async () => confirmAsk(t('Use the standard text again?')) && (await act(() => api.del(`/api/agency/system-mails/${m.key}`))) && list.reload()}>
                      {t('Default')}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {edit && (
        <Modal
          title={t(edit.label)}
          onClose={() => setEdit(null)}
          wide
          footer={
            <button className="btn" disabled={!edit.subject.trim() || !edit.body.includes('{{link}}')} onClick={save}>
              {t('Save')}
            </button>
          }
        >
          <Field label={t('Subject')}>
            <Input value={edit.subject} onChange={(v) => setEdit({ ...edit, subject: v })} />
          </Field>
          <Field label={t('Text')} hint={t('Placeholders: {list} – {{link}} must be in the text.', { list: edit.vars.map((v: string) => `{{${v}}}`).join(', ') })}>
            <Textarea rows={10} value={edit.body} onChange={(v) => setEdit({ ...edit, body: v })} />
          </Field>
        </Modal>
      )}
    </div>
  );
}
