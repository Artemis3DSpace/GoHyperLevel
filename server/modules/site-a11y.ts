import { asyncMap } from '../core/async.js';
import type { App, Module } from '../core/app.js';
import { parseJson, parseRows } from '../core/db.js';
import { notFound, type Ctx } from '../core/http.js';
import { now } from '../core/util.js';
import { blockContrast, checkDocument, checkFragment, group, summarize, tokenContrast, type A11yIssue } from '../services/site-a11y.js';
import { cleanBlocks, walkBlocks } from '../services/site-layout.js';
import { makeEnv, pageUrl, renderPage } from '../services/site-render.js';
import { cleanPageLayout, cleanSiteSettings } from '../services/site-settings.js';
import { tokensOf } from '../services/site-style.js';
import type { Tool } from './mcp.js';

/**
 * Accessibility check (WCAG 2.1 AA): checks the pages of a site the way visitors get them – alt texts,
 * heading order, form labels, link/button names, iframes, contrast, focus, language – with a fix hint per finding and the block
 * it sits in. The automatic check is a start, not a certificate: the report lists what has to be tested by hand.
 */

const MANUAL = [
  'Operate the whole page with the keyboard only (Tab, Shift+Tab, Enter, Esc): Is the focus always visible? Can you reach everything?',
  'Zoom to 200% and view on a phone in landscape/portrait: Is nothing lost, and does nothing scroll sideways?',
  'Walk through the main journeys with a screen reader (VoiceOver, NVDA): fill in a form, book an appointment, buy.',
  'Videos and audio: are captions or a transcript available? Does nothing start automatically with sound?',
  'Are texts written clearly, form error messages clear, and required fields marked?',
  'Is all information understandable without colour alone (not only “the red button”)?',
];

export const siteA11yModule: Module = {
  name: 'site-a11y',
  register(app: App) {
    const { db, router } = app;

    const funnelOr404 = async (ctx: Ctx, fid = ctx.params.id) => {
      const f = parseJson((await db.get('SELECT * FROM funnels WHERE id = ? AND location_id = ?', fid, ctx.locationId)), ['settings']);
      if (!f) throw notFound('Website not found');
      return f;
    };

    /** All findings for one page (draft or saved): document rules, per-block element rules, colours. */
    async function checkPage(f: any, page: any, isFirst: boolean): Promise<A11yIssue[]> {
      const full = (await renderPage(app, f, page, isFirst, { preview: true }));
      const issues = checkDocument(full);
      const env = await makeEnv(app, f, page, { preview: true });
      const blocks = Array.isArray(page.blocks) ? page.blocks : [];
      const items: { b: any; parent: any }[] = [];
      walkBlocks(blocks, (b, parent) => {
        if (b.type !== 'section') items.push({ b, parent });
      });
      for (const { b, parent } of items) {
        let html = '';
        try {
          html = (await env.render([b], { bare: !!parent }));
        } catch {
          continue;
        }
        issues.push(...checkFragment({ html, block_id: b.id, block_type: b.type }));
      }
      issues.push(...blockContrast(blocks, tokensOf(f.settings)));
      return issues;
    }

    /** Findings that belong to the site as a whole (e.g. the colour palette). */
    function siteIssues(f: any, _pages: any[]): A11yIssue[] {
      return tokenContrast(tokensOf(f.settings));
    }

    async function report(ctx: Ctx, f: any, only?: string) {
      const rows = parseRows((await db.all('SELECT * FROM funnel_pages WHERE funnel_id = ? ORDER BY position, created_at LIMIT 80', f.id)), ['blocks', 'seo', 'layout']);
      const list = only ? rows.filter((p) => p.id === only) : rows;
      const pages = (await asyncMap(list, async (p) => {
        const all = (await checkPage(f, p, rows[0]?.id === p.id));
        return { id: p.id, name: p.name, slug: p.slug, url: pageUrl(app, f, p, rows[0]?.id === p.id), summary: summarize(all), issues: group(all) };
      }));
      const site = siteIssues(f, rows);
      const flat = [...site, ...pages.flatMap((p) => p.issues)];
      return {
        checked_at: now(),
        standard: 'WCAG 2.1 AA',
        site: { summary: summarize(site), issues: group(site) },
        pages,
        summary: summarize(flat),
        manual: MANUAL,
      };
    }

    router.get('/api/funnels/:id/a11y', 'location', async (ctx) => report(ctx, (await funnelOr404(ctx)), ctx.query.get('page') || undefined));

    /** The editor's check of a draft: blocks, page layout and site settings that are not saved yet. */
    router.post('/api/funnel-pages/:id/a11y', 'location', async (ctx) => {
      const p = parseJson((await db.get('SELECT * FROM funnel_pages WHERE id = ? AND location_id = ?', ctx.params.id, ctx.locationId)), ['blocks', 'seo', 'layout']);
      if (!p) throw notFound('Page not found');
      const f = (await funnelOr404(ctx, p.funnel_id));
      const draft = ctx.body?.settings && typeof ctx.body.settings === 'object' ? { ...f, settings: { ...f.settings, ...cleanSiteSettings(ctx.body.settings, f.settings) } } : f;
      const layout = ctx.body?.layout && typeof ctx.body.layout === 'object' ? cleanPageLayout(ctx.body.layout, p.layout) : p.layout;
      const first = (await db.get<{ id: string }>('SELECT id FROM funnel_pages WHERE funnel_id = ? ORDER BY position, created_at LIMIT 1', f.id))?.id === p.id;
      const page = { ...p, layout, seo: { ...p.seo, ...(ctx.body?.seo ?? {}) }, blocks: ctx.body?.blocks ? cleanBlocks(ctx.body.blocks) : p.blocks };
      const issues = (await checkPage(draft, page, first));
      return { checked_at: now(), summary: summarize(issues), issues: group(issues) };
    });

    const TOOLS: Tool[] = [
      {
        name: 'ghl_site_a11y_check',
        title: 'Accessibility check (WCAG 2.1 AA)',
        description: 'Automatically checks the pages of a website/funnel against WCAG 2.1 AA (alternative texts, headings, form labels, link/button names, contrast, language, focus) and returns a hint and block for each finding. This is an aid, not a certificate – manual checks are listed under `manual`.',
        inputSchema: { type: 'object', properties: { location_id: { type: 'string', description: 'Sub-account/project ID' }, funnel_id: { type: 'string', description: 'Website/funnel ID (from GET /api/funnels)' }, page_id: { type: 'string', description: 'one page only' } }, required: ['location_id', 'funnel_id'], additionalProperties: false },
        annotations: { readOnlyHint: true, openWorldHint: false },
        run: (call, a) => call.api('GET', `/api/funnels/${encodeURIComponent(a.funnel_id)}/a11y${a.page_id ? `?page=${encodeURIComponent(a.page_id)}` : ''}`, { location: a.location_id }),
      },
    ];
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];
  },
};
