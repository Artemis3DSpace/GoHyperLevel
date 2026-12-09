import { useEffect, useState } from 'react';
import { History, Plus, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useLocale, useT } from '../i18n';
import { Check, Field, Modal, Select, Tabs, act, navigate } from '../ui';
import { browserVoices, readAloud, stopReading } from '../focus/speech';
import { canWake, loadCompanion, openCheckin, saveCompanion, setWake, useBus, useCompanion, wakeOn, type CheckinPrefs } from './store';
import { GrowthBriefingFields, RoleField } from './Growth';
import { ACCOUNT_TTS, BROWSER_TTS, DEFAULT_TTS_PROVIDER, DEFAULT_TTS_VOICE, JARVIS_PROVIDER_VOICES, JARVIS_VOICE_LABELS, companionConnection, loadVoiceInfo, speechPlan, type VoiceInfo } from './voice';

/**
 * The companion's settings (from the chip next to focus mode's prompt): who answers and its name, the wake word (per device, with the
 * honest note where the audio goes), the shortcut, reading aloud and the voice, and the proactive check-ins with their history.
 * Every change is saved at once. ✕, Esc or a click outside closes it (the shared Modal); the focus goes back to the chip.
 * 1.0.54: the conversation mode (follow-up window, barge-in), the voice engine (classic or realtime via Gemini Live) and the tab
 * "Proactive" – Eigeninitiative (level, AI or rules) and the event triggers (on/off and priority each).
 */

interface Proactive {
  triggers: { id: string; label: string; hint: string; default_priority: 'interrupt' | 'digest'; on: boolean; priority: 'interrupt' | 'digest'; allowed: boolean }[];
  ai: { ready: boolean; reason: string };
  level: 'low' | 'balanced' | 'high';
  live: { available: boolean; connections: { id: string; label: string }[] };
}
const WINDOWS = [0, 5, 8, 15];
/** Avatars to pick with one click ('' = the default: the sub-account's, the agency's or the agent's own). */
const AVATARS = ['', '✨', '🤖', '🦉', '🦊', '🐝', '🧭', '💡', '🎩', '🌱'];

interface Defaults {
  name: string;
  avatar: string;
  agency: { name: string; avatar: string };
  builtin: { de: string; en: string };
  may_edit: boolean;
  may_edit_agency: boolean;
}

/**
 * The defaults for everyone who has not chosen a name or avatar: the sub-account's (admins and people with the settings area) and the
 * agency's (admins). Order: own choice → sub-account → agency → "Assistant"/"Assistant".
 */
function AccountDefaults() {
  const t = useT('companion');
  const locale = useLocale();
  const [d, setD] = useState<Defaults | null>(null);
  const [locName, setLocName] = useState('');
  const [agName, setAgName] = useState('');
  useEffect(() => {
    api
      .get<Defaults>('/api/companion/defaults')
      .then((r) => (setD(r), setLocName(r.name), setAgName(r.agency.name)))
      .catch(() => setD(null));
  }, []);
  if (!d || (!d.may_edit && !d.may_edit_agency)) return null;
  const builtin = locale === 'en' ? d.builtin.en : d.builtin.de;
  const saveLoc = async (patch: { name?: string; avatar?: string }) => {
    const r = await act(() => api.put<Defaults>('/api/companion/defaults', patch));
    if (r) (setD(r), void loadCompanion(true));
  };
  const saveAgency = async (patch: { name?: string; avatar?: string }) => {
    const r = await act(() => api.put<{ name: string; avatar: string }>('/api/companion/agency-defaults', patch));
    if (r) (setD({ ...d, agency: r }), void loadCompanion(true));
  };
  return (
    <>
      <h3 className="cmp-set-h">{t('Default for everyone')}</h3>
      <p className="cmp-note">{t('Applies to everyone who has not chosen a name. Whoever enters their own name keeps it.')}</p>
      {d.may_edit && (
        <Field label={t('Name in this sub-account')} hint={t('Empty = the agency’s default, otherwise {name}.', { name: d.agency.name || builtin })}>
          <input value={locName} maxLength={40} placeholder={d.agency.name || builtin} onChange={(e) => setLocName(e.target.value)} onBlur={() => locName !== d.name && void saveLoc({ name: locName })} />
        </Field>
      )}
      {d.may_edit && (
        <Field label={t('Avatar in this sub-account')}>
          <Select value={d.avatar} onChange={(v) => void saveLoc({ avatar: v })} options={AVATARS.map((a): [string, string] => [a, a || t('Default')])} />
        </Field>
      )}
      {d.may_edit_agency && (
        <Field label={t('Name for all sub-accounts (agency)')} hint={t('Empty = {name}.', { name: builtin })}>
          <input value={agName} maxLength={40} placeholder={builtin} onChange={(e) => setAgName(e.target.value)} onBlur={() => agName !== d.agency.name && void saveAgency({ name: agName })} />
        </Field>
      )}
    </>
  );
}

const browserTz = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
};

export function CompanionSettings({ onClose, initialTab = 'companion' }: { onClose: () => void; initialTab?: 'companion' | 'voice' | 'checkins' | 'proactive' }) {
  const t = useT('companion');
  const locale = useLocale();
  const lang = locale === 'en' ? 'en' : 'de';
  const c = useCompanion();
  const bus = useBus();
  const p = c.prefs;
  const [tab, setTab] = useState(initialTab);
  const [agents, setAgents] = useState<{ id: string; name: string; emoji: string }[]>([]);
  const [name, setName] = useState(p.name);
  const [phrase, setPhrase] = useState(p.wake_phrase);
  const [wake, setWakeState] = useState(wakeOn());
  const ownVoices = () => browserVoices(lang);
  const [voices, setVoices] = useState(ownVoices);
  const [info, setInfo] = useState<VoiceInfo | null>(null);
  const [serverVoices, setServerVoices] = useState<{ id: string; name: string }[]>([]);
  const shownVoice = (v: string) => (v === DEFAULT_TTS_VOICE || v === 'en-GB-Neural2-B' ? '' : v);
  const [ttsVoice, setTtsVoice] = useState(shownVoice(p.tts_voice));
  const [hearing, setHearing] = useState(false);
  const [history, setHistory] = useState<any[] | null>(null);
  const [custom, setCustom] = useState(() => !c.intervals.includes(p.checkin.minutes));
  const [trying, setTrying] = useState(false);
  const [pro, setPro] = useState<Proactive | null>(null);
  const [ideas, setIdeas] = useState<any[] | null>(null);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    api
      .get('/api/agent/bootstrap')
      .then((b) => setAgents((b?.agents ?? []).map((a: any) => ({ id: a.id, name: a.name, emoji: a.emoji }))))
      .catch(() => setAgents([]));
  }, []);
  useEffect(() => {
    setName(p.name);
    setPhrase(p.wake_phrase);
  }, [p.name, p.wake_phrase]);
  useEffect(() => {
    // the browser fills its voice list a moment later
    const s = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
    if (!s) return;
    const on = () => setVoices(ownVoices());
    s.addEventListener?.('voiceschanged', on);
    return () => s.removeEventListener?.('voiceschanged', on);
  }, [lang]);
  useEffect(() => setWakeState(wakeOn()), [bus.wake]);
  useEffect(() => {
    if (tab === 'voice') void loadVoiceInfo(true).then(setInfo);
  }, [tab]);
  useEffect(() => setTtsVoice(shownVoice(p.tts_voice)), [p.tts_voice]);
  const conn = info ? companionConnection(p, info.connections) : null;
  useEffect(() => {
    // the provider's voices for the picker (needs the settings right – otherwise the field is free text)
    setServerVoices([]);
    if (!conn) return;
    let alive = true;
    api
      .get<any>(`/api/voice/voices?connection_id=${encodeURIComponent(conn.id)}`)
      .then((r) => alive && setServerVoices((r?.voices ?? []).filter((v: any) => v && typeof v.id === 'string').map((v: any) => ({ id: v.id, name: String(v.name ?? v.id) }))))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [conn?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (tab === 'checkins' && !history) api.get<any[]>('/api/companion/checkins').then(setHistory).catch(() => setHistory([]));
  }, [tab, history]);
  useEffect(() => {
    if (tab === 'proactive' || tab === 'voice') api.get<Proactive>('/api/companion/proactive').then(setPro).catch(() => setPro(null));
  }, [tab, p.events, p.initiative]);
  const suggestNow = async () => {
    setThinking(true);
    const r = await act(() => api.post<{ suggestions: any[] }>('/api/companion/initiative/run', { lang }));
    setThinking(false);
    setIdeas(r?.suggestions ?? []);
  };

  const save = (patch: Parameters<typeof saveCompanion>[0]) => act(() => saveCompanion(patch));
  const saveCheckin = (patch: Partial<CheckinPrefs>) => save({ checkin: patch, ...(p.tz ? {} : { tz: browserTz() }) });
  const toggleWake = (on: boolean) => {
    setWake(on);
    setWakeState(on);
  };
  const tryNow = async () => {
    setTrying(true);
    const r = await act(() => api.post('/api/companion/checkins/run', { lang }));
    setTrying(false);
    if (r?.id) {
      onClose();
      openCheckin(r.id);
    }
  };

  const conns = (info?.connections ?? []).filter((x) => x.usable !== false);
  const hasGoogle = conns.some((x) => x.provider === DEFAULT_TTS_PROVIDER);
  // a provider with its own default voice (Google, kie.ai) is connected – then the "add Google" hint is noise
  const hasJarvisVoice = conns.some((x) => !!JARVIS_PROVIDER_VOICES[x.provider]);
  const jarvisLabel = JARVIS_VOICE_LABELS[p.tts_provider]?.[lang === 'en' ? 'en' : 'de'] ?? '';
  const who = p.tts_provider === BROWSER_TTS || p.tts_provider === ACCOUNT_TTS ? p.tts_provider : conn ? `c:${conn.id}` : `p:${p.tts_provider}`;
  const whoOptions: [string, string][] = [
    ...conns.map((x): [string, string] => [`c:${x.id}`, `${x.label || x.provider} (${x.provider})`]),
    ...(who.startsWith('p:') ? [[who, p.tts_provider === DEFAULT_TTS_PROVIDER ? t('Google Cloud Speech – no connection yet') : t('{provider} – no connection yet', { provider: p.tts_provider })] as [string, string]] : []),
    ...(!hasGoogle && !who.startsWith('p:') ? [['p:google_speech', t('Google Cloud Speech – no connection yet')] as [string, string]] : []),
    [ACCOUNT_TTS, t('The sub-account’s voice (Settings → Voice)')],
    [BROWSER_TTS, t('Browser voice')],
  ];
  const pickWho = (v: string) => {
    if (v === BROWSER_TTS || v === ACCOUNT_TTS) return void save({ tts_provider: v });
    if (v.startsWith('p:')) return void save({ tts_provider: v.slice(2), tts_connection_id: '', ...(JARVIS_PROVIDER_VOICES[v.slice(2)] ? { tts_voice: DEFAULT_TTS_VOICE } : {}) });
    const x = conns.find((k) => `c:${k.id}` === v);
    if (!x) return;
    // a voice belongs to its provider: another provider starts with its own default (the default voice for Google and kie.ai)
    const voice = x.provider === p.tts_provider ? p.tts_voice : JARVIS_PROVIDER_VOICES[x.provider] ? DEFAULT_TTS_VOICE : '';
    void save({ tts_provider: x.provider, tts_connection_id: x.id, tts_voice: voice });
  };
  const listen = async () => {
    if (hearing) {
      stopReading();
      return setHearing(false);
    }
    setHearing(true);
    const plan = speechPlan(p, info ?? (await loadVoiceInfo()), lang === 'en' ? 'en' : 'de');
    await readAloud(lang === 'en' ? `Good day. I am ${c.name}. How can I help?` : `Guten Tag, ich bin ${c.name}. Wie kann ich helfen?`, { ...plan, lang }); // i18n-ignore (spoken sample, chosen by language)
    setHearing(false);
  };
  const serverChosen = p.tts_provider !== BROWSER_TTS && p.tts_provider !== ACCOUNT_TTS;

  const ci = p.checkin;
  const tz = browserTz();
  const next = c.next_checkin ? new Date(c.next_checkin).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <Modal title={t('{name} – companion', { name: c.name })} onClose={onClose} className="cmp-settings">
      <Tabs
        tabs={[
          ['companion', t('Companion')],
          ['voice', t('Voice')],
          ['checkins', t('Check-ins')],
          ['proactive', t('Proactive')],
        ]}
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
      />
      {tab === 'companion' && (
        <div className="cmp-set">
          <Field label={t('Who answers')} hint={t('The companion is the HyperLevel Agent or one of your AI agents – with its tools, permissions, confirmations and audit log. It also decides who does the tasks you give in focus mode.')}>
            <Select
              value={p.agent_id ?? ''}
              onChange={(v) => void save({ agent_id: v || null })}
              options={[['', t('Built-in assistant – HyperLevel Agent (default)')], ...agents.map((a): [string, string] => [a.id, `${a.emoji} ${a.name}`])]}
            />
          </Field>
          {c.agent_missing && <p className="cmp-warn">{t('The chosen agent is no longer available – the HyperLevel Agent answers until you pick another one.')}</p>}
          <Field label={t('Name')} hint={t('What your assistant is called – everywhere in the app, in the agent panel and in the wake word. Empty = {name}.', { name: c.default_name })}>
            <input value={name} maxLength={40} placeholder={c.default_name} onChange={(e) => setName(e.target.value)} onBlur={() => name !== p.name && void save({ name })} />
          </Field>
          <Field label={t('Avatar')} hint={t('An emoji for your assistant. Empty = default.')}>
            <div className="cmp-avatars" role="radiogroup" aria-label={t('Avatar')}>
              {AVATARS.map((a) => (
                <button key={a || 'default'} type="button" role="radio" aria-checked={p.avatar === a} className={`cmp-avatar${p.avatar === a ? ' on' : ''}`} onClick={() => void save({ avatar: a })} title={a || t('Default')}>
                  {a || t('Default')}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('Tone')} hint={t('How {name} talks to you – in the chat and in focus mode.', { name: c.name })}>
            <Select
              value={p.tone}
              onChange={(v) => void save({ tone: v as typeof p.tone })}
              options={[
                ['neutral', t('Neutral')],
                ['casual', t('Casual')],
                ['formal', t('Formal')],
              ]}
            />
          </Field>
          <RoleField p={p} save={save} />
          <AccountDefaults />
        </div>
      )}
      {tab === 'voice' && (
        <div className="cmp-set">
          <h3 className="cmp-set-h">{t('Wake word')}</h3>
          {canWake() ? (
            <>
              <Check checked={wake} onChange={toggleWake} label={t('Listen for “{phrase}” – on this device', { phrase: c.wake_phrase })} tour="companion-wake" />
              <Field label={t('Wake word')} hint={t('Empty = “Hey” and the name.')}>
                <input value={phrase} maxLength={60} placeholder={c.wake_phrase} onChange={(e) => setPhrase(e.target.value)} onBlur={() => phrase !== p.wake_phrase && void save({ wake_phrase: phrase })} />
              </Field>
              {bus.wakeError && <p className="cmp-warn">{t(bus.wakeError)}</p>}
              <p className="cmp-note">
                {t(
                  'The wake word uses your browser’s speech recognition – only on this device and only while the tab is visible. In Chrome and Edge the audio goes to the browser’s maker for that (Google or Microsoft), in Safari to Apple. HyperLevel only gets the text after the wake word; nothing is recorded or stored. While it listens, the edge button shows a green ear – one click turns it off.',
                )}
              </p>
            </>
          ) : (
            <p className="cmp-note">{t('This browser has no speech recognition of its own (e.g. Firefox) – the wake word is not available here. The edge button and Alt+J still work.')}</p>
          )}
          <h3 className="cmp-set-h">{t('Conversation mode')}</h3>
          <Field label={t('Keep listening after the answer')} hint={t('How long the microphone stays open after {name} spoke – you simply keep talking. Silence closes it; “thanks {name}”, “stop” or “that’s all” ends the conversation.', { name: c.name })}>
            <Select value={String(WINDOWS.includes(p.conversation_window) ? p.conversation_window : 8)} onChange={(v) => void save({ conversation_window: Number(v) })} options={WINDOWS.map((w): [string, string] => [String(w), w === 0 ? t('Off – one question, one answer') : t('{n} seconds', { n: w })])} />
          </Field>
          <Check checked={p.barge_in} onChange={(v) => void save({ barge_in: v })} label={t('Interrupting allowed: when I speak, {name} stops (also a click or Space)', { name: c.name })} />
          <p className="cmp-note">{t('The microphone is only open during a conversation – it starts with your spoken question and ends with silence, Esc or ✕. While it is open, focus mode shows “Microphone on”. Pauses are detected in the browser only.')}</p>
          <Field label={t('Voice engine')} hint={t('Classic: speech recognition → agent → speech, sentence by sentence. Realtime: Gemini Live speaks and listens at the same time (through the server, your key stays there); tasks still go through the agent with confirmation by click.')}>
            <Select
              value={p.voice_engine}
              onChange={(v) => void save({ voice_engine: v as 'classic' | 'gemini_live' })}
              options={[
                ['classic', t('Classic (default)')],
                ['gemini_live', t('Realtime – Gemini Live')],
              ]}
            />
          </Field>
          {p.voice_engine === 'gemini_live' && pro && !pro.live.available && (
            <p className="cmp-warn">
              {t('For the realtime voice, add a “Google Gemini” connection with an API key under AI providers. Until then {name} speaks the classic way.', { name: c.name })}{' '}
              <a
                href="/app/settings/ai-providers"
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                  navigate('settings/ai-providers');
                }}
              >
                {t('Settings → AI providers')}
              </a>
            </p>
          )}
          {p.voice_engine === 'gemini_live' && pro && pro.live.connections.length > 1 && (
            <Field label={t('Gemini connection')}>
              <Select value={p.live_connection_id} onChange={(v) => void save({ live_connection_id: v })} options={[['', t('Automatic (the first one)')], ...pro.live.connections.map((x): [string, string] => [x.id, x.label])]} />
            </Field>
          )}
          <h3 className="cmp-set-h">{t('Keyboard shortcuts')}</h3>
          <Check checked={p.shortcut} onChange={(v) => void save({ shortcut: v })} label={t('Alt+J: hold to talk, press briefly for hands-free')} />
          <h3 className="cmp-set-h">{t('Reply')}</h3>
          <Check checked={p.voice_reply} onChange={(v) => void save({ voice_reply: v })} label={t('Answer spoken questions out loud')} />
          <Check checked={!!p.read_aloud} onChange={(v) => void save({ read_aloud: v })} label={t('Read answers to typed questions aloud too')} />
          <h3 className="cmp-set-h">{t('{name}’s voice', { name: c.name })}</h3>
          <Field label={t('Who speaks')} hint={t('This sub-account’s connections that can speak (Settings → AI providers). Default: Google Cloud Speech with a clear native male voice in the app’s language.')}>
            <Select value={who} onChange={pickWho} options={whoOptions} />
          </Field>
          {serverChosen && (
            <Field
              label={t('Provider voice')}
              hint={
                p.tts_provider === DEFAULT_TTS_PROVIDER
                  ? t('Empty = automatic: {voice} (native speaker, matching the app language).', { voice: jarvisLabel })
                  : jarvisLabel
                    ? t('Empty = automatic: {voice}, speaks in the app language.', { voice: jarvisLabel })
                    : undefined
              }
            >
              <input
                value={ttsVoice}
                maxLength={120}
                list="cmp-tts-voices"
                placeholder={jarvisLabel}
                onChange={(e) => setTtsVoice(e.target.value)}
                onBlur={() => {
                  const v = ttsVoice.trim() || (JARVIS_PROVIDER_VOICES[p.tts_provider] ? DEFAULT_TTS_VOICE : '');
                  if (v !== p.tts_voice) void save({ tts_voice: v });
                }}
              />
              <datalist id="cmp-tts-voices">
                {serverVoices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </datalist>
            </Field>
          )}
          {info && !hasJarvisVoice && (
            <p className="cmp-warn" data-tour="companion-google-hint">
              {t('For the default voice add a “Google Cloud Speech” connection with an API key under AI providers (enable the Text-to-Speech API in the Google project)')}{' – '}
              <a
                href="/app/settings/ai-providers"
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                  navigate('settings/ai-providers');
                }}
              >
                {t('Settings → AI providers')}
              </a>
              .{p.tts_provider === DEFAULT_TTS_PROVIDER && ` ${t('Until then the browser voice speaks.')}`}
            </p>
          )}
          {serverChosen && /^en-/i.test(p.tts_voice) && lang === 'de' && <p className="cmp-note">{t('An English voice reads German answers with an English accent.')}</p>}
          <Field label={t('Browser voice')} hint={t('Speaks when there is no server voice. Automatic = a natural voice in your language.')}>
            <Select value={p.browser_voice} onChange={(v) => void save({ browser_voice: v })} options={[['', t('Automatic')], ...voices.map((v): [string, string] => [v.name, `${v.name} (${v.lang})`])]} />
          </Field>
          <div className="cmp-actions">
            <button type="button" className="btn secondary small" onClick={() => void listen()}>
              {hearing ? t('Stop') : t('Listen')}
            </button>
          </div>
        </div>
      )}
      {tab === 'checkins' && (
        <div className="cmp-set">
          <p className="cmp-note">{t('{name} checks in by itself: what is burning right now and where to go next – from your data, with your permissions. Proactive never means on its own: every step goes to the agent first, which asks before doing anything.', { name: c.name })}</p>
          <Field label={t('When')}>
            <Select
              value={ci.mode}
              onChange={(v) => void saveCheckin({ mode: v as CheckinPrefs['mode'] })}
              options={[
                ['off', t('Off')],
                ['interval', t('At an interval')],
                ['daily', t('At fixed times')],
              ]}
            />
          </Field>
          {ci.mode === 'interval' && (
            <div className="cmp-row">
              <Field label={t('All')}>
                <Select
                  value={custom ? 'custom' : String(ci.minutes)}
                  onChange={(v) => {
                    if (v === 'custom') return setCustom(true);
                    setCustom(false);
                    void saveCheckin({ minutes: Number(v) });
                  }}
                  options={[...c.intervals.map((m): [string, string] => [String(m), m < 60 ? t('{n} minutes', { n: m }) : m === 60 ? t('1 hour') : t('{n} hours', { n: m / 60 })]), ['custom', t('Custom …')]]}
                />
              </Field>
              {custom && (
                <Field label={t('Minutes (5–1440)')}>
                  <input type="number" min={5} max={1440} defaultValue={ci.minutes} onBlur={(e) => void saveCheckin({ minutes: Math.round(Number(e.target.value)) })} />
                </Field>
              )}
            </div>
          )}
          {ci.mode === 'daily' && (
            <div className="cmp-times" data-tour="companion-times">
              {ci.times.map((tm, i) => (
                <span key={`${tm}-${i}`} className="cmp-time">
                  <input type="time" defaultValue={tm} aria-label={t('Time {n}', { n: i + 1 })} onBlur={(e) => e.target.value && e.target.value !== tm && void saveCheckin({ times: ci.times.map((x, j) => (j === i ? e.target.value : x)) })} />
                  {ci.times.length > 1 && (
                    <button type="button" className="icon-btn" aria-label={t('Remove time')} onClick={() => void saveCheckin({ times: ci.times.filter((_, j) => j !== i) })}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </span>
              ))}
              {ci.times.length < 6 && (
                <button type="button" className="btn small secondary" onClick={() => void saveCheckin({ times: [...ci.times, ci.times.includes('12:00') ? '17:00' : '12:00'] })}>
                  <Plus size={14} /> {t('Time')}
                </button>
              )}
            </div>
          )}
          {ci.mode !== 'off' && (
            <>
              {ci.mode === 'interval' && (
                <>
                  <div className="cmp-row">
                    <Field label={t('Quiet hours from')}>
                      <input type="time" defaultValue={ci.quiet_from} onBlur={(e) => e.target.value && void saveCheckin({ quiet_from: e.target.value })} />
                    </Field>
                    <Field label={t('to')}>
                      <input type="time" defaultValue={ci.quiet_to} onBlur={(e) => e.target.value && void saveCheckin({ quiet_to: e.target.value })} />
                    </Field>
                  </div>
                  <p className="cmp-note">{t('No interval check-ins during quiet hours – fixed times always apply.')}</p>
                </>
              )}
              <Check checked={ci.weekdays_only} onChange={(v) => void saveCheckin({ weekdays_only: v })} label={t('Weekdays only (Mon–Fri)')} />
              <Check checked={ci.only_changed} onChange={(v) => void saveCheckin({ only_changed: v })} label={t('Only when something changed')} />
              <Check checked={ci.speak} onChange={(v) => void saveCheckin({ speak: v })} label={t('Read check-ins aloud while the app is open')} />
              <p className="cmp-note">
                {t('Time zone: {tz}', { tz: c.tz })}
                {tz && tz !== c.tz && (
                  <>
                    {' · '}
                    <button type="button" className="linkish" onClick={() => void save({ tz })}>
                      {t('Use {tz}', { tz })}
                    </button>
                  </>
                )}
                {next && ` · ${t('Next check-in at the earliest: {when}', { when: next })}`}
              </p>
              <p className="cmp-note">{t('On your phone: turn on push under Settings → My account (kind “Check-ins des Companions”).')}</p>
            </>
          )}
          <div className="cmp-actions">
            <button type="button" className="btn secondary small" onClick={() => void tryNow()} disabled={trying} data-tour="companion-try">
              {trying ? t('Creating …') : t('Try a check-in now')}
            </button>
          </div>
          <h3 className="cmp-set-h">
            <History size={15} /> {t('History (30 days)')}
          </h3>
          {history === null ? (
            <p className="cmp-note">{t('Loading …')}</p>
          ) : !history.length ? (
            <p className="cmp-note">{t('No check-ins yet.')}</p>
          ) : (
            <ul className="cmp-history">
              {history.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openCheckin(h.id);
                    }}
                  >
                    <span className="cmp-history-when">{new Date(h.created_at).toLocaleString(undefined, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="cmp-history-what">{h.hotspots?.[0]?.title ?? h.say}</span>
                    {!h.seen && <span className="cmp-history-new">{t('new')}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {tab === 'proactive' && (
        <div className="cmp-set" data-tour="companion-proactive">
          <p className="cmp-note">{t('{name} speaks up when something happens and brings ideas of its own – prepared, never on its own authority: you always confirm sending, changing and deleting with a click.', { name: c.name })}</p>
          <GrowthBriefingFields p={p} save={save} name={c.name} onClose={onClose} />
          <h3 className="cmp-set-h">
            <Sparkles size={15} /> {t('Initiative')}
          </h3>
          <Field label={t('How proactive')} hint={t('Reserved: at most one suggestion per check-in, operational only. Balanced: up to two, once a day also a strategic idea. Very proactive: more often, with ideas about where your business could go.')}>
            <Select
              value={p.initiative}
              onChange={(v) => void save({ initiative: v as 'low' | 'balanced' | 'high' })}
              options={[
                ['low', t('Reserved')],
                ['balanced', t('Balanced (default)')],
                ['high', t('Very proactive')],
              ]}
            />
          </Field>
          {pro &&
            (pro.ai.ready ? (
              <p className="cmp-note">{t('The AI looks at your pipeline, inbox, tasks, invoices, appointments and saved notes and prepares drafts. Kinds you decline come up less often, nothing twice.')}</p>
            ) : (
              <p className="cmp-warn">
                {t('Without an AI provider, {name} suggests by fixed rules (from “What’s burning?”).', { name: c.name })} {pro.ai.reason ? t(pro.ai.reason) : ''}
              </p>
            ))}
          <div className="cmp-actions">
            <button type="button" className="btn secondary small" onClick={() => void suggestNow()} disabled={thinking} data-tour="companion-suggest">
              {thinking ? t('{name} is thinking …', { name: c.name }) : t('What do you suggest now?')}
            </button>
          </div>
          {ideas && (ideas.length ? (
            <ul className="cmp-history">
              {ideas.map((s) => (
                <li key={s.id}>
                  <span className="cmp-history-what">
                    <strong>{s.title}</strong> – {s.say}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="cmp-note">{t('Nothing new right now – I’ll speak up as soon as there is something.')}</p>
          ))}
          <h3 className="cmp-set-h">{t('Event triggers')}</h3>
          <Check checked={p.events.on} onChange={(v) => void save({ events: { on: v } })} label={t('Speak up on events by myself')} />
          {p.events.on && (
            <>
              <p className="cmp-note">{t('Right away: {name} speaks when the app is open (at most every three minutes), otherwise you get a push. Collected: in the next check-in. During quiet hours everything is collected.', { name: c.name })}</p>
              <table className="cmp-triggers">
                <tbody>
                  {(pro?.triggers ?? []).map((tr) => (
                    <tr key={tr.id} className={tr.allowed ? '' : 'off'}>
                      <td>
                        <Check checked={tr.on && tr.allowed} onChange={(v) => void save({ events: { triggers: { [tr.id]: { on: v } } } })} label={t(tr.label)} />
                        <span className="cmp-trigger-hint">{tr.allowed ? t(tr.hint) : t('You have no access to this area.')}</span>
                      </td>
                      <td>
                        <Select
                          value={tr.priority}
                          onChange={(v) => void save({ events: { triggers: { [tr.id]: { priority: v as 'interrupt' | 'digest' } } } })}
                          options={[
                            ['interrupt', t('Immediately')],
                            ['digest', t('Collected')],
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Field label={t('“Message unanswered” after (minutes)')}>
                <input type="number" min={5} max={1440} defaultValue={p.events.unanswered_minutes} onBlur={(e) => Number(e.target.value) !== p.events.unanswered_minutes && void save({ events: { unanswered_minutes: Math.round(Number(e.target.value)) } })} />
              </Field>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
