import { asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import type { Row } from '../core/db.js';
import { HttpError, bad, clampLimit, notFound, str, type Ctx } from '../core/http.js';
import { contactName, getContact } from '../services/contacts.js';
import { REASON_LABEL, findGroups, ignoreKey, pairReasons, type DupRow } from '../services/contact-dedupe.js';
import { MERGE_FIELDS, TABLE_LABEL, compareFields, countsFor, frozenInvoices, linkTables, mergeContacts, mergeParts, skipKidsOf } from '../services/contact-merge.js';
import { denyUnless, hiddenFieldsIn, maskRow, permits, resolve, scopeClause } from '../services/record-access.js';
import { tableEntity } from '../services/undo-table.js';
import type { Tool } from './mcp.js';

/**
 * Dubletten-Assistent für Kontakte (docs/sales.md): findet doppelte Kontakte (gleiche E-Mail, gleiche Telefonnummer in anderer
 * Schreibweise, gleicher Name bei derselben Firma, auch mit Tippfehlern), zeigt beide nebeneinander mit Feldauswahl und führt
 * sie zusammen – Aktivitäten, Deals, Aufgaben, Nachrichten und Konversationen wandern mit. Alles lässt sich über „Rückgängig“
 * zurückholen. Die Regeln stehen in services/contact-dedupe.ts (Erkennung) und contact-merge.ts (Zusammenführen).
 */

const TOOLS: Tool[] = [
  {
    name: 'ghl_contact_duplicates',
    title: 'Find duplicate contacts',
    description: 'Lists groups of likely duplicate contacts (same email address, telephone number or name + company) with a suggestion as to which one should be kept. Read-only – merging takes place within the app (Sales → Duplicates), where you can select any field and undo everything.',
    inputSchema: { type: 'object', properties: { location_id: { type: 'string' }, confidence: { type: 'string', enum: ['high', 'medium'], description: 'high = secure methods only (email/telephone/name + company)' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call, a) => call.api('GET', `/api/contact-duplicates${a.confidence ? `?min=${a.confidence}` : ''}`, { location: a.location_id }),
  },
];

const SCAN_MAX = 50_000;

export const contactDuplicatesModule: Module = {
  name: 'contact-duplicates',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE contact_dupe_ignores (
        location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE, pair TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL,
        PRIMARY KEY (location_id, pair)
      );
      `,
    ],
  ],
  async register(app) {
    const { db, router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];

    // --- undo: a merge is one entry that puts everything back ----------------------------------------------------------------
    const undo = app.services.undo as { register(type: string, e: any): void; track(rule: any): void } | undefined;
    if (undo) {
      const fields = Object.fromEntries([...MERGE_FIELDS, { key: 'tags', label: 'Tags' }, { key: 'custom', label: 'Eigene Felder' }, { key: 'dnd', label: 'Do not disturb' }].map((f) => [f.key, { label: f.label, ...(f.key === 'tags' ? { fmt: 'tags' } : f.key === 'custom' ? { fmt: 'json' } : f.key === 'dnd' ? { fmt: 'bool' } : {}) }]));
      undo.register(
        'contact_merge',
        (await tableEntity(app, {
          noun: 'Contact',
          plural: 'Contacts',
          area: 'contacts',
          table: 'contacts',
          title: (r) => contactName(r as any),
          volatile: ['updated_at', 'last_activity_at'],
          keep: ['updated_at', 'last_activity_at'],
          fields: fields as any,
          skipKids: (await skipKidsOf(app)),
          // The second contact carries every row that moved (to put it back by id); the kept one only what its merge changed besides.
          parts: async (a, row, ctx) => (await mergeParts(a, row, ctx ? ctx.body?.from_id === row.id : true)),
          // The note on the kept contact's timeline ("… brought together") goes when the merge is taken back.
          onRestore: async (a, target) => {
            if (target) await a.db.run(`DELETE FROM activities WHERE location_id = ? AND type = 'contact.merged' AND json_extract(data, '$.from.id') = ?`, String(target.row.location_id), target.id);
          },
        })),
      );
      undo.track({
        method: 'POST',
        pattern: '/api/contact-duplicates/merge',
        entity: 'contact_merge',
        targets: (ctx: Ctx) => [{ id: String(ctx.body?.keep_id ?? '') }, { id: String(ctx.body?.from_id ?? '') }],
        deep: true,
        action: (_b: unknown, a: unknown) => (a ? 'merge' : 'delete'),
        groupLabel: (_ctx: Ctx, rows: { label: string }[]) => `Kontakte zusammengeführt: ${rows.map((r) => r.label.replace(/^Kontakt „|“( zusammengeführt| gelöscht)?$/g, '')).join(' + ')}`,
      });
    }

    const isEn = (ctx: Ctx) => String(ctx.req.headers['x-pghl-lang'] ?? '') === 'en';
    const FIELD_EN: Record<string, string> = {
      Vorname: 'First name',
      Nachname: 'Surname',
      'Email': 'Email',
      Telefon: 'Phone',
      Firma: 'Company',
      Adresse: 'Address',
      PLZ: 'Postcode',
      Ort: 'City',
      Land: 'Country',
      Website: 'Website',
      Quelle: 'Source',
      Geburtstag: 'Date of birth',
      Zuständig: 'Assigned to',
    };
    const TABLE_EN: Record<string, string> = {
      Deals: 'Deals',
      Aufgaben: 'Tasks',
      Notizen: 'Notes',
      Nachrichten: 'Messages',
      Aktivitäten: 'Activities',
      Termine: 'Appointments',
      Rechnungen: 'Invoices',
      Verträge: 'Contracts',
      Tickets: 'Tickets',
      Angebote: 'Quotes',
      Anrufe: 'Calls',
      'Form responses': 'Form submissions',
      'Einwilligungs-Nachweise': 'Consent records',
      Sequenzen: 'Sequences',
    };
    const COLS = 'c.id, c.first_name, c.last_name, c.email, c.phone, c.company, c.address, c.city, c.postal_code, c.created_at, c.last_activity_at, c.assigned_to';
    const ignored = async (loc: string) => new Set((await db.all<{ pair: string }>('SELECT pair FROM contact_dupe_ignores WHERE location_id = ?', loc)).map((r) => r.pair));

    const labelled = async () => (await linkTables(app)).move.filter((t) => TABLE_LABEL[t.table]);
    const brief = async (loc: string, id: string, access: Awaited<ReturnType<typeof resolve>>, en = false) => {
      const c = (await getContact(app, loc, id));
      if (!c) return undefined;
      const counts: Record<string, number> = {};
      for (const t of (await labelled())) {
        const n = Number((await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM "${t.table}" WHERE contact_id = ?`, id))?.n ?? 0);
        const key = en ? (TABLE_EN[TABLE_LABEL[t.table]] ?? TABLE_LABEL[t.table]) : TABLE_LABEL[t.table];
        if (n) counts[key] = (counts[key] ?? 0) + n;
      }
      const owner = c.assigned_to ? ((await db.get<{ name: string }>('SELECT name FROM users WHERE id = ?', c.assigned_to))?.name ?? null) : null;
      return maskRow(access, 'contacts', { id: c.id, first_name: c.first_name, last_name: c.last_name, name: contactName(c), email: c.email, phone: c.phone, company: c.company, city: c.city, tags: c.tags, assigned_to: c.assigned_to, owner_name: owner, created_at: c.created_at, last_activity_at: (c as any).last_activity_at ?? null, counts });
    };

    router.get('/api/contact-duplicates', 'location', async (ctx) => {
      const en = isEn(ctx);
      const access = (await resolve(app, ctx));
      const scope = scopeClause(access, 'contacts', 'c');
      const rows = (await db.all<DupRow>(`SELECT ${COLS} FROM contacts c WHERE c.location_id = ?${scope ? ` AND ${scope.sql}` : ''} LIMIT ${SCAN_MAX + 1}`, ctx.locationId, ...(scope?.params ?? [])));
      const capped = rows.length > SCAN_MAX;
      const min = ctx.query.get('min') === 'high' ? 'high' : undefined;
      const groups = findGroups(capped ? rows.slice(0, SCAN_MAX) : rows, { ignored: (await ignored(ctx.locationId)), min });
      const limit = clampLimit(ctx.query.get('limit'), 50, 200);
      return {
        scanned: Math.min(rows.length, SCAN_MAX),
        capped,
        total: groups.length,
        reasons: REASON_LABEL,
        groups: (await asyncMap(groups.slice(0, limit), async (g) => ({ key: g.key, confidence: g.confidence, reasons: g.reasons, keep: g.keep, contacts: (await asyncMap(g.ids, async (id) => (await brief(ctx.locationId, id, access, en)))).filter(Boolean) }))),
      };
    });

    /** The duplicates of one contact (the banner on its page): cheap candidates by e-mail, number, company and last name. */
    router.get('/api/contact-duplicates/for', 'location', async (ctx) => {
      const en = isEn(ctx);
      const cid = str(ctx.query.get('contact_id'), 'Contact', { required: true, max: 64 });
      const c = (await getContact(app, ctx.locationId, cid));
      if (!c) throw notFound('Contact not found');
      const access = (await resolve(app, ctx));
      const scope = scopeClause(access, 'contacts', 'c');
      const digits = String(c.phone ?? '').replace(/\D/g, '');
      const tail = digits.length >= 7 ? digits.slice(-7) : '';
      const clauses = [`(c.email != '' AND lower(c.email) = lower(?))`, `(c.company != '' AND lower(c.company) = lower(?))`, `(c.last_name != '' AND lower(c.last_name) = lower(?))`];
      const params: string[] = [c.email, c.company, c.last_name];
      if (tail) {
        clauses.push(`REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(c.phone, ' ', ''), '-', ''), '/', ''), '(', ''), ')', '') LIKE ?`);
        params.push(`%${tail}`);
      }
      const pool = (await db.all<DupRow>(`SELECT ${COLS} FROM contacts c WHERE c.location_id = ? AND c.id != ? AND (${clauses.join(' OR ')})${scope ? ` AND ${scope.sql}` : ''} LIMIT 200`, ctx.locationId, c.id, ...params, ...(scope?.params ?? [])));
      const me = (await db.get<DupRow>(`SELECT ${COLS} FROM contacts c WHERE c.id = ?`, c.id))!;
      const skip = (await ignored(ctx.locationId));
      return (await asyncMap(pool
        .map((o) => ({ o, reasons: skip.has(ignoreKey(o.id, c.id)) ? [] : pairReasons(me, o) }))
        .filter((x) => x.reasons.length), async (x) => ({ ...(await brief(ctx.locationId, x.o.id, access, en)), reasons: x.reasons, reason_labels: x.reasons.map((r) => REASON_LABEL[r]) })));
    });

    // --- merge preview ---------------------------------------------------------------------------------------------------------
    const both = async (ctx: Ctx, keepId: string, fromId: string) => {
      const access = (await resolve(app, ctx));
      denyUnless((await permits(app, access, 'contacts', keepId)) && (await permits(app, access, 'contacts', fromId)));
      const keep = (await getContact(app, ctx.locationId, keepId));
      const from = (await getContact(app, ctx.locationId, fromId));
      if (!keep || !from) throw notFound('Contact not found');
      if (keep.id === from.id) throw bad('The same contact twice');
      return { keep, from, access };
    };

    router.get('/api/contact-duplicates/preview', 'location', async (ctx) => {
      const en = isEn(ctx);
      const { keep, from, access } = (await both(ctx, str(ctx.query.get('keep_id'), 'Behalten', { required: true, max: 64 }), str(ctx.query.get('from_id'), 'Merge', { required: true, max: 64 })));
      const cmp = compareFields(keep, from);
      const hidden = (key: string) => hiddenFieldsIn(access, 'contacts', { [key]: 1 }).length > 0;
      const mask = (rows: typeof cmp.fields) => rows.map((r) => (hidden(r.key) ? { ...r, keep: '', from: '', differs: false, hidden: true } : r));
      const owner = async (id: unknown) => (id ? ((await db.get<{ name: string }>('SELECT name FROM users WHERE id = ?', id as string))?.name ?? '') : '');
      const frozen = (await frozenInvoices(app, from.id));
      const k = (await countsFor(app, keep.id));
      const f = (await countsFor(app, from.id));
      return {
        keep: (await brief(ctx.locationId, keep.id, access, en)),
        from: (await brief(ctx.locationId, from.id, access, en)),
        fields: mask(cmp.fields).map((r) => ({ ...r, label: en ? (FIELD_EN[r.label] ?? r.label) : r.label, ...(r.key === 'assigned_to' ? { keep_label: owner(r.keep), from_label: owner(r.from) } : {}) })),
        custom: mask(cmp.custom),
        tags: cmp.tags,
        reasons: pairReasons(
          (await db.get<DupRow>(`SELECT ${COLS} FROM contacts c WHERE c.id = ?`, keep.id))!,
          (await db.get<DupRow>(`SELECT ${COLS} FROM contacts c WHERE c.id = ?`, from.id))!,
        ).map((r) => ({ key: r, label: REASON_LABEL[r] })),
        moves: Object.entries(f.labelled).map(([label, n]) => ({ label: en ? (TABLE_EN[label] ?? label) : label, from: n, keep: k.labelled[label] ?? 0 })),
        other_links: f.other,
        dropped: f.dropped,
        frozen_invoices: frozen,
        notes: en
          ? [
              ...(from.dnd && !keep.dnd ? ['“Do not disturb” from the second contact applies to the merged contact.'] : []),
              ...(f.dropped ? [`${f.dropped} ${f.dropped === 1 ? 'record' : 'records'} belonging solely to the second contact (e.g. memberships, course access, scores) will be removed – “Undo” restores them.`] : []),
              ...(frozen ? [`${frozen} finalised ${frozen === 1 ? 'invoice will lose its' : 'invoices will lose their'} link (swapping roles keeps it).`] : []),
            ]
          : [
              ...(from.dnd && !keep.dnd ? ['The ‘Do Not Disturb’ setting for the second contact applies to the merged contact.'] : []),
              ...(f.dropped ? [`${f.dropped} Entries that relate only to the second contact (e.g. memberships, course enrolments, scores) are omitted – ‘Undo’ restores them.`] : []),
              ...(frozen ? [`${frozen} festgeschriebene ${frozen === 1 ? 'Rechnung verliert' : 'Rechnungen verlieren'} die Verknüpfung (Rollen tauschen behält sie).`] : []),
            ],
      };
    });

    router.post('/api/contact-duplicates/merge', 'location', async (ctx) => {
      const b = ctx.body ?? {};
      const { keep, from, access } = (await both(ctx, str(b.keep_id, 'Behalten', { required: true, max: 64 }), str(b.from_id, 'Merge', { required: true, max: 64 })));
      const picks = b.picks && typeof b.picks === 'object' ? (b.picks as Record<string, unknown>) : {};
      // A person who may not see a field cannot take it from one contact to the other.
      const blocked = hiddenFieldsIn(access, 'contacts', Object.fromEntries(Object.keys(picks).map((k) => [k, 1])));
      if (blocked.length) throw new HttpError(403, `The ‘${blocked[0]}’ field is hidden from you – you cannot change it`);
      const r = (await mergeContacts(app, ctx.locationId, { keepId: keep.id, fromId: from.id, picks, userId: ctx.user?.id ?? null, confirmDetach: b.confirm_detach === true }));
      return { contact: maskRow(access, 'contacts', r.contact as unknown as Row), moved: r.moved, other_links: r.other, dropped: r.dropped, detached_invoices: r.detached };
    });

    // --- "not the same person" ---------------------------------------------------------------------------------------------------------
    router.post('/api/contact-duplicates/ignore', 'location', async (ctx) => {
      const ids: string[] = [...new Set<string>((Array.isArray(ctx.body?.contact_ids) ? ctx.body.contact_ids : []).map(String))].slice(0, 20);
      if (ids.length < 2) throw bad('Please provide at least two contacts');
      const access = (await resolve(app, ctx));
      for (const id of ids) {
        if (!(await getContact(app, ctx.locationId, id))) throw notFound('Contact not found');
        denyUnless((await permits(app, access, 'contacts', id)));
      }
      let n = 0;
      await db.tx(async () => {
        for (let i = 0; i < ids.length; i++)
          for (let j = i + 1; j < ids.length; j++) n += (await db.run('INSERT OR IGNORE INTO contact_dupe_ignores (location_id, pair, created_by, created_at) VALUES (?, ?, ?, ?)', ctx.locationId, ignoreKey(ids[i], ids[j]), ctx.user?.id ?? null, new Date().toISOString())).changes;
      });
      return { ok: true, pairs: n };
    });
    router.post('/api/contact-duplicates/unignore', 'location', async (ctx) => {
      const ids: string[] = [...new Set<string>((Array.isArray(ctx.body?.contact_ids) ? ctx.body.contact_ids : []).map(String))].slice(0, 20);
      let n = 0;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) n += (await db.run('DELETE FROM contact_dupe_ignores WHERE location_id = ? AND pair = ?', ctx.locationId, ignoreKey(ids[i], ids[j]))).changes;
      return { ok: true, pairs: n };
    });
  },
};
