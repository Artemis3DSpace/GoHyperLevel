import { useEffect, useRef, useState } from 'react';
import { Icon } from '../icons';
import { api } from '../api';
import { canRecord, micError, playDataUrl, startRecording, transcribe, type RecordingHandle } from '../agent/voice';
import { Badge, Check, Empty, Field, Input, Select, Spinner, Textarea, act, navigate, toast, useLoad } from '../ui';
import { MoreFields } from '../areas/fields';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Einstellungen → Stimme: the voice layer on top of KI-Anbieter (BYOK). Which provider speaks and listens, the voice
 * (listed by the provider, free text allowed), "Stimme testen" and a microphone test, the phone agent's engine
 * (Twilio's voices or the own provider, live stream or recorded turns) with the latency of recent calls, the defaults of
 * the HyperLevel Agent's push-to-talk, and voicemail transcription.
 */

const LANGS: [string, string][] = [
  ['de', 'German'],
  ['en', 'English'],
  ['fr', 'French'],
  ['es', 'Spanish'],
  ['it', 'Italian'],
  ['nl', 'Dutch'],
  ['pl', 'Polish'],
  ['pt', 'Portuguese'],
  ['tr', 'Turkish'],
];
/** The language list plus a stored value it does not know (e.g. de-DE). */
const langOptions = (v: string): [string, string][] => (LANGS.some(([k]) => k === v) ? LANGS : [[v, v], ...LANGS]);
const TRANSPORTS: [string, string][] = [
  ['auto', 'Automatic (live stream if the provider supports it)'],
  ['stream', 'Live stream (fast, callers can interrupt)'],
  ['turns', 'Turn-based recording (slower, works with any provider)'],
];
const TRANSPORT_NAME: Record<string, string> = { twilio: 'Twilio voice', stream: 'Live stream', turns: 'Turn-based recording' };

type Conn = { id: string; provider: string; label: string; model: string; live: boolean; stream: string | null };

function ConnSelect({ value, onChange, list, routed }: { value: string; onChange: (v: string) => void; list: Conn[]; routed?: { label: string } | null }) {
  return <Select value={value} onChange={onChange} options={[['', `Automatically${routed ? ` (${routed.label})` : ' – No connection'}`], ...list.map((c) => [c.id, `${c.label}${c.live ? ' · Live' : ''}`] as [string, string])]} />;
}

/** Voice: free text with the provider's own list as suggestions. */
function VoiceField({ value, onChange, connectionId, language, tour, hint }: { value: string; onChange: (v: string) => void; connectionId: string; language: string; tour?: string; hint?: string }) {
  const [voices, setVoices] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = async () => {
    setBusy(true);
    setError('');
    try {
      const q = new URLSearchParams({ language });
      if (connectionId) q.set('connection_id', connectionId);
      const r = await api.get<any>(`/api/voice/voices?${q}`);
      setVoices(r.voices);
      if (!r.voices.length) toast('This provider has no voice list – enter the voice as text.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const id = useRef(`voices-${Math.random().toString(36).slice(2)}`).current;
  return (
    <Field label="Voice" tour={tour} hint={error || hint || 'The provider’s voice ID. Blank = provider’s default voice.'}>
      <div className="row voice-pick">
        <input list={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Default voice" aria-label="Voice" />
        <datalist id={id}>
          {(voices ?? []).map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
              {v.lang ? ` · ${v.lang}` : ''}
              {v.gender ? ` · ${v.gender}` : ''}
            </option>
          ))}
        </datalist>
        <button type="button" className="btn small secondary" onClick={load} disabled={busy}>
          {busy ? 'Loading…' : voices ? `${voices.length} voices` : 'Load voices'}
        </button>
      </div>
    </Field>
  );
}

function TtsTest({ s, d }: { s: any; d: any }) {
  const [text, setText] = useState('Hello, this is your digital assistant speaking. How can I help you?');
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<any>(null);
  const run = async () => {
    setBusy(true);
    try {
      const r = await api.post<any>('/api/voice/test', { text, voice: s.tts.voice, model: s.tts.model, connection_id: s.tts.connection_id, language: s.tts.language, speed: s.tts.speed, instructions: s.tts.instructions });
      setLast(r);
      await playDataUrl(r.audio);
    } catch (e) {
      setLast({ error: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="voice-test" data-tour="voice-test">
      <Field label="Test voice" hint="Speaks this text with the settings above (unsaved changes already count).">
        <Textarea value={text} onChange={setText} rows={2} maxLength={300} />
      </Field>
      <div className="row">
        <button type="button" className="btn small" onClick={run} disabled={busy || !text.trim() || (!d.routed.tts && !s.tts.connection_id)}>
          <Icon name="audio" size={14} /> {busy ? 'Speaking…' : 'Play'}
        </button>
        {last && !last.error && (
          <span className="muted small">
            {last.provider} · {last.model || 'Default model'} · {last.chars} chars · {last.ms} ms
          </span>
        )}
        {last?.error && <span className="voice-warn small">{last.error}</span>}
      </div>
    </div>
  );
}

function MicTest({ s }: { s: any }) {
  const [state, setState] = useState<'idle' | 'recording' | 'working'>('idle');
  const [result, setResult] = useState<{ text?: string; error?: string; ms?: number; provider?: string }>({});
  const rec = useRef<RecordingHandle | null>(null);
  const lang = useRef(s.stt.language);
  lang.current = s.stt.language;
  useEffect(() => () => rec.current?.cancel(), []);
  /** Ends the running recording (also called by the time limit, so it must not depend on render state). */
  const finish = async () => {
    const h = rec.current;
    if (!h) return;
    rec.current = null;
    setState('working');
    try {
      const blob = await h.stop();
      if (!blob) return setResult({ error: 'Nothing has been recorded.' });
      const r = await transcribe(blob, { language: lang.current });
      setResult({ text: r.text || '(nothing recognised)', ms: r.ms, provider: r.provider });
    } catch (e) {
      setResult({ error: (e as Error).message });
    } finally {
      setState('idle');
    }
  };
  const toggle = async () => {
    if (rec.current) return finish();
    setResult({});
    try {
      rec.current = await startRecording({ maxMs: 20_000, onLimit: () => void finish() });
      setState('recording');
    } catch (e) {
      setResult({ error: micError(e) });
    }
  };
  if (!canRecord()) return <p className="muted small">This browser cannot make recordings (microphone test not available).</p>;
  return (
    <div className="voice-test" data-tour="voice-mic-test">
      <div className="row">
        <button type="button" className={`btn small${state === 'recording' ? ' danger' : ' secondary'}`} onClick={toggle} disabled={state === 'working'}>
          <Icon name={state === 'recording' ? 'micOff' : 'mic'} size={14} /> {state === 'recording' ? 'Stop recording' : state === 'working' ? 'Recognising…' : 'Test microphone'}
        </button>
        {state === 'recording' && <span className="voice-rec small">● Recording – speak a sentence</span>}
        {result.text && (
          <span className="small">
            „{result.text}“ <span className="muted">· {result.provider} · {result.ms} ms</span>
          </span>
        )}
        {result.error && <span className="voice-warn small">{result.error}</span>}
      </div>
    </div>
  );
}

function Latency({ l }: { l: any }) {
  const data = useLoad(() => api.get<any>('/api/voice/latency?limit=12'), []);
  if (!l?.turns) return <p className="muted small">No calls with your own voice yet – response times will appear here.</p>;
  const ms = (v: number | null | undefined) => (v === null || v === undefined ? '–' : `${(v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} s`);
  return (
    <div data-tour="voice-latency">
      <SortableGrid id="voice.latency" className="voice-stats">
        <div>
          <strong>{ms(l.total_p50)}</strong>
          <span className="muted small">typisch (Median)</span>
        </div>
        <div>
          <strong>{ms(l.total_p95)}</strong>
          <span className="muted small">langsamste 5 %</span>
        </div>
        <div>
          <strong>{ms(l.stt_avg)}</strong>
          <span className="muted small">Spracherkennung</span>
        </div>
        <div>
          <strong>{ms(l.llm_avg)}</strong>
          <span className="muted small">KI-Antwort</span>
        </div>
        <div>
          <strong>{ms(l.tts_avg)}</strong>
          <span className="muted small">Sprachausgabe</span>
        </div>
        <div>
          <strong>{l.interrupted}</strong>
          <span className="muted small">von {l.turns} Runden unterbrochen</span>
        </div>
      </SortableGrid>
      {data.data?.turns?.length > 0 && (
        <table className="voice-turns small">
          <thead>
            <tr>
              <th>Wann</th>
              <th>Weg</th>
              <th>Erkennen</th>
              <th>KI</th>
              <th>Stimme</th>
              <th>Gesamt</th>
            </tr>
          </thead>
          <tbody>
            {data.data.turns.map((t: any, i: number) => (
              <tr key={i}>
                <td>{new Date(t.at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                <td>{t.transport === 'stream' ? 'Live' : 'Turns'}{t.interrupted ? ' · interrupted' : ''}</td>
                <td>{ms(t.stt_ms)}</td>
                <td>{ms(t.llm_ms)}</td>
                <td>{ms(t.tts_ms)}</td>
                <td>{ms(t.total_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function VoiceSettingsPage() {
  const info = useLoad(() => api.get<any>('/api/voice/settings'), []);
  const [s, setS] = useState<any>();
  useEffect(() => setS(info.data?.settings), [info.data]);
  if (!s || !info.data) return info.error ? <Empty>{info.error}</Empty> : <Spinner />;
  const d = info.data;
  const tts: Conn[] = d.connections.tts;
  const stt: Conn[] = d.connections.stt;
  const set = (key: string, patch: any) => setS({ ...s, [key]: { ...s[key], ...patch } });
  const plan = d.phone.plan;
  const own = s.phone.engine === 'own';
  const save = async () => {
    const r = await act(() => api.put('/api/voice/settings', s), 'Saved');
    if (r) info.setData(r);
  };
  const noProviders = !tts.length && !stt.length;
  const phoneVoiceConn = s.phone.tts_connection_id || s.tts.connection_id;
  return (
    <div className="voice-page" data-tour="voice-page">
      <p className="muted">
        Speak and listen with your own provider (BYOK): text-to-speech for AI agents and phone calls, speech recognition for the microphone button and voicemails. Keys are stored under{' '}
        <a href="/app/settings/ai-providers" onClick={(e) => (e.preventDefault(), navigate('settings/ai-providers'))}>
          AI providers
        </a>
        ; costs are billed to your account with the provider.
      </p>
      {noProviders && (
        <p className="voice-warn small">
          No voice provider connected yet. Add OpenAI, ElevenLabs, Deepgram, Cartesia, Azure, Google or a local speech server (Kokoro, Whisper) under{' '}
          <a href="/app/settings/ai-providers" onClick={(e) => (e.preventDefault(), navigate('settings/ai-providers'))}>AI providers</a>{' '}
          – without a provider everything remains as before.
        </p>
      )}

      <div className="card" data-tour="voice-tts">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>
            <Icon name="audio" size={18} /> Speech output
          </h2>
          {d.routed.tts ? <Badge tone="green">{d.routed.tts.label}</Badge> : <Badge>not connected</Badge>}
        </div>
        <div className="grid2">
          <Field label="Provider" hint="Automatic uses the “Text to speech” mapping under AI providers.">
            <ConnSelect value={s.tts.connection_id} onChange={(v) => set('tts', { connection_id: v })} list={tts} routed={d.routed.tts} />
          </Field>
          <Field label="Language">
            <Select value={s.tts.language} onChange={(v) => set('tts', { language: v })} options={langOptions(s.tts.language)} />
          </Field>
        </div>
        <VoiceField value={s.tts.voice} onChange={(v) => set('tts', { voice: v })} connectionId={s.tts.connection_id} language={s.tts.language} tour="voice-voice" />
        <MoreFields id="voice-tts" values={[s.tts.model, s.tts.instructions, Number(s.tts.speed) !== 1]}>
          <div className="grid2">
            <Field label="Model (optional)" hint="Blank = connection default.">
              <Input value={s.tts.model} onChange={(v) => set('tts', { model: v })} placeholder="e.g. gpt-4o-mini-tts" />
            </Field>
            <Field label={`Speed: ${Number(s.tts.speed).toLocaleString('en-GB')}×`} hint="Not every provider supports changing the speed.">
              <input type="range" min={0.5} max={2} step={0.05} value={s.tts.speed} onChange={(e) => set('tts', { speed: Number(e.target.value) })} aria-label="Speech speed" />
            </Field>
          </div>
          <Field label="Style instruction (optional)" hint="OpenAI gpt-4o-mini-tts only: “Friendly, calm, as if on the telephone at a doctor’s surgery.”">
            <Input value={s.tts.instructions} onChange={(v) => set('tts', { instructions: v })} maxLength={500} />
          </Field>
        </MoreFields>
        <TtsTest s={s} d={d} />
      </div>

      <div className="card" data-tour="voice-stt">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>
            <Icon name="mic" size={18} /> Speech recognition
          </h2>
          {d.routed.stt ? <Badge tone="green">{d.routed.stt.label}</Badge> : <Badge>not connected</Badge>}
        </div>
        <div className="grid2">
          <Field label="Provider" hint="Automatic uses the “Transcription” mapping under AI providers.">
            <ConnSelect value={s.stt.connection_id} onChange={(v) => set('stt', { connection_id: v })} list={stt} routed={d.routed.stt} />
          </Field>
          <Field label="Language">
            <Select value={s.stt.language} onChange={(v) => set('stt', { language: v })} options={langOptions(s.stt.language)} />
          </Field>
        </div>
        <MoreFields id="voice-stt" values={[s.stt.model]}>
          <Field label="Model (optional)">
            <Input value={s.stt.model} onChange={(v) => set('stt', { model: v })} placeholder="e.g. gpt-4o-transcribe, nova-3" />
          </Field>
        </MoreFields>
        <MicTest s={s} />
      </div>

      <div className="card" data-tour="voice-phone">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>
            <Icon name="phone" size={18} /> Phone (AI phone agent)
          </h2>
          <Badge tone={plan.engine === 'own' && plan.transport !== 'twilio' ? 'green' : 'gray'}>{TRANSPORT_NAME[plan.transport]}</Badge>
        </div>
        <Field label="Voice and listening on the phone" tour="voice-phone-engine">
          <Select value={s.phone.engine} onChange={(v) => set('phone', { engine: v })} options={[['twilio', 'Twilio (default) – German voices from Amazon Polly and Google'], ['own', 'Own provider – your voice and speech recognition']]} />
        </Field>
        {own && (
          <>
            <Field label="Transmission" hint="Live stream: Twilio opens a WebSocket connection to your server (public https address required). Turn-based recording: each sentence is recorded, recognised and the reply played back without interruption.">
              <Select value={s.phone.transport} onChange={(v) => set('phone', { transport: v })} options={TRANSPORTS} />
            </Field>
            <details className="voice-more">
              <summary>Use a different provider or voice for phone calls than above</summary>
              <div className="grid2">
                <Field label="Phone voice provider">
                  <ConnSelect value={s.phone.tts_connection_id} onChange={(v) => set('phone', { tts_connection_id: v })} list={tts} routed={s.tts.connection_id ? tts.find((c) => c.id === s.tts.connection_id) : d.routed.tts} />
                </Field>
                <Field label="Speech recognition provider">
                  <ConnSelect value={s.phone.stt_connection_id} onChange={(v) => set('phone', { stt_connection_id: v })} list={stt} routed={s.stt.connection_id ? stt.find((c) => c.id === s.stt.connection_id) : d.routed.stt} />
                </Field>
                <Field label="Phone voice (optional)">
                  <Input value={s.phone.tts_voice} onChange={(v) => set('phone', { tts_voice: v })} placeholder="as above" />
                </Field>
                <Field label="Models (optional)">
                  <div className="row">
                    <Input value={s.phone.tts_model} onChange={(v) => set('phone', { tts_model: v })} placeholder="Voice" />
                    <Input value={s.phone.stt_model} onChange={(v) => set('phone', { stt_model: v })} placeholder="Recognition" />
                  </div>
                </Field>
              </div>
              {tts.find((c) => c.id === phoneVoiceConn)?.provider === 'elevenlabs' && <Check checked={s.phone.tts_ws} onChange={(v) => set('phone', { tts_ws: v })} label="Speak ElevenLabs via WebSocket (even faster start)" />}
            </details>
            <Field label={`Pause until the agent replies: ${s.phone.endpoint_ms} ms`} hint="How long the caller must be silent before the agent assumes they have finished speaking.">
              <input type="range" min={300} max={2500} step={100} value={s.phone.endpoint_ms} onChange={(e) => set('phone', { endpoint_ms: Number(e.target.value) })} aria-label="Pause until a reply is received" />
            </Field>
            <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
              <Check checked={s.phone.barge_in} onChange={(v) => set('phone', { barge_in: v })} label="Callers may interrupt the agent" />
              <Check checked={s.phone.filler} onChange={(v) => set('phone', { filler: v })} label="“One moment please” if the reply takes longer" />
            </div>
          </>
        )}
        <div className="voice-plan" data-tour="voice-phone-plan">
          <strong className="small">Next call <span className="muted">(with saved settings)</span></strong>
          <div className="small">
            {plan.engine === 'twilio' ? (
              'Twilio voice (default).'
            ) : (
              <>
                {TRANSPORT_NAME[plan.transport]}
                {plan.tts && <> · Voice: {plan.tts.label}</>}
                {plan.stt && <> · Recognition: {plan.stt.label}{plan.stt.live ? ' (live)' : ' (per sentence)'}</>}
              </>
            )}
          </div>
          {plan.problems.map((p: string) => (
            <div key={p} className="voice-warn small">
              {p}
            </div>
          ))}
          {own && !d.phone.twilio_ready && <div className="voice-warn small">Twilio access and number are still missing (Settings → Telephony).</div>}
          {own && !d.phone.agent_ready && <div className="voice-warn small">The AI phone agent needs the AI assistant enabled (Settings → Telephony).</div>}
          <div className="muted small">If your own provider drops mid-call, Twilio continues speaking – the call never goes silent.</div>
        </div>
        <h3 style={{ marginTop: 16 }}>Response times of recent calls</h3>
        <Latency l={d.latency} />
      </div>

      <div className="card" data-tour="voice-agent">
        <h2>
          <Icon name="bot" size={18} /> HyperLevel Agent
        </h2>
        <p className="muted small">Microphone button in the Agent window: record, transcribe, check text and send. Everyone can configure this differently for themselves. You always confirm CRM changes yourself – spoken commands do not confirm anything.</p>
        <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
          <Check checked={s.agent.read_aloud} onChange={(v) => set('agent', { read_aloud: v })} label="Read agent replies aloud (default for all)" />
          <Check checked={s.agent.auto_send} onChange={(v) => set('agent', { auto_send: v })} label="Send recognised text immediately, without checking it first" />
        </div>
      </div>

      <div className="card" data-tour="voice-voicemail">
        <h2>
          <Icon name="phone" size={18} /> Voicemails
        </h2>
        <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
          <Check checked={s.voicemail_transcribe} onChange={(v) => setS({ ...s, voicemail_transcribe: v })} label="Transcribe voicemails with your own speech recognition" />
          <Check checked={s.call_summary} onChange={(v) => setS({ ...s, call_summary: v })} label="Add a short summary with the next step (uses the AI assistant)" />
        </div>
        <p className="muted small">The text appears on the call and in the inbox. Please turn off Twilio transcription then (Settings → Telephony).</p>
      </div>

      <div className="card">
        <h2>Usage over the last {d.usage.days} days</h2>
        <p className="small">
          {d.usage.tts_chars.toLocaleString('en-GB')} characters spoken ({d.usage.tts_calls} calls) · {d.usage.stt_calls} recordings transcribed · {d.usage.phone_calls} phone calls with own voice ({Math.round(d.usage.phone_seconds / 60)} min)
        </p>
        <p className="muted small">You’ll be billed by the provider; here you can only see how much HyperLevel has requested.</p>
      </div>

      <div className="row voice-save">
        <button className="btn" onClick={save}>
          Save
        </button>
      </div>
    </div>
  );
}
