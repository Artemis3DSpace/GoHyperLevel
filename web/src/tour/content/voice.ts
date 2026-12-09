import type { Tour } from '../types';

/** Stimme: speech providers of the sub-account (text to speech, speech to text), the phone agent's own voice, push-to-talk of the HyperLevel Agent. */
export const VOICE_TOURS: Tour[] = [
  {
    id: 'voice',
    title: 'Stimme & Spracherkennung',
    summary: 'Eigene Stimme for Telefonagent and KI-Agent, Mikrofon-Taste, Voicemail as Text – with your Anbieter (ElevenLabs, OpenAI, Deepgram, lokal …).',
    icon: 'audio',
    group: 'ai',
    perm: 'settings',
    minutes: 6,
    routes: ['settings/voice'],
    keywords: 'stimme sprache sprachausgabe spracherkennung tts stt elevenlabs deepgram cartesia whisper telefon voicemail mikrofon vorlesen diktieren live stream',
    learned: ['Anbieter for Sprachausgabe and Spracherkennung wählen and the Stimme testen', 'the KI-Telefonagenten with eigener Stimme telefonieren lassen – live or in Aufnahme-Runden', 'Mikrofon-Taste and Vorlesen in KI-Agenten einstellen', 'Voicemails automatisch als Text bekommen'],
    docs: { label: 'Voice', file: 'voice' },
    steps: [
      { title: 'Stimme and Zuhören', route: 'settings/voice', target: 'voice-page', text: 'here legst du fest, with welchem Anbieter {brand} spricht and zuhört: am Telefon, in KI-Agenten and for Voicemails. the Schlüssel liegen under **KI-Anbieter** – without Anbieter bleibt alles wie bisher.' },
      { title: 'Sprachausgabe', target: 'voice-tts', text: 'Welcher Anbieter spricht, with welchem Modell, in welcher Sprache and wie schnell? „Automatisch“ nimmt the Zuordnung from the KI-Anbietern. Anbieter with „Live“ können am Telefon streamen.' },
      { title: 'Die Stimme', target: 'voice-voice', text: 'Mit **Stimmen laden** zeigt dir der Anbieter seine Stimmen. Du kannst auch eine Stimmen-ID selbst eintragen, etwa eine eigene geklonte Stimme.' },
      { title: 'Stimme testen', target: 'voice-test', text: 'Spricht einen Satz with the aktuellen Settings – still ungespeichert. So hörst du immediately, ob Stimme, Tempo and Sprache passen.' },
      { title: 'Spracherkennung', target: 'voice-stt', text: 'who wandelt Gesprochenes in Text um? for Telefonate are Deepgram and AssemblyAI live, alle anderen erkennen Satz for Satz. with **Mikrofon testen** prüfst du Anbieter and Mikrofon.' },
      { title: 'Telefon mit eigener Stimme', target: 'voice-phone-engine', text: 'Standard is the Stimme von Twilio. with „Eigener Anbieter“ spricht the KI-Telefonagent with deiner Stimme – live per Stream or in Aufnahme-Runden. Fällt the Anbieter from, spricht Twilio weiter.' },
      { title: 'what beim nächsten Anruf passiert', target: 'voice-phone-plan', text: 'here steht, welcher Weg and welche Anbieter genutzt are – and what still fehlt, etwa the öffentliche https-Adresse for the Live-Stream.' },
      { title: 'Antwortzeiten', target: 'voice-latency', optional: true, text: 'after the ersten Anrufen siehst du, wie schnell the Agent antwortet: Erkennen, KI and Sprachausgabe einzeln. under etwa a Sekunde fühlt sich gut to.', missing: 'Sobald es Telefonate mit eigener Stimme gab, erscheinen hier die Antwortzeiten.' },
      { title: 'HyperLevel Agent', target: 'voice-agent', text: 'the Mikrofon-Taste in KI-Agenten nimmt on, erkennt and legt the Text to check ins Feld. Antworten lassen sich vorlesen. Änderungen am CRM bestätigst du immer selbst.' },
      { title: 'Voicemails', target: 'voice-voicemail', text: 'Voicemails werden mit deiner Spracherkennung zu Text, auf Wunsch mit kurzer Zusammenfassung. Die Transkription von Twilio dann ausschalten.' },
    ],
  },
];
