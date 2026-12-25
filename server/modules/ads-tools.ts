import type { Module } from '../core/app.js';
import { parseJson } from '../core/db.js';
import { HttpError, bad, notFound, str } from '../core/http.js';
import { bodyLocation, callRoute } from '../services/mobile.js';
import { CTA_LABEL, GOALS, KINDS } from '../services/ads-manager.js';
import type { Caller } from './mcp.js';

/**
 * MCP tools of the ads manager (HyperLevel Agent, Claude, ChatGPT, Codex), the AI copy suggestions of the wizard and the
 * native app's endpoints. Tools are thin relays onto the REST routes, so rights, limits and the audit log apply.
 * Safety: creating is always paused; pausing is free; switching on and budget changes never run from here – they
 * leave an approval that a person decides on in the app (services/ads-ops.ts `spend`).
 */

const obj = (props: Record<string, any>, required: string[] = []) => ({ type: 'object', properties: props, required, additionalProperties: false });
const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const q = (params: Record<string, unknown>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const out = s.toString();
  return out ? `?${out}` : '';
};
const cents = (v: unknown) => (v === undefined || v === null || v === '' ? undefined : Math.round(Number(v) * 100));

const TOOLS = [
  {
    name: 'ghl_ads_accounts',
    title: 'Werbekonten (Meta & Google)',
    description:
      'Connected ad accounts of a sub-account (Meta Ads, Google Ads): account, currency, Facebook page, pixel, whether management is allowed – plus daily limit, custom audiences (from Smart Lists), instant forms and pending approvals. No credentials. The output shows which IDs ghl_ads_create_campaign needs.',
    inputSchema: obj({ ...LOC }, ['location_id']),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: async (call: Caller, a: any) => {
      const [conns, audiences, forms, approvals] = await Promise.all([
        call.api('GET', '/api/ads/connections', { location: a.location_id }),
        call.api('GET', '/api/ads/audiences', { location: a.location_id }),
        call.api('GET', '/api/ads/leadforms', { location: a.location_id }),
        call.api('GET', '/api/ads/approvals', { location: a.location_id }),
      ]);
      const pick = (c: any) => ({ connected: c.connected, can_manage: c.can_manage, account: c.account, page: c.page, pixel_id: c.pixel_id, lead_ads: c.lead_ads, via: c.via, token_expires_at: c.token_expires_at, last_error: c.last_error });
      return {
        meta: pick(conns.meta),
        google: pick(conns.google),
        max_daily_budget_cents: conns.settings.max_daily_budget_cents,
        audiences: (audiences as any[]).map((x) => ({ id: x.id, platform: x.platform, kind: x.kind, name: x.name, status: x.status, size_sent: x.sent })),
        lead_forms: (forms as any[]).map((x) => ({ id: x.id, name: x.name })),
        pending_approvals: (approvals as any[]).map((x) => ({ id: x.id, summary: x.summary, requested_via: x.requested_via })),
      };
    },
  },
  {
    name: 'ghl_ads_create_campaign',
    title: 'Anzeigenkampagne anlegen (pausiert)',
    description:
      'Creates an ad campaign for Meta (Facebook/Instagram) or Google Ads as a DRAFT and returns the check (settings, warnings, errors). Everything is created PAUSED – no money is spent. With publish_paused=true the checked campaign is also created paused on the platform; it is only activated by a person (ghl_ads_update_status only creates an approval). Amounts in the account currency (e.g. 20 = 20 €). Meta: goal leads with kind lead_form needs lead_form_id, website ads an image (media_upload_ids from the library). Google: kind search (keywords, headlines ≥3 à ≤30 characters, descriptions ≥2 à ≤90) or pmax.',
    inputSchema: obj(
      {
        ...LOC,
        platform: { type: 'string', enum: ['meta', 'google'] },
        name: { type: 'string' },
        goal: { type: 'string', enum: [...GOALS], description: 'leads, traffic, conversions or reach (reach: Meta only)' },
        kind: { type: 'string', enum: [...KINDS], description: 'Meta: website | lead_form · Google: search | pmax' },
        daily_budget: { type: 'number', description: 'Daily budget in account currency' },
        lifetime_budget: { type: 'number', description: 'Gesamtbudget (braucht end_date)' },
        start_date: { type: 'string', description: 'YYYY-MM-DD, leer = ab Aktivierung' },
        end_date: { type: 'string' },
        countries: { type: 'array', items: { type: 'string' }, description: 'Meta: country codes, e.g. ["DE","AT"]' },
        locations: { type: 'array', items: { type: 'object' }, description: 'Locations [{type: country|region|city|postcode|geo, key, name, country?, radius?}] – Key from the interface’s audience search; Google: type geo + Geo-Target ID' },
        age_min: { type: 'integer' },
        age_max: { type: 'integer' },
        genders: { type: 'array', items: { type: 'string', enum: ['male', 'female'] } },
        interests: { type: 'array', items: { type: 'object' }, description: 'Meta-interests [{id, name}]' },
        audience_ids: { type: 'array', items: { type: 'string' }, description: 'IDs eigener Zielgruppen (ghl_ads_accounts → audiences)' },
        keywords: { type: 'array', items: { type: 'object' }, description: 'Google: [{text, match: BROAD|PHRASE|EXACT}]' },
        negative_keywords: { type: 'array', items: { type: 'string' } },
        languages: { type: 'array', items: { type: 'string' }, description: 'Google: z. B. ["de"]' },
        primary_text: { type: 'string', description: 'Meta: Haupttext' },
        headline: { type: 'string', description: 'Meta: Headline' },
        description: { type: 'string' },
        cta: { type: 'string', enum: Object.keys(CTA_LABEL) },
        funnel_id: { type: 'string', description: 'Landing page: Funnel (UTM parameters are added automatically)' },
        page_id: { type: 'string', description: 'Page in the funnel (blank = first)' },
        url: { type: 'string', description: 'or a destination address (https)' },
        media_upload_ids: { type: 'array', items: { type: 'string' }, description: 'Images/videos from the media library (GET /api/uploads)' },
        headlines: { type: 'array', items: { type: 'string' } },
        long_headlines: { type: 'array', items: { type: 'string' } },
        descriptions: { type: 'array', items: { type: 'string' } },
        business_name: { type: 'string' },
        lead_form_id: { type: 'string', description: 'Sofortformular (ghl_ads_accounts → lead_forms)' },
        conversion_event: { type: 'string', description: 'Meta: PURCHASE, LEAD …' },
        publish_paused: { type: 'boolean', description: 'true = pauses additionally when docking at the platform' },
      },
      ['location_id', 'platform', 'name', 'goal'],
    ),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    run: async (call: Caller, a: any) => {
      const daily = cents(a.daily_budget);
      const life = cents(a.lifetime_budget);
      if (!daily && !life) throw new HttpError(400, 'Specify either ‘daily_budget’ or ‘lifetime_budget’');
      const spec = {
        platform: a.platform,
        name: a.name,
        goal: a.goal,
        kind: a.kind,
        budget: daily ? { type: 'daily', amount_cents: daily } : { type: 'lifetime', amount_cents: life },
        schedule: { start: a.start_date, end: a.end_date },
        audience: { countries: a.countries, locations: a.locations, age_min: a.age_min, age_max: a.age_max, genders: a.genders, interests: a.interests, audience_ids: a.audience_ids, keywords: a.keywords, negative_keywords: a.negative_keywords, languages: a.languages },
        creative: {
          primary_text: a.primary_text,
          headline: a.headline,
          description: a.description,
          cta: a.cta,
          link: { funnel_id: a.funnel_id, page_id: a.page_id, url: a.url },
          media: (a.media_upload_ids ?? []).map((u: string) => ({ upload_id: u })),
          headlines: a.headlines,
          long_headlines: a.long_headlines,
          descriptions: a.descriptions,
          business_name: a.business_name,
        },
        lead_form_id: a.lead_form_id,
        conversion_event: a.conversion_event,
      };
      const draft = await call.api('POST', '/api/ads/campaigns', { location: a.location_id, body: { spec } });
      const rv = await call.api('GET', `/api/ads/campaigns/${draft.id}/review`, { location: a.location_id });
      const result: Record<string, any> = { campaign_id: draft.id, status: draft.status, ready: rv.ready, errors: rv.errors, warnings: rv.warnings, review: rv.rows, note: rv.note };
      if (a.publish_paused === true) {
        if (!rv.ready) {
          result.published = false;
          result.message = 'Not created: correct the errors first (the draft will be saved; correct it using the interface or by opening it again).';
        } else {
          const done = await call.api('POST', `/api/ads/campaigns/${draft.id}/publish`, { location: a.location_id, body: { review_hash: rv.hash } });
          Object.assign(result, { status: done.status, published: true, remote_id: done.remote_id, message: done.message });
        }
      } else result.message = 'Draft saved. Review it and create a paused version in the interface under Ads – or again with publish_paused=true.';
      return result;
    },
  },
  {
    name: 'ghl_ads_update_status',
    title: 'Kampagne pausieren / aktivieren',
    description:
      'Pause a campaign (immediately, saves money) or request that it be activated. Activating a campaign incurs a cost and NEVER runs automatically: a request for approval is generated, which must be confirmed by a user in the interface (Ads → Approvals). campaign_id = ID from ghl_ads_insights (id or campaign_ref).',
    inputSchema: obj({ ...LOC, campaign_id: { type: 'string', description: 'HyperLevel ID or campaign_ref such as "meta:12345"' }, status: { type: 'string', enum: ['paused', 'active'] } }, ['location_id', 'campaign_id', 'status']),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: (call: Caller, a: any) => call.api('POST', `/api/ads/campaigns/${encodeURIComponent(a.campaign_id)}/status`, { location: a.location_id, body: { status: a.status } }),
  },
  {
    name: 'ghl_ads_update_budget',
    title: 'Change budget (approval required)',
    description:
      'Requests a budget change for a campaign (amount in account currency, e.g. 35 = €35). This is NEVER processed automatically: an approval request is generated, which must be confirmed by a user in the interface (Ads → Approvals). The sub-account’s daily limit applies.',
    inputSchema: obj({ ...LOC, campaign_id: { type: 'string' }, daily_budget: { type: 'number' }, lifetime_budget: { type: 'number' } }, ['location_id', 'campaign_id']),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: (call: Caller, a: any) => {
      const daily = cents(a.daily_budget);
      const life = cents(a.lifetime_budget);
      if (!daily && !life) throw new HttpError(400, 'Specify either ‘daily_budget’ or ‘lifetime_budget’');
      return call.api('POST', `/api/ads/campaigns/${encodeURIComponent(a.campaign_id)}/budget`, { location: a.location_id, body: { amount_cents: daily ?? life, type: daily ? 'daily' : 'lifetime' } });
    },
  },
  {
    name: 'ghl_ads_insights',
    title: 'Anzeigen-Kennzahlen',
    description: 'Key metrics for all campaigns during the period (YYYY-MM-DD, default 30 days): status, budget, spend, clicks, CTR, leads by platform and in the CRM, cost per lead, revenue, ROAS – including the IDs for ghl_ads_update_status/-budget.',
    inputSchema: obj({ ...LOC, from: { type: 'string' }, to: { type: 'string' }, platform: { type: 'string', enum: ['meta', 'google'] }, model: { type: 'string', enum: ['first', 'last'], description: 'Leads are counted based on the first or last contact' } }, ['location_id']),
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (call: Caller, a: any) => call.api('GET', `/api/ads/insights${q({ from: a.from, to: a.to, platform: a.platform, model: a.model })}`, { location: a.location_id }),
  },
];

const COPY_SYSTEM = [
  'You write German ad copy for paid advertising (Meta and Google).',
  'Rules: be specific and honest; no exaggerated claims; no promises of a cure; no references to readers’ personal circumstances (health, finances, background); no all-caps text; no more than one exclamation mark.',
  'Adhere strictly to the character limits. Each version emphasises a different aspect (benefit, problem, evidence, offer, urgency).',
].join(' ');

export const adsToolsModule: Module = {
  name: 'ads-tools',
  register(app) {
    const { router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];

    // --- AI suggestions for the wizard ---------------------------------------------------------------------------
    const pageText = async (locationId: string, funnelId: string, pageId: string) => {
      const f = (await app.db.get('SELECT id, name FROM funnels WHERE id = ? AND location_id = ?', funnelId, locationId));
      if (!f) return '';
      const p = pageId ? (await app.db.get('SELECT * FROM funnel_pages WHERE id = ? AND funnel_id = ?', pageId, f.id)) : (await app.db.get('SELECT * FROM funnel_pages WHERE funnel_id = ? ORDER BY position, created_at LIMIT 1', f.id));
      const blocks: any[] = p ? parseJson({ ...p }, ['blocks']).blocks : [];
      const parts: string[] = [`Funnel: ${f.name}`, p ? `Page: ${p.name}` : ''];
      for (const b of Array.isArray(blocks) ? blocks : []) {
        for (const k of ['title', 'headline', 'subtitle', 'text', 'body', 'cta', 'label']) if (typeof b?.[k] === 'string' && b[k].trim()) parts.push(String(b[k]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300));
        if (Array.isArray(b?.items)) for (const it of b.items.slice(0, 6)) if (typeof it?.title === 'string') parts.push(it.title.slice(0, 120));
      }
      return parts.filter(Boolean).join('\n').slice(0, 2500);
    };

    const fit = (list: unknown, max: number, count: number, min = 1) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const x of Array.isArray(list) ? list : []) {
        const t = String(x ?? '').replace(/\s+/g, ' ').trim();
        if (t.length < min || t.length > max || seen.has(t.toLowerCase())) continue;
        seen.add(t.toLowerCase());
        out.push(t);
        if (out.length >= count) break;
      }
      return out;
    };

    router.post('/api/ads/suggest', 'location', async (ctx) => {
      if (!app.services.aiRun) throw new HttpError(409, 'The AI assistant is not available');
      const b = ctx.body ?? {};
      const platform = b.platform === 'google' ? 'google' : 'meta';
      const goal = (GOALS as readonly string[]).includes(b.goal) ? b.goal : 'leads';
      const brief = str(b.brief, 'Description', { max: 1500 });
      const page = b.funnel_id ? (await pageText(ctx.locationId, String(b.funnel_id), String(b.page_id ?? ''))) : '';
      if (!brief && !page) throw bad('Please briefly describe what you are promoting – or select a funnel page');
      const count = Math.min(Math.max(Math.round(Number(b.count ?? 5)) || 5, 1), 8);
      const meta = platform === 'meta';
      const schema = meta
        ? { type: 'object', properties: { primary_texts: { type: 'array', items: { type: 'string' } }, headlines: { type: 'array', items: { type: 'string' } }, descriptions: { type: 'array', items: { type: 'string' } } }, required: ['primary_texts', 'headlines', 'descriptions'], additionalProperties: false }
        : { type: 'object', properties: { headlines: { type: 'array', items: { type: 'string' } }, long_headlines: { type: 'array', items: { type: 'string' } }, descriptions: { type: 'array', items: { type: 'string' } }, keywords: { type: 'array', items: { type: 'string' } }, negative_keywords: { type: 'array', items: { type: 'string' } } }, required: ['headlines', 'descriptions', 'keywords'], additionalProperties: false };
      const limits = meta
        ? `Meta (Facebook/Instagram), Target ${goal}. Provide ${count} main texts (maximum 125 characters), ${count} headings (maximum 40 characters) and ${count} descriptions (maximum 30 characters).`
        : `Google Ads Search Network, Target ${goal}. Provide 10 headlines (maximum 30 characters), 3 long headlines (maximum 90 characters), 4 descriptions (maximum 90 characters), 12 relevant search terms (keywords, without quotation marks) and 8 negative keywords.`;
      const user = [COPY_SYSTEM, limits, brief ? `Was beworben wird:\n${brief}` : '', page ? `Inhalt der Zielseite:\n${page}` : ''].filter(Boolean).join('\n\n');
      const r = await app.services.aiRun({ locationId: ctx.locationId, purpose: 'ads_copy', user, schema, maxTokens: 1800, userId: ctx.user?.id ?? null, timeoutMs: 90_000 });
      let j: any = {};
      try {
        j = JSON.parse(r.text);
      } catch {
        throw new HttpError(502, 'The AI has not provided any useful suggestions – please try again');
      }
      return meta
        ? { primary_texts: fit(j.primary_texts, 125, count), headlines: fit(j.headlines, 40, count), descriptions: fit(j.descriptions, 30, count) }
        : { headlines: fit(j.headlines, 30, 15, 3), long_headlines: fit(j.long_headlines, 90, 5, 5), descriptions: fit(j.descriptions, 90, 4, 10), keywords: fit(j.keywords, 80, 20), negative_keywords: fit(j.negative_keywords, 80, 10) };
    });

    // --- native app (bearer ghm_…): relays onto the routes ------------------------------------------------------------
    const loc = (ctx: any) => bodyLocation(app, ctx, ctx.query.get('location') ?? ctx.body?.location_id);

    router.get('/api/mobile/ads', 'user', async (ctx) => {
      const l = (await loc(ctx));
      const r = await callRoute(app, ctx, 'GET', '/api/ads/campaigns', { locationId: l.id });
      return {
        location_id: l.id,
        approvals_pending: r.approvals_pending,
        totals: r.totals ? { spend_cents: r.totals.spend_cents, clicks: r.totals.clicks, crm_leads: r.totals.crm_leads, cpl_cents: r.totals.cpl_cents } : null,
        campaigns: r.campaigns.filter((c: any) => c.id === null || c.status !== 'draft').map((c: any) => ({ ref: c.id ?? `${c.platform}:${c.remote_id}`, platform: c.platform, name: c.name, status: c.status, budget_cents: c.budget_cents, budget_type: c.budget_type, currency: c.currency, spend_cents: c.metrics?.spend_cents ?? 0, clicks: c.metrics?.clicks ?? 0, crm_leads: c.metrics?.crm_leads ?? 0, cpl_cents: c.metrics?.cpl_cents ?? null })),
      };
    });
    router.post('/api/mobile/ads/:ref/status', 'user', async (ctx) => {
      ctx.skipAfterWrite = true;
      const l = (await loc(ctx));
      return callRoute(app, ctx, 'POST', `/api/ads/campaigns/${encodeURIComponent(ctx.params.ref)}/status`, { locationId: l.id, body: { status: ctx.body?.status, confirm: ctx.body?.confirm === true } });
    });
    router.get('/api/mobile/ads/approvals', 'user', async (ctx) => callRoute(app, ctx, 'GET', '/api/ads/approvals', { locationId: (await loc(ctx)).id }));
    router.post('/api/mobile/ads/approvals/:id/:decision', 'user', async (ctx) => {
      ctx.skipAfterWrite = true;
      if (ctx.params.decision !== 'approve' && ctx.params.decision !== 'reject') throw notFound();
      return callRoute(app, ctx, 'POST', `/api/ads/approvals/${encodeURIComponent(ctx.params.id)}/${ctx.params.decision}`, { locationId: (await loc(ctx)).id, body: {} });
    });

  },
};
