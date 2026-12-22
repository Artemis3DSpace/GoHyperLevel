import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { App, Module } from '../core/app.js';
import { HttpError, bad, notFound, type Ctx } from '../core/http.js';
import { id, now, sha256, token } from '../core/util.js';
import { createLocation } from './core.js';

/**
 * Akademie: guided in-app tours. The tours themselves live in the web app (web/src/tour/*);
 * the server keeps each user's progress (step, furthest step, done), the tour that was running
 * when the page was left (so a reload resumes it) and the agency's practice sub-account
 * ("Training company") with demo data, so nobody practises on real customers.
 */

const TOUR_ID = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const SANDBOX_NAME = 'Training company (academy)';

function tourId(v: unknown): string {
  const s = String(v ?? '');
  if (!TOUR_ID.test(s)) throw bad('Unbekannte Tour');
  return s;
}

function int(v: unknown, field: string, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${field} invalid`);
  return n;
}

function progressOut(r: any) {
  return { step: r.step, max_step: r.max_step, total: r.total, done: !!r.done, started_at: r.started_at, updated_at: r.updated_at, completed_at: r.completed_at ?? null };
}

/** The practice sub-account, if it (still) exists. */
export async function sandboxOf(app: App): Promise<{ id: string; name: string } | null> {
  const row = (await app.db.get<{ value: string }>(`SELECT value FROM academy_meta WHERE key = 'sandbox'`));
  if (!row) return null;
  const loc = (await app.db.get<{ id: string; name: string }>('SELECT id, name FROM locations WHERE id = ?', row.value));
  if (!loc) {
    await app.db.run(`DELETE FROM academy_meta WHERE key = 'sandbox'`);
    return null;
  }
  return loc;
}

/** Docs a member (client login) may read – each with its German version `<page>.de`; the agency reads all of docs/ (they include server details). */
const MEMBER_DOCS = ['academy', 'handbook', 'app', 'ios-web-app', 'email-builder', 'email-marketing', 'growth', 'ai-assistant', 'meta-channels', 'stripe', 'helpdesk', 'reports', 'objects', 'integrations', 'genmedia', 'canvas', 'backoffice', 'mailbox-sync', 'wiki', 'team-chat', 'werkstatt', 'README'];
const memberDoc = (name: string) => MEMBER_DOCS.includes(name.replace(/\.de$/, ''));

/** The repository's docs folder: next to the working directory (Docker, Hostinger) or the source. */
function docsDir(): string | undefined {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [resolve(process.cwd(), 'docs'), resolve(here, '../../docs'), resolve(here, '../../../docs')];
  return candidates.find((d) => existsSync(join(d, 'academy.md')) || existsSync(join(d, 'api.md')));
}

function docFile(name: string): string | undefined {
  const dir = docsDir();
  // `<page>.de` is the German version next to the English page (docs/self-hosting.de.md)
  if (!dir || !/^[A-Za-z0-9-]{1,60}(\.de)?$/.test(name)) return undefined;
  // The UI is German: prefer the German README (README.de.md) next to the English one.
  const readme = [resolve(dir, '..', 'README.de.md'), resolve(dir, '..', 'README.md')].find((f) => existsSync(f)) ?? resolve(dir, '..', 'README.md');
  const file = name === 'README' ? readme : join(dir, `${name}.md`);
  return existsSync(file) ? file : undefined;
}

const day = (offset: number, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/**
 * Fills the practice sub-account through its own REST API (in-process, with a throw-away API key),
 * so the demo data always matches what the real screens create. Every part is optional: one failing
 * call never stops the rest. Nothing leaves the server – e-mail and SMS stay on "Save only".
 */
export async function seedSandbox(app: App, locationId: string): Promise<number> {
  const key = `pghl_${token(24)}`;
  const keyId = id();
  await app.db.insert('api_keys', { id: keyId, location_id: locationId, name: 'Akademie (Demo-Daten)', key_hash: sha256(key), prefix: key.slice(0, 10), created_at: now() });
  let ok = 0;
  const call = async (method: string, path: string, body?: unknown): Promise<any> => {
    try {
      const r = await fetch(app.selfUrl + path, {
        method,
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) return undefined;
      ok++;
      return await r.json().catch(() => ({}));
    } catch {
      return undefined;
    }
  };
  try {
    await call('PUT', '/api/project', { status: 'idee', category: 'Exercise', tagline: 'The Academy’s playground – no real customers, so you can try out anything.', description: 'This company set up the Academy. All contacts, deals and invoices are fictitious (…@example.com). Emails and text messages are only stored here; they are never sent. You can delete them from the Academy at any time.' });
    const people = [
      ['Anna', 'Example', 'Bakery Example', ['Neukunde', 'VIP'], 'Website'],
      ['Ben', 'Pattern', 'Sample & Sons Ltd', ['Prospect'], 'Recommendation'],
      ['Clara', 'Probe', 'Probe Design', ['Interessent'], 'Google'],
      ['David', 'Test', '', ['Neukunde'], 'Instagram'],
      ['Eva', 'Demo', 'Demo Immobilien', ['Interessent', 'Newsletter'], 'Form'],
      ['Felix', 'Exercise', 'Crafts Exercise', ['Newsletter'], 'Trade fair'],
      ['Greta', 'Fiktiv', 'Fiktiv Coaching', ['VIP'], 'Recommendation'],
      ['Hannes', 'Platzhalter', '', ['Interessent'], 'Live-Chat'],
    ] as const;
    const contacts: any[] = [];
    for (const [i, [first, last, company, tags, source]] of people.entries()) {
      const c = await call('POST', '/api/contacts', {
        first_name: first,
        last_name: last,
        email: `${first.toLowerCase().replace('ü', 'ue')}.${last.toLowerCase().replace('ü', 'ue')}@example.com`,
        phone: `+49 151 0000 00${String(i + 10)}`,
        company,
        tags: [...tags],
        source,
      });
      if (c?.id) contacts.push(c);
    }
    const [anna, ben, clara, david, eva] = contacts;
    if (anna) await call('POST', `/api/contacts/${anna.id}/notes`, { body: 'I’d like a new website in the spring. I’d prefer to be phoned in the morning. (Practice note)' });

    const pipelines = await call('GET', '/api/pipelines');
    const pipe = Array.isArray(pipelines) ? pipelines[0] : undefined;
    if (pipe) {
      const deals = [
        [ben, 'Website relaunch', 480000, 1],
        [clara, 'Logo + business cards', 90000, 2],
        [eva, 'Social-Media-Betreuung (12 Monate)', 360000, 3],
        [anna, 'Online-Shop', 650000, 0],
      ] as const;
      for (const [c, name, cents, stage] of deals) {
        if (!c) continue;
        await call('POST', '/api/opportunities', { contact_id: c.id, pipeline_id: pipe.id, stage_id: pipe.stages[Math.min(stage, pipe.stages.length - 1)]?.id, name, value: cents / 100 });
      }
    }
    await call('POST', '/api/tasks', { title: 'Send the quote to Ben Muster', contact_id: ben?.id, due_at: day(-1) });
    await call('POST', '/api/tasks', { title: 'Call Clara about the logo designs', contact_id: clara?.id, due_at: day(0, 15) });
    await call('POST', '/api/tasks', { title: 'Prepare the newsletter for next month', due_at: day(6) });

    const cal = await call('POST', '/api/calendars', { name: 'Initial consultation (exercise)', duration: 30, description: 'Free introductory session – 30 minutes by telephone or video call.' });
    if (cal?.id && anna) await call('POST', '/api/appointments', { calendar_id: cal.id, contact_id: anna.id, start: day(2, 10), notes: 'Training session', force: true });

    await call('POST', '/api/forms', { name: 'Contact form (exercise)' });
    await call('POST', '/api/funnels', { name: 'Exercise website', kind: 'website' });

    const product = await call('POST', '/api/products', { name: 'Consultancy package', description: '3 hours’ consultation, including minutes', price_cents: 49000, tax_rate: 19 });
    await call('POST', '/api/products', { name: 'Website Check', description: 'A quick check of the technical aspects, content and SEO', price_cents: 9900, tax_rate: 19 });
    if (ben) await call('POST', '/api/invoices', { contact_id: ben.id, title: 'Consultation (Exercise)', items: [{ name: product?.name ?? 'Consultancy package', qty: 1, price_cents: 49000, tax_rate: 19 }] });

    await call('POST', '/api/courses', { title: 'Customer training (exercise)' });
    await call('POST', '/api/community/groups', { name: 'Exercise Community', description: 'Just for a go – nobody’s writing anything serious here.' });
    await call('POST', '/api/contracts', { kind: 'template', title: 'Service Contract (Exercise)', content: '# Service Agreement\n\nBetween {{location.name}} and {{contact.first_name}} {{contact.last_name}}.\n\n## Services\nConsultancy as discussed.\n\nPlace, date: ________________' });
    await call('POST', '/api/campaigns', { name: 'Autumn newsletter (practice)', channel: 'email', subject: 'News from the practice company', body: 'Hello {{contact.first_name}},\n\nhere is our news …', filter: { tags: ['Newsletter'] } });
    await call('POST', '/api/workflows', { name: 'Welcome Course (Exercise)', trigger: { type: 'contact.tag_added', config: { tag: 'Neukunde' } }, steps: [] });
    if (david) await call('POST', '/api/messages', { contact_id: david.id, channel: 'email', subject: 'Welcome!', body: 'Hello David, it’s good to have you here. (Test message – will not be sent.)' });

    // Service: two tickets and a help article (the companies come from the contacts' „Firma“ field).
    if (anna) await call('POST', '/api/tickets', { subject: 'Invoice not received (exercise)', description: 'Hello, I haven’t received the last invoice. Could you send it to me again?', contact_id: anna.id, priority: 'hoch' });
    if (clara) await call('POST', '/api/tickets', { subject: 'Question about the logo designs (exercise)', description: 'Can I also have the designs as PDF files?', contact_id: clara.id });
    const kbCat = await call('POST', '/api/kb/categories', { name: 'First steps (exercise)', description: 'Answers to the most frequently asked questions.' });
    await call('POST', '/api/kb/articles', {
      title: 'How to book an appointment (exercise)',
      category_id: kbCat?.id,
      status: 'published',
      tags: ['Date', 'Buchung'],
      body: '## Book an appointment\n\n1. Open our booking page.\n2. Choose a free slot.\n3. Enter your name and email – done.\n\n> You will receive a confirmation by email straight away.',
    });

    // Companies, custom objects & lead scoring.
    await call('POST', '/api/association-labels', { a_type: 'contact', b_type: 'company', name: 'Decision-makers' });
    await call('POST', '/api/association-labels', { a_type: 'contact', b_type: 'company', name: 'Invoice recipient' });
    const projects = await call('POST', '/api/object-types', {
      singular: 'Projekt',
      plural: 'Projekte',
      description: 'Client projects (exercise)',
      properties: [
        { label: 'Status', type: 'select', options: ['Offer', 'Running', 'Done'] },
        { label: 'Budget', type: 'number' },
      ],
    });
    if (projects?.key) {
      if (ben) await call('POST', `/api/objects/${projects.key}/records`, { properties: { name: 'Website relaunch template', status: 'Running', budget: 4800 }, associations: [{ type: 'contact', id: ben.id }] });
      if (eva) await call('POST', `/api/objects/${projects.key}/records`, { properties: { name: 'Social Media Demo Immobilien', status: 'Offer', budget: 3600 }, associations: [{ type: 'contact', id: eva.id }] });
    }
    await call('POST', '/api/lead-scoring/models', {
      name: 'Lead Score (Exercise)',
      rules: [
        { kind: 'property', field: 'tag', op: 'has', value: 'VIP', points: 40 },
        { kind: 'property', field: 'tag', op: 'has', value: 'Interessent', points: 20 },
        { kind: 'property', field: 'source', op: 'equals', value: 'Recommendation', points: 20 },
        { kind: 'event', event: 'form.submitted', points: 10, max_points: 30 },
        { kind: 'event', event: 'email.clicked', points: 5, max_points: 25 },
        { kind: 'event', event: 'appointment.booked', points: 25 },
        { kind: 'property', field: 'email', op: 'contains', value: 'gmail', points: -5 },
      ],
      decay: { percent: 10, days: 30 },
      max_score: 100,
    });
  } finally {
    await app.db.run('DELETE FROM api_keys WHERE id = ?', keyId);
  }
  return ok;
}

export const academyModule: Module = {
  name: 'academy',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE academy_progress (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        tour_id TEXT NOT NULL,
        step INTEGER NOT NULL DEFAULT 0,
        max_step INTEGER NOT NULL DEFAULT 0,
        total INTEGER NOT NULL DEFAULT 0,
        done INTEGER NOT NULL DEFAULT 0,
        started_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        completed_at TEXT,
        PRIMARY KEY (user_id, tour_id)
      );
      CREATE TABLE academy_state (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        tour_id TEXT,
        step INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE academy_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      `,
    ],
    [
      // „Service & Support“ became chapter 10 of the journey; the later chapters moved up by one.
      '002-journey-service-chapter',
      `
      UPDATE academy_progress SET tour_id = 'journey-14-checklist' WHERE tour_id = 'journey-13-checklist';
      UPDATE academy_progress SET tour_id = 'journey-13-operations' WHERE tour_id = 'journey-12-operations';
      UPDATE academy_progress SET tour_id = 'journey-12-settings' WHERE tour_id = 'journey-11-settings';
      UPDATE academy_progress SET tour_id = 'journey-11-ai' WHERE tour_id = 'journey-10-ai';
      UPDATE academy_state SET tour_id = 'journey-14-checklist' WHERE tour_id = 'journey-13-checklist';
      UPDATE academy_state SET tour_id = 'journey-13-operations' WHERE tour_id = 'journey-12-operations';
      UPDATE academy_state SET tour_id = 'journey-12-settings' WHERE tour_id = 'journey-11-settings';
      UPDATE academy_state SET tour_id = 'journey-11-ai' WHERE tour_id = 'journey-10-ai';
      `,
    ],
  ],
  register(app) {
    const { db, router } = app;
    const user = (ctx: Ctx) => {
      if (!ctx.user) throw new HttpError(401, 'Not logged in');
      return ctx.user;
    };
    const overview = async (ctx: Ctx) => {
      const u = user(ctx);
      const tours: Record<string, ReturnType<typeof progressOut>> = {};
      for (const r of (await db.all('SELECT * FROM academy_progress WHERE user_id = ?', u.id))) tours[r.tour_id] = progressOut(r);
      const st = (await db.get('SELECT tour_id, step FROM academy_state WHERE user_id = ?', u.id));
      const sb = (await sandboxOf(app));
      const mine = sb && (u.role === 'admin' || u.locations.includes(sb.id)) ? sb : null;
      return { tours, active: st?.tour_id ? { tour: st.tour_id, step: st.step } : null, sandbox: mine, can_sandbox: u.role === 'admin' };
    };

    router.get('/api/academy', 'user', overview);

    /** Saves where the user is in a tour; `active` marks it as the one running (resumed after a reload). */
    router.put('/api/academy/tours/:id', 'user', async (ctx) => {
      const u = user(ctx);
      const tid = tourId(ctx.params.id);
      const b = ctx.body ?? {};
      const total = int(b.total, 'Schrittzahl', 1, 999);
      const step = int(b.step ?? 0, 'Schritt', 0, total);
      const done = b.done === true;
      const cur = (await db.get('SELECT * FROM academy_progress WHERE user_id = ? AND tour_id = ?', u.id, tid));
      const t = now();
      if (!cur) {
        if ((await db.get<{ n: number }>('SELECT COUNT(*) n FROM academy_progress WHERE user_id = ?', u.id))!.n >= 500) throw bad('Zu viele Touren');
        await db.insert('academy_progress', { user_id: u.id, tour_id: tid, step, max_step: step, total, done: done ? 1 : 0, started_at: t, updated_at: t, completed_at: done ? t : null });
      } else {
        await db.run(
          'UPDATE academy_progress SET step = ?, max_step = ?, total = ?, done = ?, updated_at = ?, completed_at = ? WHERE user_id = ? AND tour_id = ?',
          step,
          Math.max(cur.max_step, step),
          total,
          cur.done || done ? 1 : 0,
          t,
          cur.completed_at ?? (done ? t : null),
          u.id,
          tid,
        );
      }
      if (b.active === true && !done) await db.run('INSERT INTO academy_state (user_id, tour_id, step, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET tour_id = excluded.tour_id, step = excluded.step, updated_at = excluded.updated_at', u.id, tid, step, t);
      else if (b.active === false || done) await db.run('UPDATE academy_state SET tour_id = NULL, updated_at = ? WHERE user_id = ? AND tour_id = ?', t, u.id, tid);
      return progressOut((await db.get('SELECT * FROM academy_progress WHERE user_id = ? AND tour_id = ?', u.id, tid)));
    });

    /** Start a tour over (forget its progress). */
    router.delete('/api/academy/tours/:id', 'user', async (ctx) => {
      const u = user(ctx);
      const tid = tourId(ctx.params.id);
      await db.run('DELETE FROM academy_progress WHERE user_id = ? AND tour_id = ?', u.id, tid);
      await db.run('UPDATE academy_state SET tour_id = NULL, updated_at = ? WHERE user_id = ? AND tour_id = ?', now(), u.id, tid);
      return { ok: true };
    });

    /** No tour running any more (closed with ✕ / Esc). */
    router.delete('/api/academy/active', 'user', async (ctx) => {
      await db.run('UPDATE academy_state SET tour_id = NULL, updated_at = ? WHERE user_id = ?', now(), user(ctx).id);
      return { ok: true };
    });

    /** Documentation inside the app (linked at the end of every tour). */
    router.get('/api/academy/docs', 'user', (ctx) => {
      const dir = docsDir();
      const names = dir ? ['README', ...readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3))] : [];
      return names.filter((n) => user(ctx).role === 'admin' || memberDoc(n)).filter((n) => docFile(n));
    });
    router.get('/api/academy/docs/:name', 'user', (ctx) => {
      const name = ctx.params.name;
      if (user(ctx).role !== 'admin' && !memberDoc(name)) throw new HttpError(403, 'These instructions are for the agency only');
      const file = docFile(name);
      if (!file) throw notFound('Instructions not found');
      const markdown = readFileSync(file, 'utf8');
      return { name, title: markdown.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? name, markdown };
    });

    router.post('/api/academy/sandbox', 'admin', async (ctx) => {
      const have = (await sandboxOf(app));
      if (have) return { ...have, created: false };
      const loc = await createLocation(db, SANDBOX_NAME, 'Europe/Berlin', { email: 'uebung@example.com', website: '' });
      await db.run('INSERT INTO academy_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', 'sandbox', loc.id);
      const seeded = ctx.body?.demo === false ? 0 : await seedSandbox(app, loc.id);
      return { id: loc.id, name: loc.name, created: true, seeded };
    });

    router.delete('/api/academy/sandbox', 'admin', async () => {
      const sb = (await sandboxOf(app));
      if (!sb) throw notFound('No practice company available');
      await db.run('DELETE FROM locations WHERE id = ?', sb.id);
      await db.run(`DELETE FROM academy_meta WHERE key = 'sandbox'`);
      return { ok: true };
    });
  },
};
