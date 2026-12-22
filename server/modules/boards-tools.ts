import type { Module } from '../core/app.js';
import type { Ctx } from '../core/http.js';
import { checkArea, bodyLocation, scope } from '../services/mobile.js';
import { OP_NAMES } from '../services/boards-patch.js';
import { LIMITS, parseSpec } from '../services/boards-model.js';
import type { BoardRow } from '../services/boards-store.js';
import type { Tool } from './mcp.js';

/**
 * Living Boards for agents and the phone: four MCP tools (list, get, apply a patch, the widget catalogue) plus one to
 * create a board – thin relays onto the REST routes (modules/boards.ts), so the key's sub-account, member rights, the
 * audit log and the versions apply – and the read-only mobile endpoints /api/mobile/boards*. The HyperLevel Agent gets
 * the tools automatically (app.services.mcpTools) and a short hint on how to use them.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const RO = { readOnlyHint: true, openWorldHint: false };
const W = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const link = (id: string) => `/app/boards/${id}`;
/** Widget types that touch the outside: adding them always needs the person's confirmation. */
const HIGH = new Set(['embed', 'actions']);

const OPS_DOC = `ops = Liste von Änderungen (höchstens ${LIMITS.ops}), jede ein Objekt mit "op" und nur den passenden Feldern – unbekannte Felder und Typen sind Fehler:
• add: type (Widget-Typ aus ghl_board_widgets), optional title, config {Feld: Wert}, ref (eigene Bezeichnung für spätere Schritte), w/h (Größe im 12-Spalten-Raster), placement ("top", "bottom", "beside:<id|ref>", "below:<id|ref>", "above:<id|ref>") oder x/y
• remove: id
• move: id und placement oder x/y (bp: lg|md|sm; sm = Reihenfolge auf dem Handy)
• resize: id und w/h oder dw/dh (relativ, z. B. dw 2 = zwei Spalten breiter)
• configure: id und config (nur zu ändernde Felder; null setzt ein Feld zurück) und/oder title
• rename: name und/oder icon
• theme: accent (blau, grün, violett, orange, rot, türkis, rosa, grau oder #rrggbb; "" = zurücksetzen)
Reihenfolge zählt. Mit dry_run: true wird nur geprüft und die Vorschau (changes, risk) zurückgegeben – nichts gespeichert.`;

export const BOARD_TOOLS: Tool[] = [
  {
    name: 'ghl_board_list',
    title: 'Living Boards: Liste',
    description: 'The boards (workspaces made up of widgets) that the user is permitted to view in the sub-account: their own personal boards and shared boards. These are displayed with the name, icon, access rights (owner/edit/view), version, number of widgets and the board set as the home page.',
    inputSchema: obj({ ...LOC }, ['location_id']),
    annotations: RO,
    run: async (call, a) => {
      const r = await call.api('GET', '/api/boards', { location: a.location_id });
      return {
        boards: (r.boards as any[]).map((b) => ({ id: b.id, name: b.name, icon: b.icon, scope: b.scope, access: b.access, version: b.version, widgets: b.widgets, owner: b.owner_name, updated_at: b.updated_at, home: b.home, link: link(b.id) })),
        home: r.home,
      };
    },
  },
  {
    name: 'ghl_board_get',
    title: 'Living Boards: Board lesen',
    description: 'A board with all its widgets: id, type, title, settings (config) and position in the 12-column grid (layout.lg: x, y, w, h), version and access. With with_data: true it also returns what the widgets are currently showing for the person (figures, lists …) – so a board can be summarised or explained.',
    inputSchema: obj({ ...LOC, board_id: { type: 'string' }, with_data: { type: 'boolean', description: 'Also return the current data from the widgets (default: false)' } }, ['location_id', 'board_id']),
    annotations: RO,
    run: async (call, a) => {
      const id = encodeURIComponent(a.board_id);
      const b = await call.api('GET', `/api/boards/${id}`, { location: a.location_id });
      const widgets = (b.spec.widgets as any[]).map((w) => ({ id: w.id, type: w.type, title: w.title, config: w.config, layout: { lg: w.layout.lg } }));
      const data = a.with_data ? (await call.api('GET', `/api/boards/${id}/data`, { location: a.location_id })).data : undefined;
      return {
        id: b.id,
        name: b.name,
        icon: b.icon,
        accent: b.accent,
        scope: b.scope,
        access: b.access,
        can_edit: b.access !== 'view',
        version: b.version,
        can_undo: b.can_undo,
        widgets: widgets.map((w) => ({ ...w, ...(data?.[w.id] ? { data: data[w.id].view } : {}) })),
        link: link(b.id),
      };
    },
  },
  {
    name: 'ghl_board_apply_patch',
    title: 'Living Boards: Change board',
    description: `Changes a board with a validated patch: add, remove, move, resize and configure widgets, rename the board, set the accent colour. Every change becomes a version (the person can undo it immediately in the interface) and appears live for everyone who has the board open. Invalid changes are rejected with reasons; nothing is applied half-way. First read ghl_board_widgets (types and fields) and ghl_board_get (ids, version); when unsure, check with dry_run. If you add or change an embed or quick-action buttons (actions), ask the person first and then set confirm_external: true. ${OPS_DOC}`,
    inputSchema: obj(
      {
        ...LOC,
        board_id: { type: 'string' },
        ops: { type: 'array', items: { type: 'object', properties: { op: { type: 'string', enum: OP_NAMES } }, required: ['op'] }, description: 'The changes (see description)' },
        dry_run: { type: 'boolean', description: 'Just check and provide a preview' },
        expected_version: { type: 'integer', description: 'Version from ghl_board_get: returns a 409 error if the board has changed in the meantime' },
        summary: { type: 'string', description: 'A short sentence for the version history (otherwise it is generated automatically)' },
        confirm_external: { type: 'boolean', description: 'The person has confirmed that addresses may be embedded and buttons created' },
      },
      ['location_id', 'board_id', 'ops'],
    ),
    annotations: W,
    klassFor: (a) => (a.dry_run ? 'read' : Array.isArray(a.ops) && (a.ops as any[]).some((o) => o?.op === 'add' && HIGH.has(String(o?.type))) ? 'sensitive' : 'write'),
    run: async (call, a) => {
      const id = encodeURIComponent(a.board_id);
      // A check is a read (its own route); only the real thing writes.
      const r = a.dry_run === true ? await call.api('POST', `/api/boards/${id}/preview`, { location: a.location_id, body: { ops: a.ops } }) : await call.api('POST', `/api/boards/${id}/patch`, { location: a.location_id, body: { ops: a.ops, expected_version: a.expected_version, summary: a.summary, confirm_external: a.confirm_external === true } });
      return { ...(r.board ? { board: { id: r.board.id, name: r.board.name, version: r.board.version, widgets: r.board.widgets } } : {}), ok: r.ok, ...(r.errors ? { errors: r.errors } : {}), unchanged: r.unchanged, version: r.version, summary: r.summary, risk: r.risk, changes: r.changes, created: r.created, saved: a.dry_run ? false : !r.unchanged, link: link(a.board_id) };
    },
  },
  {
    name: 'ghl_board_widgets',
    title: 'Living Boards: Widget-Katalog',
    description: 'All widget types a board can contain – with description, default size, the settings fields (key, label, kind, allowed values) and the area whose permissions apply to the data. Modules can add further types. The basis for ghl_board_apply_patch.',
    inputSchema: obj({ location_id: { type: 'string', description: 'Sub-account ID (required for agency keys)' } }),
    annotations: RO,
    run: async (call, a) => {
      const r = await call.api('GET', '/api/boards/widgets', { location: a.location_id });
      return {
        widgets: (r.widgets as any[]).map((w) => ({ type: w.type, label: w.label, description: w.description, category: w.category_label, size: w.size, risk: w.risk, access: w.access_label || undefined, fields: (w.fields as any[]).filter((f) => !f.hidden || f.type === 'json').map((f) => ({ key: f.key, label: f.label, type: f.type, options: f.options?.map(([v, l]: [string, string]) => `${v || '(leer)'}=${l}`), from: f.optionsFrom, min: f.min, max: f.max, default: f.default, only_if: f.showIf ? `${f.showIf.key} in ${f.showIf.in.join('|')}` : undefined, item: f.item?.map((i: any) => i.key) })) })),
        limits: r.limits,
        hint: 'IDs for fields such as pipeline_id, report_id and workflow_id are provided by the tools for the respective areas (ghl_list_pipelines, ghl_list_dashboards, etc.); if not specified, default values apply.',
      };
    },
  },
  {
    name: 'ghl_board_create',
    title: 'Living Boards: Board anlegen',
    description: 'Creates a new board – empty or from a template (solo-cockpit, vertrieb, agentur, service, projekte or the id of the sub-account\'s own template). scope personal (just the person) or shared (team, read-only by default). Then customise it with ghl_board_apply_patch.',
    inputSchema: obj({ ...LOC, name: { type: 'string' }, template: { type: 'string', description: 'Template: solo-cockpit, sales, agency, service, projects or Template ID' }, scope: { type: 'string', enum: ['personal', 'shared'] }, team_access: { type: 'string', enum: ['view', 'edit'] } }, ['location_id']),
    annotations: W,
    run: async (call, a) => {
      const b = await call.api('POST', '/api/boards', { location: a.location_id, body: { name: a.name, template: a.template, scope: a.scope ?? (call.agency ? 'shared' : 'personal'), team_access: a.team_access } });
      return { id: b.id, name: b.name, scope: b.scope, version: b.version, widgets: b.widgets, link: link(b.id) };
    },
  },
];

export const boardsToolsModule: Module = {
  name: 'boards-tools',
  register(app) {
    const { router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...BOARD_TOOLS];

    // The HyperLevel Agent knows what boards are and how to change them.
    app.services.agentPromptExtras = [
      ...(app.services.agentPromptExtras ?? []),
      (i: { user: any; locationId: string; automatic: boolean }) =>
        i.automatic
          ? ''
          : [
              '# Living Boards',
              'Boards sind Arbeitsbereiche aus Widgets (Kennzahlen, Diagramme, Listen, Pipeline, Termine, Aufgaben …), persönlich oder geteilt. Soll ein Board geändert werden („zeig mir oben die offenen Deals“, „mach die Umsatzkurve größer“): ghl_board_list → ghl_board_get (ids, Version) → ghl_board_widgets (Typen und Felder) → ghl_board_apply_patch. Prüfe unsichere Patches erst mit dry_run und beschreibe der Person in einem Satz, was sich ändert. Jede Änderung ist eine Version; in der Oberfläche macht „Rückgängig“ sie sofort zurück.',
              'Einbettungen (embed) und Schnellaktions-Knöpfe (actions) berühren die Außenwelt: frage die Person vorher und setze erst dann confirm_external. Kann kein Widget den Wunsch erfüllen, erfinde nichts – schlage vor, ein passendes Widget in der Werkstatt bauen zu lassen (Plugins können Widgets liefern).',
            ].join('\n'),
    ];

    // --- native app (bearer ghm_…): read only --------------------------------------------------------------------------------
    const B = () => app.services.boards as any;
    /** Loads a board the way the web app would for this person, in the sub-account the app names. */
    const open = async (ctx: Ctx) => {
      const l = (await bodyLocation(app, ctx, ctx.query.get('location')));
      await checkArea(app, ctx, l.id, 'dashboard');
      const c: Ctx = { ...ctx, locationId: l.id };
      return { l, c, ...((await B().load(c, ctx.params.id, 'view')) as { board: BoardRow; access: string }) };
    };

    router.get('/api/mobile/boards', 'user', async (ctx) => {
      const locs = (await scope(app, ctx, 'dashboard', { strict: false }));
      const out: Record<string, unknown>[] = [];
      for (const l of locs) {
        const c: Ctx = { ...ctx, locationId: l.id };
        const home = await B().homeId(c);
        for (const { board, access } of (await B().list(c)) as { board: BoardRow; access: string }[]) {
          out.push({ id: board.id, location_id: l.id, location_name: l.name, name: board.name, icon: board.icon, accent: board.accent, scope: board.scope, access, widgets: parseSpec(board.spec).widgets.length, version: board.head, updated_at: board.updated_at, home: home === board.id });
        }
      }
      return { boards: out };
    });
    router.get('/api/mobile/boards/:id', 'user', async (ctx) => {
      const { l, c, board, access } = (await open(ctx));
      const spec = parseSpec(board.spec);
      return {
        id: board.id,
        location_id: l.id,
        name: board.name,
        icon: board.icon,
        accent: board.accent,
        scope: board.scope,
        access,
        version: board.head,
        updated_at: board.updated_at,
        // The phone shows one column: the "sm" order, with the heights in grid rows.
        widgets: spec.widgets
          .map((w) => ({ id: w.id, type: w.type, title: w.title || B().registry.get(w.type)?.label || w.type, layout: { sm: w.layout.sm ?? { x: 0, y: 0, w: 1, h: w.layout.lg.h }, lg: w.layout.lg } }))
          .sort((a, b) => a.layout.sm.y - b.layout.sm.y),
        home: (await B().homeId(c)) === board.id,
      };
    });
    router.get('/api/mobile/boards/:id/data', 'user', async (ctx) => {
      const { c, board } = (await open(ctx));
      ctx.skipAfterWrite = true;
      const ids = String(ctx.query.get('ids') ?? '').split(',').filter(Boolean).slice(0, LIMITS.widgets);
      const data = await B().data(c, board, ids.length ? ids : undefined);
      return { version: board.head, data };
    });
  },
};
