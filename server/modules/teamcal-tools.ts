import type { Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import type { Tool } from './mcp.js';

/**
 * MCP tools of the Team-Kalender (HyperLevel Agent, Claude, ChatGPT, Codex): the booking calendars with their type, team, questions,
 * price and video setting, and booking a slot – with round robin, collective hosts, capacity and payment handled by the same rules as
 * the public booking page. Thin relays onto the REST routes of modules/teamcal.ts (key, member areas and audit log apply).
 */

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const RO = { readOnlyHint: true, openWorldHint: false };
const W = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const q = (params: Record<string, unknown>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  return s.toString() ? `?${s}` : '';
};

const NOTE =
  'Typen: single (eine Person), round_robin (die Buchung geht reihum an eine freie Person des Teams), collective (alle Personen müssen frei sein, ein Termin mit allen), group (Gruppe/Klasse mit Plätzen und optionaler Warteliste). Zeiten sind ISO-Zeitstempel (UTC); zeige sie in der Zeitzone des Kalenders.';

export const TEAMCAL_TOOLS: Tool[] = [
  {
    name: 'ghl_calendar_types',
    title: 'Buchungskalender und freie Zeiten',
    description: `The booking calendars ("appointment types") of a sub-account with type, duration, team (people and weights), questions on the booking page (count), price (full or deposit, cents), video setting (none, meet, zoom, teams, static) and booking link. With calendar_id and from (YYYY-MM-DD) you also get the free times for the coming days – with round robin, the people who would then be free; with groups, the free slots. ${NOTE}`,
    inputSchema: obj({ ...LOC, calendar_id: { type: 'string', description: 'This calendar only – with free times' }, from: { type: 'string', description: 'First day of the free times, YYYY-MM-DD (default today)' }, days: { type: 'integer', minimum: 1, maximum: 14, description: 'Anzahl Tage, Standard 7' } }, ['location_id']),
    annotations: RO,
    run: async (call, a) => {
      if (a.calendar_id) {
        const [detail, slots] = await Promise.all([call.api('GET', `/api/team-calendars/${encodeURIComponent(a.calendar_id)}`, { location: a.location_id }), call.api('GET', `/api/team-calendars/${encodeURIComponent(a.calendar_id)}/slots${q({ from: a.from, days: a.days ?? 7 })}`, { location: a.location_id })]);
        const { config, ...summary } = detail;
        return { calendar: { ...summary, questions: (config.questions ?? []).map((x: any) => ({ id: x.id, label: x.label, type: x.type, required: x.required, options: x.options })), policy: config.policy_text, cancel_cutoff_hours: config.cancel_cutoff_hours }, ...slots, link: '/app/calendars' };
      }
      const types = await call.api('GET', '/api/team-calendars/types', { location: a.location_id });
      return { calendars: types, link: '/app/calendars' };
    },
  },
  {
    name: 'ghl_book_slot',
    title: 'Book appointments',
    description: `Books a free appointment on a booking calendar for a contact (email and first name required; the contact is created or merged). start is a time from ghl_calendar_types. With round robin the system picks the person according to the calendar's rules (host_id only if the user wants a particular person); with collective, everyone takes part. Answer booking-page questions with answers ({frage_id: answer}). The contact receives the confirmation by email – ask first whether that is wanted. Paid calendars: a payment page is created (status payment_required, give checkout_url to the contact); the appointment only counts after payment. payment=waive books without payment – only on explicit request. If a group is fully booked, waitlist=true puts them on the waiting list. ${NOTE}`,
    inputSchema: obj(
      {
        ...LOC,
        calendar_id: { type: 'string', description: 'Kalender-ID (aus ghl_calendar_types)' },
        start: { type: 'string', description: 'ISO start time of a free appointment' },
        email: { type: 'string' },
        first_name: { type: 'string' },
        last_name: { type: 'string' },
        phone: { type: 'string' },
        notes: { type: 'string', description: 'Subject / note for the appointment' },
        answers: { type: 'object', description: 'Answers to the booking-page questions: {frage_id: text | true/false | [choice]}' },
        host_id: { type: 'string', description: 'Bestimmte Person als Gastgeber (Round Robin), nur auf Wunsch' },
        payment: { type: 'string', enum: ['require', 'waive'], description: 'require (default): payment page for paid appointments; waive: book without payment' },
        waitlist: { type: 'boolean', description: 'Put on the waiting list of a fully booked group' },
      },
      ['location_id', 'calendar_id', 'start', 'email', 'first_name'],
    ),
    annotations: W,
    run: async (call, a) => {
      const r = await call.api('POST', `/api/team-calendars/${encodeURIComponent(a.calendar_id)}/book`, { location: a.location_id, body: { start: a.start, email: a.email, first_name: a.first_name, last_name: a.last_name, phone: a.phone, notes: a.notes, answers: a.answers, host_id: a.host_id, payment: a.payment, waitlist: a.waitlist } });
      if (r.status === 'confirmed') {
        const ap = r.appointment;
        return { status: 'confirmed', appointment_id: ap.id, start_at: ap.start_at, end_at: ap.end_at, host: ap.assignee_name || null, hosts: (r.hosts ?? []).map((h: any) => h.name), meeting_url: r.meeting_url || null, manage_url: r.manage_url, link: '/app/calendars' };
      }
      if (r.status === 'payment_required') return { status: 'payment_required', checkout_url: r.checkout_url, expires_at: r.expires_at, due_cents: r.due_cents, currency: r.currency, hint: 'Den Link an den Kontakt geben – der Termin gilt nach der Zahlung. Bis dahin ist die Zeit reserviert.' };
      if (r.status === 'waitlisted') return { status: 'waitlisted', hint: 'Wird ein Platz frei, bekommt der Kontakt eine E-Mail mit einem Link zum Buchen.' };
      throw new HttpError(500, 'Unexpected answer');
    },
  },
];

export const teamCalToolsModule: Module = {
  name: 'teamcal-tools',
  register(app) {
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TEAMCAL_TOOLS];
  },
};
