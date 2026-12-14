/**
 * Plugin manifest: what a plugin is called, which permissions (scopes) it asks for and where it shows up.
 * Pure functions without Node imports – the web app uses the scope catalogue for the consent screen.
 * The manifest is the contract: the bridge (bridge.ts) refuses every call whose scope is not listed here.
 */

export interface ScopeDef {
  label: string;
  hint: string;
  risk: 'low' | 'medium' | 'high';
  /** Permission area (server/core/permissions.ts) the *user* needs for the data behind the scope. */
  area: string | null;
  write: boolean;
}

/** Every permission a plugin can ask for. There is deliberately no scope for sending messages, deleting or payments. */
export const SCOPES: Record<string, ScopeDef> = {
  'contacts:read': { label: 'Read contacts', hint: 'Your contacts’ names, email addresses, telephone numbers, tags, notes and tasks', risk: 'medium', area: 'contacts', write: false },
  'contacts:write': { label: 'Edit contacts', hint: 'Creating and editing contacts, adding tags', risk: 'high', area: 'contacts', write: true },
  'notes:write': { label: 'Take notes', hint: 'Add notes to contacts', risk: 'medium', area: 'contacts', write: true },
  'tasks:read': { label: 'Read the tasks', hint: 'Your tasks, with deadlines and contact details', risk: 'low', area: 'contacts', write: false },
  'tasks:write': { label: 'Creating and amending tasks', hint: 'Create, edit and complete tasks', risk: 'medium', area: 'contacts', write: true },
  'conversations:read': { label: 'Read conversations', hint: 'Messages (email, text, chat, etc.) with your contacts', risk: 'high', area: 'conversations', write: false },
  'opportunities:read': { label: 'Read deals', hint: 'Opportunities and pipelines by value and stage', risk: 'low', area: 'opportunities', write: false },
  'opportunities:write': { label: 'Change deals', hint: 'Postpone deals, change status and value', risk: 'high', area: 'opportunities', write: true },
  'calendars:read': { label: 'View appointments', hint: 'Booked appointments and calendars', risk: 'low', area: 'calendars', write: false },
  'companies:read': { label: 'Read about companies', hint: 'Companies with specific characteristics', risk: 'low', area: 'contacts', write: false },
  'companies:write': { label: 'Change companies', hint: 'Creating and editing companies', risk: 'medium', area: 'contacts', write: true },
  'tickets:read': { label: 'Read tickets', hint: 'Tickets from the Service desk', risk: 'medium', area: 'helpdesk', write: false },
  'invoices:read': { label: 'Read invoices', hint: 'Invoices and quotations containing amounts', risk: 'medium', area: 'payments', write: false },
  'objects:read': { label: 'Reading your own objects', hint: 'Data records for your own objects', risk: 'low', area: 'contacts', write: false },
  'objects:write': { label: 'Edit your own items', hint: 'Creating records for your own objects', risk: 'medium', area: 'contacts', write: true },
  'reports:read': { label: 'Evaluate reports', hint: 'Reports across all reporting data sources', risk: 'medium', area: 'dashboard', write: false },
  'ai:run': { label: 'Use AI', hint: 'Generate text using the sub-account’s AI provider (costs tokens)', risk: 'medium', area: null, write: false },
};
export const SCOPE_KEYS = Object.keys(SCOPES);

export const CATEGORIES: [key: string, label: string][] = [
  ['vertrieb', 'Sales & Deals'],
  ['kontakte', 'Contacts & Tasks'],
  ['kommunikation', 'Communication'],
  ['berichte', 'Reports & Figures'],
  ['ki', 'AI & Summaries'],
  ['service', 'Customer service'],
  ['marketing', 'Marketing'],
  ['sonstiges', 'Other'],
];
export const CATEGORY_KEYS = CATEGORIES.map(([k]) => k);

export type JobEvery = 'hourly' | 'daily' | 'weekly';
export interface Manifest {
  name: string;
  slug: string;
  icon: string;
  version: string;
  description: string;
  category: string;
  scopes: string[];
  entries: {
    /** A page in the menu. */
    page?: { title: string; icon?: string };
    /** A panel on the contact or deal page. */
    panels?: { id: string; on: 'contact' | 'deal'; title: string; height?: number }[];
    /** A widget on the dashboard. */
    widgets?: { id: string; title: string; size?: 's' | 'm' | 'l' }[];
    /** Workflow actions ("Plugin-Aktion"): server logic, input fields as merge-field templates. */
    actions?: { id: string; label: string; fields?: { key: string; label: string; type?: 'text' | 'textarea' | 'number' }[] }[];
    /** Scheduled jobs (server logic). `at` is local time of the sub-account. */
    jobs?: { id: string; label: string; every: JobEvery; at?: string; weekday?: number }[];
  };
  /** Server logic: a script in the sandbox, or declarative steps (no code). Needed for actions and jobs. */
  server?: { mode: 'script' | 'declarative' };
  /** Hosts the UI may load images/fonts/scripts from or talk to – only with the admin's allow-list. */
  externalHosts?: string[];
  author?: string;
}

const TOP_KEYS = ['name', 'slug', 'icon', 'version', 'description', 'category', 'scopes', 'entries', 'server', 'externalHosts', 'author'];
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
export const ID_RE = /^[a-z][a-z0-9_]{0,29}$/;
export const HOST_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
export const VERSION_RE = /^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const LIMITS = { panels: 3, widgets: 3, actions: 5, jobs: 3, scopes: 20, hosts: 5, fields: 8 };

export function slugify(s: string): string {
  const slug = String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return slug.length >= 2 ? slug : '';
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max) : '');

export type ManifestResult = { ok: true; manifest: Manifest } | { ok: false; errors: string[] };

/** Validates and normalises a manifest from any source (AI output, a bundle, a hand-written file). */
export function parseManifest(raw: unknown): ManifestResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['The manifest must be an object.'] };
  const m = raw as Record<string, any>;
  for (const k of Object.keys(m)) if (!TOP_KEYS.includes(k)) errors.push(`Unknown manifest field: ${k}`);

  const name = text(m.name, 60);
  if (name.length < 2) errors.push('Name missing (2–60 characters).');
  const slug = text(m.slug, 40) || slugify(name);
  if (!SLUG_RE.test(slug)) errors.push('Slug: a–z, 0–9 and -, 2–40 characters.');
  const icon = text(m.icon, 30).toLowerCase() || 'puzzle';
  if (!/^[a-z0-9-]{2,30}$/.test(icon)) errors.push('Icon: a–z, 0–9 and - only.');
  const version = text(m.version, 20) || '1.0.0';
  if (!VERSION_RE.test(version)) errors.push('Please specify the version as 1.0.0.');
  const description = text(m.description, 400);
  if (description.length < 5) errors.push('Description missing (at least one sentence).');
  const category = text(m.category, 30) || 'sonstiges';
  if (!CATEGORY_KEYS.includes(category)) errors.push(`The category “${category}” does not exist (${CATEGORY_KEYS.join(', ')}).`);

  const scopesIn = m.scopes === undefined ? [] : m.scopes;
  const scopes: string[] = [];
  if (!Array.isArray(scopesIn)) errors.push('`scopes` must be a list.');
  else {
    if (scopesIn.length > LIMITS.scopes) errors.push(`A maximum of ${LIMITS.scopes} permissions.`);
    for (const s of scopesIn) {
      const k = String(s);
      if (!SCOPES[k]) errors.push(`Unrecognised permission: ${k}`);
      else if (!scopes.includes(k)) scopes.push(k);
    }
  }

  const entries: Manifest['entries'] = {};
  const e = m.entries === undefined ? {} : m.entries;
  if (!e || typeof e !== 'object' || Array.isArray(e)) errors.push('\'entries\' must be an object.');
  else {
    for (const k of Object.keys(e)) if (!['page', 'panels', 'widgets', 'actions', 'jobs'].includes(k)) errors.push(`Unknown entry point: ${k}`);
    if (e.page !== undefined) {
      if (!e.page || typeof e.page !== 'object') errors.push('entries.page must be an object.');
      else {
        const title = text(e.page.title, 40) || name;
        entries.page = { title, ...(e.page.icon ? { icon: text(e.page.icon, 30).toLowerCase() } : {}) };
      }
    }
    const list = <T,>(key: string, max: number, one: (x: any, i: number) => T | null): T[] | undefined => {
      if (e[key] === undefined) return undefined;
      if (!Array.isArray(e[key])) {
        errors.push(`entries.${key} must be a list.`);
        return undefined;
      }
      if (e[key].length > max) errors.push(`A maximum of ${max} entries in entries.${key}.`);
      const ids = new Set<string>();
      const out: T[] = [];
      e[key].slice(0, max).forEach((x: any, i: number) => {
        if (!x || typeof x !== 'object') return void errors.push(`entries.${key}[${i}] is not an object.`);
        const id = String(x.id ?? '');
        if (!ID_RE.test(id)) errors.push(`entries.${key}[${i}].id: a–z, 0–9 and _, must begin with a letter.`);
        else if (ids.has(id)) errors.push(`entries.${key}: id “${id}” appears twice.`);
        ids.add(id);
        const v = one(x, i);
        if (v) out.push(v);
      });
      return out;
    };
    const panels = list('panels', LIMITS.panels, (x) => {
      if (x.on !== 'contact' && x.on !== 'deal') {
        errors.push('entries.panels[].on must be ‘contact’ or ‘deal’.');
        return null;
      }
      const h = Number(x.height);
      return { id: String(x.id), on: x.on as 'contact' | 'deal', title: text(x.title, 40) || name, ...(Number.isFinite(h) && h > 0 ? { height: Math.min(600, Math.max(80, Math.round(h))) } : {}) };
    });
    if (panels?.length) entries.panels = panels;
    const widgets = list('widgets', LIMITS.widgets, (x) => ({ id: String(x.id), title: text(x.title, 40) || name, size: (['s', 'm', 'l'].includes(x.size) ? x.size : 'm') as 's' | 'm' | 'l' }));
    if (widgets?.length) entries.widgets = widgets;
    const actions = list('actions', LIMITS.actions, (x) => {
      const fields = Array.isArray(x.fields)
        ? x.fields.slice(0, LIMITS.fields).flatMap((f: any) => {
            const key = String(f?.key ?? '');
            if (!ID_RE.test(key)) {
              errors.push(`Action ${x.id}: Field key “${key}” is invalid.`);
              return [];
            }
            return [{ key, label: text(f.label, 60) || key, type: (['text', 'textarea', 'number'].includes(f.type) ? f.type : 'text') as 'text' | 'textarea' | 'number' }];
          })
        : [];
      return { id: String(x.id), label: text(x.label, 60) || String(x.id), ...(fields.length ? { fields } : {}) };
    });
    if (actions?.length) entries.actions = actions;
    const jobs = list('jobs', LIMITS.jobs, (x) => {
      if (!['hourly', 'daily', 'weekly'].includes(x.every)) {
        errors.push(`Job ${x.id}: every must be hourly, daily or weekly.`);
        return null;
      }
      if (x.at !== undefined && !TIME_RE.test(String(x.at))) errors.push(`Job ${x.id}: please enter the time in the format HH:MM.`);
      const wd = x.weekday === undefined ? undefined : Number(x.weekday);
      if (wd !== undefined && !(Number.isInteger(wd) && wd >= 0 && wd <= 6)) errors.push(`Job ${x.id}: weekday 0 (Sunday) to 6.`);
      return { id: String(x.id), label: text(x.label, 60) || String(x.id), every: x.every as JobEvery, ...(x.at !== undefined && TIME_RE.test(String(x.at)) ? { at: String(x.at) } : {}), ...(wd !== undefined && Number.isInteger(wd) ? { weekday: wd } : {}) };
    });
    if (jobs?.length) entries.jobs = jobs;
  }
  if (!entries.page && !entries.panels && !entries.widgets && !entries.actions && !entries.jobs) errors.push('At least one entry point (page, panels, widgets, actions or jobs) is required.');

  let server: Manifest['server'];
  if (m.server !== undefined) {
    if (!m.server || typeof m.server !== 'object' || !['script', 'declarative'].includes(m.server.mode)) errors.push('server.mode must be ‘script’ or ‘declarative’.');
    else server = { mode: m.server.mode };
  }
  if ((entries.actions?.length || entries.jobs?.length) && !server) errors.push('Actions and jobs require server.mode (script or declarative).');

  let externalHosts: string[] | undefined;
  if (m.externalHosts !== undefined) {
    if (!Array.isArray(m.externalHosts)) errors.push('externalHosts must be a list.');
    else {
      if (m.externalHosts.length > LIMITS.hosts) errors.push(`A maximum of ${LIMITS.hosts} external hosts.`);
      externalHosts = [];
      for (const h of m.externalHosts.slice(0, LIMITS.hosts)) {
        const host = String(h).trim().toLowerCase();
        if (!HOST_RE.test(host)) errors.push(`Invalid host: ${host}`);
        else if (!externalHosts.includes(host)) externalHosts.push(host);
      }
    }
  }
  const author = text(m.author, 80);

  if (errors.length) return { ok: false, errors };
  return { ok: true, manifest: { name, slug, icon, version, description, category, scopes, entries, ...(server ? { server } : {}), ...(externalHosts?.length ? { externalHosts } : {}), ...(author ? { author } : {}) } };
}

/** Does the plugin run code or steps on the server (jobs, workflow actions)? */
export const needsServer = (m: Manifest) => !!(m.entries.actions?.length || m.entries.jobs?.length);
/** Does the plugin have a user interface? */
export const hasUi = (m: Manifest) => !!(m.entries.page || m.entries.panels?.length || m.entries.widgets?.length);

// --- versions --------------------------------------------------------------------------------

export const parseVersion = (v: string): [number, number, number] => {
  const m = VERSION_RE.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
};
export function compareVersions(a: string, b: string): number {
  const x = parseVersion(a);
  const y = parseVersion(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}
/** 1.2.3 → 1.2.4 (a change by feedback); minor: 1.3.0. */
export function bumpVersion(v: string, part: 'patch' | 'minor' = 'patch'): string {
  const [a, b, c] = parseVersion(v);
  return part === 'minor' ? `${a}.${b + 1}.0` : `${a}.${b}.${c + 1}`;
}

/** Scopes in `next` that `previous` did not have (a version update with new ones needs a new consent). */
export const newScopes = (previous: string[], next: string[]) => next.filter((s) => !previous.includes(s));

/** Highest risk of a list of scopes. */
export function riskOf(scopes: string[]): 'low' | 'medium' | 'high' {
  const r = scopes.map((s) => SCOPES[s]?.risk);
  return r.includes('high') ? 'high' : r.includes('medium') ? 'medium' : 'low';
}
