import { useEffect, useState } from 'react';
import { api } from '../api';
import { Check, Field, Input, Select, Textarea, act, useLoad } from '../ui';
import { Section, fmtDuration, parseMoment } from './WebinarKit';
import type { TabProps } from './WebinarTabs';

/** The editor tabs "Raum & Angebot" and "Erinnerungen". */

/** A moment in the video as text (mm:ss); the value is kept in seconds. */
function MomentInput({ value, max, onChange, label }: { value: number; max: number; onChange: (s: number) => void; label: string }) {
  const [text, setText] = useState(fmtDuration(value));
  useEffect(() => setText((t) => (parseMoment(t) === value ? t : fmtDuration(value))), [value]);
  const bad = parseMoment(text) === null || (max > 0 && (parseMoment(text) ?? 0) > max);
  return (
    <input
      value={text}
      aria-label={label}
      aria-invalid={bad}
      className={bad ? 'wb-bad' : undefined}
      placeholder="mm:ss"
      inputMode="numeric"
      onChange={(e) => {
        setText(e.target.value);
        const n = parseMoment(e.target.value);
        if (n !== null && (max <= 0 || n <= max)) onChange(n);
      }}
      onBlur={() => setText(fmtDuration(value))}
    />
  );
}

export function RoomTab({ form, set, w }: TabProps) {
  const room = form.settings.room;
  const offer = form.settings.offer;
  const dur = form.duration_s ?? 0;
  const products = useLoad(() => api.get<any[]>('/api/products').catch(() => []), []);
  const forms = useLoad(() => api.get<any[]>('/api/forms').catch(() => []), []);
  const [offset, setOffset] = useState('0:00');
  const target = offer.target ?? { type: 'url', url: '' };
  const newId = () => Math.random().toString(36).slice(2, 10);

  const preview = async () => {
    const r = await act(() => api.post(`/api/webinars/${w.id}/preview-link`, { offset_s: parseMoment(offset) ?? 0 }));
    if (r?.url) window.open(r.url, '_blank', 'noopener');
  };

  return (
    <>
      <Section title="Room" hint="The label can be changed – just never to ‘live’ (misleading for an automated webinar).">
        <div className="grid2">
          <Field label="Label in room">
            <Input value={room.label} onChange={(v) => set('settings.room.label', v)} placeholder="Automated webinar" />
          </Field>
          <Field label="Replay label">
            <Input value={room.replay_label} onChange={(v) => set('settings.room.replay_label', v)} placeholder="Replay" />
          </Field>
        </div>
        <Field label="Waiting room text">
          <Textarea value={room.waiting_text} onChange={(v) => set('settings.room.waiting_text', v)} rows={2} />
        </Field>
        <Field label="Text after the end">
          <Textarea value={room.ended_text} onChange={(v) => set('settings.room.ended_text', v)} rows={2} />
        </Field>
        <div className="actions" data-tour="webinar-preview">
          <Field label="Test the room from a specific minute">
            <div className="row" style={{ alignItems: 'center' }}>
              <input value={offset} onChange={(e) => setOffset(e.target.value)} placeholder="mm:ss" style={{ width: 90 }} aria-label="Preview start minute" />
              <button type="button" className="btn secondary" onClick={preview}>
                Open preview ↗
              </button>
            </div>
          </Field>
        </div>
        <p className="muted small">The preview shows the saved state, does not count towards analytics and saves nothing.</p>
      </Section>

      <Section title="Questions, counter and notices" tour="webinar-room">
        <Check checked={room.questions} onChange={(v) => set('settings.room.questions', v)} label="Viewers can ask the team questions (land in Conversations, channel ‘Chat’)" />
        <Check checked={room.show_counter} onChange={(v) => set('settings.room.show_counter', v)} label="Show ‘People in room’ counter – always the real number, no option to inflate it" />
        <Check checked={room.scripted_enabled} onChange={(v) => set('settings.room.scripted_enabled', v)} label="Display automatic chat messages at specific times" />
        {room.scripted_enabled && (
          <div className="wb-list">
            <p className="muted small">Each of these messages carries the fixed label ‘Automated message’ in the room – they never look like posts from real viewers.</p>
            {room.scripted.map((m: any, i: number) => (
              <div className="wb-line wb-top" key={m.id ?? i}>
                <MomentInput label="Time" value={m.at_s} max={dur} onChange={(s) => set(`settings.room.scripted.${i}.at_s`, s)} />
                <input value={m.name} placeholder="Name" aria-label="Name" style={{ width: 120 }} onChange={(e) => set(`settings.room.scripted.${i}.name`, e.target.value)} />
                <input className="grow" value={m.text} placeholder="Message" aria-label="Message" onChange={(e) => set(`settings.room.scripted.${i}.text`, e.target.value)} />
                <button type="button" className="icon-btn" aria-label="Remove" onClick={() => set('settings.room.scripted', room.scripted.filter((_: any, j: number) => j !== i))}>
                  ✕
                </button>
              </div>
            ))}
            <button type="button" className="btn small secondary" onClick={() => set('settings.room.scripted', [...room.scripted, { id: newId(), at_s: 0, name: 'Team', text: '' }])}>
              + Message
            </button>
          </div>
        )}
      </Section>

      <Section title="Polls" hint="A question with answers that appears in the room at the chosen time. Each person can answer once; the result is real.">
        <div className="wb-list">
          {room.polls.map((p: any, i: number) => (
            <div className="card wb-poll" key={p.id ?? i}>
              <div className="wb-line wb-top">
                <MomentInput label="Time" value={p.at_s} max={dur} onChange={(s) => set(`settings.room.polls.${i}.at_s`, s)} />
                <input className="grow" value={p.question} placeholder="Question" aria-label="Question" onChange={(e) => set(`settings.room.polls.${i}.question`, e.target.value)} />
                <button type="button" className="icon-btn" aria-label="Remove poll" onClick={() => set('settings.room.polls', room.polls.filter((_: any, j: number) => j !== i))}>
                  ✕
                </button>
              </div>
              <Field label="Answers (one per line)">
                <Textarea value={(p.options ?? []).join('\n')} rows={3} onChange={(v) => set(`settings.room.polls.${i}.options`, v.split('\n'))} />
              </Field>
              <div className="row">
                <Check checked={p.multiple} onChange={(v) => set(`settings.room.polls.${i}.multiple`, v)} label="Multiple answers possible" />
                <Check checked={p.show_results} onChange={(v) => set(`settings.room.polls.${i}.show_results`, v)} label="Show results after answering" />
              </div>
            </div>
          ))}
          <button type="button" className="btn small secondary" onClick={() => set('settings.room.polls', [...room.polls, { id: newId(), at_s: 0, question: '', options: ['', ''], multiple: false, show_results: true }])}>
            + Poll
          </button>
        </div>
      </Section>

      <Section title="Offer" tour="webinar-offer" hint="A button that appears over the video at the chosen time – linking to a product, a form or a URL.">
        <Check checked={offer.enabled} onChange={(v) => set('settings.offer.enabled', v)} label="Show offer in room" />
        {offer.enabled && (
          <>
            <div className="grid2">
              <Field label="Appears at">
                <MomentInput label="Offer time" value={offer.at_s} max={dur} onChange={(s) => set('settings.offer.at_s', s)} />
              </Field>
              <Field label="Button text">
                <Input value={offer.button_text} onChange={(v) => set('settings.offer.button_text', v)} />
              </Field>
            </div>
            <Field label="Title">
              <Input value={offer.title} onChange={(v) => set('settings.offer.title', v)} />
            </Field>
            <Field label="Description">
              <Textarea value={offer.text} onChange={(v) => set('settings.offer.text', v)} rows={2} />
            </Field>
            <div className="grid2">
              <Field label="Leads to">
                <Select value={target.type} onChange={(v) => set('settings.offer.target', v === 'product' ? { type: 'product', product_id: '' } : v === 'form' ? { type: 'form', form_id: '' } : { type: 'url', url: '' })} options={[['product', 'Product (purchase page)'], ['form', 'Form / Order form'], ['url', 'Link']]} />
              </Field>
              <Field label={target.type === 'product' ? 'Product' : target.type === 'form' ? 'Form' : 'URL'}>
                {target.type === 'product' && <Select value={target.product_id} placeholder="Select product …" onChange={(v) => set('settings.offer.target.product_id', v)} options={(products.data ?? []).map((p: any) => [p.id, p.name] as [string, string])} />}
                {target.type === 'form' && <Select value={target.form_id} placeholder="Select form …" onChange={(v) => set('settings.offer.target.form_id', v)} options={(forms.data ?? []).map((f: any) => [f.id, f.name] as [string, string])} />}
                {target.type === 'url' && <Input value={target.url} placeholder="https://…" onChange={(v) => set('settings.offer.target.url', v)} />}
              </Field>
            </div>
            <Field label="Deadline in minutes (0 = none)" hint="The deadline is real: after that, the button won’t work for anyone, not even in the log.">
              <Input type="number" min={0} value={Math.round((offer.countdown_s ?? 0) / 60)} onChange={(v) => set('settings.offer.countdown_s', Math.max(0, Number(v) || 0) * 60)} />
            </Field>
            <Check checked={offer.show_in_replay} onChange={(v) => set('settings.offer.show_in_replay', v)} label="also show in the replay (while the deadline is running)" />
          </>
        )}
      </Section>

      <Section title="Replay" hint="After the webinar ends, registrants can watch freely and scrub – with the notice ‘Replay’.">
        <Check checked={form.settings.replay.enabled} onChange={(v) => set('settings.replay.enabled', v)} label="Offer replay" />
        {form.settings.replay.enabled && (
          <Field label="Available after the end for (hours)">
            <Input type="number" min={1} value={form.settings.replay.hours} onChange={(v) => set('settings.replay.hours', Math.max(1, Number(v) || 48))} />
          </Field>
        )}
      </Section>
    </>
  );
}

const UNITS: [string, string, number][] = [
  ['m', 'Minutes', 1],
  ['h', 'Hours', 60],
  ['d', 'Days', 1440],
];
const split = (min: number): [number, string] => (min && min % 1440 === 0 ? [min / 1440, 'd'] : min && min % 60 === 0 ? [min / 60, 'h'] : [min, 'm']);
const MERGE = '{{contact.first_name|du}} · {{webinar.title}} · {{session.start_text}} · {{session.start_time}} · {{join_url}} · {{ics_url}} · {{cancel_url}} · {{replay_url}} · {{location.name}}';

export function RemindersTab({ form, set }: TabProps) {
  const rem = form.settings.reminders;
  return (
    <>
      <Section title="Confirmation" hint={`Sent out immediately after registration – with a calendar file (.ics) and the personal link to the room. Placeholder: ${MERGE}`}>
        <Field label="Subject">
          <Input value={rem.confirmation_subject} onChange={(v) => set('settings.reminders.confirmation_subject', v)} />
        </Field>
        <Field label="Text">
          <Textarea value={rem.confirmation_body} rows={10} onChange={(v) => set('settings.reminders.confirmation_body', v)} />
        </Field>
      </Section>
      <Section title="Reminders" tour="webinar-reminders" hint="Each reminder is sent once per registration – never for times that were already in the past. SMS only to people who opted into SMS reminders. ‘Do not disturb’ applies to email and SMS.">
        {rem.items.map((r: any, i: number) => {
          const [n, unit] = split(r.offset_min);
          const put = (patch: Record<string, unknown>) => Object.entries(patch).forEach(([k, v]) => set(`settings.reminders.items.${i}.${k}`, v));
          return (
            <div className="card wb-rem" key={r.key}>
              <div className="wb-line wb-top">
                <b>{r.offset_min === 0 ? 'At start' : 'Before start'}</b>
                <input type="number" min={0} value={n} aria-label="Quantity" style={{ width: 80 }} onChange={(e) => put({ offset_min: Math.max(0, Number(e.target.value) || 0) * (UNITS.find((u) => u[0] === unit)?.[2] ?? 1) })} />
                <Select value={unit} onChange={(u) => put({ offset_min: n * (UNITS.find((x) => x[0] === u)?.[2] ?? 1) })} options={UNITS.map(([k, l]) => [k, l] as [string, string])} />
                <Check checked={r.email} onChange={(v) => put({ email: v })} label="Email" />
                <Check checked={r.sms} onChange={(v) => put({ sms: v })} label="SMS" />
                <span className="grow" />
                <button type="button" className="icon-btn" aria-label="Remove reminder" onClick={() => set('settings.reminders.items', rem.items.filter((_: any, j: number) => j !== i))}>
                  ✕
                </button>
              </div>
              <details>
                <summary>View and edit texts</summary>
                <Field label="Subject">
                  <Input value={r.subject} onChange={(v) => put({ subject: v })} />
                </Field>
                <Field label="Email text">
                  <Textarea value={r.body} rows={6} onChange={(v) => put({ body: v })} />
                </Field>
                <Field label="SMS text (max 320 characters)">
                  <Textarea value={r.sms_text} rows={2} onChange={(v) => put({ sms_text: v })} />
                </Field>
              </details>
            </div>
          );
        })}
        <button
          type="button"
          className="btn small secondary"
          disabled={rem.items.length >= 8}
          onClick={() => {
            const base = rem.items[1] ?? rem.items[0];
            set('settings.reminders.items', [...rem.items, { key: `r${Date.now().toString(36)}`, offset_min: 30, email: true, sms: false, subject: base?.subject ?? '', body: base?.body ?? '', sms_text: base?.sms_text ?? '' }]);
          }}
        >
          + Reminder
        </button>
      </Section>
    </>
  );
}
