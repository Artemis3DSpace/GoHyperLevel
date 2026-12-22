import type { Module } from '../core/app.js';
import { HttpError, bad, notFound, type Ctx } from '../core/http.js';
import { id, now } from '../core/util.js';
import { RULES, catalogText, checkAgent, type AgentDraft, type CatalogTool } from '../services/agent-ai.js';
import { auditLog, json, limiter } from '../services/creator-kit.js';
import { callRoute } from '../services/route-call.js';
import { askChecked, estimate, modelInfo } from '../services/site-ai-kit.js';
import { estimateTokens } from '../services/site-ai.js';
import { PURPOSES } from './ai-assistant.js';
import type { Tool } from './mcp.js';

/**
 * "Create an AI agent using AI" (HighLevel's Agent Studio "Build with AI"): a description becomes a custom-agent config – name,
 * instructions, model, tools picked from the real tool catalogue, knowledge sources, safety mode, max steps, optional schedule –
 * checked against the custom-agent schema and the tool registry (services/agent-ai.ts, up to three attempts), shown for review
 * and saved as a DRAFT agent: private, its schedule switched off and no auto-responder, until the owner switches it on.
 * Same model routing, cost estimate and monthly limit as the Funnel & Website AI (services/site-ai-kit.ts). MCP `ghl_agent_generate`.
 */

const PURPOSE = 'agent_builder';
export const EXAMPLES = [
  'A sales assistant who checks new leads, fills in missing details and creates follow-up tasks.',
  'Every Monday at 8 am, a report on outstanding deals and overdue tasks sent by email.',
  'A support agent who replies to tickets – drafts only, nothing sent.',
];

const TOOLS: Tool[] = [
  {
    name: 'ghl_agent_generate',
    title: 'Design an AI agent using AI',
    description:
      'Creates a custom AI agent from a description: name, instructions, tools from the real-world tool catalogue, knowledge sources, safety mode, step limit and, optionally, a schedule – validated against the agent schema (up to three attempts). If apply=true, it is saved as a DRAFT (private, schedule off); otherwise, it is only a preview. Requires a logged-in user (agents belong to a user); the HyperLevel agent itself only designs – the user must save it. Costs AI tokens (monthly limit of the AI assistant).',
    inputSchema: { type: 'object', properties: { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID' }, prompt: { type: 'string', description: 'What the agent should do' }, apply: { type: 'boolean', description: 'true: save as draft' } }, required: ['location_id', 'prompt'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    klassFor: () => 'write',
    run: async (call, a) => {
      const r = await call.api('POST', '/api/agent-ai/generate', { body: { prompt: a.prompt }, location: a.location_id });
      const applied = a.apply ? await call.api('POST', `/api/agent-ai/runs/${encodeURIComponent(r.run_id)}/apply`, { body: {}, location: a.location_id }) : null;
      return { run_id: r.run_id, config: r.config, summary: r.summary, notes: r.notes, warnings: r.warnings, cost_usd: r.cost_usd, applied: applied ? { agent_id: applied.id, name: applied.name, draft: true } : null };
    },
  },
];

export const agentAiModule: Module = {
  name: 'agent-ai',
  migrations: [
    [
      '001-init',
      `CREATE TABLE agent_ai_runs (
        id TEXT PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE, user_id TEXT NOT NULL, prompt TEXT NOT NULL DEFAULT '',
        result TEXT NOT NULL DEFAULT '{}', cost_micros INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'ok', applied_agent_id TEXT, created_at TEXT NOT NULL
      );
      CREATE INDEX agent_ai_runs_loc ON agent_ai_runs(location_id, created_at);`,
    ],
  ],
  register(app) {
    const { db, router } = app;
    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...TOOLS];
    Object.assign(PURPOSES, { agent_builder: 'Create an AI agent using AI' });
    const tooMany = limiter(20, 3600_000);
    const userOf = (ctx: Ctx) => {
      if (!ctx.user) throw new HttpError(403, 'Registration required – each AI agent is assigned to one person.');
      return ctx.user;
    };
    const catalogOf = (ctx: Ctx): CatalogTool[] => ((app.services.agent?.toolCatalog?.(userOf(ctx), true) ?? []) as any[]).map((t) => ({ name: t.name, title: t.title, group: t.group, klass: t.klass }));

    router.get('/api/agent-ai/status', 'location', async (ctx) => {
      const reason: string | null = (await app.services.aiReady?.(ctx.locationId)) ?? (app.services.aiRun ? null : 'The AI assistant is not available.');
      const m = (await modelInfo(app, ctx.locationId, PURPOSE, ctx.user?.id));
      return { ready: !reason && !!app.services.agent, reason: reason ?? (app.services.agent ? null : 'The AI agent is not available.'), provider: { label: m.label, model: m.model, byok: m.byok }, examples: EXAMPLES };
    });

    router.post('/api/agent-ai/generate', 'location', async (ctx) => {
      const user = userOf(ctx);
      if (ctx.scope === 'read') throw new HttpError(403, 'This key is read-only');
      const prompt = typeof ctx.body?.prompt === 'string' ? ctx.body.prompt.trim().slice(0, 4000) : '';
      if (prompt.length < 12) throw bad('Describe in one or two sentences what the agent should do.');
      const tools = catalogOf(ctx);
      if (!tools.length) throw new HttpError(409, 'The AI agent is not available.');
      const system = [{ text: `${RULES}\n\nWERKZEUG-KATALOG (name · Titel (read = liest, write = ändert, sensitive = versendet/löscht/bezahlt))\n${catalogText(tools)}`, cache: true }];
      const est = (await estimate(app, ctx.locationId, PURPOSE, user.id, estimateTokens({ mode: 'write', systemChars: system[0].text.length, userChars: prompt.length })));
      if (tooMany(ctx.locationId)) throw new HttpError(429, 'Too many AI suggestions in a short space of time – please try again in a few minutes.');
      const ready: string | null = (await app.services.aiReady?.(ctx.locationId)) ?? (app.services.aiRun ? null : 'The AI assistant is not available.');
      if (ready || est.problem) throw new HttpError(409, (ready ?? est.problem)!);
      const catalog = new Map(tools.map((t) => [t.name, t]));
      let extra = { summary: '', notes: [] as string[] };
      const r = await askChecked<AgentDraft>(app, ctx, {
        purpose: PURPOSE,
        what: 'Agenten-Entwurf',
        system,
        user: `BESCHREIBUNG\n${prompt}`,
        maxTokens: 5000,
        timeoutMs: 120_000,
        check: (raw) => {
          const c = checkAgent(raw, catalog);
          extra = { summary: c.summary, notes: c.notes };
          return { value: c.draft, errors: c.errors, warnings: c.warnings };
        },
      });
      const result = { config: r.value, summary: extra.summary, notes: extra.notes, warnings: r.warnings };
      const rid = id();
      await db.insert('agent_ai_runs', { id: rid, location_id: ctx.locationId, user_id: user.id, prompt, result: JSON.stringify(result), cost_micros: r.cost_micros, status: 'ok', applied_agent_id: null, created_at: now() });
      return { run_id: rid, ...result, tools: r.value.tools.map((n) => catalog.get(n)), attempts: r.attempts, model: r.model, cost_usd: r.cost_micros / 1e6, estimate_usd: est.usd };
    });

    /** Saves the proposal as a draft agent of the asker: private, schedule off, no auto-responder. */
    router.post('/api/agent-ai/runs/:id/apply', 'location', async (ctx) => {
      const user = userOf(ctx);
      const run = (await db.get<any>('SELECT * FROM agent_ai_runs WHERE id = ? AND location_id = ? AND user_id = ?', ctx.params.id, ctx.locationId, user.id));
      if (!run) throw notFound('AI draft not found');
      if (run.status === 'applied') throw new HttpError(409, 'This AI draft has already been saved.');
      const c = json<any>(run.result, {}).config as AgentDraft;
      const { schedule, ...rest } = c;
      const agent = await callRoute(app, ctx, 'POST', '/api/agents', { ...rest, visibility: 'private', responder: { enabled: false, channels: [], mode: 'draft', outside_hours: false }, schedules: schedule ? [{ ...schedule, enabled: false }] : [] });
      await db.run(`UPDATE agent_ai_runs SET status = 'applied', applied_agent_id = ? WHERE id = ?`, agent.id, run.id);
      await auditLog(app, ctx, ctx.locationId, 'agent_ai.apply', `AI draft “${c.name}” saved as a private agent (schedule off)`, agent.id);
      return { ...agent, draft: true, message: 'Saved as a draft: private, scheduling turned off. Check, test and then publish or share.' };
    });

    app.onTick(async () => {
      await db.run('DELETE FROM agent_ai_runs WHERE created_at < ?', new Date(Date.now() - 30 * 864e5).toISOString());
    });
  },
};
