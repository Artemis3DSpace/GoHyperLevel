import { asyncFilter, asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import { HttpError, bad, notFound, type Ctx, type User } from '../core/http.js';
import { id as newId, now } from '../core/util.js';
import { loadFeedbackSettings } from '../services/feedback-store.js';
import { callCost } from '../services/werkstatt/aicost.js';
import { SPEC_SCHEMA, SPEC_SYSTEM, parseSpec, specUser } from '../services/werkstatt/generate.js';
import { healthOf } from '../services/werkstatt/health.js';
import { VERSION_RE, compareVersions } from '../services/werkstatt/manifest.js';
import { gateProblem } from '../services/werkstatt/models.js';
import { NAMES } from '../services/werkstatt/names.js';
import { budgetProblem, loadPolicy } from '../services/werkstatt/policy.js';
import { getPlugin, getVersion, type PluginRow } from '../services/werkstatt/store.js';
import { APP_VERSION } from '../version.js';

/**
 * Stage 3 „Kernfeature“: a popular plugin becomes part of the product. The admin action „Als Kernfeature
 * vorschlagen“ writes a specification (from the wish, the plugin's code and its usage), opens a GitHub issue for
 * a coding agent (`@codex` or `@claude`, repository configurable – reuses the GitHub token of the KI-Werkzeuge)
 * and tracks it: open → in progress → merged → shipped. When the core version ships, the plugin is marked „im Kern
 * enthalten“ and its installs migrate (switched off, data kept) or retire (removed). The coding agent is asked to
 * ship behind a feature flag (app.services.flags) so the admin can roll it out in stages.
 */

type Row = Record<string, any>;
const jsonOr = <T>(s: unknown, fallback: T): T => {
  try {
    return s === null || s === undefined ? fallback : (JSON.parse(String(s)) as T);
  } catch {
    return fallback;
  }
};

export const werkstattCoreModule: Module = {
  name: 'werkstatt-core',
  migrations: [
    [
      '001-init',
      `CREATE TABLE plugin_core (
        id TEXT PRIMARY KEY, plugin_id TEXT NOT NULL REFERENCES plugins(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'spec',
        repo TEXT NOT NULL DEFAULT '', agent TEXT NOT NULL DEFAULT 'codex', github_location_id TEXT NOT NULL DEFAULT '',
        issue_number INTEGER, issue_url TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', spec TEXT NOT NULL DEFAULT '',
        flag TEXT NOT NULL DEFAULT '', prs TEXT NOT NULL DEFAULT '[]', target_version TEXT NOT NULL DEFAULT '', shipped_version TEXT NOT NULL DEFAULT '',
        core_action TEXT NOT NULL DEFAULT 'migrate', error TEXT NOT NULL DEFAULT '', last_checked_at TEXT, created_by TEXT,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX plugin_core_p ON plugin_core(plugin_id);`,
    ],
  ],
  register(app) {
    const { db, router } = app;
    /** Admin routes that act in a sub-account (AI budget, GitHub token) take x-location-id like every other route. */
    const adminOnly = (ctx: Ctx) => {
      if (ctx.user?.role !== 'admin') throw new HttpError(403, 'For admins only');
    };
    const issues = () => app.services.githubIssues as { create: Function; status: Function; hasToken: (l: string) => Promise<boolean> | boolean; defaultRepo: (l: string) => Promise<string> | string } | undefined;
    const get = async (id: string): Promise<Row> => {
      const r = (await db.get('SELECT * FROM plugin_core WHERE id = ?', id));
      if (!r) throw notFound('Suggestion not found');
      return r;
    };
    const set = async (id: string, patch: Row) => {
      const keys = Object.keys(patch);
      await db.run(`UPDATE plugin_core SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, ...keys.map((k) => (patch[k] !== null && typeof patch[k] === 'object' ? JSON.stringify(patch[k]) : patch[k])), now(), id);
    };
    const out = async (r: Row) => {
      const p = (await getPlugin(app, r.plugin_id));
      return { id: r.id, plugin_id: r.plugin_id, plugin: p?.name ?? '', status: r.status, repo: r.repo, agent: r.agent, title: r.title, spec: r.spec, issue_number: r.issue_number, issue_url: r.issue_url, flag: r.flag, prs: jsonOr(r.prs, []), target_version: r.target_version, shipped_version: r.shipped_version, core_action: r.core_action, error: r.error, last_checked_at: r.last_checked_at, created_at: r.created_at, updated_at: r.updated_at, health: p ? await healthOf(app, p.id) : null };
    };

    /** Which sub-account's GitHub token and AI budget serve the proposal: the policy's, else the support sub-account, else the current one. */
    const githubLocation = async (current: string): Promise<string> => {
      const policy = (await loadPolicy(app));
      const candidates = (await asyncFilter([policy.core.location_id, (await loadFeedbackSettings(app)).support_location_id, current], async (x) => x && (await app.location(x))));
      for (const l of candidates) if (await issues()?.hasToken(l)) return l;
      return candidates[0] ?? current;
    };

    /** Whether an issue could be opened right now, and a readable hint when not (no token, no repository). */
    const githubStatus = async (current: string, repoWanted = ''): Promise<{ ready: boolean; hint: string; location: string }> => {
      const gh = issues();
      const policy = (await loadPolicy(app));
      const locId = (await githubLocation(current));
      if (!gh) return { ready: false, location: locId, hint: 'GitHub is not available in this installation.' };
      if (!(await gh.hasToken(locId))) return { ready: false, location: locId, hint: `No GitHub token has been saved yet${(await app.location(locId)) ? ` (Sub-account “${(await app.location(locId))!.name}”)` : ''}: Settings → AI Tools → ‘GitHub for Codex’ → Enter token. The specification will still be generated; you can then create the issue under Workshop → Core Features.` };
      const repo = repoWanted || policy.core.repo || (await gh.defaultRepo?.(locId)) || '';
      if (!repo) return { ready: false, location: locId, hint: 'No repository has been specified yet: Workshop → Policies → Core features → Enter ‘GitHub repository’ (owner/name). The specification will still be created.' };
      return { ready: true, location: locId, hint: '' };
    };

    const issueBody = async (p: PluginRow, spec: string, flag: string): Promise<{ body: string; prompt: string }> => {
      const v = (await getVersion(app, p.market_version_id ?? p.active_version_id));
      const wish = p.wish_id ? (await db.get<{ title: string }>('SELECT title FROM feedback_items WHERE id = ?', p.wish_id)) : undefined;
      const h = (await healthOf(app, p.id));
      const body = [
        spec,
        '---',
        `**Starting point:** The “${p.name}” plugin (version ${v?.version ?? '?'}) from ${NAMES.werkstatt}${wish ? `, Wish “${wish.title}” (${app.baseUrl()}/app/wishes/${p.wish_id})` : ''}.`,
        `**Usage:** ${h.installs} ${h.installs === 1 ? 'installation' : 'installations'}, ${h.usage_30d} uses in 30 days, ${h.errors_7d} errors in 7 days, ${h.votes} votes${h.rating !== null ? `, rating ${h.rating}/5` : ''}.`,
        `**No automatic roll-out:** This proposal will never be deployed automatically – the pull request requires a green CI (type checking, tests, build) and a human review, and the feature will be disabled by default.`,
        `**Feature flag:** Please implement this behind the \`${flag}\` flag (\`app.services.flags.enabled('${flag}', { locationId, userId })\`), so that it can be rolled out in stages (private → sub-account → percentage → all).`,
        v ? `<details><summary>Plugin manifest</summary>\n\n\`\`\`json\n${JSON.stringify(v.manifest, null, 2)}\n\`\`\`\n</details>` : '',
      ]
        .filter(Boolean)
        .join('\n\n');
      return { body, prompt: `Implement the specification described above as an integral part of the product – as a separate module (see docs/code-layout.md or docs/architecture.md), with a UK English user interface, tests, documentation and behind the feature flag ${flag}. To do this, open a pull request.` };
    };

    const createIssue = async (r: Row, current: string): Promise<{ ok: boolean; error?: string }> => {
      const gh = issues();
      const p = (await getPlugin(app, r.plugin_id));
      const ready = (await githubStatus(current, r.repo));
      if (!gh || !p || !ready.ready) {
        await set(r.id, { error: '' });
        return { ok: false, error: ready.hint || 'GitHub has not been set up.' };
      }
      const locId = r.github_location_id || (await githubLocation(current));
      const { body, prompt } = (await issueBody(p, r.spec, r.flag));
      try {
        const i = await gh.create(locId, { repo: r.repo || (await loadPolicy(app)).core.repo || undefined, title: `[Kernfeature] ${r.title}`.slice(0, 240), body, prompt, labels: ['kernfeature', 'plugin'], agent: r.agent });
        await set(r.id, { status: 'issue_open', issue_number: Number(i.number) || null, issue_url: i.url, repo: i.repo, github_location_id: locId, error: '' });
        await db.run(`UPDATE plugins SET core_status = 'proposed', updated_at = ? WHERE id = ?`, now(), p.id);
        return { ok: true };
      } catch (e) {
        await set(r.id, { error: (e as Error).message });
        return { ok: false, error: (e as Error).message };
      }
    };

    // 'location' + adminOnly (not 'admin'): the GitHub token lives in a sub-account, so the admin's current one counts.
    router.get('/api/werkstatt/core', 'location', async (ctx) => {
      adminOnly(ctx);
      return { proposals: (await asyncMap((await db.all('SELECT * FROM plugin_core ORDER BY created_at DESC LIMIT 100')), out)), core: (await loadPolicy(app)).core, github: !!issues(), github_status: (await githubStatus(ctx.locationId)) };
    });
    /** For the proposal dialog: can an issue be opened with the repository typed in? */
    router.get('/api/werkstatt/core/github', 'location', (ctx) => {
      adminOnly(ctx);
      return githubStatus(ctx.locationId, String(ctx.query.get('repo') ?? '').trim());
    });

    router.post('/api/werkstatt/plugins/:id/core-proposal', 'location', async (ctx) => {
      adminOnly(ctx);
      const p = (await getPlugin(app, ctx.params.id));
      if (!p) throw notFound('Plugin not found');
      if (p.status === 'in_core') throw bad('The plugin is already included in the core.');
      const v = (await getVersion(app, p.market_version_id ?? p.active_version_id));
      if (!v) throw bad('The plugin does not have a version number.');
      if ((await db.get(`SELECT 1 FROM plugin_core WHERE plugin_id = ? AND status IN ('spec', 'issue_open', 'in_progress', 'merged')`, p.id))) throw bad('There is already a suggestion for this plugin.');
      const policy = (await loadPolicy(app));
      const agent = ctx.body?.agent === 'claude' || ctx.body?.agent === 'codex' ? ctx.body.agent : policy.core.agent;
      const repo = String(ctx.body?.repo ?? policy.core.repo ?? '').trim().replace(/^https:\/\/github\.com\//i, '').replace(/\.git$/, '');
      const targetVersion = String(ctx.body?.target_version ?? '').trim();
      if (targetVersion && !VERSION_RE.test(targetVersion)) throw bad('Please specify the target version as 0.0.25.');
      const coreAction = ctx.body?.core_action === 'retire' ? 'retire' : 'migrate';
      const run = app.services.aiRun as ((i: Record<string, unknown>) => Promise<{ text: string; usage?: any; costMicros?: number }>) | undefined;
      const problem = ((await app.services.aiReady?.(ctx.locationId)) as string | null | undefined) ?? (run ? null : 'The AI has not been set up.');
      if (problem) throw new HttpError(409, `The specification requires AI: ${problem}`);
      const over = (await budgetProblem(app, policy, ctx.locationId, 0));
      if (over) throw new HttpError(409, over);
      const refused = (await gateProblem(app, ctx.locationId, 'werkstatt_spec', ctx.user ?? undefined));
      if (refused) throw new HttpError(409, refused);
      const wish = p.wish_id ? (await db.get<{ title: string; body: string }>('SELECT title, body FROM feedback_items WHERE id = ?', p.wish_id)) : undefined;
      const h = (await healthOf(app, p.id));
      const usage = `${h.installs} Installation(s), ${h.usage_30d} uses in 30 days, ${h.errors_7d} errors in 7 days, ${h.votes} votes, rating ${h.rating ?? 'none'} (${h.reviews}).`;
      const r = await run!({ locationId: ctx.locationId, purpose: 'werkstatt_spec', system: [{ text: SPEC_SYSTEM, cache: true }], user: specUser({ wish: wish ? `${wish.title}\n${wish.body}` : `(no wish linked) ${p.description}`, manifest: v.manifest, ui_html: v.ui_html, server_js: v.server_js, steps: v.steps, usage }), schema: SPEC_SCHEMA, maxTokens: 6000, timeoutMs: 240_000, userId: ctx.user!.id });
      await callCost(app, ctx.locationId, r);
      const parsed = parseSpec(r.text);
      if (!parsed.ok) throw new HttpError(502, `The AI did not provide a usable specification (${parsed.error}).`);
      const flag = `core.${p.slug}`.slice(0, 59);
      await (app.services.flags as { define?: Function } | undefined)?.define?.(flag, { description: `Key feature from the “${p.name}” plugin` });
      const row = { id: newId(), plugin_id: p.id, status: 'spec', repo, agent, github_location_id: '', issue_number: null, issue_url: '', title: parsed.value.title, spec: parsed.value.spec, flag, prs: '[]', target_version: targetVersion, shipped_version: '', core_action: coreAction, error: '', last_checked_at: null, created_by: (ctx.user as User).id, created_at: now(), updated_at: now() };
      await db.insert('plugin_core', row);
      const res = ctx.body?.create_issue === false ? { ok: true } : await createIssue(row, ctx.locationId);
      return { ...(await out((await get(row.id)))), issue_error: res.ok ? '' : res.error };
    });
    router.post('/api/werkstatt/core/:id/issue', 'location', async (ctx) => {
      adminOnly(ctx);
      const r = (await get(ctx.params.id));
      if (r.issue_number) throw bad('This issue already exists.');
      const res = await createIssue(r, ctx.locationId);
      return { ...(await out((await get(r.id)))), issue_error: res.ok ? '' : res.error };
    });
    router.put('/api/werkstatt/core/:id', 'admin', async (ctx) => {
      const r = (await get(ctx.params.id));
      const patch: Row = {};
      if (ctx.body?.target_version !== undefined) {
        const t = String(ctx.body.target_version).trim();
        if (t && !VERSION_RE.test(t)) throw bad('Please specify the target version as 0.0.25.');
        patch.target_version = t;
      }
      if (ctx.body?.core_action !== undefined) patch.core_action = ctx.body.core_action === 'retire' ? 'retire' : 'migrate';
      if (Object.keys(patch).length) await set(r.id, patch);
      return (await out((await get(r.id))));
    });
    router.delete('/api/werkstatt/core/:id', 'admin', async (ctx) => {
      const r = (await get(ctx.params.id));
      await db.run('DELETE FROM plugin_core WHERE id = ?', r.id);
      if (!(await db.get('SELECT 1 FROM plugin_core WHERE plugin_id = ? AND status IN (\'spec\', \'issue_open\', \'in_progress\', \'merged\', \'shipped\')', r.plugin_id))) await db.run(`UPDATE plugins SET core_status = '' WHERE id = ? AND status <> 'in_core'`, r.plugin_id);
      return { ok: true };
    });

    // --- tracking -----------------------------------------------------------------------------------------------------------------
    const refresh = async (r: Row): Promise<Row> => {
      const gh = issues();
      if (!gh || !r.issue_number || !r.repo) return r;
      try {
        const st = await gh.status(r.github_location_id || (await githubLocation('')), r.repo, r.issue_number);
        const merged = st.prs.some((x: any) => x.merged);
        const status = merged ? 'merged' : st.closed ? 'closed' : st.prs.some((x: any) => x.state === 'open') ? 'in_progress' : 'issue_open';
        await set(r.id, { status: r.status === 'shipped' ? 'shipped' : status, prs: st.prs, last_checked_at: now(), error: '' });
      } catch (e) {
        await set(r.id, { last_checked_at: now(), error: (e as Error).message });
      }
      return (await get(r.id));
    };
    router.post('/api/werkstatt/core/:id/refresh', 'admin', async (ctx) => (await out(await refresh((await get(ctx.params.id))))));

    /** The core version shipped: the plugin is "im Kern enthalten", installs migrate (off, data kept) or retire (removed). */
    const ship = async (r: Row, version: string, action: 'migrate' | 'retire') => {
      const p = (await getPlugin(app, r.plugin_id));
      if (!p) return;
      const people = (await db.all<{ installed_by: string }>('SELECT DISTINCT installed_by FROM plugin_installs WHERE plugin_id = ? AND installed_by IS NOT NULL', p.id)).map((x) => x.installed_by);
      if (action === 'retire') {
        await db.run('DELETE FROM plugin_installs WHERE plugin_id = ?', p.id);
        for (const t of ['plugin_storage', 'plugin_job_state', 'plugin_created']) await db.run(`DELETE FROM ${t} WHERE plugin_id = ?`, p.id);
      } else await db.run('UPDATE plugin_installs SET enabled = 0, updated_at = ? WHERE plugin_id = ?', now(), p.id);
      await db.run(`UPDATE plugins SET status = 'in_core', core_status = 'shipped', core_version = ?, updated_at = ? WHERE id = ?`, version, now(), p.id);
      await set(r.id, { status: 'shipped', shipped_version: version, core_action: action });
      if (people.length) void Promise.resolve((await app.services.pushNotify?.({ userIds: people, kind: 'plugin', title: `“${p.name}” is now ${NAMES.inCore}`, body: `From version ${version} onwards, the function is a permanent feature of ${(await app.services.brandName?.()) ?? 'HyperLevel'}.${action === 'migrate' ? ' The plugin has been disabled, but the data will be retained.' : ''}`, url: '/app/marktplatz', tag: `plugin-core-${p.id}` }))).catch(() => {});
    };
    router.post('/api/werkstatt/core/:id/ship', 'admin', async (ctx) => {
      const r = (await get(ctx.params.id));
      const version = String(ctx.body?.version ?? '').trim();
      if (!VERSION_RE.test(version)) throw bad('Please specify the version as 0.0.25.');
      await ship(r, version, ctx.body?.action === 'retire' ? 'retire' : 'migrate');
      return (await out((await get(r.id))));
    });

    // Every half hour: ask GitHub about open proposals; a merged one with a target version ships when the app reaches it.
    let last = 0;
    const poll = async (force = false) => {
      if (!force && Date.now() - last < 30 * 60_000) return;
      last = Date.now();
      for (const r of (await db.all(`SELECT * FROM plugin_core WHERE status IN ('issue_open', 'in_progress', 'merged') ORDER BY updated_at LIMIT 20`))) {
        const cur = await refresh(r);
        if (cur.status === 'merged' && cur.target_version && compareVersions(APP_VERSION, cur.target_version) >= 0) await ship(cur, cur.target_version, cur.core_action === 'retire' ? 'retire' : 'migrate');
      }
    };
    app.onTick(() => poll());
    app.services.werkstattCore = { poll, ship: async (id: string, v: string, a: 'migrate' | 'retire') => (await ship((await get(id)), v, a)) };
  },
};
