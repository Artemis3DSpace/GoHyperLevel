import { useEffect, useState } from 'react';
import { api } from '../api';
import { Check, Field, Input, Spinner, act, useLoad } from '../ui';
import { useT } from '../i18n';

/**
 * "Book appointments" for the KI-Assistent's website chat bot, and which calendars the AI may book at all (also the agents at the safety
 * level "Book appointments" and MCP). Paid calendars and ones with required questions are never offered – they go through the booking page.
 */
export function AiBookingSettings() {
  const t = useT('calview');
  const d = useLoad(() => api.get<any>('/api/ai-booking/settings'), []);
  const [s, setS] = useState<any>(null);
  useEffect(() => {
    if (d.data) setS(d.data.settings);
  }, [d.data]);
  if (!d.data || !s) return d.error ? <p className="muted">{d.error}</p> : <Spinner />;
  const cals: { id: string; name: string; active: boolean; bookable: boolean }[] = d.data.calendars;
  const all = !s.calendars.length;
  const save = async () => {
    const r = await act(() => api.put('/api/ai-booking/settings', s), t('Saved'));
    if (r) d.setData(r);
  };
  return (
    <div className="card" data-tour="ai-booking">
      <h2>{t('Book appointments')}</h2>
      <p className="muted small">
        {t(
          'The bot looks up free times by the same rules as the booking page and the AI phone agent, and books only once the visitor has confirmed a time and given their name and e-mail. The confirmation in the chat carries links to reschedule and to cancel.',
        )}
      </p>
      <Check checked={!!s.chat_bot} onChange={(v) => setS({ ...s, chat_bot: v })} label={t('The website chat bot may book appointments (“Book appointments”)')} />
      <Field
        label={t('Calendars the AI may book')}
        hint={t('Also applies to AI agents with the safety level “Book appointments” and to MCP. The AI never books paid calendars or ones with required questions.')}
      >
        <div className="cv-fcal">
          <Check checked={all} onChange={(v) => setS({ ...s, calendars: v ? [] : cals.filter((c) => c.bookable).map((c) => c.id) })} label={t('All suitable calendars')} />
          {!all &&
            cals.map((c) => (
              <Check
                key={c.id}
                checked={s.calendars.includes(c.id)}
                onChange={(v) => setS({ ...s, calendars: v ? [...s.calendars, c.id] : s.calendars.filter((x: string) => x !== c.id) })}
                label={
                  <>
                    {c.name}
                    {!c.bookable && <span className="muted small"> – {c.active ? t('booking page only') : t('inactive')}</span>}
                  </>
                }
              />
            ))}
        </div>
      </Field>
      <Field label={t('Most bookings per contact and day')}>
        <Input type="number" min={1} max={10} value={s.per_contact_day} onChange={(v) => setS({ ...s, per_contact_day: Number(v) || 1 })} />
      </Field>
      <button className="btn" onClick={save}>
        {t('Save')}
      </button>
    </div>
  );
}
