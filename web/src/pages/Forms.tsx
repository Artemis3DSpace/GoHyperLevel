import { useState } from 'react';
import { Icon } from '../icons';
import { api, currentLocation, dt, name } from '../api';
import { act, Check, CodeBox, confirmAsk, Empty, Field, Input, Link, Modal, navigate, PageHead, pressable, Select, Spinner, Tabs, TagInput, Textarea, useLoad } from '../ui';
import { useTags } from '../tags';
import { FormConsentSetting } from './FormConsent';
import { FormTicketSetting } from './HelpdeskSettings';
import { Later, PageSuspense, lazyPages } from '../lazy';
import { useT } from '../i18n';
import { MoreFields } from '../areas/fields';
import { WordPressPluginCard } from './WordPressPlugin';
import { useIntent } from '../onboarding/plan';

// Typeform depth (field options, jumps, templates, design, scoring, analytics) loads when the editor needs it.
const { FieldOptions, JumpsEditor, TemplateGallery } = lazyPages(() => import('./FormFields'), 'FieldOptions', 'JumpsEditor', 'TemplateGallery');
// Company/deal/object mapping of a field (behind "More fields" in Einfach-Modus).
const { FormMapPicker } = lazyPages(() => import('./FormMapping'), 'FormMapPicker');
const { FlowPanel, ScoringPanel, DesignPanel, SecurityPanel, FormAnalytics, SubmissionExtras } = lazyPages(() => import('./FormDesign'), 'FlowPanel', 'ScoringPanel', 'DesignPanel', 'SecurityPanel', 'FormAnalytics', 'SubmissionExtras');

// German labels (message ids of the forms catalog), shown through t()
const TYPES: [string, string][] = [
  ['text', 'Text'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['textarea', 'Multi-line'],
  ['select', 'Choice (dropdown)'],
  ['radio', 'Choice (radio)'],
  ['checkbox', 'Checkbox(es)'],
  ['date', 'Date'],
  ['number', 'Number'],
  ['consent', 'Consent (GDPR)'],
  ['file', 'File upload'],
  ['hidden', 'Hidden field'],
  ['heading', 'Heading'],
  ['page_break', '— Page break (survey) —'],
  ['rating', 'Rating (stars)'],
  ['nps', 'Recommendation (NPS 0–10)'],
  ['scale', 'Scale / slider'],
  ['picture_choice', 'Picture choice'],
  ['ranking', 'Ranking (sort)'],
  ['date_range', 'Date range (from – to)'],
  ['signature', 'Signature'],
  ['payment', 'Payment (Stripe)'],
  ['calculator', 'Calculator (computed result)'],
];
const ONLY_NAMED = ['rating', 'nps', 'scale', 'signature', 'date_range', 'ranking', 'picture_choice', 'payment', 'calculator'];
function Answer({ v }: { v: any }) {
  const t = useT('forms');
  const text = Array.isArray(v) ? v.join(', ') : String(v);
  if (!/\/api\/form-files\//.test(text)) return <>{text}</>;
  return (
    <>
      {text.split('\n').map((u, i) => (
        <a key={i} href={u} target="_blank" rel="noreferrer" style={{ marginRight: 8 }}>
          <Icon name="file" size={13} /> {t('File')} {i + 1}
        </a>
      ))}
    </>
  );
}

const OPS: [string, string][] = [
  ['eq', 'is'],
  ['neq', 'is not'],
  ['contains', 'contains'],
  ['gt', 'is greater than'],
  ['gte', 'is at least'],
  ['lt', 'is less than'],
  ['lte', 'is at most'],
  ['filled', 'is filled in'],
  ['empty', 'is empty'],
];

function ShowIf({ field, fields, onChange }: { field: any; fields: any[]; onChange: (v: any) => void }) {
  const t = useT('forms');
  const c = field.show_if;
  const others = fields.filter((x) => x.id !== field.id && !['heading', 'page_break', 'file', 'signature', 'payment', 'calculator'].includes(x.type));
  const src = others.find((x) => x.name === c?.field);
  if (!c)
    return (
      <p>
        <button className="btn small secondary" disabled={!others.length} onClick={() => onChange({ field: others[0]?.name, op: 'eq', value: others[0]?.options?.[0] ?? '' })}>
          {t('+ Only show if…')}
        </button>
      </p>
    );
  return (
    <Field label={t('Only show if')}>
      <div className="row" style={{ alignItems: 'center' }}>
        <Select value={c.field} onChange={(v) => onChange({ ...c, field: v })} options={others.map((x) => [x.name, x.label || x.name])} />
        <Select value={c.op} onChange={(v) => onChange({ ...c, op: v })} options={OPS.map(([k, l]) => [k, t(l)] as [string, string])} />
        {!['filled', 'empty'].includes(c.op) &&
          (src?.options?.length ? (
            <Select value={c.value} onChange={(v) => onChange({ ...c, value: v })} options={src.options} />
          ) : (
            <Input value={c.value} onChange={(v) => onChange({ ...c, value: v })} placeholder={t('Value')} />
          ))}
        <button className="btn small secondary" onClick={() => onChange(null)} title={t('Remove condition')}>
          ✕
        </button>
      </div>
    </Field>
  );
}

const MAP: [string, string][] = [
  ['first_name', 'Contact: first name'],
  ['last_name', 'Contact: last name'],
  ['name', 'Contact: full name'],
  ['email', 'Contact: email'],
  ['phone', 'Contact: phone'],
  ['company', 'Contact: company'],
  ['address', 'Contact: address'],
  ['city', 'Contact: city'],
  ['postal_code', 'Contact: postcode'],
  ['website', 'Contact: website'],
];

export function Forms() {
  const t = useT('forms');
  const forms = useLoad(() => api.get<any[]>('/api/forms'), []);
  const [modal, setModal] = useState(false);
  // `?gallery=1` (welcome wizard, "First steps"): start from a template
  const galleryNow = useIntent('gallery');
  const [gallery, setGallery] = useState(galleryNow);
  const [n, setN] = useState('');
  const [kind, setKind] = useState('form');
  return (
    <>
      <PageHead title={t('Forms & surveys')} sub={t('Leads go straight into the CRM and start workflows')}>
        <button className="btn secondary" data-tour="forms-templates" onClick={() => setGallery(true)}>
          {t('Templates')}
        </button>
        <button className="btn" data-tour="forms-new" onClick={() => setModal(true)}>
          {t('+ Form')}
        </button>
      </PageHead>
      {forms.loading && !forms.data ? (
        <Spinner />
      ) : forms.data?.length ? (
        <div className="table-wrap" data-tour="forms-list">
          <table className="t">
            <thead>
              <tr>
                <th>Name</th>
                <th>{t('Type')}</th>
                <th>{t('Fields')}</th>
                <th>{t('Submissions')}</th>
                <th>{t('Changed')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {forms.data.map((f) => (
                <tr key={f.id} className="click" {...pressable(() => navigate(`forms/${f.id}`))}>
                  <td>
                    <strong>{f.name}</strong>
                  </td>
                  <td>{f.kind === 'survey' ? t('Survey') : t('Form')}</td>
                  <td>{f.fields.length}</td>
                  <td>{f.submissions}</td>
                  <td className="muted">{dt(f.updated_at)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <a className="btn small secondary" href={f.url} target="_blank" rel="noreferrer">
                      {t('Open ↗')}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty learn action={<><button className="btn" onClick={() => setGallery(true)}>{t('Start from a template')}</button> <button className="btn secondary" onClick={() => setModal(true)}>{t('Blank form')}</button></>}>{t('No forms yet. There are more than twenty ready-made templates – from a contact form to an NPS survey and a quiz to a quote request.')}</Empty>
      )}
      {gallery && (
        <PageSuspense>
          <TemplateGallery onClose={() => setGallery(false)} />
        </PageSuspense>
      )}
      {modal && (
        <Modal
          title={t('New form')}
          onClose={() => setModal(false)}
          footer={
            <button
              className="btn"
              onClick={async () => {
                const f = await act(() => api.post('/api/forms', { name: n || t('Contact form'), kind }));
                if (f) navigate(`forms/${f.id}`);
              }}
            >
              {t('Create')}
            </button>
          }
        >
          <Field label="Name" tour="form-name">
            <Input value={n} onChange={setN} placeholder={t('Contact form')} autoFocus />
          </Field>
          <Field label={t('Type')} tour="form-kind">
            <Select value={kind} onChange={setKind} options={[['form', t('Form')], ['survey', t('Survey (multi-step)')]]} />
          </Field>
        </Modal>
      )}
      <WordPressPluginCard />
    </>
  );
}

export function FormEditor({ id }: { id: string }) {
  const t = useT('forms');
  const form = useLoad(() => api.get(`/api/forms/${id}`), [id]);
  const subs = useLoad(() => api.get<any[]>(`/api/forms/${id}/submissions`), [id]);
  const fields = useLoad(() => api.get<any[]>('/api/custom-fields'), []);
  const pipelines = useLoad(() => api.get<any[]>('/api/pipelines'), []);
  const tags = useTags();
  const [tab, setTab] = useState('fields');
  const [sel, setSel] = useState(0);
  const [preview, setPreview] = useState(0);
  if (!form.data) return <Spinner />;
  const f = form.data;
  const set = (patch: any) => form.setData({ ...f, ...patch });
  const setField = (i: number, patch: any) => set({ fields: f.fields.map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)) });
  const s = f.settings ?? {};
  const setS = (patch: any) => set({ settings: { ...s, ...patch } });
  const save = async () => {
    const r = await act(() => api.patch(`/api/forms/${id}`, { name: f.name, fields: f.fields, settings: f.settings }), t('Saved'));
    if (r) {
      form.setData(r);
      setPreview(preview + 1);
    }
  };
  const field = f.fields[sel];
  const mapOptions: [string, string][] = [...MAP.map(([k, l]) => [k, t(l)] as [string, string]), ...(fields.data ?? []).map((c: any) => [`custom.${c.key}`, t('Custom field: {label}', { label: c.label })] as [string, string])];
  const move = (i: number, dir: number) => {
    const a = [...f.fields];
    [a[i], a[i + dir]] = [a[i + dir], a[i]];
    set({ fields: a });
    setSel(i + dir);
  };
  const pipe = pipelines.data?.find((p) => p.id === s.pipeline_id);

  return (
    <>
      <PageHead title={f.name}>
        <Link to="forms" className="btn secondary">
          {t('← Forms')}
        </Link>
        <button className="btn danger" onClick={async () => confirmAsk(t('Delete the form?')) && (await act(() => api.del(`/api/forms/${id}`))) && navigate('forms')}>
          {t('Delete')}
        </button>
        <button className="btn" data-tour="form-save" onClick={save}>
          {t('Save')}
        </button>
      </PageHead>
      <Tabs tabs={[['fields', t('Fields')], ['design', t('Design & flow')], ['logic', t('Points & result')], ['settings', t('Settings')], ['analytics', t('Analytics')], ['share', t('Share / embed')], ['subs', t('Submissions ({n})', { n: subs.data?.length ?? 0 })]]} value={tab} onChange={setTab} />
      {tab === 'fields' && (
        <div className="builder">
          <div>
            <div className="blocklist" data-tour="form-fields">
              {f.fields.map((x: any, i: number) => (
                <div key={x.id + i} className={`blk${i === sel ? ' on' : ''}`} {...pressable(() => setSel(i))}>
                  <span className="grow">
                    {x.type === 'page_break' ? t('— Page break —') : x.label || x.name} <span className="muted small">{t(TYPES.find((ty) => ty[0] === x.type)?.[1] ?? '')}</span>
                  </span>
                  <button className="icon-btn" disabled={!i} onClick={(e) => (e.stopPropagation(), move(i, -1))} aria-label={t('Up')}>
                    ↑
                  </button>
                  <button className="icon-btn" disabled={i === f.fields.length - 1} onClick={(e) => (e.stopPropagation(), move(i, 1))} aria-label={t('Down')}>
                    ↓
                  </button>
                </div>
              ))}
            </div>
            <button className="btn small secondary" data-tour="form-add-field" onClick={() => (set({ fields: [...f.fields, { id: `f${Date.now()}`, type: 'text', label: t('New field'), name: `field_${f.fields.length + 1}` }] }), setSel(f.fields.length))}>
              {t('+ Field')}
            </button>
            {field && (
              <div className="card" style={{ marginTop: 12 }}>
                <Field label={t('Type')}>
                  <Select value={field.type} onChange={(v) => setField(sel, { type: v })} options={TYPES.map(([k, l]) => [k, t(l)] as [string, string])} />
                </Field>
                {field.type !== 'page_break' && (
                  <Field label={field.type === 'heading' ? t('Text') : t('Label')}>
                    <Input value={field.label} onChange={(v) => setField(sel, { label: v })} />
                  </Field>
                )}
                {!['page_break', 'heading'].includes(field.type) && (
                  <>
                    <Field label={t('Save to')} hint={t('Contact field, custom field – or only in the submission')}>
                      <Select value={mapOptions.some((m) => m[0] === field.name) ? field.name : ''} onChange={(v) => setField(sel, { name: v || `field_${sel + 1}` })} placeholder={t('Submission only')} options={mapOptions} />
                    </Field>
                    {['select', 'radio', 'checkbox', 'ranking', 'picture_choice'].includes(field.type) && (
                      <Field label={t('Options (one per line)')}>
                        <Textarea value={(field.options ?? []).join('\n')} onChange={(v) => setField(sel, { options: v.split('\n') })} />
                      </Field>
                    )}
                    {field.type === 'hidden' && (
                      <Field label={t('Value')}>
                        <Input value={field.value} onChange={(v) => setField(sel, { value: v })} />
                      </Field>
                    )}
                    {!['calculator', 'payment'].includes(field.type) && <Check checked={!!field.required} onChange={(v) => setField(sel, { required: v })} label={t('Required field')} />}
                    <PageSuspense key={field.id}>
                      <FieldOptions field={field} setField={(p) => setField(sel, p)} capabilities={f.capabilities} fields={f.fields} variables={s.variables} />
                    </PageSuspense>
                  </>
                )}
                {field.type !== 'page_break' && (
                  // Einfach-Modus: placeholder, key, conditions and jumps of the field behind one toggle
                  <MoreFields key={field.id} id="form-field" values={[field.type !== 'hidden' && field.placeholder, field.show_if, field.jumps, s.mapping?.fields?.[field.id]]}>
                    {!['heading'].includes(field.type) && !mapOptions.some((m) => m[0] === field.name) && (
                      <Field label={t('Field key')}>
                        <Input value={field.name} onChange={(v) => setField(sel, { name: v })} />
                      </Field>
                    )}
                    {!['heading', 'hidden'].includes(field.type) && !ONLY_NAMED.includes(field.type) && (
                      <Field label={field.type === 'file' ? t('Allowed file types (empty = images, PDF, Office, ZIP)') : t('Placeholder')}>
                        <Input value={field.placeholder} onChange={(v) => setField(sel, { placeholder: v })} />
                      </Field>
                    )}
                    {!['heading'].includes(field.type) && (
                      <PageSuspense key={`m${field.id}`}>
                        <FormMapPicker formId={id} field={field} s={s} setS={setS} />
                      </PageSuspense>
                    )}
                    <ShowIf field={field} fields={f.fields} onChange={(show_if) => setField(sel, { show_if })} />
                    <PageSuspense key={`j${field.id}`}>
                      <JumpsEditor field={field} index={sel} fields={f.fields} mode={s.mode === 'typeform' ? 'typeform' : 'classic'} onChange={(jumps) => setField(sel, { jumps })} />
                    </PageSuspense>
                  </MoreFields>
                )}
                <button className="btn small danger" onClick={() => (set({ fields: f.fields.filter((_: any, j: number) => j !== sel) }), setSel(Math.max(0, sel - 1)))}>
                  {t('Remove field')}
                </button>
              </div>
            )}
          </div>
          <div>
            <p className="muted small">{t('Preview (updated after saving)')}</p>
            <iframe key={preview} className="preview-frame" data-tour="form-preview" src={`/f/${id}`} title={t('Preview')} />
          </div>
        </div>
      )}
      {tab === 'design' && (
        <PageSuspense key="design">
          <div style={{ display: 'grid', gap: 14 }}>
            <FlowPanel s={s} setS={setS} />
            <DesignPanel f={f} s={s} setS={setS} previewKey={preview} />
          </div>
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn" onClick={save}>
              {t('Save')}
            </button>
          </div>
        </PageSuspense>
      )}
      {tab === 'logic' && (
        <PageSuspense key="logic">
          <div style={{ maxWidth: 820 }}>
            <ScoringPanel s={s} setS={setS} fields={f.fields} />
            <div className="actions" style={{ marginTop: 12 }}>
              <button className="btn" onClick={save}>
                {t('Save')}
              </button>
            </div>
          </div>
        </PageSuspense>
      )}
      {tab === 'analytics' && (
        <PageSuspense key="analytics">
          <FormAnalytics id={id} />
        </PageSuspense>
      )}
      {tab === 'settings' && (
        <div className="card" style={{ maxWidth: 720 }}>
          <Field label={t('Name (internal)')}>
            <Input value={f.name} onChange={(v) => set({ name: v })} />
          </Field>
          <Field label={t('Heading (public)')}>
            <Input value={s.title} onChange={(v) => setS({ title: v })} />
          </Field>
          <Field label={t('Thank-you text')}>
            <Textarea value={s.thank_you} onChange={(v) => setS({ thank_you: v })} />
          </Field>
          <Field label={t('Tags for new leads')}>
            <TagInput value={s.tags ?? []} onChange={(v) => setS({ tags: v })} suggestions={tags} />
          </Field>
          <Check checked={s.notify_team !== false} onChange={(v) => setS({ notify_team: v })} label={t('Notify the team by email on every submission')} />
          <MoreFields id="form-settings" values={[s.description, s.submit_text !== 'Absenden' && s.submit_text, s.color, s.redirect_url, s.pipeline_id, s.notify_email, s.consent, s.create_ticket]}>
            <Field label={t('Description')}>
              <Textarea value={s.description} onChange={(v) => setS({ description: v })} />
            </Field>
            <div className="grid2">
              <Field label={t('Button text')}>
                <Input value={s.submit_text} onChange={(v) => setS({ submit_text: v })} />
              </Field>
              <Field label={t('Colour')}>
                <input type="color" value={s.color || '#2563eb'} onChange={(e) => setS({ color: e.target.value })} />
              </Field>
            </div>
            <Field label={t('…or redirect to')}>
              <Input value={s.redirect_url} onChange={(v) => setS({ redirect_url: v })} placeholder="https://…" />
            </Field>
            <div className="grid2">
              <Field label={t('Create opportunity in')}>
                <Select value={s.pipeline_id} onChange={(v) => setS({ pipeline_id: v, stage_id: '' })} placeholder={t('– none –')} options={(pipelines.data ?? []).map((p) => [p.id, p.name])} />
              </Field>
              {pipe && (
                <Field label={t('Stage')}>
                  <Select value={s.stage_id} onChange={(v) => setS({ stage_id: v })} options={pipe.stages.map((x: any) => [x.id, x.name])} />
                </Field>
              )}
            </div>
            {s.notify_team !== false && (
              <Field label={t('Notify (empty = company email)')}>
                <Input value={s.notify_email} onChange={(v) => setS({ notify_email: v })} />
              </Field>
            )}
            <FormConsentSetting s={s} setS={setS} fields={f.fields} />
            <FormTicketSetting s={s} setS={setS} />
          </MoreFields>
          <button className="btn" onClick={save}>
            {t('Save')}
          </button>
        </div>
      )}
      {tab === 'settings' && (
        <div style={{ maxWidth: 720, marginTop: 14 }}>
          <MoreFields id="form-security" label={t('Spam protection')} values={[s.captcha?.enabled]}>
            <PageSuspense key="security">
              <SecurityPanel s={s} setS={setS} onKeys={() => void form.reload()} />
            </PageSuspense>
          </MoreFields>
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn" onClick={save}>
              {t('Save')}
            </button>
          </div>
        </div>
      )}
      {tab === 'share' && (
        <div className="card" style={{ maxWidth: 820 }} data-tour="form-share">
          <Field label={t('Direct link')}>
            <CodeBox text={f.url} />
          </Field>
          <Field label={t('Embed in any website (WordPress, Wix…)')} hint={t('The height adjusts automatically')}>
            <CodeBox text={f.embed} />
          </Field>
          <p className="muted">{t('In your own funnels: choose the “Form” block. The page’s UTM parameters are saved too.')}</p>
        </div>
      )}
      {tab === 'subs' && (
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>{t('Date')}</th>
                <th>{t('Contact')}</th>
                <th>{t('Reply')}</th>
                <th>{t('Source')}</th>
              </tr>
            </thead>
            <tbody>
              {(subs.data ?? []).map((x) => (
                <tr key={x.id}>
                  <td className="muted">
                    {dt(x.created_at)}
                    <br />
                    <a className="small" href={`/api/forms/${id}/submissions/${x.id}/pdf?locationId=${currentLocation()}`} target="_blank" rel="noreferrer">
                      {t('PDF')}
                    </a>
                  </td>
                  <td>{x.contact_id ? <Link to={`contacts/${x.contact_id}`}>{name(x)}</Link> : '–'}</td>
                  <td className="small">
                    {Object.entries(x.data).map(([k, v]) => (
                      <div key={k}>
                        <strong>{k}:</strong> <Answer v={v} />
                      </div>
                    ))}
                    <Later>
                      <SubmissionExtras meta={x.meta} />
                    </Later>
                  </td>
                  <td className="muted small">{[x.meta.utm_source, x.meta.utm_campaign].filter(Boolean).join(' / ') || x.meta.page}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!subs.data?.length && <Empty>{t('No submissions yet.')}</Empty>}
        </div>
      )}
    </>
  );
}
