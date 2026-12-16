import type { Module } from '../core/app.js';
import { HIT_END, HIT_START } from '../services/collab-fts.js';
import type { Tool } from './mcp.js';

/**
 * MCP tools for the Wiki – agents (Claude, ChatGPT, the in-app HyperLevel Agent) search, read and write pages.
 * Like every MCP tool they relay onto the REST API (/api/wiki/…), so the key's sub-account, member rights, the
 * space's team access, version history and the audit log apply; an agent's edits show up in the page history
 * with the key's name.
 */

const LOC = { location_id: { type: 'string', description: 'Sub-account/project ID (from ghl_list_projects)' } };
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const RO = { readOnlyHint: true, openWorldHint: false };
const link = (id: string) => `/app/wiki/${id}`;
const plain = (s: string) => String(s ?? '').split(HIT_START).join('**').split(HIT_END).join('**');

const TOOLS: Tool[] = [
  {
    name: 'ghl_wiki_search',
    title: 'Wiki durchsuchen',
    description: 'Full-text search in a sub-account’s team wiki (title and text; all words must appear, though word stems are sufficient). Returns pages with an extract – use ghl_wiki_get afterwards for the full text. Without a query: the most recently modified pages.',
    inputSchema: obj({ ...LOC, query: { type: 'string' }, space: { type: 'string', description: 'Area ID, to restrict to a specific area' }, limit: { type: 'integer', minimum: 1, maximum: 50 } }, ['location_id']),
    annotations: RO,
    run: async (call, a) => {
      const q = new URLSearchParams({ q: String(a.query ?? ''), limit: String(a.limit ?? 10), ...(a.space ? { space_id: String(a.space) } : {}) });
      const r: any[] = await call.api('GET', `/api/wiki/search?${q}`, { location: a.location_id });
      return { results: r.map((h) => ({ id: h.id, title: h.title, space: h.space_name, snippet: plain(h.snippet), updated_at: h.updated_at, link: link(h.id) })) };
    },
  },
  {
    name: 'ghl_wiki_get',
    title: 'Read the wiki page',
    description: 'Reads a wiki page as Markdown (headings, lists, checklists ‘- [ ] …’, tables, notes ‘> [!INFO]’, @mentions ‘[@Name](user:ID)’, cards ‘[Label](card:contact:ID)”) – by page_id or by exact title (title, optional space). Includes version (for base_version when writing), path, subpages and open comments.',
    inputSchema: obj({ ...LOC, page_id: { type: 'string' }, title: { type: 'string', description: 'Genauer Seitentitel (statt page_id)' }, space: { type: 'string', description: 'Area ID, if the title appears in multiple areas' } }, ['location_id']),
    annotations: RO,
    run: async (call, a) => {
      let pid = a.page_id ? String(a.page_id) : '';
      if (!pid) {
        if (!a.title) throw new Error('page_id oder title angeben');
        const hits: any[] = await call.api('GET', `/api/wiki/search?${new URLSearchParams({ q: String(a.title), titles: '1', limit: '20', ...(a.space ? { space_id: String(a.space) } : {}) })}`, { location: a.location_id });
        const exact = hits.filter((h) => h.title.toLowerCase() === String(a.title).toLowerCase());
        const pick = exact[0] ?? hits[0];
        if (!pick) throw new Error(`No page “${a.title}” found`);
        pid = pick.id;
      }
      const p = await call.api('GET', `/api/wiki/pages/${encodeURIComponent(pid)}`, { location: a.location_id });
      return {
        id: p.id,
        title: p.title,
        space: p.space_name,
        path: [...p.path.map((x: any) => x.title), p.title],
        markdown: p.body,
        version: p.version,
        updated_at: p.updated_at,
        updated_by: p.updated_by_name,
        tasks: p.tasks,
        open_comments: p.comments?.open ?? 0,
        children: p.children,
        link: link(p.id),
      };
    },
  },
  {
    name: 'ghl_wiki_upsert_page',
    title: 'Create or edit a wiki page',
    description:
      'Creates or edits a wiki page. If `page_id` is provided, this page is edited; otherwise, a search is carried out within the space (space = ID or name, default: the first writable one; if missing, it is created) under `parent_id` for a page with exactly this title – if found, edit it; otherwise, create a new one. `body` is Markdown; `mode` set to “append” appends to the page, whilst the default replaces the text. A page history is retained (each version can be restored). `base_version` (from `ghl_wiki_get`) rejects the change if someone has edited the page in the meantime.',
    inputSchema: obj(
      {
        ...LOC,
        page_id: { type: 'string' },
        title: { type: 'string' },
        body: { type: 'string', description: 'Markdown' },
        space: { type: 'string', description: 'Area ID or name' },
        parent_id: { type: 'string', description: 'Parent page (only when creating)' },
        mode: { type: 'string', enum: ['replace', 'append'] },
        base_version: { type: 'integer' },
        icon: { type: 'string', description: 'An emoji' },
        note: { type: 'string', description: 'Note for the page history' },
      },
      ['location_id'],
    ),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: async (call, a) => {
      const { location_id, ...body } = a;
      const p = await call.api('POST', '/api/wiki/upsert', { location: location_id, body });
      return { created: p.created, id: p.id, title: p.title, space: p.space_name, version: p.version, link: link(p.id) };
    },
  },
];

export const wikiMcpModule: Module = {
  name: 'wiki-mcp',
  register(app) {
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];
  },
};
