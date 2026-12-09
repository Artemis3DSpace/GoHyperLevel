import { Check, Field, Select } from '../ui';
import { useT } from '../i18n';

/** Form settings → Einwilligung: whether a form collects an opt-in for advertising, with which field, purposes and Double-Opt-in. */

// German labels (message ids of the forms catalog), shown through t()
const PURPOSES: [string, string][] = [['newsletter', 'Newsletter'], ['marketing', 'Advertising & offers']];

export function FormConsentSetting({ s, setS, fields }: { s: any; setS: (patch: any) => void; fields: any[] }) {
  const t = useT('forms');
  const c = s.consent ?? {};
  const set = (patch: any) => setS({ consent: { ...c, ...patch } });
  const consentFields = fields.filter((f) => f.type === 'consent');
  const purposes: string[] = c.purposes?.length ? c.purposes : ['newsletter'];
  const channels: string[] = c.channels ?? [];
  const toggle = (list: string[], v: string, on: boolean) => (on ? [...new Set([...list, v])] : list.filter((x) => x !== v));
  return (
    <div className="card" style={{ margin: '12px 0' }} data-tour="form-consent">
      <strong>{t('Consent to advertising')}</strong>
      <p className="muted small">
        {t('Only when this is on does a submission count as consent to newsletters or advertising – and only if the person ticked the “Consent” field themselves. The field’s text is stored as proof with time, source and shortened IP. The usual tick box “I agree to the processing of my data” is not enough for this.')}
      </p>
      <Check checked={!!c.marketing} onChange={(v) => set({ marketing: v })} label={t('This form collects consent to email advertising')} tour="form-consent-on" />
      {c.marketing && (
        <>
          {!consentFields.length && <p className="muted small" style={{ color: 'var(--red, #b91c1c)' }}>{t('The form has no field of the type “Consent (GDPR)” yet – without this field nothing is stored. Add one under “Fields” and word the advertising text, e.g. “I would like to receive the newsletter and can unsubscribe at any time.”')}</p>}
          {consentFields.length > 1 && (
            <Field label={t('Which field is the advertising consent?')}>
              <Select value={c.field ?? ''} onChange={(v) => set({ field: v })} placeholder={t('The first consent field')} options={consentFields.map((f) => [f.name, f.label.length > 70 ? `${f.label.slice(0, 70)}…` : f.label] as [string, string])} />
            </Field>
          )}
          <Field label={t('For what')}>
            <div>
              {PURPOSES.map(([k, l]) => (
                <Check key={k} checked={purposes.includes(k)} onChange={(v) => set({ purposes: toggle(purposes, k, v) })} label={t(l)} />
              ))}
            </div>
          </Field>
          <Field label={t('Also for')} hint={t('For this the person needs a phone number in the form. The field’s text should name the channel.')}>
            <div>
              <Check checked={channels.includes('sms')} onChange={(v) => set({ channels: toggle(channels, 'sms', v) })} label={t('SMS advertising')} />
              <Check checked={channels.includes('whatsapp')} onChange={(v) => set({ channels: toggle(channels, 'whatsapp', v) })} label={t('WhatsApp advertising')} />
            </div>
          </Field>
          <Field label={t('Double opt-in')} hint={t('A confirmation email with a link before the consent applies. The default is under Settings → Consent & legal.')}>
            <Select value={c.doi ?? 'inherit'} onChange={(v) => set({ doi: v })} options={[['inherit', t('As in the settings')], ['on', t('Always require')], ['off', t('Do not require')]]} />
          </Field>
        </>
      )}
    </div>
  );
}
