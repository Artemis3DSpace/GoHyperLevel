import { createHash } from 'node:crypto';
import type { Account, Batch, Consent, CountRow, PartKey, RContact, RCourse, REnrollment, RLesson, RMembership, RModule, RProduct, RReference, RTagRec, RTemplate, SourceDef, SourceField, StdTarget, StepCtx, StepDef } from './umzug-core.js';
import { UmzugError, VendorHttp } from './umzug-http.js';
import { arg, cell, draft, mailStep, noteStep, waitFor, type Json } from './umzug-flow.js';
import { clip, convertMergeTags, stripHtml, toIso } from './umzug-text.js';

/**
 * systeme.io (public API, https://api.systeme.io/api, header `X-API-Key`): contacts with tags, custom fields and state, products with
 * price plans, courses with modules and lectures (structure only – the API gives no lesson content), course access and community
 * memberships, newsletters as templates, e-mail campaigns and automation rules as workflow drafts, funnels with their steps as a
 * reference list in the wiki. Cursor pagination: `limit` (10–100) + `startingAfter` (id of the last item) until `hasMore` is false.
 */

const BASE = 'https://api.systeme.io/api';
const PER = 100;
/** The preview counts by walking pages; huge accounts are counted up to this many pages ("mindestens"). */
const COUNT_PAGES = 60;

const http = (creds: Record<string, string>, _meta: Record<string, string>, deps: { fetch?: any; sleep?: any; pauseMs?: number }) =>
  new VendorHttp({
    vendor: 'systeme.io',
    base: BASE,
    headers: () => ({ 'x-api-key': creds.api_key ?? '' }),
    fetch: deps.fetch,
    sleep: deps.sleep,
    pauseMs: deps.pauseMs ?? 250,
    errorText: (b) => (typeof b?.detail === 'string' ? b.detail : typeof b?.message === 'string' ? b.message : typeof b?.title === 'string' ? b.title : undefined),
  });

/** Cursor pages by id; ascending, so a resumed job continues where it stopped. */
async function* pages(h: VendorHttp, path: string, ctx: StepCtx, query: Record<string, unknown> = {}, after?: number): AsyncGenerator<{ items: any[]; next: number | undefined }> {
  let cur = after;
  for (;;) {
    if (ctx.cancelled()) return;
    const j = await h.get(path, { limit: PER, order: 'asc', ...query, ...(cur ? { startingAfter: cur } : {}) });
    const items: any[] = Array.isArray(j?.items) ? j.items : [];
    const last = items.length ? Number(items[items.length - 1].id) : undefined;
    const next = j?.hasMore && last ? last : undefined;
    yield { items, next };
    if (next === undefined) return;
    cur = next;
  }
}
async function everything(h: VendorHttp, path: string, ctx: StepCtx, query: Record<string, unknown> = {}): Promise<any[]> {
  const out: any[] = [];
  for await (const pg of pages(h, path, ctx, query)) out.push(...pg.items);
  return out;
}
const stub = (h: VendorHttp, parts: PartKey[]): StepCtx => ({ http: h, creds: {}, meta: {}, cursor: undefined, cancelled: () => false, warn: () => undefined, limit: Infinity, options: { merge: 'fill' }, parts });

/** Slugs of systeme.io's own contact fields → our standard fields. */
const STD_SLUG: Record<string, StdTarget> = { first_name: 'first_name', surname: 'last_name', last_name: 'last_name', phone_number: 'phone', phone: 'phone', company_name: 'company', company: 'company', street_address: 'address', address: 'address', city: 'city', postcode: 'postal_code', zip: 'postal_code', country: 'country', website: 'website', birthday: 'date_of_birth', birthdate: 'date_of_birth' };

const typeOfField = (slug: string): SourceField['type'] => (/phone/.test(slug) ? 'phone' : /birth|date/.test(slug) ? 'date' : /website|url/.test(slug) ? 'url' : 'text');

async function describe(h: VendorHttp, parts: PartKey[]) {
  const counts: CountRow[] = [];
  const fields: SourceField[] = [];
  const warnings: string[] = [];
  const s = stub(h, parts);
  /** Counts by walking the pages (the API has no totals); capped for very big accounts. */
  const count = async (part: PartKey, key: string, label: string, path: string, query: Record<string, unknown> = {}) => {
    try {
      let n = 0;
      let capped = false;
      let walked = 0;
      for await (const pg of pages(h, path, s, query)) {
        n += pg.items.length;
        if (++walked >= COUNT_PAGES && pg.next !== undefined) {
          capped = true;
          break;
        }
      }
      counts.push({ part, key, label: capped ? `${label} (at least)` : label, total: n });
    } catch (e) {
      counts.push({ part, key, label, total: null, error: (e as Error).message });
      if (e instanceof UmzugError && e.fatal) throw e;
    }
  };
  if (parts.includes('contacts')) {
    await count('contacts', 'contacts', 'Contacts', '/contacts');
    await count('contacts', 'tags', 'Tags', '/tags');
    fields.push({ ref: 'email', label: 'Email', type: 'email', std: 'email', group: 'standard' });
    try {
      const j = await h.get('/contact_fields');
      for (const f of Array.isArray(j?.items) ? j.items : []) {
        const slug = String(f.slug ?? '');
        if (!slug) continue;
        const std = STD_SLUG[slug];
        fields.push({ ref: `f:${slug}`, label: String(f.fieldName ?? slug), type: typeOfField(slug), std, group: std ? 'standard' : 'custom' });
      }
    } catch (e) {
      if (!(e instanceof UmzugError && e.skippable)) throw e;
      warnings.push(`Custom fields cannot be read: ${e.message}`);
    }
    fields.push({ ref: 'source_url', label: 'Sign-up page (sourceURL)', type: 'url', preset: '', group: 'custom' }, { ref: 'locale', label: 'Language', type: 'text', preset: '', group: 'custom' });
  }
  if (parts.includes('products')) await count('products', 'products', 'Digital products', '/payment/digital-products');
  if (parts.includes('courses')) await count('courses', 'courses', 'Courses', '/school/courses');
  if (parts.includes('students')) {
    await count('students', 'enrollments', 'Course enrolments', '/school/enrollments');
    await count('students', 'memberships', 'Community memberships', '/community/memberships');
  }
  if (parts.includes('templates')) await count('templates', 'newsletters', 'Newsletters', '/mailing/newsletters');
  if (parts.includes('automations')) {
    await count('automations', 'campaigns', 'Email campaigns (sequences)', '/mailing/campaigns');
    await count('automations', 'rules', 'Automation rules', '/automation/rules');
  }
  if (parts.includes('reference')) await count('reference', 'funnels', 'Funnels', '/funnels');
  if (parts.includes('students') && !parts.includes('courses')) warnings.push('Course entries are only created for courses that have already been imported – make sure to include ‘Courses’.');
  return { counts, fields, warnings };
}

const CONSENT = (c: any): Consent => (c.unsubscribed ? 'unsubscribed' : c.bounced ? 'bounced' : c.needsConfirmation ? 'pending' : 'ok');

const interval = (v: unknown): 'month' | 'year' | 'week' => (/^year/.test(String(v)) ? 'year' : /^(week|day)/.test(String(v)) ? 'week' : 'month');

/** Names for ids that rules and products mention (tags, courses, campaigns), loaded once per step. */
async function names(ctx: StepCtx, path: string, key = 'name'): Promise<Map<string, string>> {
  const m = new Map<string, string>();
  try {
    for (const x of await everything(ctx.http, path, ctx)) m.set(String(x.id), String(x[key] ?? x.id));
  } catch (e) {
    if (!(e instanceof UmzugError && e.skippable)) throw e;
  }
  return m;
}

const TRIGGERS: Record<string, string> = { tag_added: 'contact.tag_added', tag_removed: 'contact.tag_removed', form_subscribed: 'form.submitted', booking_created: 'appointment.booked', new_sale: 'product.purchased', enrolled_in_course: 'course.enrolled', subscription_payment_failed: 'payment.failed' };

/** One automation rule → workflow draft. The detail's exact field names are read defensively; whatever is not understood stays as a note with the original. */
export function ruleDraft(rule: Json, look: { tag: (id: unknown) => string | undefined; course: (id: unknown) => string | undefined; campaign: (id: unknown) => string | undefined }) {
  const warnings: string[] = [];
  const triggers: Json[] = Array.isArray(rule.triggers) ? rule.triggers : [];
  const actions: Json[] = Array.isArray(rule.actions) ? rule.actions : [];
  const first = triggers[0];
  const type = String(first?.type ?? '');
  const config: Json = {};
  let tname = '';
  if (type === 'tag_added' || type === 'tag_removed') {
    const tag = arg(first, 'tag.name', 'tagName') ?? look.tag(arg(first, 'tagId', 'tag.id', 'tag'));
    if (tag) config.tag = String(tag);
    tname = tag ? ` “${tag}”` : '';
  }
  const mapped = TRIGGERS[type];
  if (!mapped) warnings.push(type ? `Trigger “${type}” has no direct equivalent – set to “Manual”` : 'Trigger unknown – set to ‘Manual’');
  if (type === 'form_subscribed') warnings.push('‘Form’ trigger: please recreate the funnel step in the form filter');
  if (triggers.length > 1) warnings.push(`The rule had ${triggers.length} triggers – only the first one (${type}) was adopted`);
  const steps: Json[] = [];
  for (const a of actions) {
    const t = String(a?.type ?? '');
    const tag = () => String(arg(a, 'tag.name', 'tagName') ?? look.tag(arg(a, 'tagId', 'tag.id', 'tag')) ?? '');
    if (t === 'add_tag' || t === 'remove_tag') {
      const n = tag();
      if (n) steps.push({ type: t, tags: [n] });
      else {
        steps.push(noteStep('systeme.io', 'Date unknown', a));
        warnings.push(`Action “${t}”: Tag name unknown`);
      }
    } else if (t === 'send_sms') steps.push({ type: 'send_sms', body: String(arg(a, 'message', 'text', 'body') ?? '[Insert SMS text]') });
    else if (t === 'send_webhook' && /^https?:\/\//.test(String(arg(a, 'url', 'webhookUrl') ?? ''))) steps.push({ type: 'webhook', url: String(arg(a, 'url', 'webhookUrl')), method: 'POST' });
    else if (t === 'subscribe_to_campaign' || t === 'unsubscribe_from_campaign') {
      const c = look.campaign(arg(a, 'campaignId', 'campaign.id', 'campaign')) ?? '';
      steps.push({ type: 'add_note', body: `${t === 'subscribe_to_campaign' ? 'Start the email series here' : 'End the email thread here'}${c ? `: “${c}” (see workflow draft “Sequence: ${c}”)` : ''}` });
      warnings.push(`Action “${t === 'subscribe_to_campaign' ? 'Add to campaign' : 'Remove from campaign'}” saved as a note – this has resulted in a separate draft; please add a link`);
    } else if (t === 'enroll_in_course' || t === 'revoke_access_to_course') {
      const c = look.course(arg(a, 'courseId', 'course.id', 'course')) ?? '';
      steps.push({ type: 'add_note', body: `${t === 'enroll_in_course' ? 'Provide access to the course here' : 'Revoke course access here'}${c ? `: “${c}”` : ''}` });
      warnings.push(`Action “${t}” has been saved as a note – please replace it with the “Course access” step`);
    } else if (t === 'send_email' || t === 'send_email_to_specific_address') {
      steps.push(noteStep('systeme.io', 'Email campaign (the Rule API does not provide the content)', a));
      warnings.push('Email campaign: the text is stored on systeme.io – please reinsert it');
    } else {
      steps.push(noteStep('systeme.io', `“${t || '?'}” campaign`, a));
      warnings.push(`Action “${t || '?'}” has no equivalent`);
    }
  }
  if (!actions.length) warnings.push('The rule did not contain any legible actions');
  if (rule.state?.isActive === false) warnings.push('The rule was inactive in systeme.io');
  return draft(`r:${rule.id}`, `Rule ${rule.id}${type ? `: ${type.replace(/_/g, ' ')}${tname}` : ''}`, { type: mapped ?? 'manual', config }, steps, warnings);
}

const steps = (): StepDef[] => [
  {
    id: 'tags',
    label: 'Tags',
    part: 'contacts',
    async *run(ctx): AsyncGenerator<Batch> {
      const tags = await everything(ctx.http, '/tags', ctx);
      yield { records: tags.filter((t) => t.name).map((t): RTagRec => ({ kind: 'tag', name: String(t.name) })), cursor: undefined };
    },
  },
  {
    id: 'contacts',
    label: 'Contacts',
    part: 'contacts',
    async *run(ctx): AsyncGenerator<Batch> {
      for await (const pg of pages(ctx.http, '/contacts', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records: RContact[] = pg.items.map((c) => {
          const values: Record<string, unknown> = { email: c.email, source_url: c.sourceURL ?? undefined, locale: c.locale };
          for (const f of Array.isArray(c.fields) ? c.fields : []) if (f?.slug && f.value !== null && f.value !== undefined && f.value !== '') values[`f:${f.slug}`] = f.value;
          const consent = CONSENT(c);
          const at = toIso(c.registeredAt);
          return {
            kind: 'contact',
            ext: `c:${c.id}`,
            values,
            tags: (Array.isArray(c.tags) ? c.tags : []).map((t: any) => String(t.name ?? '')).filter(Boolean),
            consent,
            native_status: consent === 'ok' ? undefined : c.unsubscribed ? 'unsubscribed' : c.bounced ? 'bounced' : 'needsConfirmation',
            created_at: at,
            // systeme.io says "subscribed" and when/where the person registered – that is no consent proof of its own.
            // A person who has not confirmed yet gets no line at all (they never said yes; DND protects them).
            proof: consent === 'pending' ? undefined : consent === 'ok' ? { basis: 'legacy', at, method: c.sourceURL ? 'Registration via a systeme.io page' : 'Sign up with systeme.io', url: typeof c.sourceURL === 'string' ? c.sourceURL : undefined } : { basis: 'revoked' },
          };
        });
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'products',
    label: 'Products and pricing plans',
    part: 'products',
    async *run(ctx): AsyncGenerator<Batch> {
      const courseName = await names(ctx, '/school/courses');
      for await (const pg of pages(ctx.http, '/payment/digital-products', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records: RProduct[] = [];
        for (const p of pg.items) {
          const d: Json = await ctx.http.get(`/payment/digital-products/${p.id}`);
          const plans: Json[] = Array.isArray(d.pricePlans) ? d.pricePlans : [];
          const gives = (Array.isArray(d.resources) ? d.resources : [])
            .map((r: Json) => (r.type === 'membership_course' ? `Course “${courseName.get(String(r.courseId)) ?? r.courseId}”` : r.type === 'systemeio_tag' ? `Tag ${r.value ?? ''}`.trim() : r.type === 'community_access' ? 'Community access' : r.type === 'downloadable_file' ? 'Download' : r.type === 'booking_event' ? 'Booking appointment' : ''))
            .filter(Boolean);
          if (!plans.length) ctx.warn(`The product “${clip(p.name, 60)}” has no pricing plan in systeme.io – not imported`);
          for (const plan of plans) {
            const ro = plan.recurringOptions;
            const recurring = plan.type !== 'one_shot' && ro ? { interval: interval(ro.interval), count: Number(ro.intervalCount) || 1 } : undefined;
            const label = plans.length > 1 ? `${d.name ?? p.name} – ${plan.name}` : String(d.name ?? p.name);
            if (recurring && (recurring.count ?? 1) > 1) ctx.warn(`The product “${clip(label, 60)}” is invoiced every ${recurring.count} ${recurring.interval === 'year' ? 'years' : recurring.interval === 'week' ? 'weeks' : 'months'} – HyperLevel recognises the month and year; please check`);
            if (plan.type === 'limited_subscription') ctx.warn(`Product “${clip(label, 60)}”: limited to ${ro?.limitOfPayments ?? '?'} payments – please check the limit`);
            if (ro && Number(ro.trialPeriod) > 0) ctx.warn(`The product “${clip(label, 60)}” underwent a trial phase (${ro.trialPeriod} ${ro.trialInterval}) – please replicate this`);
            records.push({
              kind: 'product',
              ext: `pp:${plan.id}`,
              name: clip(label, 200),
              description: `From the systeme.io product “${d.name ?? p.name}”${gives.length ? `. Contains: ${gives.join(', ')}` : ''}`,
              price_cents: Math.max(0, Math.round(Number(plan.amount) || 0)),
              currency: plan.currency ? String(plan.currency).toUpperCase() : undefined,
              recurring,
            });
          }
        }
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'courses',
    label: 'Courses comprising modules and lessons',
    part: 'courses',
    async *run(ctx): AsyncGenerator<Batch> {
      let noted = false;
      for await (const pg of pages(ctx.http, '/school/courses', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records: RCourse[] = [];
        for (const c of pg.items) {
          const j: Json = await ctx.http.get(`/school/courses/${c.id}/modules-with-lectures`, { limit: PER });
          const mods: Json[] = (Array.isArray(j?.items) ? j.items : []).flatMap((x: Json) => (Array.isArray(x.modules) ? x.modules : []));
          if (j?.hasMore) ctx.warn(`Course “${clip(c.name, 60)}” has more modules than the API can provide at once – please check`);
          const modules: RModule[] = mods
            .slice()
            .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
            .map((m) => ({
              ext: `m:${m.id}`,
              title: String(m.name ?? `Modul ${m.id}`),
              lessons: (Array.isArray(m.lectures) ? m.lectures : [])
                .slice()
                .sort((a: Json, b: Json) => Number(a.position ?? 0) - Number(b.position ?? 0))
                .map((l: Json): RLesson => {
                  const delay = Number(l.delayBeforePreviousLecture) || 0;
                  noted = true;
                  return { ext: `l:${l.id}`, title: String(l.name ?? `Lektion ${l.id}`), published: l.active !== false, body: `*The content of this lesson (video, text, files) is hosted by systeme.io – the API merely provides the structure. Please insert it here.*${delay ? `

*In systeme.io, it is unlocked ${delay} day${delay === 1 ? '' : 's'} after the previous lesson.*` : ''}` };
                }),
            }));
          records.push({ kind: 'course', ext: `c:${c.id}`, title: String(c.name ?? `Kurs ${c.id}`), description: stripHtml(c.description ?? ''), modules });
        }
        yield { records, cursor: pg.next };
      }
      if (noted) ctx.warn('Courses: systeme.io provides modules and lessons with titles and a sequence, but not the content – you’ll need to add your own videos, text and files (there’s a note in each lesson).');
    },
  },
  {
    id: 'enrollments',
    label: 'Course enrolments',
    part: 'students',
    async *run(ctx): AsyncGenerator<Batch> {
      for await (const pg of pages(ctx.http, '/school/enrollments', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records: REnrollment[] = pg.items
          .filter((e) => e.active !== false && e.course?.id && e.contact?.id)
          .map((e) => ({ kind: 'enrollment', ext: `e:${e.id}`, course: `c:${e.course.id}`, contact: `c:${e.contact.id}`, email: e.contact.email, enrolled_at: toIso(e.contact.registeredAt) }));
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'memberships',
    label: 'Community memberships',
    part: 'students',
    async *run(ctx): AsyncGenerator<Batch> {
      const communities = await names(ctx, '/community/communities');
      for await (const pg of pages(ctx.http, '/community/memberships', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records: RMembership[] = pg.items
          .filter((m) => m.contact?.id)
          .map((m) => ({ kind: 'membership', contact: `c:${m.contact.id}`, tags: [`Community: ${m.community?.name ?? communities.get(String(m.community?.id)) ?? 'systeme.io'}`] }));
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'newsletters',
    label: 'Newsletter → Templates',
    part: 'templates',
    async *run(ctx): AsyncGenerator<Batch> {
      for await (const pg of pages(ctx.http, '/mailing/newsletters', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records: RTemplate[] = [];
        for (const n of pg.items) {
          const d: Json = await ctx.http.get(`/mailing/newsletters/${n.id}`);
          const c: Json = d.content ?? n.content ?? {};
          const subject = String(c.subject ?? `Newsletter ${n.id}`);
          if (!c.bodyHtml) ctx.warn(`The “${clip(subject, 60)}” newsletter was created in the visual editor – the API does not provide any HTML for this; the template is empty`);
          records.push({ kind: 'template', ext: `n:${n.id}`, name: subject, subject, html: c.bodyHtml ? String(c.bodyHtml) : '', note: c.previewText ? `Vorschautext: ${c.previewText}` : undefined });
        }
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'campaigns',
    label: 'Email threads → Workflow drafts',
    part: 'automations',
    async *run(ctx): AsyncGenerator<Batch> {
      for await (const pg of pages(ctx.http, '/mailing/campaigns', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records = [];
        for (const camp of pg.items) {
          const list = (await everything(ctx.http, `/mailing/campaigns/${camp.id}/steps`, ctx)).slice().sort((a, b) => Number(a.state?.position ?? 0) - Number(b.state?.position ?? 0));
          const out: Json[] = [];
          const warnings: string[] = ['In systeme.io, an automation rule triggers this sequence – please link it to the relevant workflow template (“Rule …”)'];
          for (const s of list) {
            const d: Json = await ctx.http.get(`/mailing/campaign-steps/${s.id}`);
            const delay = d.activation?.delay;
            if (out.length && delay?.value) out.push(waitFor(delay.value, delay.unit));
            else if (out.length) out.push(waitFor(1, 'day'));
            else if (delay?.value) out.push(waitFor(delay.value, delay.unit));
            const subject = String(d.content?.subject ?? s.content?.subject ?? `Email ${out.length + 1}`);
            const m = mailStep('systeme.io', subject, d.content?.bodyHtml, (t) => convertMergeTags('systeme', t).text);
            if (m.missing) warnings.push(`Email “${clip(subject, 60)}” in the visual editor: the API does not return HTML – please re-enter the text`);
            if (d.state?.isActive === false || s.state?.isActive === false) warnings.push(`The email address “${clip(subject, 60)}” was disabled in systeme.io`);
            if (d.activation?.sendAtLocalTime) warnings.push(`The email “${clip(subject, 60)}” was sent at ${d.activation.sendAtLocalTime} local time – please check the send time`);
            out.push(m.step);
          }
          if (!list.length) out.push({ type: 'add_note', body: `The “${clip(camp.name, 80)}” campaign has no emails in systeme.io.` });
          records.push(draft(`k:${camp.id}`, `Sequence: ${camp.name ?? camp.id}`, { type: 'manual' }, out, warnings));
        }
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'rules',
    label: 'Rules → Workflow drafts',
    part: 'automations',
    async *run(ctx): AsyncGenerator<Batch> {
      const tags = await names(ctx, '/tags');
      const courses = await names(ctx, '/school/courses');
      const campaigns = await names(ctx, '/mailing/campaigns');
      const look = { tag: (id: unknown) => tags.get(String(id)), course: (id: unknown) => courses.get(String(id)), campaign: (id: unknown) => campaigns.get(String(id)) };
      for await (const pg of pages(ctx.http, '/automation/rules', ctx, {}, ctx.cursor ? Number(ctx.cursor) : undefined)) {
        const records = [];
        for (const r of pg.items) {
          let full: Json = r;
          try {
            full = await ctx.http.get(`/automation/rules/${r.id}`);
          } catch (e) {
            if (!(e instanceof UmzugError && e.skippable)) throw e;
          }
          records.push(ruleDraft({ ...r, ...full }, look));
        }
        yield { records, cursor: pg.next };
      }
    },
  },
  {
    id: 'funnels',
    label: 'Funnels → Reference list',
    part: 'reference',
    async *run(ctx): AsyncGenerator<Batch> {
      const funnels = await everything(ctx.http, '/funnels', ctx);
      const lines: string[] = ['# Funnels from systeme.io', '', `As of ${new Date().toISOString().slice(0, 10)}. This list is a **reminder**: the systeme.io API does not provide the funnel pages or their design; they must be rebuilt in HyperLevel. Names, steps and URLs are listed here so that nothing is forgotten – and so that redirects can be set up before the old account is closed.`, ''];
      if (!funnels.length) lines.push('_There are no funnels in the account._');
      for (const f of funnels) {
        lines.push(`## ${cell(f.name) || `Funnel ${f.id}`}${f.isActive === false ? ' (inactive)' : ''}`, '');
        let list: Json[] = [];
        try {
          list = (await everything(ctx.http, `/funnels/${f.id}/steps`, ctx)).slice().sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0));
        } catch (e) {
          if (!(e instanceof UmzugError && e.skippable)) throw e;
          lines.push(`_Steps illegible: ${cell(e.message)}_`, '');
          continue;
        }
        if (!list.length) lines.push('_No steps._', '');
        else {
          lines.push('| # | Step | Type | Address |', '| --- | --- | --- | --- |');
          list.forEach((s, i) => lines.push(`| ${i + 1} | ${cell(s.name)} | ${cell(String(s.type ?? '').replace(/_/g, ' '))} | ${cell(s.url) || '–'} |`));
          lines.push('');
        }
        if (f.saleSettingsId) lines.push(`Sales settings in systeme.io: ${cell(f.saleSettingsId)} (for products and prices, see the product list in the move)`, '');
      }
      if (funnels.length) ctx.warn(`Funnels: ${funnels.length} Funnel${funnels.length === 1 ? '' : 's'} as a reference list in the wiki (under ‘Relocation’) – you’ll need to recreate the pages yourself.`);
      yield { records: [{ kind: 'reference', ext: 'funnels', title: 'Funnels from systeme.io', body: lines.join('\n') } satisfies RReference], cursor: undefined };
    },
  },
];

export const SYSTEME: SourceDef = {
  key: 'systeme',
  label: 'systeme.io',
  tagline: 'Contacts with tags and fields, products, courses, access, newsletters, email sequences, rules and the funnel list',
  credentials: [{ key: 'api_key', label: 'API key', secret: true, hint: 'systeme.io → Profile picture → Settings → ‘MCP & API keys’ → ‘Create’' }],
  howto: [
    'In systeme.io, click on your profile picture in the top right-hand corner → ‘Settings’ → ‘MCP & API keys’.',
    'Under ‘Public API keys’, click ‘Create’, give it a name and paste the key here (you can have up to three per account).',
    'Once you’ve moved it, you’ll delete the key there again. It’s read-only – HyperLevel doesn’t make any changes to your systeme.io account.',
  ],
  limits: [
    'Funnel pages and their design – the API only lists names, steps and addresses (these are included in the wiki as a reference list)',
    'The lesson content (videos, texts, files) – the API only provides the structure',
    'Orders, invoices and active subscriptions (remain with the payment provider; you set up new payments in HyperLevel)',
    'Vouchers, booking calendars, SMS templates and newsletters created in the visual editor (the API does not provide HTML for these)',
  ],
  parts: [
    { key: 'contacts', label: 'Contacts, tags and custom fields', on: true, note: 'Addresses that have been unsubscribed, are undeliverable or are still unconfirmed are marked as ‘Do Not Disturb’ plus a tag. The consent record states ‘Imported from systeme.io (existing list)’ along with the sign-up page.' },
    { key: 'products', label: 'Digital products with pricing plans → Products', on: true, note: 'Monthly and annual figures are shown directly; other timeframes, trial periods and limited subscriptions are indicated in the report.' },
    { key: 'courses', label: 'Courses with modules and lessons (draft)', on: true, note: 'Just the structure – the API does not provide the lesson content.' },
    { key: 'students', label: 'Course enrolments and community memberships', on: true, note: 'New members are added to contacts; community membership is set to ‘Community: …’.' },
    { key: 'templates', label: 'Newsletter → Email templates', on: true },
    { key: 'automations', label: 'Email sequences and rules → Workflow drafts (please check)', on: false, note: 'Common triggers and actions are translated; the rest are noted down as they are.' },
    { key: 'reference', label: 'Funnels → Referenzliste im Wiki', on: true, note: 'Names, steps and addresses – a handy guide to building from scratch.' },
  ],
  exports: [{ key: 'contacts', label: 'Export contacts (CSV)', accept: ['.csv'], describe: 'Contacts → Export (CSV). Without the API, you’ll get contacts and tags, but not products, courses or access rights.', part: 'contacts' }],
  http,
  async connect(creds, deps): Promise<Account> {
    const h = http(creds, {}, deps);
    await h.get('/contacts', { limit: 10 });
    let account = '';
    try {
      const j = await h.get('/domains', { limit: 100 });
      const list: Json[] = Array.isArray(j?.items) ? j.items : [];
      const main = list.find((d) => d.type === 'platform_subdomain') ?? list.find((d) => d.default) ?? list[0];
      account = String(main?.name ?? '').toLowerCase();
    } catch (e) {
      if (!(e instanceof UmzugError && e.skippable)) throw e;
    }
    if (!/^[a-z0-9.-]{3,120}$/.test(account)) account = `key-${createHash('sha256').update(String(creds.api_key ?? '')).digest('hex').slice(0, 10)}`;
    return { account, label: account.startsWith('key-') ? 'systeme.io account' : account, meta: {} };
  },
  describe: (h, parts) => describe(h, parts),
  steps: (parts) => steps().filter((s) => parts.includes(s.part)),
};
