import type { Tool } from './mcp.js';

/**
 * MCP tools of the voice layer ("Stimme"): the HyperLevel Agent, Claude and Codex can read and change the voice settings, list
 * voices, try one out and transcribe an audio file. Every tool is a thin relay onto the REST API (modules/voice.ts), so
 * permissions, validation and the audit log apply. Audio itself is never returned (too large for a model's context).
 */

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const RO = { readOnlyHint: true, openWorldHint: false };
const W = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const OUT = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const q = (params: Record<string, unknown>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const out = s.toString();
  return out ? `?${out}` : '';
};

const SETTINGS_SCHEMA = {
  type: 'object',
  description: 'Only specify the fields that change. tts: {connection_id, model, voice, language, speed 0.5–2, instructions}. stt: {connection_id, model, language}. phone: {engine "twilio"|"own", transport "auto"|"stream"|"turns", tts_connection_id, tts_model, tts_voice, stt_connection_id, stt_model, tts_ws, endpoint_ms 300–2500, barge_in, filler}. agent: {read_aloud, auto_send}. voicemail_transcribe, call_summary (booleans).',
  additionalProperties: true,
};

export const VOICE_TOOLS: Tool[] = [
  {
    name: 'ghl_voice_get_settings',
    title: 'Stimme: Einstellungen',
    description:
      'The voice settings of a sub-account (speech output, speech recognition, phone agent with its own voice or a Twilio voice, voice control of the agent) along with the connected providers, what will be used for the next call, usage over the last 30 days and response times.',
    inputSchema: obj({ ...LOC }, ['location_id']),
    annotations: RO,
    run: (call, a) => call.api('GET', '/api/voice/settings', { location: a.location_id }),
  },
  {
    name: 'ghl_voice_update_settings',
    title: 'Stimme: Einstellungen ändern',
    description: 'Changes voice settings (only the fields named). Connections must exist under Settings → AI providers. Returns the new settings.',
    inputSchema: obj({ ...LOC, settings: SETTINGS_SCHEMA }, ['location_id', 'settings']),
    annotations: W,
    run: (call, a) => call.api('PUT', '/api/voice/settings', { location: a.location_id, body: a.settings }),
  },
  {
    name: 'ghl_voice_list_voices',
    title: 'Stimme: verfügbare Stimmen',
    description: 'Voices of the speech-output provider (live from the provider or a built-in list), optionally filtered by language (e.g. "de"). Any voice id can be entered for voice; free text is always allowed.',
    inputSchema: obj({ ...LOC, connection_id: { type: 'string', description: 'Connection (otherwise the default mapping)' }, language: { type: 'string', description: 'Language code, e.g. de or de-DE' } }, ['location_id']),
    annotations: RO,
    run: (call, a) => call.api('GET', `/api/voice/voices${q({ connection_id: a.connection_id, language: a.language })}`, { location: a.location_id }),
  },
  {
    name: 'ghl_voice_test_voice',
    title: 'Stimme testen',
    description: 'Speaks a short text with the chosen voice (costs a few characters at the provider) and reports whether it worked: provider, model, voice, duration. The audio itself is not returned.',
    inputSchema: obj({ ...LOC, text: { type: 'string', description: 'Text (at most 300 characters)' }, voice: { type: 'string' }, connection_id: { type: 'string' }, model: { type: 'string' }, language: { type: 'string' } }, ['location_id']),
    annotations: OUT,
    run: async (call, a) => {
      const { location_id, ...body } = a;
      const r = await call.api('POST', '/api/voice/test', { location: location_id as string, body });
      const { audio: _audio, ...rest } = r as Record<string, unknown>;
      return { ok: true, ...rest };
    },
  },
  {
    name: 'ghl_voice_transcribe',
    title: 'Audio in Text umwandeln',
    description: 'Transcribes an audio file (voicemail, recording) with the sub-account\'s speech recognition. Either upload_id (file from the media library) or url (public https address, at most 15 MB).',
    inputSchema: obj({ ...LOC, upload_id: { type: 'string', description: 'ID of a media library file' }, url: { type: 'string', description: 'https address of the audio file' }, language: { type: 'string', description: 'Language code, default: de' }, vocabulary: { type: 'string', description: 'Names and terms to be recognised' } }, ['location_id']),
    annotations: OUT,
    run: (call, a) => {
      const { location_id, ...body } = a;
      return call.api('POST', '/api/voice/transcribe-url', { location: location_id as string, body });
    },
  },
  {
    name: 'ghl_voice_phone_latency',
    title: 'Stimme: Antwortzeiten am Telefon',
    description: 'How quickly the phone agent responds: summary (median/95th percentile of total time, speech recognition, AI, speech output, interruptions) and the latest conversation turns.',
    inputSchema: obj({ ...LOC, limit: { type: 'integer', description: 'How many turns (default 60, at most 200)' } }, ['location_id']),
    annotations: RO,
    run: (call, a) => call.api('GET', `/api/voice/latency${q({ limit: a.limit })}`, { location: a.location_id }),
  },
];
