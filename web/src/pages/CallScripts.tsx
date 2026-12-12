import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { useT } from '../i18n';
import { act, Check, confirmAsk, Empty, Field, Input, Modal, Select, Spinner, Textarea, useLoad } from '../ui';
import './call-scripts.css';

/**
 * Call scripts (modules/call-scripts.ts): the panel the browser phone and the power dialer show through the slot `call.panel`
 * (one step at a time, answer buttons follow the branches), and Calls → Guidelines to write them.
 */

interface Step {
  id: string;
  title: string;
  text: string;
  options: { label: string; next: string }[];
}

/** The script for the current call: steps with the contact filled in, answer buttons jump, ← goes back. */
export function CallScriptPanel({ contactId, listId }: { contactId?: string; listId?: string }) {
  const t = useT('callscripts');
  const [pick, setPick] = useState('');
  const qs = new URLSearchParams({ ...(contactId ? { contact_id: contactId } : {}), ...(listId ? { list_id: listId } : {}) }).toString();
  const data = useLoad(() => api.get<any>(`/api/call-scripts/for?${qs}`).catch(() => null), [qs]);
  const other = useLoad(() => (pick ? api.get<any>(`/api/call-scripts`).then((l: any[]) => l.find((s) => s.id === pick)) : Promise.resolve(null)), [pick]);
  const script = (pick && other.data) || data.data?.script;
  const [path, setPath] = useState<string[]>([]);
  useEffect(() => setPath([]), [script?.id, contactId]);
  if (!script) return null;
  const steps: Step[] = script.steps ?? [];
  const cur = steps.find((s) => s.id === path[path.length - 1]) ?? steps[0];
  if (!cur) return null;
  const go = (next: string) => setPath([...path, next || '__end']);
  const ended = path[path.length - 1] === '__end';
  return (
    <section className="cs-panel" aria-label={t('Call script')} data-tour="call-script">
      <div className="cs-head">
        <Icon name="doc" size={14} />
        <strong className="grow">{script.name}</strong>
        {(data.data?.others?.length ?? 0) > 0 && (
          <div style={{ width: 150 }}>
            <Select value={pick} onChange={setPick} placeholder={t('Other script…')} aria={t('Choose another script')} options={[...(data.data?.script ? [[data.data.script.id, data.data.script.name] as [string, string]] : []), ...data.data.others.map((o: any) => [o.id, o.name] as [string, string])]} />
          </div>
        )}
      </div>
      {ended ? (
        <p className="cs-text muted">{t('End of the script.')}</p>
      ) : (
        <>
          <div className="cs-step muted small">
            {t('Step {n} of {total}', { n: steps.indexOf(cur) + 1, total: steps.length })} · {cur.title}
          </div>
          <div className="cs-text">{cur.text}</div>
          <div className="cs-options">
            {cur.options.map((o, i) => (
              <button key={i} type="button" className="btn small secondary" onClick={() => go(o.next)}>
                {o.label}
              </button>
            ))}
            {!cur.options.length && steps.indexOf(cur) < steps.length - 1 && (
              <button type="button" className="btn small secondary" onClick={() => go(steps[steps.indexOf(cur) + 1].id)}>
                {t('Next')} →
              </button>
            )}
          </div>
        </>
      )}
      <div className="cs-foot">
        {path.length > 0 && (
          <button type="button" className="btn small ghost" onClick={() => setPath(path.slice(0, -1))}>
            ← {t('Back')}
          </button>
        )}
        {data.data?.scorecard && !pick && (
          <a className="muted small" href="/app/calls/intel">
            {t('Scorecard: {name}', { name: data.data.scorecard.name })}
          </a>
        )}
      </div>
    </section>
  );
}

const blankStep = (n: number): Step => ({ id: `s${Date.now().toString(36)}${n}`, title: '', text: '', options: [] });

function ScriptEditor({ script, onClose, onSaved }: { script?: any; onClose: () => void; onSaved: () => void }) {
  const t = useT('callscripts');
  const lists = useLoad(() => api.get<any[]>('/api/dialer/lists').catch(() => []), []);
  const pipelines = useLoad(() => api.get<any[]>('/api/pipelines'), []);
  const cards = useLoad(() => api.get<any[]>('/api/call-scorecards').catch(() => []), []);
  const [s, setS] = useState<any>(script ?? { name: '', steps: [{ ...blankStep(0), title: t('Greeting'), text: t('Hello {{contact.first_name}}, this is … from {{location.name}}. Is now a good time?'), options: [] }], dialer_list_ids: [], pipeline_ids: [], scorecard_id: '', active: 1 });
  const setStep = (i: number, patch: Partial<Step>) => setS({ ...s, steps: s.steps.map((x: Step, j: number) => (j === i ? { ...x, ...patch } : x)) });
  const toggle = (key: 'dialer_list_ids' | 'pipeline_ids', v: string) => setS({ ...s, [key]: s[key].includes(v) ? s[key].filter((x: string) => x !== v) : [...s[key], v] });
  const save = async () => {
    const body = { name: s.name, steps: s.steps, dialer_list_ids: s.dialer_list_ids, pipeline_ids: s.pipeline_ids, scorecard_id: s.scorecard_id || null, active: !!s.active };
    if (await act(() => (script ? api.patch(`/api/call-scripts/${script.id}`, body) : api.post('/api/call-scripts', body)), t('Script saved'))) onSaved();
  };
  return (
    <Modal
      title={script ? t('Edit script') : t('New script')}
      onClose={onClose}
      wide
      footer={
        <button className="btn" disabled={!s.name.trim() || !s.steps.length} onClick={save}>
          {t('Save')}
        </button>
      }
    >
      <Field label={t('Name')}>
        <Input value={s.name} onChange={(name) => setS({ ...s, name })} placeholder={t('e.g. First call web design')} />
      </Field>
      <Check checked={!!s.active} onChange={(v) => setS({ ...s, active: v ? 1 : 0 })} label={t('Active')} />
      <Field label={t('Applies to power dialer lists')} hint={t('Nothing chosen for lists and pipelines = applies wherever no more specific script fits.')}>
        <div className="opt-toggle">
          {(lists.data ?? []).map((l) => (
            <button type="button" key={l.id} className={s.dialer_list_ids.includes(l.id) ? 'on' : ''} aria-pressed={s.dialer_list_ids.includes(l.id)} onClick={() => toggle('dialer_list_ids', l.id)}>
              {l.name}
            </button>
          ))}
          {!lists.data?.length && <span className="muted small">{t('No lists yet.')}</span>}
        </div>
      </Field>
      <Field label={t('Applies to contacts with an open deal in')}>
        <div className="opt-toggle">
          {(pipelines.data ?? []).map((p) => (
            <button type="button" key={p.id} className={s.pipeline_ids.includes(p.id) ? 'on' : ''} aria-pressed={s.pipeline_ids.includes(p.id)} onClick={() => toggle('pipeline_ids', p.id)}>
              {p.name}
            </button>
          ))}
        </div>
      </Field>
      <Field label={t('Scorecard (optional)')} hint={t('The script names it during the call – the scoring happens afterwards in the conversation analysis.')}>
        <Select value={s.scorecard_id ?? ''} onChange={(v) => setS({ ...s, scorecard_id: v })} placeholder={t('None')} options={(cards.data ?? []).map((c) => [c.id, c.name] as [string, string])} />
      </Field>
      <h4>{t('Steps')}</h4>
      <p className="muted small">{t('Placeholders: {{contact.first_name}}, {{contact.last_name}}, {{contact.company}}, {{location.name}}. Answers jump to a step (branch) or end the script.')}</p>
      {s.steps.map((st: Step, i: number) => (
        <div key={st.id} className="cs-edit-step">
          <div className="row" style={{ alignItems: 'center' }}>
            <strong>{i + 1}.</strong>
            <div className="grow">
              <Input value={st.title} onChange={(title) => setStep(i, { title })} placeholder={t('Step title')} aria-label={t('Step title')} />
            </div>
            <button type="button" className="icon-btn" disabled={s.steps.length < 2} onClick={() => setS({ ...s, steps: s.steps.filter((_: Step, j: number) => j !== i) })} aria-label={t('Remove step {n}', { n: i + 1 })}>
              ✕
            </button>
          </div>
          <Textarea value={st.text} onChange={(text) => setStep(i, { text })} rows={3} aria-label={t('Step text')} />
          {st.options.map((o, k) => (
            <div key={k} className="row" style={{ alignItems: 'center' }}>
              <div className="grow">
                <Input value={o.label} onChange={(label) => setStep(i, { options: st.options.map((x, m) => (m === k ? { ...x, label } : x)) })} placeholder={t('Answer, e.g. Not interested')} aria-label={t('Answer')} />
              </div>
              <div style={{ width: 200 }}>
                <Select value={o.next} onChange={(next) => setStep(i, { options: st.options.map((x, m) => (m === k ? { ...x, next } : x)) })} aria={t('Go to')} options={[['', t('End')], ...s.steps.filter((x: Step) => x.id !== st.id).map((x: Step) => [x.id, `${s.steps.indexOf(x) + 1}. ${x.title || t('Step')}`] as [string, string])]} />
              </div>
              <button type="button" className="icon-btn" onClick={() => setStep(i, { options: st.options.filter((_, m) => m !== k) })} aria-label={t('Remove answer')}>
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn small ghost" onClick={() => setStep(i, { options: [...st.options, { label: '', next: '' }] })}>
            + {t('Answer')}
          </button>
        </div>
      ))}
      <button type="button" className="btn small secondary" onClick={() => setS({ ...s, steps: [...s.steps, blankStep(s.steps.length)] })}>
        + {t('Step')}
      </button>
    </Modal>
  );
}

/** Calls → Guidelines. */
export function CallScripts() {
  const t = useT('callscripts');
  const list = useLoad(() => api.get<any[]>('/api/call-scripts'), []);
  const [edit, setEdit] = useState<any>(null);
  if (!list.data) return <Spinner />;
  return (
    <div data-tour="call-scripts">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <p className="muted" style={{ margin: 0 }}>
          {t('Scripts appear in the browser phone and the power dialer – per list or pipeline, with placeholders and branches.')}
        </p>
        <button className="btn" onClick={() => setEdit({})}>
          + {t('Script')}
        </button>
      </div>
      {!list.data.length ? (
        <Empty>{t('No script yet.')}</Empty>
      ) : (
        <table className="t">
          <tbody>
            {list.data.map((s) => (
              <tr key={s.id}>
                <td>
                  <strong>{s.name}</strong> {!s.active && <span className="muted small">({t('inactive')})</span>}
                  <div className="muted small">
                    {t('{n} steps', { n: s.steps.length })} · {s.dialer_list_ids.length || s.pipeline_ids.length ? t('{l} lists, {p} pipelines', { l: s.dialer_list_ids.length, p: s.pipeline_ids.length }) : t('applies everywhere')}
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn small secondary" onClick={() => setEdit(s)}>
                    {t('Edit')}
                  </button>{' '}
                  <button className="icon-btn" onClick={() => confirmAsk(t('Delete the script “{name}”?', { name: s.name })) && act(() => api.del(`/api/call-scripts/${s.id}`)).then(list.reload)} aria-label={t('Delete script {name}', { name: s.name })}>
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {edit && <ScriptEditor script={edit.id ? edit : undefined} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), list.reload())} />}
    </div>
  );
}
