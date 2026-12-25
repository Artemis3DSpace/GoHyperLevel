import { asyncMap } from '../core/async.js';
import type { LocationRow, Module } from '../core/app.js';
import { parseJson, parseRows } from '../core/db.js';
import { HttpError, bad, notFound, num, text, type Ctx } from '../core/http.js';
import { render } from '../core/template.js';
import { addDaysYmd, formatInTz, ymdInTz, zonedToUtc } from '../core/time.js';
import { id, normalizeEmail, normalizePhone, now } from '../core/util.js';
import { SUMMARY_SCHEMA, contactBlock, nowLine, parseSummary, redactSecrets } from '../services/ai-context.js';
import { contactName, contactVars, getContact, logActivity, upsertContact, type Contact } from '../services/contacts.js';
import { notifyTeam, sendToContact } from '../services/messaging.js';
import { createOpportunity, getPipeline } from '../services/opportunities.js';
import { isOpen, twiml, usableNumber, voicemailTwiml } from '../services/twilio.js';
import {
  OUTCOMES,
  SUMMARY_TASK_VOICE,
  VOICES,
  VOICE_SCHEMA,
  cleanVoiceSettings,
  dialogue,
  fillerTwiml,
  gatherTwiml,
  parseVoiceOutput,
  resolveOutcome,
  sayHangup,
  sayWith,
  shouldAnswer,
  slotLines,
  speakable,
  spokenWhen,
  transferTwiml,
  voiceTask,
  withVoiceDefaults,
  type Turn,
  type VoiceAction,
  type VoiceAiSettings,
  type VoiceArgs,
  type VoiceOutput,
} from '../services/voice-ai.js';
import type { PhoneReply, VoiceBrain } from '../services/voice-types.js';
import { bookAppointment, type CalendarRow } from './calendars.js';
import { freeDays as sharedFreeDays } from '../services/ai-booking.js';
import { finalizeCall, syncMessage, telephonyConfig, verifyTwilio, type DialTargets, type VoiceAgentInput } from './telephony.js';

/**
 * KI-Telefonagent: Claude answers inbound calls (always, outside business hours or when nobody picks
 * up). Twilio <Gather input="speech"> turns the caller's words into text, the module asks Claude (via
 * app.services.aiRun – monthly limit and log of the KI-Assistent, its knowledge base as system prompt)
 * for a short spoken answer plus at most one tool call (book an appointment, take a message, task,
 * opportunity, SMS with the booking link, transfer to a person, end the call), executes the tool
 * after strict validation and speaks the answer with the next <Gather>. The state of every call lives
 * in voice_ai_sessions. Afterwards: summary on the call, note + timeline on the contact, workflow
 * trigger "KI-Anruf beendet" with the outcome, e-mail/push to the team.
 */

export const VOICE_TRIGGER = 'voice_ai.completed';
const SOURCE = 'KI-Telefonagent';
/** Safety net against call floods: AI-answered calls per sub-account and hour. */
const HOURLY_CALL_CAP = 30;
/** Model calls per caller turn (answer + one follow-up after a tool result). */
const MAX_HOPS = 2;
/** How long a webhook waits for Claude before playing a filler (Twilio gives up after 15 s). Tests lower it. */
export const voiceTiming = { replyMs: 9000, waitMs: 10000 };

type Session = Record<string, any> & { transcript: Turn[]; actions: { type: string; ok: boolean; detail: string; at: string }[]; outcomes: string[] };

const TIMEOUT = Symbol('timeout');
function race<T>(p: Promise<T>, ms: number): Promise<T | typeof TIMEOUT> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(TIMEOUT), ms);
    t.unref?.();
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      () => (clearTimeout(t), resolve(TIMEOUT)),
    );
  });
}


export const voiceAiModule: Module = {
  name: 'voice-ai',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE voice_ai_settings (
        location_id TEXT PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE,
        data TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL
      );
      CREATE TABLE voice_ai_sessions (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
        call_id TEXT NOT NULL REFERENCES calls(id) ON DELETE CASCADE, call_sid TEXT NOT NULL,
        contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL, from_number TEXT NOT NULL DEFAULT '',
        stage TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active',
        turns INTEGER NOT NULL DEFAULT 0, silences INTEGER NOT NULL DEFAULT 0, errors INTEGER NOT NULL DEFAULT 0, ai_calls INTEGER NOT NULL DEFAULT 0,
        transcript TEXT NOT NULL DEFAULT '[]', actions TEXT NOT NULL DEFAULT '[]', outcomes TEXT NOT NULL DEFAULT '[]',
        outcome TEXT NOT NULL DEFAULT '', end_reason TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '', next_step TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL DEFAULT '', appointment_id TEXT, task_id TEXT, opportunity_id TEXT,
        transfer_status TEXT NOT NULL DEFAULT '', error TEXT NOT NULL DEFAULT '',
        started_at TEXT NOT NULL, last_at TEXT NOT NULL, ended_at TEXT
      );
      CREATE UNIQUE INDEX voice_ai_sessions_sid ON voice_ai_sessions(location_id, call_sid);
      CREATE INDEX voice_ai_sessions_started ON voice_ai_sessions(location_id, started_at);
      CREATE INDEX voice_ai_sessions_open ON voice_ai_sessions(ended_at, last_at);
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    const hook = (name: string, loc: string) => `${app.baseUrl()}/hooks/twilio/${name}/${loc}`;
    app.services.workflowTriggers = [...(app.services.workflowTriggers ?? []), VOICE_TRIGGER];

    // --- settings -----------------------------------------------------------------
    const load = async (locId: string): Promise<VoiceAiSettings> => withVoiceDefaults(parseJson((await db.get('SELECT data FROM voice_ai_settings WHERE location_id = ?', locId)), ['data'])?.data);
    const allowedCalendars = async (locId: string, s: VoiceAiSettings): Promise<CalendarRow[]> =>
      parseRows((await db.all<CalendarRow>('SELECT * FROM calendars WHERE location_id = ? AND active = 1 ORDER BY name', locId)), ['availability', 'settings'])
        .filter((c) => !s.calendar_ids.length || s.calendar_ids.includes(c.id))
        .slice(0, 3);

    // --- sessions -------------------------------------------------------------------
    const readSession = (row: any): Session | undefined => (row ? (parseJson(row, ['transcript', 'actions', 'outcomes']) as Session) : undefined);
    const sessionBySid = async (locId: string, sid: string | undefined) => (sid ? readSession((await db.get('SELECT * FROM voice_ai_sessions WHERE location_id = ? AND call_sid = ?', locId, sid))) : undefined);
    const sessionById = async (sesId: string) => readSession((await db.get('SELECT * FROM voice_ai_sessions WHERE id = ?', sesId)));
    const save = async (ses: Session, patch: Record<string, unknown>) => {
      Object.assign(ses, patch);
      await db.update('voice_ai_sessions', ses.id, { ...patch, last_at: now() });
    };
    const say = async (ses: Session, role: Turn['role'], line: string) => {
      if (!line.trim()) return;
      await save(ses, { transcript: [...ses.transcript, { role, text: redactSecrets(line.trim()).slice(0, 2000), at: now() }] });
    };
    const record = (ses: Session, type: string, ok: boolean, detail: string, outcome?: string) =>
      save(ses, {
        actions: [...ses.actions, { type, ok, detail: detail.slice(0, 500), at: now() }],
        ...(ok && outcome && !ses.outcomes.includes(outcome) ? { outcomes: [...ses.outcomes, outcome] } : {}),
      });
    const getCall = async (callId: string) => (await db.get('SELECT * FROM calls WHERE id = ?', callId));
    const callerPhone = (ses: Session) => normalizePhone(usableNumber(ses.from_number));

    /** Who can take a transfer: the fixed number, or the ring group of the telephony (mobiles + browser phones). */
    const transferTargets = async (loc: LocationRow, s: VoiceAiSettings, call: any): Promise<DialTargets> => {
      if (s.transfer_number) return { numbers: [s.transfer_number], clients: [] };
      const cfg = (await telephonyConfig(app, loc.id));
      return (await app.services.voiceDialTargets?.({ locationId: loc.id, call, forward: cfg.forward })) ?? { numbers: cfg.forward, clients: [] };
    };

    // --- the agent takes the call (hook from telephony) ---------------------------------
    app.services.voiceAgent = async (input: VoiceAgentInput): Promise<string | undefined> => {
      const { loc, call, stage, open } = input;
      const s = (await load(loc.id));
      if (!input.force && (stage === 'outbound' || !shouldAnswer(s.mode, stage, open))) return undefined;
      if ((await db.get('SELECT id FROM voice_ai_sessions WHERE location_id = ? AND call_sid = ?', loc.id, call.sid))) return undefined;
      const problem: string | null = app.services.aiReady ? (await app.services.aiReady(loc.id)) : 'AI assistant is missing';
      if (problem) {
        console.warn(`[voice-ai] ${loc.id}: nimmt nicht ab – ${problem}`);
        return undefined;
      }
      const lastHour = (await db.get<{ n: number }>('SELECT COUNT(*) n FROM voice_ai_sessions WHERE location_id = ? AND started_at > ?', loc.id, new Date(Date.now() - 3600_000).toISOString()))!.n;
      if (lastHour >= HOURLY_CALL_CAP) return undefined;
      const t = now();
      const contact = call.contact_id ? (await getContact(app, loc.id, call.contact_id)) : undefined;
      // Outbound calls (modules/voice-outbound.ts) bring their own opening line.
      const greeting = speakable(render(input.greeting || s.greeting, { location: loc, contact: contactVars(contact) }), 500);
      const ses: Session = {
        id: id(),
        location_id: loc.id,
        call_id: call.id,
        call_sid: call.sid,
        contact_id: call.contact_id ?? null,
        from_number: input.party ?? call.from_number ?? '',
        stage,
        status: 'active',
        transcript: [{ role: 'agent', text: greeting, at: t }],
        actions: [],
        outcomes: [],
        started_at: t,
        last_at: t,
      };
      await db.insert('voice_ai_sessions', ses);
      await db.run(`UPDATE calls SET answered = 1, answered_at = ?, status = 'in-progress', reason = 'ai', updated_at = ? WHERE id = ?`, t, t, call.id);
      await syncMessage(app, (await getCall(call.id))!);
      if (call.contact_id) await logActivity(app, loc.id, call.contact_id, 'call.ai_started', stage === 'outbound' ? 'AI telephone agent calls – contact has answered' : 'AI telephone agent has answered the call');
      // The voice layer (modules/voice-phone.ts) may carry the call with the sub-account's own voice and speech recognition.
      const own: string | undefined = await app.services.voiceTransport?.({ loc, call, sessionId: ses.id, greeting });
      return own ?? gatherTwiml({ say: greeting, voice: s.voice, action: `${hook('voice-ai', loc.id)}?t=0` });
    };

    const gather = (loc: string, s: VoiceAiSettings, ses: Session, line: string) => gatherTwiml({ say: line, voice: s.voice, action: `${hook('voice-ai', loc)}?t=${ses.turns}` });
    /** Replies with every delivery the transports need (see PhoneReply). */
    const listen = (loc: string, s: VoiceAiSettings, ses: Session, line: string): PhoneReply => ({ say: line, then: 'listen', twiml: gather(loc, s, ses, line), next: '' });
    const hangUp = (s: VoiceAiSettings, line: string): PhoneReply => ({ say: line, then: 'hangup', twiml: sayHangup(line, s.voice), next: sayHangup('', s.voice) });

    /** Ends the call from our side; finalizeCall fires call.completed, which finishes the session. */
    const endCall = async (ses: Session, reason: string) => {
      await save(ses, { end_reason: reason, status: 'closing' });
      const call = (await getCall(ses.call_id));
      if (!call) return;
      const secs = call.answered_at ? (Date.now() - Date.parse(call.answered_at)) / 1000 : 0;
      await finalizeCall(app, call, 'completed', { duration: secs });
    };

    /** Something broke (Claude down, budget used up, nonsense twice): the caller gets the voicemail. */
    const fallback = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, error: string): Promise<PhoneReply> => {
      console.warn(`[voice-ai] ${loc.id}: Voicemail statt KI – ${error}`);
      await save(ses, { end_reason: 'error', error: error.slice(0, 500), status: 'fallback' });
      await record(ses, 'fallback', true, error);
      const call = (await getCall(ses.call_id));
      const cfg = (await telephonyConfig(app, loc.id));
      await db.run(`UPDATE calls SET answered = 0, answered_at = NULL, status = 'ringing', reason = 'ai_error', updated_at = ? WHERE id = ?`, now(), ses.call_id);
      const line = `Sorry, I’m currently experiencing a technical fault. ${cfg.s.voicemail ? 'Please leave your name, number and the nature of your enquiry after the beep – we will call you back.' : 'Please ring back later.'}`;
      await say(ses, 'agent', line);
      if (!cfg.s.voicemail) {
        if (call) await finalizeCall(app, (await getCall(ses.call_id))!, 'missed', { reason: 'ai_error' });
        return hangUp(s, line);
      }
      // Telephony's recording hook stores it as the call's voicemail (call.voicemail → session ends).
      const vm = voicemailTwiml({ greeting: '', record: true, maxLength: cfg.s.max_length, action: hook('voice-recording', loc.id), transcribe: cfg.s.transcribe });
      return { say: line, then: 'voicemail', twiml: vm.replace('<Response>', `<Response>${sayWith(line, s.voice)}`), next: vm };
    };

    // --- prompt context --------------------------------------------------------------
    // The free times are the shared booking logic (services/ai-booking.ts) – the chat bot and the agents' auto-replies ask the same.
    const freeDays = async (cal: CalendarRow, from: string, days: number, perDay: number, maxDays: number) => (await sharedFreeDays(app, cal, from, days, perDay, maxDays));
    const calLabel = (c: CalendarRow) => `Calendar ‘${c.name}’ (calendar_id: ${c.id}, ${c.duration} minutes, time zone ${c.timezone})`;
    const slotsBlock = async (cals: CalendarRow[]) => {
      const parts = (await asyncMap(cals, async (c) => {
        const lines = slotLines((await freeDays(c, ymdInTz(new Date(), c.timezone), 14, 4, 5)));
        return `${calLabel(c)}:\n${lines || 'No availability in the next 14 days'}`;
      }));
      return `<freie_termine>\n${parts.join('\n\n')}\nWeitere Zeiten eines Tages liefert "check_slots".\n</freie_termine>`;
    };
    const STAGE_TEXT: Record<string, string> = { inbound: 'The agent answers calls directly', unanswered: 'No one from the team was able to take the call', outbound: 'YOU make the call (outgoing call) – the contact has answered' };
    const DONE_TYPES = ['book_appointment', 'take_message', 'create_task', 'create_opportunity', 'send_booking_link', 'transfer_done'];
    const callBlock = (ses: Session, s: VoiceAiSettings, tools: VoiceAction[]) => {
      const done = ses.actions.filter((a) => a.ok && DONE_TYPES.includes(a.type)).map((a) => a.detail);
      const lines = [
        `Anrufer-Nummer: ${callerPhone(ses) || 'suppressed'}`,
        `Accepted because: ${STAGE_TEXT[ses.stage] ?? STAGE_TEXT.unanswered}`,
        `Discussion thread ${ses.turns} of no more than ${s.max_turns}`,
        done.length ? `Already done: ${done.join('; ')}` : '',
        !tools.includes('transfer') ? 'Transferring the call: not possible – no one is available at the moment. Instead, offer to take a message.' : '',
      ].filter(Boolean);
      return `<anruf>\n${lines.join('\n')}\n</anruf>`;
    };
    const pipelineFor = async (locId: string, s: VoiceAiSettings) => (s.pipeline_id ? (await getPipeline(app, locId, s.pipeline_id)) : undefined);
    const toolsFor = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, cals: CalendarRow[]): Promise<VoiceAction[]> => {
      const t: VoiceAction[] = ['none'];
      if (s.booking && cals.length) t.push('check_slots', 'book_appointment');
      t.push('take_message');
      if (s.tasks) t.push('create_task');
      if ((await pipelineFor(loc.id, s))) t.push('create_opportunity');
      if (s.sms_link && cals.length && callerPhone(ses)) t.push('send_booking_link');
      if (s.transfer && ses.transfer_status !== 'failed') {
        const tg = (await transferTargets(loc, s, (await getCall(ses.call_id))));
        if (tg.numbers.length || tg.clients.length) t.push('transfer');
      }
      t.push('end_call');
      return t;
    };
    const promptFor = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, tools: VoiceAction[], cals: CalendarRow[], toolResult?: string) => {
      const contact = ses.contact_id ? (await getContact(app, loc.id, ses.contact_id)) : undefined;
      const cfg = (await telephonyConfig(app, loc.id));
      // Extra context other modules add per call, e.g. the goal and script of an outbound call (app.services.voicePromptExtras).
      const extras = ((app.services.voicePromptExtras ?? []) as ((ses: Record<string, any>) => string | undefined)[]).map((fn) => fn(ses) ?? '');
      return [
        callBlock(ses, s, tools),
        ...extras,
        contactBlock(contact),
        tools.includes('book_appointment') ? await slotsBlock(cals) : '',
        toolResult ? `<werkzeug_ergebnis>\n${toolResult}\n</werkzeug_ergebnis>` : '',
        dialogue(ses.transcript),
        nowLine(loc.timezone, isOpen(cfg.s.hours_mode, cfg.s.hours, loc.timezone)),
        voiceTask(s, loc.name, tools),
      ]
        .filter(Boolean)
        .join('\n\n');
    };
    const conversationOf = async (locId: string, contactId: string | null) => (contactId ? ((await db.get('SELECT id FROM conversations WHERE location_id = ? AND contact_id = ?', locId, contactId))?.id ?? null) : null);
    const askClaude = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, tools: VoiceAction[], cals: CalendarRow[], toolResult?: string) => {
      const r = await app.services.aiRun({
        locationId: loc.id,
        purpose: 'voice_agent',
        user: (await promptFor(loc, s, ses, tools, cals, toolResult)),
        schema: VOICE_SCHEMA,
        maxTokens: 1500,
        contactId: ses.contact_id,
        conversationId: (await conversationOf(loc.id, ses.contact_id)),
      });
      await save(ses, { ai_calls: (ses.ai_calls ?? 0) + 1 });
      return parseVoiceOutput(r.text, tools);
    };

    // --- tools ---------------------------------------------------------------------------
    /** Names/e-mail the caller gave: fills empty contact fields (never overwrites), creates a contact if there is none. */
    const applyLead = async (loc: LocationRow, ses: Session, a: VoiceArgs): Promise<Contact | undefined> => {
      let contact = ses.contact_id ? (await getContact(app, loc.id, ses.contact_id)) : undefined;
      const patch: Record<string, string> = {};
      if (a.first_name && !contact?.first_name) patch.first_name = a.first_name;
      if (a.last_name && !contact?.last_name) patch.last_name = a.last_name;
      if (a.email && !contact?.email) {
        const email = normalizeEmail(a.email);
        if (!(await db.get('SELECT id FROM contacts WHERE location_id = ? AND email = ? AND id <> ?', loc.id, email, contact?.id ?? ''))) patch.email = email;
      }
      if (!Object.keys(patch).length) return contact;
      if (!contact && !patch.first_name && !patch.last_name) return contact;
      contact = (await upsertContact(app, loc.id, contact ? { id: contact.id, ...patch } : { ...patch, phone: callerPhone(ses) }, { source: SOURCE })).contact;
      if (!ses.contact_id) await attachContact(ses, contact.id);
      return contact;
    };
    const attachContact = async (ses: Session, contactId: string) => {
      await save(ses, { contact_id: contactId });
      await db.run('UPDATE calls SET contact_id = ? WHERE id = ? AND contact_id IS NULL', contactId, ses.call_id);
      await syncMessage(app, (await getCall(ses.call_id))!);
    };
    const newTask = async (locId: string, contactId: string | null, title: string, description: string) => {
      const taskId = id();
      await db.insert('tasks', { id: taskId, location_id: locId, contact_id: contactId, title: title.slice(0, 200), description: description.slice(0, 4000), due_at: now(), assigned_to: null, done: 0, created_at: now() });
      return taskId;
    };
    const pickCalendar = (cals: CalendarRow[], calendarId: string) => cals.find((c) => c.id === calendarId) ?? (cals.length === 1 || !calendarId ? cals[0] : undefined);

    interface Step {
      /** Final reply (transfer, hang-up) – skips the normal "say + listen". */
      reply?: PhoneReply;
      /** What to say before the next <Gather>. */
      line?: string;
      /** Tool result the model has to see before it can answer. */
      followUp?: string;
    }

    const runTool = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, out: VoiceOutput, cals: CalendarRow[]): Promise<Step> => {
      const a = out.args;
      const contact = (await applyLead(loc, ses, a));
      const who = contact ? contactName(contact) : callerPhone(ses) || 'Anrufer';
      switch (out.action) {
        case 'none':
          return { line: out.say };
        case 'check_slots': {
          const cal = pickCalendar(cals, a.calendar_id);
          if (!cal) return { followUp: `Calendar unknown. Permitted: ${cals.map((c) => `${c.name} (${c.id})`).join(', ')}` };
          const day = (await freeDays(cal, a.date, 1, 16, 1))[0];
          const next = day ? [] : (await freeDays(cal, addDaysYmd(a.date, 1), 14, 4, 3));
          await record(ses, 'check_slots', true, `Freie Zeiten am ${a.date} nachgesehen`);
          return {
            followUp: day
              ? `Available times in ${calLabel(cal)}:\n${slotLines([day])}`
              : `At ${a.date}, nothing is available in ${calLabel(cal)}. ${next.length ? ` Next available days:\n${slotLines(next)}` : ' Nor in the 14 days following that.'}`,
          };
        }
        case 'book_appointment': {
          const cal = pickCalendar(cals, a.calendar_id);
          if (!cal) return { followUp: `Booking not possible: calendar unknown. Permitted: ${cals.map((c) => `${c.name} (${c.id})`).join(', ')}` };
          if (!contact?.first_name && !contact?.last_name && !a.first_name && !a.last_name) return { followUp: 'Entry not possible: The caller’s name is missing – please ask for their first name and surname first.' };
          if (ses.outcomes.includes('booked') && ses.actions.filter((x) => x.type === 'book_appointment' && x.ok).length >= 2) return { followUp: 'Booking not possible: Two appointments have already been booked for this call. Please record any further requests as a message.' };
          const start = zonedToUtc(a.date, a.time, cal.timezone);
          try {
            const appt = (await bookAppointment(app, cal, {
              start: start.toISOString(),
              contact: contact ? { id: contact.id } : { first_name: a.first_name, last_name: a.last_name, email: a.email, phone: callerPhone(ses) },
              notes: [a.message && `Request: ${a.message}`, `Booked over the telephone by ${SOURCE}.`].filter(Boolean).join('\n'),
              source: SOURCE,
              // What a caller says is not proven: a known e-mail address must not get this caller's number.
              publicInput: true,
            }));
            if (!ses.contact_id && appt.contact_id) await attachContact(ses, appt.contact_id);
            const when = spokenWhen(appt.start_at, cal.timezone);
            await save(ses, { appointment_id: appt.id });
            await record(ses, 'book_appointment', true, `Appointment booked: ${cal.name}, ${formatInTz(appt.start_at, cal.timezone)}`, 'booked');
            const booked = (await getContact(app, loc.id, appt.contact_id));
            let sms = false;
            // Only to the number that is calling (never to a contact matched by a claimed e-mail).
            if (s.booking_sms && booked?.phone && booked.phone === callerPhone(ses)) {
              sms = true;
              void sendToContact(app, loc.id, {
                contactId: booked.id,
                channel: 'sms',
                body: `Your appointment at ${loc.name}: ${formatInTz(appt.start_at, cal.timezone, { weekday: 'long' })} (${cal.name}). Manage or cancel: ${app.baseUrl()}/book/manage/${appt.manage_token}`,
                source: SOURCE,
                ignoreDnd: true,
              }).catch(() => undefined);
            }
            return { line: `I have added your appointment: ${when}. ${sms ? ' You’ll receive a text message with the details shortly.' : ''} Is there anything else I can do for you?` };
          } catch (e) {
            const msg = e instanceof HttpError && e.status === 409 ? 'Unfortunately, this slot is no longer available.' : (e as Error).message;
            await record(ses, 'book_appointment', false, `Posting ${a.date} ${a.time} failed: ${msg}`);
            const day = (await freeDays(cal, a.date, 7, 6, 2));
            return { followUp: `Booking failed: ${msg}${day.length ? ` Available times in ${calLabel(cal)}:\n${slotLines(day)}` : ''}` };
          }
        }
        case 'take_message': {
          const message = `${ses.message ? `${ses.message}\n` : ''}${a.message}`.slice(0, 3000);
          let taskId = ses.task_id;
          if (s.tasks && !taskId) taskId = await newTask(loc.id, contact?.id ?? null, `Callback: ${who}${callerPhone(ses) ? ` (${callerPhone(ses)})` : ''}`, `Message to ${SOURCE}:\n${a.message}`);
          else if (taskId) await db.run('UPDATE tasks SET description = ? WHERE id = ?', `Message to ${SOURCE}:\n${message}`, taskId);
          await save(ses, { message, task_id: taskId ?? null });
          await record(ses, 'take_message', true, `Message ${a.message.slice(0, 160)}`, 'message');
          return { line: out.say };
        }
        case 'create_task': {
          const taskId = await newTask(loc.id, contact?.id ?? null, a.title, [a.message, `Created by ${SOURCE} (caller: ${who}).`].filter(Boolean).join('\n\n'));
          await save(ses, { task_id: ses.task_id ?? taskId });
          await record(ses, 'create_task', true, `Task created: ${a.title}`, 'task');
          return { line: out.say };
        }
        case 'create_opportunity': {
          const p = (await pipelineFor(loc.id, s));
          let target = contact;
          if (!target && callerPhone(ses)) {
            target = (await upsertContact(app, loc.id, { phone: callerPhone(ses) }, { source: SOURCE })).contact;
            await attachContact(ses, target.id);
          }
          if (!p || !target) return { followUp: 'Opportunity not possible (no contact or no pipeline). Please record the enquiry as a message instead.' };
          try {
            const opp = (await createOpportunity(app, loc.id, { pipeline_id: p.id, stage_id: s.stage_id || undefined, contact_id: target.id, name: `${contactName(target)} – ${a.title}`.slice(0, 120), source: SOURCE }));
            if (a.message) await db.insert('notes', { id: id(), location_id: loc.id, contact_id: target.id, body: `${SOURCE} – Kaufinteresse: ${a.title}\n${a.message}`, user_id: null, created_at: now() });
            await save(ses, { opportunity_id: opp.id });
            await record(ses, 'create_opportunity', true, `Opportunity created: ${a.title}`, 'opportunity');
            return { line: out.say };
          } catch (e) {
            await record(ses, 'create_opportunity', false, (e as Error).message);
            return { followUp: 'The opportunity could not be created. Please record the issue as a message.' };
          }
        }
        case 'send_booking_link': {
          const cal = pickCalendar(cals, a.calendar_id) ?? cals[0];
          let target = contact;
          if (!target && callerPhone(ses)) {
            target = (await upsertContact(app, loc.id, { phone: callerPhone(ses) }, { source: SOURCE })).contact;
            await attachContact(ses, target.id);
          }
          if (!cal || !target?.phone) return { line: 'I’m afraid I can’t send you a text message at the moment. Would you like to arrange the appointment directly with me?' };
          const m = await sendToContact(app, loc.id, { contactId: target.id, channel: 'sms', body: `You can book your appointment at ${loc.name} here: ${app.baseUrl()}/book/${cal.slug}`, source: SOURCE, ignoreDnd: true });
          const ok = m.status !== 'failed';
          await record(ses, 'send_booking_link', ok, ok ? `Buchungslink per SMS geschickt (${cal.name})` : `SMS failed: ${m.error}`, 'sms_link');
          return { line: ok ? out.say : 'Unfortunately, I was unable to send the text message just now. Would you like to arrange the appointment directly with me?' };
        }
        case 'transfer': {
          const call = await getCall(ses.call_id);
          const tg = s.transfer && ses.transfer_status !== 'failed' ? (await transferTargets(loc, s, call)) : { numbers: [], clients: [] };
          if (!tg.numbers.length && !tg.clients.length) return { line: 'I’m afraid I can’t get hold of anyone at the moment. However, I’d be happy to take a message regarding your enquiry – what is it about?' };
          await save(ses, { transfer_status: 'ringing', status: 'transferring' });
          await record(ses, 'transfer', true, `Weiterverbinden${a.reason ? `: ${a.reason}` : ''}`);
          const line = speakable(out.say) || 'I’ll put you through; please hold for a moment.';
          await say(ses, 'agent', line);
          const cfg = (await telephonyConfig(app, loc.id));
          const dial = { voice: s.voice, numbers: tg.numbers, clients: tg.clients, action: `${hook('voice-ai-transfer', loc.id)}?t=${ses.turns}`, timeout: cfg.s.ring_timeout };
          return { reply: { say: line, then: 'transfer', twiml: transferTwiml({ say: line, ...dial }), next: transferTwiml({ say: '', ...dial }) } };
        }
        case 'end_call': {
          const line = speakable(out.say) || s.goodbye;
          await say(ses, 'agent', line);
          await endCall(ses, 'agent');
          return { reply: hangUp(s, line) };
        }
      }
    };

    /** One caller turn: Claude (at most twice), the tool, and the TwiML to answer with. Never throws. */
    const runTurn = async (locId: string, sesId: string): Promise<PhoneReply> => {
      const loc = (await app.location(locId))!;
      const s = (await load(locId));
      let ses = (await sessionById(sesId))!;
      try {
        const cals = s.booking ? (await allowedCalendars(locId, s)) : [];
        let toolResult: string | undefined;
        for (let hop = 0; hop < MAX_HOPS; hop++) {
          const tools = (await toolsFor(loc, s, ses, cals)).filter((t) => !(hop > 0 && t === 'check_slots'));
          const parsed = await askClaude(loc, s, ses, tools, cals, toolResult);
          ses = (await sessionById(sesId))!;
          // The caller hung up meanwhile (or the fallback took over): nothing more to do.
          if (ses.status !== 'active' || ses.ended_at) return hangUp(s, '');
          if (!parsed.ok) {
            const errors = (ses.errors ?? 0) + 1;
            await save(ses, { errors });
            await record(ses, 'invalid', false, `Invalid AI answer: ${parsed.error}`);
            if (errors >= 2) return (await fallback(loc, s, ses, `KI-Antwort zweimal unbrauchbar (${parsed.error})`));
            const line = 'I’m sorry, I didn’t quite understand that. Could you please rephrase it?';
            await say(ses, 'agent', line);
            return listen(locId, s, ses, line);
          }
          await save(ses, { errors: 0 });
          const step = await runTool(loc, s, ses, parsed.value, cals);
          if (step.reply) return step.reply;
          if (step.followUp) {
            // The model sees the tool result and answers again (its interim line is never spoken).
            await say(ses, 'system', step.followUp.split('\n')[0]);
            toolResult = step.followUp;
            continue;
          }
          const line = speakable(step.line ?? (parsed.value.say || 'How else can I help you?'));
          await say(ses, 'agent', line);
          return listen(locId, s, ses, line);
        }
        const line = 'Unfortunately, that didn’t work. Shall I try a different approach, or shall I pass on your request to the team?';
        await say(ses, 'agent', line);
        return listen(locId, s, ses, line);
      } catch (e) {
        return (await fallback(loc, s, (await sessionById(sesId))!, (e as Error).message || 'Error'));
      }
    };

    // --- Twilio webhooks (signed with the account's auth token) ----------------------------
    interface Job {
      turn: number;
      promise: Promise<PhoneReply>;
      settled: boolean;
    }
    const pending = new Map<string, Job>();
    const route = (name: string, fn: (loc: LocationRow, p: Record<string, string>, q: URLSearchParams) => string | Promise<string>) =>
      router.post(`/hooks/twilio/${name}/:loc`, 'public', async (ctx: Ctx) => {
        const loc = (await app.location(ctx.params.loc));
        if (!loc) throw notFound();
        verifyTwilio(app, ctx, (await telephonyConfig(app, loc.id)).token);
        const p: Record<string, string> = {};
        for (const [k, v] of Object.entries(ctx.body ?? {})) if (typeof v === 'string') p[k] = v;
        return text(await fn(loc, p, ctx.query), 'text/xml; charset=utf-8');
      });
    const waitUrl = (loc: string, turn: number, n: number) => `${hook('voice-ai-wait', loc)}?t=${turn}&n=${n}`;
    const answerOrFiller = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, job: Job, ms: number, n: number) => {
      const r = await race(job.promise, ms);
      if (r !== TIMEOUT) return r.twiml;
      if (n > 2) {
        pending.delete(ses.id);
        return (await fallback(loc, s, (await sessionById(ses.id))!, 'The AI took too long')).twiml;
      }
      return fillerTwiml(n === 1 ? 'Please wait a moment.' : 'I’ll be ready in a moment.', s.voice, waitUrl(loc.id, job.turn, n));
    };

    /**
     * What the caller said (or silence) → an immediate reply (silence, limits) or the running job of this turn.
     * Shared by the <Gather> webhook and the voice layer's transports (Media Stream, recorded turns).
     */
    const startTurn = async (loc: LocationRow, s: VoiceAiSettings, ses: Session, said: string): Promise<{ reply?: PhoneReply; job?: Job }> => {
      const speech = said.replace(/\s+/g, ' ').trim().slice(0, 1000);
      if (!speech) {
        const silences = (ses.silences ?? 0) + 1;
        await save(ses, { silences });
        if (silences >= 2) {
          const line = 'I’m afraid I can’t hear you. Please do ring back. Goodbye!';
          await say(ses, 'agent', line);
          await endCall(ses, 'silence');
          return { reply: hangUp(s, line) };
        }
        const line = 'Are you still there? How can I help you?';
        await say(ses, 'agent', line);
        return { reply: listen(loc.id, s, ses, line) };
      }
      await say(ses, 'caller', speech);
      await save(ses, { silences: 0, turns: ses.turns + 1 });
      const elapsed = (Date.now() - Date.parse(ses.started_at)) / 1000;
      if (ses.turns > s.max_turns || elapsed > s.max_minutes * 60) {
        const line = 'Thank you very much, I’ve made a note of everything. Our team will be in touch with you. Goodbye!';
        await say(ses, 'agent', line);
        await record(ses, 'limit', true, ses.turns > s.max_turns ? `Maximum number of ${s.max_turns} rounds of discussions reached` : `Maximum duration of ${s.max_minutes} minutes reached`);
        await endCall(ses, 'limit');
        return { reply: hangUp(s, line) };
      }
      const job: Job = { turn: ses.turns, promise: runTurn(loc.id, ses.id), settled: false };
      pending.set(ses.id, job);
      void job.promise.finally(() => {
        job.settled = true;
        // Kept a minute for a late "wait" request, then dropped.
        setTimeout(() => pending.get(ses.id) === job && pending.delete(ses.id), 60_000).unref?.();
      });
      return { job };
    };

    /** <Gather> result: what the caller said (or silence) → next turn. */
    route('voice-ai', async (loc, p, q) => {
      const ses = (await sessionBySid(loc.id, p.CallSid));
      const s = (await load(loc.id));
      if (!ses || ses.status !== 'active') return sayHangup('', s.voice);
      // The same <Gather> result twice while Claude still works on it: wait for that answer.
      const running = pending.get(ses.id);
      if (running && !running.settled) return answerOrFiller(loc, s, ses, running, voiceTiming.replyMs, 1);
      if (Number(q.get('t') ?? -1) !== ses.turns) return gather(loc.id, s, ses, 'Pardon?');
      const started = (await startTurn(loc, s, ses, String(p.SpeechResult ?? '')));
      if (started.reply) return started.reply.twiml;
      return answerOrFiller(loc, s, ses, started.job!, voiceTiming.replyMs, 1);
    });

    /** Claude was slow: Twilio comes back here after the filler line. */
    route('voice-ai-wait', async (loc, p, q) => {
      const ses = (await sessionBySid(loc.id, p.CallSid));
      const s = (await load(loc.id));
      if (!ses || ses.status === 'ended') return sayHangup('', s.voice);
      const job = pending.get(ses.id);
      const turn = Number(q.get('t') ?? -1);
      if (!job || job.turn !== turn) {
        if (ses.status !== 'active') return sayHangup('', s.voice);
        return gather(loc.id, s, ses, 'I’m sorry, something went wrong there. Could you please repeat that?');
      }
      return answerOrFiller(loc, s, ses, job, voiceTiming.waitMs, Math.max(1, Math.round(num(q.get('n'), 1))) + 1);
    });

    // --- the brain for the voice layer's transports (own voice over a Media Stream / recorded turns) ------------------
    const brain: VoiceBrain = {
      open: async (locId, callSid) => {
        const ses = (await sessionBySid(locId, callSid));
        if (!ses || ses.status !== 'active' || ses.ended_at) return null;
        const s = (await load(locId));
        return { greeting: ses.transcript.find((t) => t.role === 'agent')?.text ?? '', maxMs: s.max_minutes * 60_000, voice: s.voice };
      },
      turn: async (locId, callSid, speech) => {
        const loc = (await app.location(locId));
        const ses = (await sessionBySid(locId, callSid));
        const s = (await load(locId));
        if (!loc || !ses || ses.status !== 'active' || ses.ended_at) return { reply: hangUp(s, '') };
        const running = pending.get(ses.id);
        if (running && !running.settled) return { job: running.promise };
        const started = (await startTurn(loc, s, ses, speech));
        return { reply: started.reply, job: started.job?.promise };
      },
      silence: async (locId, callSid) => {
        const loc = (await app.location(locId));
        const ses = (await sessionBySid(locId, callSid));
        if (!loc || !ses || ses.status !== 'active' || ses.ended_at) return null;
        return (await startTurn(loc, (await load(locId)), ses, '')).reply ?? null;
      },
      degrade: async (locId, callSid, line, reason) => {
        const loc = (await app.location(locId));
        const ses = (await sessionBySid(locId, callSid));
        if (!loc || !ses || ses.status !== 'active' || ses.ended_at) return null;
        await record(ses, 'voice_fallback', true, `Own voice unavailable (${reason.slice(0, 200)}) – continuing with the Twilio voice`);
        const text = line.trim() || 'I’m sorry, I didn’t quite catch that. Could you please repeat that?';
        if (!line.trim()) await say(ses, 'agent', text);
        return listen(locId, (await load(locId)), ses, text);
      },
      note: async (locId, callSid, type, ok, detail) => {
        const ses = (await sessionBySid(locId, callSid));
        if (ses) await record(ses, type, ok, detail);
      },
    };
    app.services.voiceBrain = brain;

    /** After a transfer <Dial>: someone took it → done; nobody → back to the agent (message instead). */
    route('voice-ai-transfer', async (loc, p) => {
      const ses = (await sessionBySid(loc.id, p.CallSid));
      const s = (await load(loc.id));
      if (!ses || ses.ended_at) return sayHangup('', s.voice);
      const call = await getCall(ses.call_id);
      if (call && (await app.services.voiceDialHeld?.(call))) return twiml('');
      const st = String(p.DialCallStatus ?? '');
      if (st === 'completed' || st === 'answered') {
        await save(ses, { transfer_status: 'answered' });
        await record(ses, 'transfer_done', true, 'Forwarded to the team', 'transferred');
        await endCall(ses, 'transfer');
        return sayHangup('', s.voice);
      }
      await save(ses, { transfer_status: 'failed', status: 'active' });
      await record(ses, 'transfer_failed', false, `Transfer without success (${st || 'no reply'})`);
      await say(ses, 'system', 'The call could not be transferred – nobody answered.');
      const line = 'Unfortunately, no one is available at the moment. However, I’d be happy to pass on your enquiry to the team. What is it about?';
      await say(ses, 'agent', line);
      return gather(loc.id, s, ses, line);
    });

    // --- after the call --------------------------------------------------------------------
    const fallbackSummary = (ses: Session, outcome: string) => {
      if (!ses.turns) return 'The caller did not say anything.';
      const firstCaller = ses.transcript.find((t) => t.role === 'caller')?.text ?? '';
      return `${OUTCOMES[outcome] ?? outcome}. ${ses.message ? `Message: ${ses.message}` : firstCaller ? `Anliegen: ${firstCaller.slice(0, 300)}` : ''}`.trim();
    };
    const transcriptText = (ses: Session) => ses.transcript.map((t) => `${t.role === 'caller' ? 'Anrufer' : t.role === 'agent' ? 'Assistent' : '·'}: ${t.text}`).join('\n');

    /** Summary, note, timeline, trigger and notifications – exactly once per call. */
    const finishSession = async (sesId: string) => {
      const job = pending.get(sesId);
      if (job) await race(job.promise, 20_000);
      pending.delete(sesId);
      if (!(await db.run(`UPDATE voice_ai_sessions SET status = 'ended', ended_at = ? WHERE id = ? AND ended_at IS NULL`, now(), sesId)).changes) return;
      const ses = (await sessionById(sesId))!;
      const loc = (await app.location(ses.location_id));
      if (!loc) return;
      const s = (await load(loc.id));
      const call = (await getCall(ses.call_id));
      const end = call?.status === 'voicemail' ? 'voicemail' : ses.end_reason || 'caller';
      // A browser phone took the transfer and put it on hold – the transfer action never came back.
      if (ses.transfer_status === 'ringing' && end !== 'voicemail' && call?.user_id && !ses.outcomes.includes('transferred')) ses.outcomes = [...ses.outcomes, 'transferred'];
      const outcome = resolveOutcome({ outcomes: ses.outcomes, turns: ses.turns, end });
      const contact = ses.contact_id ? (await getContact(app, loc.id, ses.contact_id)) : undefined;
      let summary = '';
      let next = '';
      if (ses.turns > 0 && app.services.aiRun) {
        try {
          const r = await app.services.aiRun({
            locationId: loc.id,
            purpose: 'voice_agent',
            user: [contactBlock(contact), `<anruf>\nErgebnis: ${OUTCOMES[outcome]}\n${ses.actions.filter((a) => a.ok).map((a) => a.detail).join('\n')}\n</anruf>`, dialogue(ses.transcript, 80), SUMMARY_TASK_VOICE].join('\n\n'),
            schema: SUMMARY_SCHEMA,
            maxTokens: 1200,
            contactId: ses.contact_id,
            conversationId: (await conversationOf(loc.id, ses.contact_id)),
          });
          const parsed = parseSummary(r.text);
          if (parsed.ok) ({ summary, next_step: next } = parsed.value);
        } catch {
          /* logged in ai_calls; the fallback summary below is enough */
        }
      }
      if (!summary) summary = fallbackSummary(ses, outcome);
      const duration = call?.duration || Math.round((Date.now() - Date.parse(ses.started_at)) / 1000);
      await db.update('voice_ai_sessions', ses.id, { outcome, outcomes: ses.outcomes, summary, next_step: next, end_reason: end });
      if (call) {
        // A voicemail keeps its own transcription; otherwise the call entry shows the summary.
        if (call.status !== 'voicemail' || !call.transcription) await db.run('UPDATE calls SET transcription = ?, updated_at = ? WHERE id = ?', `${SOURCE} · ${OUTCOMES[outcome]}: ${summary}`.slice(0, 5000), now(), call.id);
        await syncMessage(app, (await getCall(call.id))!);
      }
      const appt = ses.appointment_id ? (await db.get('SELECT a.*, k.timezone FROM appointments a JOIN calendars k ON k.id = a.calendar_id WHERE a.id = ?', ses.appointment_id)) : undefined;
      if (contact) {
        await db.insert('notes', {
          id: id(),
          location_id: loc.id,
          contact_id: contact.id,
          body: `${SOURCE} – Call on ${formatInTz(ses.started_at, loc.timezone)}\nOutcome: ${OUTCOMES[outcome]}\n\n${summary}${next ? `\nNext step: ${next}` : ''}\n\nTranscript:\n${transcriptText(ses)}`.slice(0, 20_000),
          user_id: null,
          created_at: now(),
        });
        await logActivity(app, loc.id, contact.id, 'call.ai', `AI call: ${OUTCOMES[outcome]} – ${summary.slice(0, 160)}`, { callId: ses.call_id, outcome });
      }
      const who = contact ? contactName(contact) : callerPhone(ses) || 'Unknown';
      app.events.emit(loc.id, VOICE_TRIGGER, {
        contactId: ses.contact_id ?? undefined,
        callId: ses.call_id,
        sessionId: ses.id,
        outcome,
        outcomes: ses.outcomes,
        summary,
        next_step: next,
        appointmentId: ses.appointment_id ?? null,
        taskId: ses.task_id ?? null,
        opportunityId: ses.opportunity_id ?? null,
        message: ses.message,
        transferred: ses.outcomes.includes('transferred'),
        turns: ses.turns,
        duration,
        from: callerPhone(ses),
      });
      const subject = `AI call: ${who} – ${OUTCOMES[outcome]}`;
      const body = [
        summary,
        next && `Next step: ${next}`,
        appt && `Deadline: ${formatInTz(appt.start_at, appt.timezone)} (${appt.title})`,
        ses.message && `Message: ${ses.message}`,
        `Anrufer: ${callerPhone(ses) || 'Number blocked'}`,
        `Verlauf: ${app.baseUrl()}/app/calls`,
      ]
        .filter(Boolean)
        .join('\n\n');
      if (s.notify_email) await notifyTeam(app, loc.id, subject, body).catch(() => undefined);
      if (s.notify_push && app.services.pushNotify) await Promise.resolve((await app.services.pushNotify({ locationId: loc.id, kind: 'messages', title: subject, body: summary, url: '/app/calls', tag: `ai-call-${ses.id}` }))).catch(() => undefined);
    };

    for (const type of ['call.completed', 'call.missed', 'call.voicemail']) {
      app.events.on(type, async (e) => {
        const row = e.data.callId ? (await db.get('SELECT id FROM voice_ai_sessions WHERE call_id = ? AND ended_at IS NULL', e.data.callId)) : undefined;
        if (row) await finishSession(row.id);
      });
    }

    // Sessions whose call vanished without a final callback are closed after a while.
    let lastSweep = 0;
    app.onTick(async () => {
      if (Date.now() - lastSweep < 60_000) return;
      lastSweep = Date.now();
      const stale = (await db.all(
        `SELECT * FROM voice_ai_sessions WHERE ended_at IS NULL AND ((status <> 'transferring' AND last_at < ?) OR last_at < ?) LIMIT 50`,
        new Date(Date.now() - 40 * 60_000).toISOString(),
        new Date(Date.now() - 4 * 3600_000 - 5 * 60_000).toISOString(),
      ));
      for (const row of stale) {
        const call = (await getCall(row.call_id));
        if (call && !call.ended_at) await finalizeCall(app, call, call.answered ? 'completed' : 'missed');
        else await finishSession(row.id);
      }
    });

    // --- API -----------------------------------------------------------------------------------
    const settingsOut = async (locId: string) => {
      const s = (await load(locId));
      const cfg = (await telephonyConfig(app, locId));
      const problem: string | null = app.services.aiReady ? (await app.services.aiReady(locId)) : 'The AI Assistant module is missing.';
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const stats = (await db.all<{ outcome: string; n: number }>(`SELECT outcome, COUNT(*) n FROM voice_ai_sessions WHERE location_id = ? AND started_at >= ? AND ended_at IS NOT NULL GROUP BY outcome`, locId, since));
      return {
        settings: s,
        voices: VOICES,
        outcomes: OUTCOMES,
        calendars: (await db.all('SELECT id, name, active, slug FROM calendars WHERE location_id = ? ORDER BY name', locId)),
        pipelines: parseRows((await db.all('SELECT id, name, stages FROM pipelines WHERE location_id = ? ORDER BY name', locId)), ['stages']),
        ai_ready: !problem,
        ai_problem: problem,
        telephony_ready: !!(cfg.accountSid && cfg.token && cfg.numbers.length),
        forward: cfg.forward,
        active_now: s.mode !== 'off' && !problem,
        stats: Object.fromEntries(stats.map((r) => [r.outcome, r.n])),
      };
    };
    router.get('/api/voice-ai/settings', 'location', (ctx) => settingsOut(ctx.locationId));
    router.put('/api/voice-ai/settings', 'location', async (ctx) => {
      const next = cleanVoiceSettings(ctx.body ?? {}, (await load(ctx.locationId)));
      for (const cid of next.calendar_ids) if (!(await db.get('SELECT id FROM calendars WHERE id = ? AND location_id = ?', cid, ctx.locationId))) throw bad('Calendar not found');
      if (next.pipeline_id) {
        const p = (await getPipeline(app, ctx.locationId, next.pipeline_id));
        if (!p) throw bad('Pipeline not found');
        if (next.stage_id && !p.stages.some((st: any) => st.id === next.stage_id)) throw bad('Stage not found');
      } else next.stage_id = '';
      const cfg = (await telephonyConfig(app, ctx.locationId));
      if (next.transfer_number && cfg.numbers.includes(next.transfer_number)) throw bad('Forwarding must not point to the Twilio number itself');
      await db.run(
        'INSERT INTO voice_ai_settings (location_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(location_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
        ctx.locationId,
        JSON.stringify(next),
        now(),
      );
      return settingsOut(ctx.locationId);
    });

    const sessionOut = (r: any, full = false) => {
      const ses = readSession(r)!;
      const base = {
        id: ses.id,
        call_id: ses.call_id,
        contact_id: ses.contact_id,
        contact_name: ses.contact_id ? [r.first_name, r.last_name].filter(Boolean).join(' ') || r.contact_phone || '' : '',
        from_number: ses.from_number,
        stage: ses.stage,
        status: ses.status,
        outcome: ses.outcome,
        outcome_label: OUTCOMES[ses.outcome] ?? '',
        outcomes: ses.outcomes,
        summary: ses.summary,
        next_step: ses.next_step,
        turns: ses.turns,
        started_at: ses.started_at,
        ended_at: ses.ended_at,
      };
      if (!full) return base;
      return { ...base, transcript: ses.transcript, actions: ses.actions, message: ses.message, appointment_id: ses.appointment_id, task_id: ses.task_id, opportunity_id: ses.opportunity_id, transfer_status: ses.transfer_status, error: ses.error, ai_calls: ses.ai_calls };
    };
    const SELECT = 'SELECT v.*, k.first_name, k.last_name, k.phone AS contact_phone FROM voice_ai_sessions v LEFT JOIN contacts k ON k.id = v.contact_id';
    router.get('/api/voice-ai/calls', 'location', async (ctx) => {
      const limit = Math.min(Math.max(1, num(ctx.query.get('limit'), 50)), 200);
      return (await db.all(`${SELECT} WHERE v.location_id = ? ORDER BY v.started_at DESC LIMIT ?`, ctx.locationId, limit)).map((r) => sessionOut(r));
    });
    router.get('/api/voice-ai/calls/:id', 'location', async (ctx) => {
      const r = (await db.get(`${SELECT} WHERE v.location_id = ? AND (v.call_id = ? OR v.id = ?)`, ctx.locationId, ctx.params.id, ctx.params.id));
      if (!r) throw notFound('Not an AI call');
      return sessionOut(r, true);
    });
  },
};
