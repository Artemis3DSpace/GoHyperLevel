import { useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { useT } from '../i18n';
import { Badge, Field, Input, Modal, Select, act, confirmAsk, useLoad } from '../ui';

/**
 * Einstellungen → Telefonie: your own existing number as caller ID (modules/caller-ids.ts – Twilio Verified Caller IDs). Adding a
 * number starts Twilio's verification call; the code shown here is typed in on that call. The default caller ID applies to the
 * browser phone, the power dialer, click-to-call and outbound AI calls. Slot "telephony.settings".
 */

export function CallerIdsCard() {
  const t = useT('callerids');
  const data = useLoad(() => api.get<any>('/api/caller-ids').catch(() => null), []);
  const [add, setAdd] = useState<null | { number: string; name: string; code?: string; id?: string }>(null);
  if (!data.data) return null;
  const d = data.data;
  const verified: string[] = d.caller_ids.filter((c: any) => c.status === 'verified').map((c: any) => c.number);
  const start = async () => {
    if (!add) return;
    const r = await act(() => api.post('/api/caller-ids', { number: add.number, name: add.name }));
    if (!r) return;
    data.reload();
    setAdd({ ...add, code: r.validation_code, id: r.id });
  };
  const check = async (id: string) => {
    const r = await act(() => api.post(`/api/caller-ids/${id}/check`));
    if (r) data.reload();
    return r;
  };
  return (
    <div className="card" data-tour="caller-ids">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>
          <Icon name="callOut" size={18} /> {t('Your own number as caller ID')}
        </h2>
        <button className="btn small" disabled={!d.telephony_ready} onClick={() => setAdd({ number: '', name: '' })}>
          + {t('Verify number')}
        </button>
      </div>
      <p className="muted small">{t('Call with your existing landline or mobile number instead of the Twilio number: Twilio calls the number once and you type the code shown. Applies to the browser phone, power dialer, click-to-call and AI calls. Inbound calls to that number work as before.')}</p>
      <Field label={t('Default caller ID')}>
        <Select
          value={d.default_set}
          onChange={async (v) => (await act(() => api.put('/api/caller-ids/default', { number: v }), t('Saved'))) && data.reload()}
          options={[['', t('First Twilio number ({n})', { n: d.twilio_numbers[0] ?? '–' })], ...[...d.twilio_numbers, ...verified].map((n: string) => [n, n] as [string, string])]}
        />
      </Field>
      {d.caller_ids.length > 0 && (
        <table className="t">
          <thead>
            <tr>
              <th>{t('Number')}</th>
              <th>{t('Status')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {d.caller_ids.map((c: any) => (
              <tr key={c.id}>
                <td>
                  {c.number} {c.name && c.name !== c.number && <span className="muted small">{c.name}</span>}
                </td>
                <td>
                  {c.status === 'verified' ? <Badge tone="green">{t('confirmed')}</Badge> : c.status === 'pending' ? <Badge tone="yellow">{t('waiting for code {code}', { code: c.validation_code })}</Badge> : <Badge tone="red">{t('failed')}</Badge>}
                  {c.verified_at && <div className="muted small">{dt(c.verified_at)}</div>}
                  {c.error && <div className="muted small">{c.error}</div>}
                </td>
                <td>
                  <div className="actions" style={{ justifyContent: 'flex-end' }}>
                    {c.status !== 'verified' && (
                      <button className="btn small secondary" onClick={() => check(c.id)}>
                        {t('Check')}
                      </button>
                    )}
                    <button className="btn small secondary" aria-label={t('Remove {n}', { n: c.number })} onClick={async () => confirmAsk(t('Remove {n} as caller ID?', { n: c.number })) && (await act(() => api.del(`/api/caller-ids/${c.id}`))) && data.reload()}>
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {add && (
        <Modal
          title={t('Verify your own number')}
          onClose={() => setAdd(null)}
          footer={
            add.code ? (
              <button className="btn" onClick={async () => (await check(add.id!))?.status === 'verified' && setAdd(null)}>
                {t('I have entered the code')}
              </button>
            ) : (
              <button className="btn" disabled={!add.number.trim()} onClick={start}>
                <Icon name="phone" size={14} /> {t('Start verification call')}
              </button>
            )
          }
        >
          {add.code ? (
            <>
              <p>{t('Twilio is calling {n} now. Pick up and type this code:', { n: add.number })}</p>
              <p className="caller-code" style={{ fontSize: 32, fontWeight: 700, letterSpacing: 6, textAlign: 'center' }} aria-live="polite">
                {add.code}
              </p>
              <p className="muted small">{t('Then the number can be chosen as caller ID. If no call came, close the window and start again.')}</p>
            </>
          ) : (
            <>
              <Field label={t('Number')} hint={t('In the format +49…; the number has to be reachable right now.')}>
                <Input value={add.number} onChange={(v) => setAdd({ ...add, number: v })} placeholder="+4930…" inputMode="tel" autoFocus />
              </Field>
              <Field label={t('Label (optional)')}>
                <Input value={add.name} onChange={(v) => setAdd({ ...add, name: v })} placeholder={t('e.g. Office')} />
              </Field>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
