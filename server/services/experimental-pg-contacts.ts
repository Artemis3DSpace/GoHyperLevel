import { sql, type SQL } from 'drizzle-orm';
import type { App } from '../core/app.js';
import { bad, HttpError, type Ctx } from '../core/http.js';
import { parsePostgresJson, type PostgresContract } from '../core/postgres.js';
import { now } from '../core/util.js';
import { maskRow, resolve } from './record-access.js';
import type { findContacts } from './contacts.js';

type Filter = Parameters<typeof findContacts>[2];
const SORTS: Record<string, { value: SQL; direction: 'asc' | 'desc' }> = {
  name: { value: sql`lower(trim(first_name || ' ' || last_name))`, direction: 'asc' },
  first_name: { value: sql`lower(first_name)`, direction: 'asc' },
  last_name: { value: sql`lower(last_name)`, direction: 'asc' },
  email: { value: sql`lower(email)`, direction: 'asc' },
  phone: { value: sql`phone`, direction: 'asc' },
  company: { value: sql`lower(company)`, direction: 'asc' },
  city: { value: sql`lower(city)`, direction: 'asc' },
  postal_code: { value: sql`postal_code`, direction: 'asc' },
  country: { value: sql`lower(country)`, direction: 'asc' },
  website: { value: sql`lower(website)`, direction: 'asc' },
  source: { value: sql`lower(source)`, direction: 'asc' },
  date_of_birth: { value: sql`date_of_birth`, direction: 'asc' },
  created: { value: sql`created_at`, direction: 'desc' },
  updated: { value: sql`updated_at`, direction: 'desc' },
  activity: { value: sql`last_activity_at`, direction: 'desc' },
};

export function validateExperimentalPostgresUrl(url: string) {
  let parsed: URL;
  try { parsed = new URL(url); } catch { throw new Error('Experimental Contacts requires a local migration database'); }
  const overrides = parsed.searchParams.getAll('host');
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || !/^pghl_migration_[a-z0-9_]+$/.test(parsed.pathname.slice(1)) || [...parsed.searchParams.keys()].some(key => key !== 'host') || overrides.length > 1 || overrides.some(host => !['/tmp', '/private/tmp', 'localhost', '127.0.0.1', '::1'].includes(host))) throw new Error('Experimental Contacts requires a local migration database');
}

/** Hybrid experiment: identity, permissions and policies use the existing SQLite application. */
export function installExperimentalPgContacts(app: App, pg: PostgresContract, schema: string) {
  let base: URL;
  try { base = new URL(app.config.baseUrl); } catch { throw new Error('Experimental Contacts requires a loopback base URL'); }
  if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost', '::1'].includes(app.config.host) || !['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) || app.config.behindProxy || app.config.cloudMode || !/^migration_[a-z0-9_]+$/.test(schema)) {
    throw new Error('Experimental Contacts requires an isolated loopback runtime and migration schema');
  }
  const contacts = sql`${sql.identifier(schema)}.${sql.identifier('contacts')}`;
  const followups = sql`${sql.identifier(schema)}.${sql.identifier('contact_followups')}`;
  app.guards.push(ctx => {
    if ((ctx.path === '/api/contacts' || ctx.path.startsWith('/api/contacts/')) && !(ctx.method === 'GET' && ctx.path === '/api/contacts')) {
      throw new HttpError(501, 'This Contacts operation is unavailable in the read-only PostgreSQL experiment');
    }
  });
  app.services.experimentalPgContacts = async (ctx: Ctx, filter: Filter) => {
    if (filter.anyTags?.length || filter.extra || filter.noTotal) throw bad('This Contacts filter is not supported by the experimental PostgreSQL reader');
    const query = filter.query ?? new URLSearchParams();
    const allowed = new Set(['q', 'tag', 'notTag', 'limit', 'offset', 'sort', 'dir', 'follow_up', 'locationId']);
    for (const key of query.keys()) if (!allowed.has(key)) throw bad(`Experimental PostgreSQL Contacts does not support filter: ${key}`);
    const follow = query.get('follow_up') ?? '';
    if (follow && !['hide', 'waiting', 'due'].includes(follow)) throw bad('Unsupported follow-up filter');
    const remaining = new URLSearchParams(query);
    remaining.delete('follow_up');
    // Unknown extensions are never silently omitted: their predicates may be security-relevant.
    for (const fn of app.services.contactFilters ?? []) if (fn({ ...filter, query: remaining })?.sql) throw bad('This Contacts filter is not supported by the experimental PostgreSQL reader');
    const access = resolve(app, { ...ctx, locationId: ctx.locationId });
    const conditions: SQL[] = [sql`contacts.location_id = ${ctx.locationId}`];
    for (const tag of filter.tags ?? []) conditions.push(sql`EXISTS (SELECT 1 FROM jsonb_array_elements_text(contacts.tags::jsonb) AS t(value) WHERE t.value = ${tag})`);
    for (const tag of filter.excludeTags ?? []) conditions.push(sql`NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(contacts.tags::jsonb) AS t(value) WHERE t.value = ${tag})`);
    if (filter.q) {
      const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower = 'abcdefghijklmnopqrstuvwxyz';
      conditions.push(sql`translate(contacts.first_name || ' ' || contacts.last_name || ' ' || contacts.email || ' ' || contacts.phone || ' ' || contacts.company, ${upper}, ${lower}) LIKE translate(${'%' + filter.q + '%'}, ${upper}, ${lower}) ESCAPE ''`);
    }
    if (access && access.levels.contacts !== 'all') {
      const ids = access.levels.contacts === 'own' ? [access.userId] : access.teamIds;
      const owner = ids.length ? sql`contacts.assigned_to IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})` : sql`FALSE`;
      conditions.push(access.unassignedVisible ? sql`(${owner} OR contacts.assigned_to IS NULL OR contacts.assigned_to = '')` : sql`(${owner})`);
    }
    if (follow) {
      const comparison = follow === 'due' ? sql`fu.due_at <= ${now()}` : sql`fu.due_at > ${now()}`;
      const exists = sql`EXISTS (SELECT 1 FROM ${followups} fu WHERE fu.contact_id = contacts.id AND ${comparison})`;
      conditions.push(follow === 'hide' ? sql`NOT ${exists}` : exists);
    }
    const sort = filter.sort ?? '';
    const def = sort && Object.hasOwn(SORTS, sort) ? SORTS[sort] : undefined;
    if (sort && !def) throw bad('This Contacts sort is not supported by the experimental PostgreSQL reader');
    const dir = query.get('dir');
    const direction = dir === 'asc' || dir === 'desc' ? dir : def?.direction;
    const order = def ? sql`(${def.value} IS NULL OR ${def.value} = '') ASC, ${def.value} ${direction === 'desc' ? sql`DESC` : sql`ASC`}, created_at DESC, id` : sql`created_at DESC`;
    const where = sql.join(conditions, sql` AND `);
    const count = await pg.get(sql`SELECT COUNT(*) AS n FROM ${contacts} AS contacts WHERE ${where}`);
    const total = Number(count?.n);
    if (!Number.isSafeInteger(total) || total < 0) throw new Error('Invalid PostgreSQL Contacts count');
    const rows = await pg.all(sql`SELECT * FROM ${contacts} AS contacts WHERE ${where} ORDER BY ${order} LIMIT ${filter.limit ?? 50} OFFSET ${Math.max(0, filter.offset ?? 0)}`);
    const result = rows.map(row => {
      if (typeof row.dnd === 'string' && /^-?\d+$/.test(row.dnd)) row.dnd = Number(row.dnd);
      return maskRow(access, 'contacts', parsePostgresJson(row, ['tags', 'custom']) ?? row);
    });
    ctx.res.setHeader('x-pghl-contacts-source', 'postgresql-experimental');
    return { total, contacts: result };
  };
}
