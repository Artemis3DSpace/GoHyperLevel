import type { App, Module } from '../core/app.js';
import { bad, notFound } from '../core/http.js';
import { addDaysYmd, formatInTz, ymdInTz } from '../core/time.js';
import { busyFor, computeSlots, type CalendarRow } from './calendars.js';
import type { Tool } from './mcp.js';
import { checkTime, type Issue } from '../services/calview.js';
import { getConfig, membersOf, slotsOfDay } from '../services/teamcal-engine.js';
import { calendarById } from '../services/teamcal-book.js';

/**
 * Kalender-KI (HighLevel "Calendar AI", docs/booking.md#calendar-ai): the agent sets up a calendar from a sentence and explains why a
 * time is (not) bookable. The diagnosis reuses the calendar's own rules – the free slots of the day (team calendars: per person), the
 * conflict check of the calendar view (other appointments, buffers, the person's other calendars, Google/Outlook busy times, hours,
 * day/week limits, absences) – plus minimum notice, booking horizon and the slot grid. `GET /api/calendar-ai/explain`, MCP
 * `ghl_calendar_explain_slot` and `ghl_calendar_create` (a relay onto POST /api/calendars, so every check of that route applies).
 */

const REASON: Record<Issue['kind'] | 'notice' | 'horizon' | 'grid' | 'past' | 'team' | 'inactive', string> = {
  appointment: 'I have another appointment at that time',
  blocked: 'The time has been blocked',
  buffer: 'The buffer before/after another appointment applies',
  person: 'The person has an appointment in another calendar',
  busy: 'Shown in the linked Google/Outlook/iCal calendar',
  hours: 'Outside the bookable times',
  limit: 'The daily or weekly limit has been reached',
  absence: 'The person is absent',
  notice: 'Zu kurzfristig (Mindestvorlauf)',
  horizon: 'Too far in the future (booking period)',
  grid: 'Is not included in the calendar’s start time grid',
  past: 'Belongs to the past',
  team: 'No one in the team is free',
  inactive: 'The calendar is disabled',
};

/** Why `start` is (not) bookable on `cal`: the day's free starts and the reasons that apply. Pure reads. */
export async function explainSlot(app: App, cal: CalendarRow, startIso: string, at = new Date()) {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) throw bad('Invalid start time');
  const end = new Date(start.getTime() + cal.duration * 60_000);
  const ymd = ymdInTz(start, cal.timezone);
  const cfg = (await getConfig(app, cal.id));
  const team = (await slotsOfDay(app, cal, cfg, ymd, at));
  const free = team ? team.slots.map((s) => s.start) : computeSlots(cal, ymd, (await busyFor(app, cal, ymd)), at);
  const iso = start.toISOString();
  const bookable = !!cal.active && free.includes(iso);
  const reasons: { kind: string; text: string; detail?: string; start_at?: string; end_at?: string }[] = [];
  const add = (kind: keyof typeof REASON, extra: { detail?: string; start_at?: string; end_at?: string } = {}) => {
    if (!reasons.some((r) => r.kind === kind && r.detail === extra.detail && r.start_at === extra.start_at)) reasons.push({ kind, text: REASON[kind], ...extra });
  };
  if (!cal.active) add('inactive');
  if (!bookable) {
    if (start.getTime() < at.getTime()) add('past');
    else if (start.getTime() < at.getTime() + cal.min_notice * 3600_000) add('notice', { detail: `${cal.min_notice} Std. Vorlauf` });
    if (ymd > addDaysYmd(ymdInTz(at, cal.timezone), cal.max_days)) add('horizon', { detail: `${cal.max_days} Tage` });
    const people = cfg.kind === 'single' ? [] : (await membersOf(app, cal.id)).map((m) => m.user_id);
    for (const i of (await checkTime(app, cal, iso, end.toISOString(), { people }))) add(i.kind, { detail: i.label || undefined, start_at: i.start_at, end_at: i.end_at });
    if (!reasons.length) {
      if (!computeSlots(cal, ymd, [], at).includes(iso)) add('grid', { detail: `every ${cal.interval} mins` });
      else if (team) add('team');
    }
  }
  const fmt = (v: string) => formatInTz(v, cal.timezone, { weekday: undefined });
  let next: string | null = free.find((s) => s > iso) ?? null;
  for (let i = 1; !next && i <= 14; i++) {
    const d = addDaysYmd(ymd, i);
    const day = (await slotsOfDay(app, cal, cfg, d, at));
    next = (day ? day.slots.map((s) => s.start) : computeSlots(cal, d, (await busyFor(app, cal, d)), at))[0] ?? null;
  }
  return {
    calendar: { id: cal.id, name: cal.name, timezone: cal.timezone, duration: cal.duration, kind: cfg.kind },
    start: iso,
    start_local: fmt(iso),
    bookable,
    reasons,
    free_that_day: free.slice(0, 24).map((s) => ({ start: s, local: fmt(s) })),
    next_free: next ? { start: next, local: fmt(next) } : null,
  };
}

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const DAY = { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'Zeitfenster wie [["09:00","12:00"],["13:00","17:00"]]; leer = geschlossen' };

export const CALENDAR_AI_TOOLS: Tool[] = [
  {
    name: 'ghl_calendar_explain_slot',
    title: 'Why is this time slot (not) available for booking?',
    description:
      'For a booking calendar, this specifies whether a start time is bookable and, if not, why: another appointment, buffer, the person’s appointment in another calendar, Google/Outlook already booked, outside the available times, daily/weekly limit, absence, minimum lead time, booking period, grid, no one from the team is available. Also include the available times for the day and the next available time. ‘start’ is an ISO timestamp; specify times in the calendar’s time zone (start_local).',
    inputSchema: obj({ ...LOC, calendar_id: { type: 'string', description: 'Calendar ID (from ghl_calendar_types)' }, start: { type: 'string', description: 'ISO-Startzeit, z. B. 2026-11-03T09:00:00+01:00' } }, ['location_id', 'calendar_id', 'start']),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/calendar-ai/explain?calendar_id=${encodeURIComponent(a.calendar_id)}&start=${encodeURIComponent(a.start)}`, { location: a.location_id }),
  },
  {
    name: 'ghl_calendar_create',
    title: 'Buchungskalender anlegen',
    description:
      'Create a booking calendar – e.g. ‘30-minute initial consultation, Mon–Fri 9 am–5 pm, 24 hours’ notice, 15-minute buffer’. Share it via a booking link (URL). Team, questions and payment can then be managed in the app (Calendar → Edit). Ask for clarification before creating the booking if the duration or times are unclear.',
    inputSchema: obj(
      {
        ...LOC,
        name: { type: 'string' },
        description: { type: 'string', description: 'Text on the booking page' },
        duration: { type: 'integer', minimum: 5, maximum: 720, description: 'Duration in minutes' },
        interval: { type: 'integer', minimum: 5, maximum: 720, description: 'Start time grid in minutes (default = duration)' },
        buffer: { type: 'integer', minimum: 0, maximum: 240, description: 'Buffer time before/after appointments in minutes' },
        min_notice: { type: 'integer', minimum: 0, maximum: 720, description: 'Mindestvorlauf in Stunden (Standard 4)' },
        max_days: { type: 'integer', minimum: 1, maximum: 730, description: 'How many days in advance can a booking be made (default 60)' },
        timezone: { type: 'string', description: 'IANA time zone: by default, that of the sub-account' },
        availability: { type: 'object', properties: Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, DAY])), additionalProperties: false, description: 'Available times by day of the week (Mon … Sun); days not listed are closed' },
      },
      ['location_id', 'name', 'duration'],
    ),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    run: async (call, a) => {
      const { location_id, ...body } = a;
      const r = await call.api('POST', '/api/calendars', { location: location_id, body });
      return { id: r.id, name: r.name, duration: r.duration, interval: r.interval, buffer: r.buffer, min_notice: r.min_notice, max_days: r.max_days, timezone: r.timezone, availability: r.availability, url: r.url, link: '/app/calendars' };
    },
  },
];

export const calendarAiModule: Module = {
  name: 'calendar-ai',
  register(app) {
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...CALENDAR_AI_TOOLS];
    app.router.get('/api/calendar-ai/explain', 'location', async (ctx) => {
      const cal = (await calendarById(app, String(ctx.query.get('calendar_id') ?? '')));
      if (!cal || cal.location_id !== ctx.locationId) throw notFound('Calendar not found');
      return (await explainSlot(app, cal, String(ctx.query.get('start') ?? '')));
    });
  },
};
