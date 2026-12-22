import { asyncForEach } from '../core/async.js';
import type { Module } from '../core/app.js';
import { HttpError } from '../core/http.js';
import { getContact } from '../services/contacts.js';
import { cleanGroupAccess, getGroup } from '../services/community.js';
import { award, createPost, type Author } from '../services/community-actions.js';
import { TEAM, sendDm } from '../services/community-dm.js';
import { awardBadge, badgesOf } from '../services/community-gamify.js';
import { sendWelcome } from '../services/community-join.js';
import { activateMembership, endMembership, grants, membershipOf, openMembership, tiersOf } from '../services/community-tiers.js';
import { communityUi } from '../services/community-ui.js';
import { registerActions, registerTriggers, text, type ActionDef, type FieldDef, type TriggerMeta } from '../services/wfx-kit.js';
import type { Tool } from './mcp.js';

/**
 * Community in the automations and for AI agents: nine triggers (left, trial started/converted, join requested, challenge joined
 * and completed, badge earned, message received, call attended), four steps (grant a badge, send a message as the team, give points,
 * post as the team) and the memberships behind the older steps „In Community aufnehmen“ / „Aus Community entfernen“ and the MCP tools ghl_community_members / _post / _stats / _grant. The events
 * come from the community services; the data of each is listed in docs/community.md.
 */

const GROUP: FieldDef = { key: 'group_id', label: 'Community group', type: 'group', help: 'Blank = any group' };
const GROUP_REQUIRED: FieldDef = { ...GROUP, required: true, help: undefined };
const grp = { groupId: 'g1', group: { id: 'g1', name: 'Mein Club' } };

export const COMMUNITY_TRIGGERS: TriggerMeta[] = [
  { type: 'community.member_left', label: 'A member has left the community', category: 'content', summary: 'Membership ends in the following circumstances: cancellation, failed payment, removal or refund.', doc: 'Starts as soon as access is revoked. {{event.reason}} explains why (e.g. cancelled, payment_failed, removed, refunded). Useful for a farewell email, a survey or a ‘win them back’ offer.', fields: [GROUP], sample: { ...grp, tier: { id: 't1', name: 'Pro' }, reason: 'payment_failed' }, keywords: 'cancellation, unsubscription, churn, withdrawal' },
  { type: 'community.trial_started', label: 'Community trial launched', category: 'content', summary: 'Someone starts the free trial period for a level.', doc: 'Starts at the beginning of the trial period. {{event.trial_ends_at}} is the end date – this can be used to set up a reminder shortly before it ends.', fields: [GROUP, { key: 'tier_id', label: 'Level (ID)', type: 'text', placeholder: 'empty = any' }], sample: { ...grp, tier: { id: 't1', name: 'Pro' }, trial_ends_at: '2026-11-11T12:00:00.000Z' }, keywords: 'probe trial test kostenlos' },
  { type: 'community.trial_converted', label: 'The trial period turned into a subscription', category: 'content', summary: 'The first payment following the trial period has been made.', doc: 'This is available once per person, as soon as the first payment has been made following the test.', fields: [GROUP, { key: 'tier_id', label: 'Level (ID)', type: 'text', placeholder: 'empty = any' }], sample: { ...grp, tier: { id: 't1', name: 'Pro' } }, keywords: 'conversion bezahlt abo' },
  { type: 'community.join_requested', label: 'Beitrittsanfrage gestellt', category: 'content', summary: 'Someone has requested to join a community, subject to approval.', doc: 'Starts when the request is placed in the queue. {{event.answers}} contains the answers to your join questions.', fields: [GROUP], sample: { ...grp, tier: { id: 't1', name: 'Member' }, answers: { 'What is your goal?': 'More customers' } }, keywords: 'anfrage freigabe warteschlange' },
  { type: 'community.challenge_joined', label: 'Challenge gestartet', category: 'content', summary: 'A member is taking part in a challenge.', doc: 'Starts the first time you take part or check in.', fields: [GROUP, { key: 'challenge_id', label: 'Challenge (ID)', type: 'text', placeholder: 'empty = any' }], sample: { ...grp, challenge: { id: 'c1', title: '30 Tage Schreiben' } }, keywords: 'challenge mitmachen' },
  { type: 'community.challenge_completed', label: 'Challenge geschafft', category: 'content', summary: 'A member achieves the goal of a challenge.', doc: 'Starts at the last required check-in. {{event.checkins}} is the number of check-ins.', fields: [GROUP, { key: 'challenge_id', label: 'Challenge (ID)', type: 'text', placeholder: 'empty = any' }], sample: { ...grp, challenge: { id: 'c1', title: '30 Tage Schreiben' }, checkins: 30 }, keywords: 'challenge ziel abgeschlossen' },
  { type: 'community.badge_earned', label: 'Earn a badge', category: 'content', summary: 'A member is awarded a badge – either on a discretionary basis or in accordance with the rules.', doc: '{{event.badge.name}} is the name, {{event.by}} is the person who awarded it (blank = automatically).', fields: [GROUP, { key: 'badge_id', label: 'Badge (ID)', type: 'text', placeholder: 'empty = any' }], sample: { ...grp, badge: { id: 'b1', name: 'Founding member', emoji: '🌟' }, by: '' }, keywords: 'badge auszeichnung' },
  { type: 'community.dm_received', label: 'Received a community message', category: 'content', summary: 'A member receives a message – or writes to the team.', doc: 'Use “Direction” to distinguish between: “to the team”, which is triggered when a member sends a message to the team (in which case the contact is the sender), and “to a member”, which is triggered when someone sends a message to a specific member. {{event.message.text}} is the start of the message.', fields: [{ key: 'direction', label: 'Richtung', type: 'select', options: [['', 'beide'], ['to_team', 'To the team'], ['to_member', 'to a member']] }], sample: { from: { id: 'k1', name: 'Anna', team: false }, toTeam: true, message: { id: 'm1', text: 'I have a question about my subscription.' }, threadId: 't1' }, keywords: 'dm direktnachricht privat' },
  { type: 'community.event_attended', label: 'Live-Call besucht', category: 'content', summary: 'A member joins a live call.', doc: 'Runs once per person and call. {{event.event.title}} is the title of the appointment.', fields: [GROUP, { key: 'event_id', label: 'Appointment (ID)', type: 'text', placeholder: 'empty = everyone' }], sample: { ...grp, event: { id: 'e1', title: 'Fragerunde' } }, keywords: 'live call teilnahme anwesend' },
];

type Filter = (c: Record<string, any>, d: Record<string, any>) => boolean;
const inGroup: Filter = (c, d) => !c.group_id || c.group_id === d.groupId;
const FILTERS: Record<string, Filter> = {
  'community.member_left': inGroup,
  'community.trial_started': (c, d) => inGroup(c, d) && (!c.tier_id || c.tier_id === d.tier?.id),
  'community.trial_converted': (c, d) => inGroup(c, d) && (!c.tier_id || c.tier_id === d.tier?.id),
  'community.join_requested': inGroup,
  'community.challenge_joined': (c, d) => inGroup(c, d) && (!c.challenge_id || c.challenge_id === d.challenge?.id),
  'community.challenge_completed': (c, d) => inGroup(c, d) && (!c.challenge_id || c.challenge_id === d.challenge?.id),
  'community.badge_earned': (c, d) => inGroup(c, d) && (!c.badge_id || c.badge_id === d.badge?.id),
  'community.dm_received': (c, d) => !c.direction || (c.direction === 'to_team' ? !!d.toTeam : !d.toTeam),
  'community.event_attended': (c, d) => inGroup(c, d) && (!c.event_id || c.event_id === d.event?.id),
};

const one = (v: unknown) => String(v ?? '').trim();

export const communityAutomationModule: Module = {
  name: 'community automation',
  register(app) {
    const { db } = app;
    registerTriggers(app, COMMUNITY_TRIGGERS);
    app.services.workflowTriggerFilters = { ...(app.services.workflowTriggerFilters ?? {}), ...FILTERS };

    const groupOf = async (locationId: string, v: unknown, required = true) => {
      const id = one(v);
      if (!id) {
        if (required) throw new Error('Please select a community group');
        return undefined;
      }
      const g = (await getGroup(app, locationId, id));
      if (!g) throw new Error('This community group does not exist in this sub-account');
      return g as unknown as { id: string; location_id: string; name: string; slug: string; access: any; [k: string]: any };
    };
    const contactOf = async (run: { location_id: string; contact_id: string }) => {
      const c = run.contact_id ? (await getContact(app, run.location_id, run.contact_id)) : undefined;
      if (!c) throw new Error('This step requires a contact');
      return c;
    };
    const fail = async <T>(fn: () => T | Promise<T>): Promise<T> => {
      try {
        return await fn();
      } catch (e) {
        if (e instanceof HttpError) throw new Error(e.message);
        throw e;
      }
    };
    const tierByName = async (g: { id: string }, v: string) => {
      const w = v.toLowerCase();
      return (await tiersOf(app, g.id)).find((t) => t.id === v || t.name.toLowerCase() === w);
    };

    /** Puts a contact into a community that lets people in by joining: a free membership in the tier, with the welcome automation. */
    const addTo = async (g: Awaited<ReturnType<typeof groupOf>> & object, contact: { id: string; email: string }, tierName: string, by: string) => {
      if (cleanGroupAccess(g.access).mode !== 'join') throw new Error('This group does not allow members to join via the community page');
      const tier = tierName ? (await tierByName(g, tierName)) : ((await tiersOf(app, g.id, true))[0] ?? undefined);
      if (tierName && !tier) throw new Error(`There is no ‘${tierName}’ level`);
      const cur = (await membershipOf(app, g.id, contact.id));
      if (cur && (await grants(app, cur))) return 'Was already a member';
      const full = (await getContact(app, g.location_id, contact.id))!;
      const m = (await openMembership(app, g, full, { tier_id: tier?.id ?? null, billing: 'free', source: 'workflow', status: 'pending', consent: 0 }));
      await activateMembership(app, g, m, { by });
      void (await sendWelcome(app, g, full));
      return `Mitglied geworden${tier ? ` (Stufe ${tier.name})` : ''}`;
    };

    // The existing steps "Add to community" / "Remove from community" (modules/wfx-crm.ts) hand groups that let people in
    // by joining (memberships with tiers) over to these two functions.
    const removeFrom = async (g: NonNullable<Awaited<ReturnType<typeof groupOf>>>, contact: { id: string }) => {
      const m = (await membershipOf(app, g.id, contact.id));
      if (!m || !(await grants(app, m))) return `Was not a member of “${g.name}”`;
      await endMembership(app, g, m, 'workflow');
      return `Membership of “${g.name}” has ended`;
    };
    // The step hands over the raw row of the group; the functions read it again with its settings parsed.
    const parsed = async (g: { id: string; location_id: string }) => (await groupOf(g.location_id, g.id))!;
    app.services.communityMembers = {
      joinMode: async (g: { id: string; location_id: string }) => cleanGroupAccess((await parsed(g)).access).mode === 'join',
      add: async (g: { id: string; location_id: string }, contact: { id: string; email: string }, tier: string) => await fail(async () => (await addTo((await parsed(g)), contact, tier, 'Workflow'))),
      remove: async (g: { id: string; location_id: string }, contact: { id: string }) => (await fail(async () => (await removeFrom((await parsed(g)), contact)))),
    };

    const badgeBy = async (g: { id: string }, v: string) => (await badgesOf(app, g.id)).find((b) => b.id === v || b.name.toLowerCase() === v.toLowerCase());
    const grantBadge: ActionDef = {
      meta: {
        type: 'community_grant_badge',
        label: 'Awarding community badges',
        category: 'content',
        icon: 'trophy',
        summary: 'Awards the member a badge (once – with a notification and any bonus points).',
        doc: 'The badge is selected by name or ID. The person must be a member of the group. If they already have it, nothing happens. This triggers the ‘Receive badge’ trigger.',
        fields: [GROUP_REQUIRED, { key: 'badge', label: 'Badge (name or ID)', type: 'text', required: true }, { key: 'reason', label: 'Grund (optional)', type: 'text' }],
        keywords: 'badge abzeichen auszeichnung belohnung',
        needs: 'A badge under Community → Badges',
        sample: { group_id: '', badge: 'Founding member' },
      },
      run: async (run, step) => {
        const g = (await groupOf(run.location_id, step.group_id))!;
        const c = (await contactOf(run));
        const b = (await badgeBy(g, one(step.badge)));
        if (!b) throw new Error(`The ‘${one(step.badge)}’ badge does not exist in ‘${g.name}’`);
        const done = (await fail(() => awardBadge(app, g, c.id, b, 'Workflow', one(step.reason))));
        return { result: done ? `Awarding the ‘${b.name}’ badge` : `Did ‘${b.name}’ already have` };
      },
    };
    const sendMessage: ActionDef = {
      meta: {
        type: 'community_send_dm',
        label: 'Send a community message (as a team)',
        category: 'content',
        icon: 'chat',
        summary: 'Send the member a private message in the community – with a notification and a push alert.',
        doc: 'The message will appear in the community’s inbox (from ‘Team’ or the name you specify). The member can reply; you will see their replies in the community under ‘Messages’ and under the trigger ‘Received community message’. Placeholders such as {{contact.first_name}} are permitted.',
        fields: [{ key: 'from_name', label: 'Sender', type: 'text', placeholder: 'Team' }, { key: 'text', label: 'Message', type: 'textarea', required: true }],
        keywords: 'community DM direct message private message team',
        needs: 'The contact is a member of a community group',
        sample: { from_name: 'Team', text: 'Hello {{contact.first_name}}, it’s great to have you here!' },
      },
      run: async (run, step, vars) => {
        const c = (await contactOf(run));
        const inAny = (await db.get('SELECT 1 FROM community_members WHERE location_id = ? AND contact_id = ? AND banned_at IS NULL', run.location_id, c.id));
        if (!inAny) throw new Error('He isn’t a member of any community – the message wouldn’t reach him');
        const body = text(step.text, vars);
        if (!body.trim()) throw new Error('Message missing');
        await fail(() => sendDm(app, run.location_id, TEAM, c.id, body, { fromName: text(step.from_name, vars).trim() || 'Team', skipLimits: true, via: run.workflow_id }));
        return { result: 'Message sent' };
      },
    };
    const givePoints: ActionDef = {
      meta: {
        type: 'community_award_points',
        label: 'Award community points',
        category: 'content',
        icon: 'trophy',
        summary: 'Add points to the member’s total (or deduct some) – this can trigger a level.',
        doc: 'Points count towards the group’s ranking and level. A negative number is deducted. The person must be a member of the group.',
        fields: [GROUP_REQUIRED, { key: 'points', label: 'Points', type: 'number', required: true, default: 10 }, { key: 'reason', label: 'Grund (optional)', type: 'text' }],
        keywords: 'points, bonus, level, reward, community',
        sample: { group_id: '', points: 10, reason: 'Kurs abgeschlossen' },
      },
      run: async (run, step) => {
        const g = (await groupOf(run.location_id, step.group_id))!;
        const c = (await contactOf(run));
        const pts = Math.round(Number(step.points));
        if (!Number.isFinite(pts) || pts === 0 || Math.abs(pts) > 10_000) throw new Error('Points: a number between -10,000 and 10,000 (not 0)');
        if (!(await db.get('SELECT 1 FROM community_members WHERE group_id = ? AND contact_id = ?', g.id, c.id))) throw new Error(`${c.email || 'Der Kontakt'} ist kein Mitglied von „${g.name}“`);
        await award(app, g, c.id, pts, 'manual', one(step.reason).slice(0, 120), 'workflow');
        return { result: `${pts > 0 ? '+' : ''}${pts} Punkte in „${g.name}“` };
      },
    };
    const postAsTeam: ActionDef = {
      meta: {
        type: 'community_post',
        label: 'Write a community post (as a team)',
        category: 'content',
        icon: 'chat',
        summary: 'Publish a post on behalf of the team – with a notification sent to everyone, if desired.',
        doc: 'The post will appear in the selected channel (blank = first available channel). Placeholders such as {{contact.first_name}} are permitted – e.g. “Welcome, {{contact.first_name}}!” for a new member.',
        fields: [GROUP_REQUIRED, { key: 'channel', label: 'Channel (name)', type: 'text', placeholder: 'blank = first available channel' }, { key: 'title', label: 'Title', type: 'text', required: true }, { key: 'body', label: 'Text (Markdown)', type: 'textarea', required: true }, { key: 'pinned', label: 'Anheften', type: 'bool' }, { key: 'notify', label: 'Notify everyone', type: 'bool' }],
        keywords: 'community post publish announcement',
        sample: { group_id: '', title: 'Neu im Club', body: 'Say hello!', notify: false },
      },
      run: async (run, step, vars) => {
        const g = (await groupOf(run.location_id, step.group_id))!;
        const wanted = one(step.channel).toLowerCase();
        const channels = (await db.all<any>('SELECT * FROM community_channels WHERE group_id = ? ORDER BY position, created_at', g.id));
        const ch = wanted ? channels.find((c) => c.id === one(step.channel) || c.name.toLowerCase() === wanted || c.slug === wanted) : channels.find((c) => !c.admin_only) ?? channels[0];
        if (!ch) throw new Error(wanted ? `Channel “${one(step.channel)}” does not exist` : 'The group does not have a channel');
        const author: Author = { kind: 'team', userId: 'workflow', name: 'Team' };
        const ui = communityUi(app);
        const post = (await fail(() => createPost(app, g, ch, author, { title: text(step.title, vars), body: text(step.body, vars) }, { pinned: step.pinned === true || step.pinned === 'true', notifyAll: step.notify === true || step.notify === 'true' })));
        (await asyncForEach(ui.postExtras, (h) => h.attach?.(post, g, undefined, 'team')));
        return { result: `Entry ‘${post.title}’ in ${ch.name}`, vars: { community_post_id: post.id } };
      },
    };
    registerActions(app, [grantBadge, sendMessage, givePoints, postAsTeam]);

    app.services.mcpTools = [...(app.services.mcpTools ?? []), ...COMMUNITY_TOOLS];
  },
};

const LOC = { location_id: { type: 'string', description: 'Sub-Account/Projekt-ID (aus ghl_list_projects)' } };
const GROUP_ARG = { group_id: { type: 'string', description: 'ID of the community group (from ghl_community_members without group_id)' } };

export const COMMUNITY_TOOLS: Tool[] = [
  {
    name: 'ghl_community_members',
    title: 'Community members',
    description: 'Without group_id: the project’s community groups (name, members, access). With group_id: the group’s members, including name, email, points, level, posts and join date – search using q (name or email); only banned users are shown with banned=true.',
    inputSchema: { type: 'object', properties: { ...LOC, ...GROUP_ARG, q: { type: 'string' }, banned: { type: 'boolean' }, limit: { type: 'number', description: 'maximum 200, standard 50' } }, required: ['location_id'], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: async (call, a) => {
      if (!a.group_id) {
        const groups: any[] = await call.api('GET', '/api/community/groups', { location: a.location_id });
        return groups.map((g) => ({ id: g.id, name: g.name, slug: g.slug, status: g.status, members: g.stats?.members ?? g.members, access: g.access?.mode }));
      }
      const qs = new URLSearchParams();
      if (a.q) qs.set('q', String(a.q));
      if (a.banned) qs.set('banned', '1');
      const rows: any[] = await call.api('GET', `/api/community/groups/${encodeURIComponent(String(a.group_id))}/members?${qs}`, { location: a.location_id });
      const limit = Math.min(Math.max(Math.round(Number(a.limit) || 50), 1), 200);
      return rows.slice(0, limit).map((r) => ({ contact_id: r.contact_id, name: r.display_name || [r.first_name, r.last_name].filter(Boolean).join(' '), email: r.email, handle: r.handle, points: r.points, level: r.level, level_name: r.level_name, posts: r.posts, comments: r.comments, joined_at: r.joined_at, banned: !!r.banned_at }));
    },
  },
  {
    name: 'ghl_community_post',
    title: 'Write a community post',
    description: 'Publishes a post on behalf of the team in a community group (using Markdown in the text). Optional: channel_id, pin, notify all, poll (poll {question, options[], days}), video link (YouTube/Vimeo/Loom/MP4) or GIF link.',
    inputSchema: {
      type: 'object',
      properties: { ...LOC, ...GROUP_ARG, title: { type: 'string' }, body: { type: 'string' }, channel_id: { type: 'string' }, pinned: { type: 'boolean' }, notify: { type: 'boolean', description: 'notify all members' }, poll: { type: 'object', properties: { question: { type: 'string' }, options: { type: 'array', items: { type: 'string' } }, days: { type: 'number' }, multi: { type: 'boolean' } } }, video_url: { type: 'string' }, gif_url: { type: 'string' } },
      required: ['location_id', 'group_id', 'title'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    run: async (call, a) => {
      const { location_id, group_id, ...body } = a;
      const p = await call.api('POST', `/api/community/groups/${encodeURIComponent(String(group_id))}/posts`, { location: String(location_id), body });
      return { id: p.id, title: p.title, channel_id: p.channel_id, url: p.url ?? null };
    },
  },
  {
    name: 'ghl_community_stats',
    title: 'Community figures',
    description: 'Key metrics for a community group: members over time, MRR (net), churn, trial-to-paid conversion, active members per day, posts and comments per day, top contributors and engagement rate. Without group_id: Overview of all groups. days: 7 to 366 (default 30).',
    inputSchema: { type: 'object', properties: { ...LOC, ...GROUP_ARG, days: { type: 'number' }, series: { type: 'boolean', description: 'also output the daily series (otherwise only totals)' } }, required: ['location_id'], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: async (call, a) => {
      const days = Math.min(Math.max(Math.round(Number(a.days) || 30), 7), 366);
      if (!a.group_id) return call.api('GET', `/api/community/overview?days=${days}`, { location: a.location_id });
      const r = await call.api('GET', `/api/community/groups/${encodeURIComponent(String(a.group_id))}/analytics?days=${days}`, { location: a.location_id });
      if (a.series) return r;
      const { members: _m, dau: _d, activity: _a, ...rest } = r;
      return rest;
    },
  },
  {
    name: 'ghl_community_grant',
    title: 'Community: Access, Badges, Points',
    description: 'Assigns something to a member: grant=member (add to group, optional tier_id), remove (terminate membership), tier (change tier, tier_id), badge (badge by name or ID) or points (points, including negative points). The person is identified via contact_id or email.',
    inputSchema: {
      type: 'object',
      properties: { ...LOC, ...GROUP_ARG, grant: { type: 'string', enum: ['member', 'remove', 'tier', 'badge', 'points'] }, contact_id: { type: 'string' }, email: { type: 'string' }, tier_id: { type: 'string' }, badge: { type: 'string', description: 'Name or ID of the badge' }, points: { type: 'number' }, reason: { type: 'string' } },
      required: ['location_id', 'group_id', 'grant'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    run: async (call, a) => {
      const loc = String(a.location_id);
      const gid = encodeURIComponent(String(a.group_id));
      const contactId = async () => {
        if (a.contact_id) return String(a.contact_id);
        if (!a.email) throw new Error('Enter contact_id or email');
        const found = await call.api('GET', `/api/contacts?q=${encodeURIComponent(String(a.email))}`, { location: loc });
        const c = (found.contacts ?? []).find((x: any) => String(x.email).toLowerCase() === String(a.email).trim().toLowerCase());
        if (!c) throw new Error(`No contact via email ${a.email}`);
        return c.id as string;
      };
      const membership = async (cid: string) => {
        const rows: any[] = await call.api('GET', `/api/community/groups/${gid}/memberships`, { location: loc });
        const m = rows.find((r) => r.contact_id === cid);
        if (!m) throw new Error('This person is not a member of the group');
        return m;
      };
      switch (a.grant) {
        case 'member': {
          const body: Record<string, unknown> = { send_login_link: true, ...(a.tier_id ? { tier_id: a.tier_id } : {}) };
          if (a.contact_id) body.contact_id = a.contact_id;
          else if (a.email) body.email = a.email;
          else throw new Error('Enter contact_id or email');
          const m = await call.api('POST', `/api/community/groups/${gid}/memberships`, { location: loc, body });
          return { ok: true, membership_id: m.id, status: m.status };
        }
        case 'remove': {
          const m = await membership(await contactId());
          await call.api('PATCH', `/api/community/memberships/${encodeURIComponent(m.id)}`, { location: loc, body: { action: 'end' } });
          return { ok: true };
        }
        case 'tier': {
          if (!a.tier_id) throw new Error('tier_id angeben');
          const m = await membership(await contactId());
          await call.api('PATCH', `/api/community/memberships/${encodeURIComponent(m.id)}`, { location: loc, body: { action: 'tier', tier_id: a.tier_id } });
          return { ok: true };
        }
        case 'badge': {
          if (!a.badge) throw new Error('Specify badge (name or ID)');
          const list = await call.api('GET', `/api/community/groups/${gid}/badges`, { location: loc });
          const b = (list.badges as any[]).find((x) => x.id === a.badge || String(x.name).toLowerCase() === String(a.badge).toLowerCase());
          if (!b) throw new Error(`Badge ‘${a.badge}’ not found`);
          return call.api('POST', `/api/community/badges/${encodeURIComponent(b.id)}/award`, { location: loc, body: { contact_id: await contactId(), reason: a.reason } });
        }
        case 'points':
          return call.api('POST', `/api/community/groups/${gid}/points`, { location: loc, body: { contact_id: await contactId(), points: a.points, reason: a.reason } });
        default:
          throw new Error('grant: member, remove, tier, badge or points');
      }
    },
  },
];

