import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { Badge, Check, Empty, Field, Input, Link, Modal, Select, Spinner, Textarea, act, useLoad } from '../ui';
import { MoreFields } from '../areas/fields';

/** KI-Telefonagent: settings card (Einstellungen → Telefonie), call details in the call log, workflow filter. */

const MODES: [string, string][] = [
  ['off', 'Never – the agent is off'],
  ['no_answer', 'When nobody answers (instead of voicemail)'],
  ['after_hours', 'Outside business hours (times above)'],
  ['always', 'Always – the agent answers every call'],
];

export const VOICE_OUTCOMES: [string, string][] = [
  ['booked', 'Appointment booked'],
  ['transferred', 'Weiterverbunden'],
  ['message', 'Message recorded'],
  ['opportunity', 'Opportunity created'],
  ['task', 'Task created'],
  ['sms_link', 'Buchungslink per SMS'],
  ['answered', 'Fragen beantwortet'],
  ['hangup', 'Aufgelegt without Toliegen'],
  ['voicemail', 'Voicemail'],
  ['limit', 'Limit erreicht'],
  ['error', 'Technischer Error'],
];
const OUTCOME_TONE: Record<string, 'green' | 'blue' | 'yellow' | 'red' | 'gray' | 'purple'> = {
  booked: 'green',
  transferred: 'blue',
  message: 'purple',
  opportunity: 'green',
  task: 'purple',
  sms_link: 'blue',
  answered: 'gray',
  hangup: 'gray',
  voicemail: 'yellow',
  limit: 'yellow',
  error: 'red',
};

export function VoiceAiSettings() {
  const info = useLoad(() => api.get<any>('/api/voice-ai/settings'), []);
  const [s, setS] = useState<any>();
  useEffect(() => setS(info.data?.settings), [info.data]);
  if (!s || !info.data) return info.error ? <Empty>{info.error}</Empty> : <Spinner />;
  const d = info.data;
  const set = (p: any) => setS({ ...s, ...p });
  const pipe = d.pipelines.find((p: any) => p.id === s.pipeline_id);
  const save = async () => {
    const r = await act(() => api.put('/api/voice-ai/settings', s), 'Saved');
    if (r) info.setData(r);
  };
  const stats = Object.entries(d.stats ?? {}) as [string, number][];
  const toggleCal = (id: string, on: boolean) => set({ calendar_ids: on ? [...s.calendar_ids, id] : s.calendar_ids.filter((x: string) => x !== id) });
  return (
    <div className="card voice-ai" style={{ marginTop: 14 }} data-tour="voice-ai">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>
          <Icon name="bot" size={18} /> AI Phone Agent
        </h2>
        {d.settings.mode === 'off' ? <Badge>off</Badge> : d.active_now ? <Badge tone="green">answers calls</Badge> : <Badge tone="yellow">waiting</Badge>}
      </div>
      <p className="muted small">
        Claude answers calls, answers questions from the AI assistant’s knowledge, books appointments, takes messages or transfers calls. Afterwards, the summary and history are saved on the call and the contact.
      </p>
      {!d.ai_ready && (
        <p className="voice-warn small">
          <Icon name="ai" size={14} /> {d.ai_problem} Until then, the agent will not answer calls – <Link to="settings/ai">Set up AI assistant</Link>.
        </p>
      )}
      {!d.telephony_ready && <p className="voice-warn small">Enter Twilio access and number above first.</p>}

      <div className="grid2">
        <Field label="When should the agent answer?" tour="voice-mode">
          <Select value={s.mode} onChange={(v) => set({ mode: v })} options={MODES} />
        </Field>
        <Field label="Voice" hint={
            <>
              German (de-DE) neural voices from Amazon Polly and Google via Twilio. Own voice (ElevenLabs, OpenAI, Deepgram …) and live stream: <Link to="settings/voice">Settings → Voice</Link>.
            </>
          }>
          <Select value={s.voice} onChange={(v) => set({ voice: v })} options={d.voices.map((v: any) => [v.id, v.label])} />
        </Field>
      </div>
      <Field tour="voice-greeting" label="Greeting" hint="Placeholders: {{location.name}}, {{contact.first_name}} (if the number is known). State clearly that an AI is speaking.">
        <Textarea value={s.greeting} onChange={(v) => set({ greeting: v })} rows={2} />
      </Field>
      <Field label="Instructions" hint="What should the agent do – and what should they not do?" tour="voice-instructions">
        <Textarea value={s.instructions} onChange={(v) => set({ instructions: v })} rows={4} placeholder="Book discovery calls. Transfer emergencies immediately. Do not quote prices." />
      </Field>
      <MoreFields id="voice-ai-persona" values={[s.persona]}>
        <Field label="Phone persona" hint="Adds tone and knowledge from “AI assistant”.">
          <Textarea value={s.persona} onChange={(v) => set({ persona: v })} rows={4} placeholder="Calm, friendly, uses formal address. Introduces itself as the practice assistant." />
        </Field>
      </MoreFields>
      <Field label="Goodbye">
        <Input value={s.goodbye} onChange={(v) => set({ goodbye: v })} />
      </Field>

      <hr />
      <h3>What the agent may do</h3>
      <Check checked={s.booking} onChange={(v) => set({ booking: v })} label="Book appointments (free slots from the calendar, confirmation with date and time)" />
      {s.booking && (
        <div className="voice-indent">
          {d.calendars.length ? (
            <>
              <div className="muted small">Calendars (none ticked = all active, max three):</div>
              <div className="voice-cals">
                {d.calendars.map((c: any) => (
                  <Check key={c.id} checked={s.calendar_ids.includes(c.id)} onChange={(v) => toggleCal(c.id, v)} label={`${c.name}${c.active ? '' : ' (inactive)'}`} />
                ))}
              </div>
            </>
          ) : (
            <p className="muted small">
              No calendar yet – <Link to="calendars">Create a calendar</Link>.
            </p>
          )}
          <Check checked={s.booking_sms} onChange={(v) => set({ booking_sms: v })} label="After the booking, send a text message containing the appointment details and a cancellation link" />
        </div>
      )}
      <Check checked={s.sms_link} onChange={(v) => set({ sms_link: v })} label="Send the link to the online booking system via text message on request" />
      <Check checked={s.tasks} onChange={(v) => set({ tasks: v })} label="Create a callback task for messages (and tasks on request)" />
      <Check checked={s.transfer} onChange={(v) => set({ transfer: v })} label="Transfer to a person when the caller wants that" />
      {s.transfer && (
        <div className="voice-indent">
          <Field label="Transfer to" hint={`Blank = as set above${d.forward?.length ? ` (${d.forward.join(', ')})` : ''} plus accessible browser-based phones. If no one answers, the agent takes a message.`}>
            <Input value={s.transfer_number} onChange={(v) => set({ transfer_number: v })} placeholder="+49151…" />
          </Field>
        </div>
      )}
      <div className="grid2">
        <Field label="Opportunity where there is an interest in purchasing" hint="Blank = no opportunities">
          <Select value={s.pipeline_id} onChange={(v) => set({ pipeline_id: v, stage_id: '' })} placeholder="– none –" options={d.pipelines.map((p: any) => [p.id, p.name])} />
        </Field>
        {pipe && (
          <Field label="Stage">
            <Select value={s.stage_id} onChange={(v) => set({ stage_id: v })} placeholder="first stage" options={pipe.stages.map((st: any) => [st.id, st.name])} />
          </Field>
        )}
      </div>

      <hr />
      <h3>Limits &amp; notifications</h3>
      <Check checked={s.notify_email} onChange={(v) => set({ notify_email: v })} label="Email the team with a summary after every AI call" />
      <Check checked={s.notify_push} onChange={(v) => set({ notify_push: v })} label="Push notifications to mobile phones (if enabled)" />
      <MoreFields id="voice-ai-limits" label="Limits and costs">
      <div className="grid2">
        <Field label="Maximum duration (minutes)">
          <Input type="number" min={1} max={30} value={s.max_minutes} onChange={(v) => set({ max_minutes: Number(v) })} />
        </Field>
        <Field label="Maximum conversation turns per call" hint="After this the agent says goodbye; the team receives the summary.">
          <Input type="number" min={2} max={40} value={s.max_turns} onChange={(v) => set({ max_turns: Number(v) })} />
        </Field>
      </div>
      <p className="muted small">
        Costs: Each conversation turn is a Claude call and counts towards the AI assistant’s monthly limit (plus one summary at the end). Twilio bills minutes, speech recognition and neural voices separately. Workflow trigger: ‘AI call ended’.
      </p>
      </MoreFields>
      {stats.length > 0 && (
        <div className="voice-stats">
          <span className="muted small">Last 30 days:</span>
          {stats.map(([k, v]) => (
            <Badge key={k} tone={OUTCOME_TONE[k] ?? 'gray'}>
              {d.outcomes[k] ?? k}: {v}
            </Badge>
          ))}
        </div>
      )}
      <p>
        <button className="btn" onClick={save}>
          Save
        </button>
      </p>
    </div>
  );
}

/** "AI" badge + transcript modal for a call the agent handled (call log). */
export function AiCallButton({ callId }: { callId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn small secondary" onClick={() => setOpen(true)} title="Transcript of the AI call">
        <Icon name="bot" size={14} /> KI-Verlauf
      </button>
      {open && <AiCallModal callId={callId} onClose={() => setOpen(false)} />}
    </>
  );
}

function AiCallModal({ callId, onClose }: { callId: string; onClose: () => void }) {
  const r = useLoad(() => api.get<any>(`/api/voice-ai/calls/${encodeURIComponent(callId)}`), [callId]);
  const v = r.data;
  return (
    <Modal title="AI call" onClose={onClose} wide>
      {!v ? (
        r.error ? <Empty>{r.error}</Empty> : <Spinner />
      ) : (
        <div className="voice-call">
          <div className="row" style={{ alignItems: 'center', gap: 8 }}>
            {v.outcome ? <Badge tone={OUTCOME_TONE[v.outcome] ?? 'gray'}>{v.outcome_label}</Badge> : <Badge tone="blue">running</Badge>}
            <span className="muted small">
              {dt(v.started_at)} · {v.from_number || 'Number blocked'} · {v.turns} Runden
            </span>
            {v.contact_id && <Link to={`contacts/${v.contact_id}`}>{v.contact_name || 'Contact'}</Link>}
          </div>
          {v.summary && <p>{v.summary}</p>}
          {v.next_step && (
            <p className="small">
              <strong>Posts:</strong> {v.next_step}
            </p>
          )}
          {v.actions.some((a: any) => a.type !== 'invalid') && (
            <ul className="voice-actions small">
              {v.actions
                .filter((a: any) => a.type !== 'invalid')
                .map((a: any, i: number) => (
                  <li key={i} className={a.ok ? '' : 'fail'}>
                    <Icon name={a.ok ? 'ok' : 'fail'} size={14} /> {a.detail}
                  </li>
                ))}
            </ul>
          )}
          <div className="voice-transcript">
            {v.transcript.map((x: any, i: number) => (
              <div key={i} className={`vt ${x.role}`}>
                <span className="who">{x.role === 'caller' ? 'Anrufer' : x.role === 'agent' ? 'AI' : 'System'}</span>
                <span>{x.text}</span>
              </div>
            ))}
          </div>
          {v.error && <p className="muted small">Error: {v.error}</p>}
        </div>
      )}
    </Modal>
  );
}

/** Workflow trigger "AI call ended": optional filter by outcome. */
export function VoiceOutcomeFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field label="Result">
      <Select value={value} onChange={onChange} placeholder="jedes" options={VOICE_OUTCOMES} />
    </Field>
  );
}
