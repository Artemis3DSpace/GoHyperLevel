import type { Module } from '../core/app.js';
import { bad, clampLimit, type Ctx } from '../core/http.js';
import type { Tool } from './mcp.js';

/**
 * Conversations: filters like the contact list and full-text search over every message (docs/team-inbox.md#filters-and-message-search).
 *
 * - `GET /api/conversations` learns `tag` (the contact has it), `pipeline_id` / `stage_id` (the contact has an open deal there) and
 *   `owner` (the contact's owner: a user id, `me` or `none`) through the `conversationFilters` hook.
 * - `GET /api/conversations/search?q=` finds messages by their text (subject and body of every channel) with a highlighted snippet.
 *   The PostgreSQL index table `messages_fts` holds folded, HTML-stripped subject/body text and is kept by triggers on `messages`,
 *   so every way a message gets in or out is covered. The hits run through the same `conversationFilters` as the list, so record
 *   access, spam and mailbox privacy apply unchanged.
 */

/** Marks around a hit in snippets (control characters – the browser turns them into <mark>). */
const HIT = ['\u0001', '\u0002'] as const;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** FTS5 query from what a person typed: every word must appear, as a prefix ("rech" finds "Invoice"). */
export function ftsQuery(q: string): string {
  const words = q
    .normalize('NFC')
    .split(/[^\p{L}\p{N}@._-]+/u)
    .map((w) => w.replace(/["*]/g, '').trim())
    .filter((w) => w.length > 0)
    .slice(0, 8);
  return words.map((w) => `"${w}"*`).join(' ');
}

/** A snippet without HTML (mail bodies) and with the hit marks kept. */
export function cleanSnippet(s: string): string {
  return String(s ?? '')
    .replace(/<[^>\u0001\u0002]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);
}


/** Fold case and accents the same way the PostgreSQL search index does. */
function foldSearchText(input: string): string {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 's')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'a')
    .replace(/œ/g, 'o');
}

/** Search words, folded, in the same tokenisation as ftsQuery. */
function searchTerms(q: string): string[] {
  return q
    .normalize('NFC')
    .split(/[^\p{L}\p{N}@._-]+/u)
    .map((w) => foldSearchText(w.replace(/["*]/g, '').trim()))
    .map((w) => w.replace(/[^a-z0-9@._-]+/g, ''))
    .filter(Boolean)
    .slice(0, 8);
}

/** Clean snippet with every matched word (prefix, case/diacritic-folded) wrapped in HIT markers. */
function highlightedSnippet(raw: string, terms: string[]): string {
  const text = cleanSnippet(raw);
  if (!terms.length) return text.slice(0, 400);
  const marked = text.replace(/[\p{L}\p{N}]+/gu, (tok) => {
    const folded = foldSearchText(tok);
    return terms.some((term) => folded.startsWith(term)) ? `${HIT[0]}${tok}${HIT[1]}` : tok;
  });
  return marked.slice(0, 400);
}

const TABLES = [
  `CREATE TABLE IF NOT EXISTS messages_fts (mid text PRIMARY KEY, subject text NOT NULL DEFAULT '', body text NOT NULL DEFAULT '', norm text NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS messages_fts_state (id integer PRIMARY KEY CHECK (id = 1), cursor_created_at text NOT NULL DEFAULT '', cursor_id text NOT NULL DEFAULT '', done integer NOT NULL DEFAULT 0)`,
  `CREATE OR REPLACE FUNCTION pghl_fold_text(input text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT translate(lower(COALESCE(input, '')), 'äöüßáàâãåéèêëíìîïóòôõøúùûñçýÿ', 'aousaaaaaeeeeiiiiooooouuuncyy') $$`,
  `CREATE OR REPLACE FUNCTION pghl_message_search_norm(subject text, body text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT ' ' || trim(regexp_replace(pghl_fold_text(regexp_replace(COALESCE(subject, '') || ' ' || COALESCE(body, ''), '<[^>]*>', ' ', 'g')), '[^a-z0-9@._-]+', ' ', 'g')) || ' ' $$`,
  `CREATE OR REPLACE FUNCTION messages_fts_ai_fn() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO messages_fts(mid, subject, body, norm) VALUES (NEW.id, COALESCE(NEW.subject, ''), COALESCE(NEW.body, ''), pghl_message_search_norm(NEW.subject, NEW.body)) ON CONFLICT (mid) DO UPDATE SET subject = EXCLUDED.subject, body = EXCLUDED.body, norm = EXCLUDED.norm; RETURN NEW; END $$`,
  `CREATE OR REPLACE FUNCTION messages_fts_ad_fn() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM messages_fts WHERE mid = OLD.id; RETURN OLD; END $$`,
  `DROP TRIGGER IF EXISTS messages_fts_ai ON messages`,
  `CREATE TRIGGER messages_fts_ai AFTER INSERT ON messages FOR EACH ROW EXECUTE FUNCTION messages_fts_ai_fn()`,
  `DROP TRIGGER IF EXISTS messages_fts_ad ON messages`,
  `CREATE TRIGGER messages_fts_ad AFTER DELETE ON messages FOR EACH ROW EXECUTE FUNCTION messages_fts_ad_fn()`,
  `DROP TRIGGER IF EXISTS messages_fts_au ON messages`,
  `CREATE TRIGGER messages_fts_au AFTER UPDATE OF subject, body ON messages FOR EACH ROW EXECUTE FUNCTION messages_fts_ai_fn()`,
];

const TOOLS: Tool[] = [
  {
    name: 'ghl_search_messages',
    title: 'Nachrichten durchsuchen (Volltext)',
    description:
      'Full-text search across all messages on all channels (email, SMS, chat, WhatsApp, etc.) of the sub-account: finds words in the subject line and body text (partial matches are sufficient), including excerpt, channel, direction, date, contact and conversation ID. Optionally filter by channel, tag, pipeline/stage or person responsible.',
    inputSchema: {
      type: 'object',
      properties: {
        location_id: { type: 'string' },
        q: { type: 'string', description: 'Search terms' },
        channel: { type: 'string', description: 'email, sms, chat, whatsapp …' },
        tag: { type: 'string' },
        pipeline_id: { type: 'string' },
        stage_id: { type: 'string' },
        owner: { type: 'string', description: 'User ID, me or none' },
        limit: { type: 'number' },
      },
      required: ['q'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    untrusted: true,
    run: (call, a) => {
      const s = new URLSearchParams();
      for (const k of ['q', 'channel', 'tag', 'pipeline_id', 'stage_id', 'owner', 'limit']) if (a[k] !== undefined && a[k] !== '') s.set(k, String(a[k]));
      return call.api('GET', `/api/conversations/search?${s}`, { location: a.location_id });
    },
  },
];

export const inboxFiltersModule: Module = {
  name: 'inbox-filters',
  migrations: [['001-indexes', `CREATE INDEX IF NOT EXISTS opportunities_contact_open ON opportunities(contact_id, status, pipeline_id, stage_id)`]],
  async register(app) {
    const { db, router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];

    // PostgreSQL index table + triggers (kept by migrations; ensured here as well for restored/upgraded databases).
    let fts = true;
    let initialTotal = 0;
    let backfill: { createdAt: string; id: string } | null = null;
    try {
      for (const statement of TABLES) await db.run(statement);
      const total = Number((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM messages'))?.n ?? 0);
      initialTotal = total;
      const indexed = Number((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM messages_fts'))?.n ?? 0);
      if (total !== indexed) {
        await db.run('DELETE FROM messages_fts');
        await db.run(`INSERT INTO messages_fts_state (id, cursor_created_at, cursor_id, done) VALUES (1, '', '', 0) ON CONFLICT (id) DO UPDATE SET cursor_created_at = '', cursor_id = '', done = 0`);
        backfill = { createdAt: '', id: '' };
      } else {
        await db.run(`INSERT INTO messages_fts_state (id, cursor_created_at, cursor_id, done) VALUES (1, '', '', 1) ON CONFLICT (id) DO UPDATE SET done = 1`);
      }
    } catch (e) {
      fts = false;
      console.error('[inbox-filters] PostgreSQL message index unavailable – search falls back to LIKE', (e as Error).message);
    }
    const backfillStep = async (budgetMs = 40): Promise<boolean> => {
      if (!backfill) return false;
      const start = performance.now();
      while (backfill && (budgetMs === Number.POSITIVE_INFINITY || performance.now() - start < budgetMs)) {
        const rows = await db.all<{ id: string; created_at: string; subject: string; body: string }>(
          'SELECT id, created_at, subject, body FROM messages WHERE (created_at, id) > (?, ?) ORDER BY created_at, id LIMIT 500',
          backfill.createdAt,
          backfill.id,
        );
        if (!rows.length) {
          backfill = null;
          await db.run('UPDATE messages_fts_state SET done = 1 WHERE id = 1');
          break;
        }
        for (const row of rows) {
          await db.run(
            `INSERT INTO messages_fts (mid, subject, body, norm) VALUES (?, ?, ?, pghl_message_search_norm(?, ?)) ON CONFLICT (mid) DO NOTHING`,
            row.id, row.subject ?? '', row.body ?? '', row.subject ?? '', row.body ?? '',
          );
        }
        const last = rows[rows.length - 1];
        backfill.createdAt = String(last.created_at ?? '');
        backfill.id = String(last.id);
        await db.run('UPDATE messages_fts_state SET cursor_created_at = ?, cursor_id = ? WHERE id = 1', backfill.createdAt, backfill.id);
        if (rows.length < 500) {
          backfill = null;
          await db.run('UPDATE messages_fts_state SET done = 1 WHERE id = 1');
          break;
        }
      }
      return !!backfill;
    };
    if (backfill && initialTotal <= 20_000) await backfillStep(Number.POSITIVE_INFINITY);
    app.onTick(async () => {
      await backfillStep();
    });
    app.services.messageSearchBackfill = async () => {
      while (await backfillStep(Number.POSITIVE_INFINITY));
    };

    // --- filters for the list ---------------------------------------------------------------------------------------------------
    const filter = (ctx: Ctx, where: string[], params: unknown[]) => {
      const tag = ctx.query.get('tag');
      if (tag) (where.push('EXISTS (SELECT 1 FROM json_each(c.tags) WHERE value = ?)'), params.push(tag.slice(0, 80)));
      const pipeline = ctx.query.get('pipeline_id');
      const stage = ctx.query.get('stage_id');
      if ((pipeline && ID.test(pipeline)) || (stage && ID.test(stage))) {
        const cond = [`o.contact_id = v.contact_id`, `o.location_id = v.location_id`, `o.status = 'open'`];
        if (pipeline && ID.test(pipeline)) (cond.push('o.pipeline_id = ?'), params.push(pipeline));
        if (stage && ID.test(stage)) (cond.push('o.stage_id = ?'), params.push(stage));
        where.push(`EXISTS (SELECT 1 FROM opportunities o WHERE ${cond.join(' AND ')})`);
      }
      const owner = ctx.query.get('owner');
      if (owner === 'none') where.push('c.assigned_to IS NULL');
      else if (owner === 'me' && ctx.user) (where.push('c.assigned_to = ?'), params.push(ctx.user.id));
      else if (owner && owner !== 'me' && ID.test(owner)) (where.push('c.assigned_to = ?'), params.push(owner));
    };
    app.services.conversationFilters = [...(app.services.conversationFilters ?? []), filter];

    // --- full-text search -----------------------------------------------------------------------------------------------------
    router.get('/api/conversations/search', 'location', async (ctx) => {
      const q = String(ctx.query.get('q') ?? '').trim().slice(0, 200);
      if (q.length < 2) throw bad('q: mindestens zwei Zeichen');
      const limit = clampLimit(ctx.query.get('limit'), 30, 100);
      const where = ['v.location_id = ?'];
      const params: unknown[] = [ctx.locationId];
      const channel = ctx.query.get('channel');
      if (channel && /^[a-z]{2,20}$/.test(channel)) (where.push('m.channel = ?'), params.push(channel));
      // The list's own filters (record access, spam, mailbox privacy, inbox views, tag/pipeline/owner) – `q` there is ours, not theirs.
      for (const f of (app.services.conversationFilters ?? []) as ((ctx: Ctx, where: string[], params: unknown[]) => void | Promise<void>)[]) await f(ctx, where, params);
      const terms = searchTerms(q);
      const select = `m.id, m.conversation_id, m.contact_id, m.channel, m.direction, m.subject, m.created_at, c.first_name, c.last_name, c.email, c.phone`;
      let rows: any[] = [];
      if (fts && terms.length) {
        const conditions = [...where];
        const allParams: unknown[] = [...params];
        for (const term of terms) {
          conditions.push(`f.norm LIKE ? ESCAPE '\\'`);
          allParams.push(`% ${term.replace(/[\\%_]/g, (x) => `\\${x}`)}%`);
        }
        rows = (await db.all(
          `SELECT ${select}, m.body AS raw_body
           FROM messages_fts f JOIN messages m ON m.id = f.mid
           JOIN conversations v ON v.id = m.conversation_id JOIN contacts c ON c.id = v.contact_id
           WHERE ${conditions.join(' AND ')} ORDER BY m.created_at DESC LIMIT ?`,
          ...(allParams as string[]),
          limit,
        )).map(({ raw_body, ...r }) => ({ ...r, snippet: highlightedSnippet(raw_body, terms) }));
      } else if (!fts) {
        const like = `%${q.replace(/[\\%_]/g, (x) => `\\${x}`)}%`;
        rows = (await db
          .all<any>(
            `SELECT ${select}, m.body FROM messages m JOIN conversations v ON v.id = m.conversation_id JOIN contacts c ON c.id = v.contact_id
             WHERE (m.body LIKE ? ESCAPE '\\' OR m.subject LIKE ? ESCAPE '\\') AND ${where.join(' AND ')} ORDER BY m.created_at DESC LIMIT ?`,
            like,
            like,
            ...(params as string[]),
            limit,
          ))
          .map(({ body, ...r }) => ({ ...r, snippet: highlightedSnippet(body, terms) }));
      }
      // The list's row hooks (record access masks hidden contact fields) see conversation-shaped rows: `id` is the conversation.
      let hits: any[] = rows.map(({ id: messageId, ...r }) => ({ ...r, id: r.conversation_id, message_id: messageId }));
      for (const f of (app.services.conversationRows ?? []) as ((ctx: Ctx, rows: any[]) => any[] | Promise<any[]>)[]) hits = await f(ctx, hits);
      return {
        fts,
        complete: !backfill,
        hits: hits.map((h: any) => ({
          message_id: h.message_id, conversation_id: h.conversation_id, contact_id: h.contact_id, channel: h.channel, direction: h.direction, subject: h.subject,
          created_at: h.created_at, first_name: h.first_name, last_name: h.last_name, email: h.email, phone: h.phone, snippet: cleanSnippet(h.snippet),
        })),
      };
    });
  },
};
