import { asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import { HttpError, redirect, type RawResult } from '../core/http.js';
import { hashPasswordAsync, id, normalizeEmail, now, sha256, token } from '../core/util.js';
import { ALL_AREAS, PLAN_INFO, entitlements, isDisposableEmail, isPlanKey, planIdOf, tenantSlug, type PlanKey } from '../services/cloud.js';
import { ACCEPTED_DOCS } from '../services/cloud-legal.js';
import { businessNote, checkBusiness, type Business } from '../services/cloud-b2b.js';
import { JwksCache, verifyIdToken } from '../services/jose.js';
import { buildAuthorizeUrl, fetchJson, type Fetcher } from '../services/oidc.js';
import { exchangeCode as oauthExchange, pkcePair } from '../services/oauth.js';
import { identityFromClaims, socialEndpoints, socialIssuerCheck } from '../services/social-login.js';
import { applySnapshot, validateSnapshot } from '../services/snapshots.js';
import type { Interval } from '../services/saas.js';
import { createLocation, startSession } from './core.js';
import { betterAuthOf } from './better-auth.js';
import { clientConfig } from './oauth-connect.js';
import {
  appLink,
  cloudEnabled,
  cloudSettings,
  fmtDay,
  grantOwnerHr,
  legalCurrent,
  logCloudEvent,
  recordAcceptance,
  sendCloudMail,
  starterContent,
  tenantById,
  type Tenant,
} from './cloud.js';
import { formTokenOk, formToken, pageCtx, pricingData, servePage } from './cloud-pages.js';
import { messagePage, signupPage, type SignupData } from '../services/cloud-pages.js';
import { fetchSubscription, fromStripeSub, logSaasEvent, planById, saasStripe, stripeKeyOf, upsertSubscription } from './saas.js';

/**
 * Self-serve signup of the hosted service. /start → e-mail verification (or Google, which verifies it) → Stripe Checkout
 * (a subscription with a trial; or none when the operator lets trials start without a card) → the tenant is
 * provisioned the moment Stripe confirms (webhook or the customer's return, whichever comes first) → the browser that
 * signed up is logged in and lands in /app. Abuse protection without a captcha: honeypot, a time token, a per-address
 * and per-mail rate limit, an optional disposable-mail blocklist. Acceptance of AGB, AVV and Datenschutz is stored with
 * the document versions.
 *
 * No account before the address is proven, and no password from before the proof (pre-hijack, docs/security-review-2026-10.md O-1):
 * the form's password only counts when the verification link is opened in the browser that sent the form (a cookie binds them);
 * in any other browser the link asks for the password itself. The first verification claims the link (afterwards it only goes on in
 * the browser that verified) and closes every other open sign-up for the address – their links, passwords and browser bindings die.
 *
 * Waitlist mode (PGHL_CLOUD_WAITLIST=1, or no Stripe key): modules/cloud-waitlist.ts wraps POST /start, the verification link and the
 * Google return and refuses them with 403 before anything here runs; GET /start shows the waitlist form (modules/cloud-pages.ts).
 */

const COOKIE = 'pghl_cloud';
const VERIFY_HOURS = 24;

interface Signup {
  id: string;
  plan_key: PlanKey;
  interval: Interval;
  company: string;
  name: string;
  email: string;
  password_hash: string;
  google_sub: string;
  coupon: string;
  legal: string;
  verify_hash: string;
  verified_at: string | null;
  browser_hash: string;
  google_state: string;
  google_verifier: string;
  google_nonce: string;
  status: string;
  session_id: string | null;
  tenant_id: string | null;
  location_id: string | null;
  user_id: string | null;
  error: string;
  ip: string;
  created_at: string;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

export const cloudSignupModule: Module = {
  name: 'cloud-signup',
  register(app) {
    if (!cloudEnabled(app)) return;
    const { db, router } = app;
    /** Per-address throttles (signups per hour, mails to one address, verification clicks). */
    const hits = new Map<string, number[]>();
    function throttled(key: string, max: number, windowMs = 60 * 60_000): boolean {
      const t = Date.now();
      const list = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      list.push(t);
      hits.set(key, list);
      if (hits.size > 20_000) hits.clear();
      return list.length > max;
    }
    Object.assign(app.services.cloud, { resetLimits: () => hits.clear() });

    const checkMail = async (title = 'Please check your inbox') =>
      servePage(messagePage((await pageCtx(app)), { title, text: 'We’ve sent you an email. Click on the link in the email to confirm your email address – you’ll then be taken straight to the next step. The link is valid for 24 hours.', action: ['/cloud', 'Back to the prices'] }));
    const message = async (title: string, text: string, status = 200, o: { action?: [string, string]; head?: string; error?: string; method?: { action: string; label: string; passwords?: boolean } } = {}) => servePage(messagePage((await pageCtx(app)), { title, text, ...o }), status);

    // --- Stripe: the Checkout of a verified signup -----------------------------------------------------------------
    /** A promotion code of the operator's Stripe account, or null when it does not exist / is not active. */
    async function promotion(code: string): Promise<string | null> {
      if (!code || !(await stripeKeyOf(app))) return null;
      try {
        const r = await saasStripe(app, 'GET', '/v1/promotion_codes', { code, active: true, limit: 1 });
        return r?.data?.[0]?.id ?? null;
      } catch {
        return null;
      }
    }

    async function createCheckout(signup: Signup): Promise<string> {
      const s = (await cloudSettings(app));
      const plan = (await planById(app, planIdOf(signup.plan_key)));
      if (!plan) throw new Error('Rate not found');
      const price = await app.services.saasPriceId(plan, signup.interval);
      const base = app.baseUrl();
      const meta = { cloud_signup_id: signup.id, plan_id: plan.id, plan_key: signup.plan_key, interval: signup.interval };
      const promo = await promotion(signup.coupon);
      const params: Record<string, any> = {
        mode: 'subscription',
        line_items: [{ price, quantity: 1 }],
        customer_email: signup.email,
        client_reference_id: signup.id,
        success_url: `${base}/start/done?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/start?plan=${signup.plan_key}&interval=${signup.interval}&canceled=1`,
        metadata: meta,
        subscription_data: { metadata: meta, ...(s.trial_days > 0 ? { trial_period_days: s.trial_days } : {}) },
        billing_address_collection: 'required',
        locale: 'de',
        ...(promo ? { discounts: [{ promotion_code: promo }] } : { allow_promotion_codes: true }),
        ...(s.stripe_tax ? { automatic_tax: { enabled: true } } : {}),
        ...(s.tax_id_collection ? { tax_id_collection: { enabled: true } } : {}),
      };
      const session = await saasStripe(app, 'POST', '/v1/checkout/sessions', params);
      if (!session?.id || !session?.url) throw new HttpError(502, 'Stripe has not provided a payment page');
      await db.run(`UPDATE cloud_signups SET session_id = ?, status = 'checkout' WHERE id = ?`, session.id, signup.id);
      return String(session.url);
    }

    // --- provisioning --------------------------------------------------------------------------------------------------
    /** Tenant, sub-account, owner login, subscription row, acceptances – all or nothing. */
    async function provision(signup: Signup, stripe: { sub?: any; subId?: string; customer?: string } | null) {
      const s = (await cloudSettings(app));
      const plan = (await planById(app, planIdOf(signup.plan_key)));
      if (!plan) throw new Error('Rate not found');
      // Never an account for an address nobody has proven (e-mail link or Google).
      if (!signup.verified_at) throw new Error('The email address has not yet been confirmed');
      const out = (await db.tx(async () => {
        if ((await db.get('SELECT id FROM users WHERE email = ?', signup.email))) throw new Error('An account already exists for this email address');
        const taken = new Set((await db.all<{ slug: string }>('SELECT slug FROM cloud_tenants')).map((r) => r.slug));
        const slug = tenantSlug(signup.company, (x) => taken.has(x));
        const settings: Record<string, any> = { email: { provider: 'log' }, sms: { provider: 'log' } };
        if (s.cloud_domain) settings.branding = { app_domain: `${slug}.${s.cloud_domain}` };
        const loc = await createLocation(db, signup.company, 'Europe/Berlin', { email: signup.email, settings });
        const snap = s.default_snapshot_id ? (await db.get('SELECT * FROM snapshots WHERE id = ?', s.default_snapshot_id)) : undefined;
        let snapped = false;
        if (snap) {
          try {
            const data = validateSnapshot(JSON.parse(snap.data));
            if (data.pipelines.length) await db.run('DELETE FROM pipelines WHERE location_id = ?', loc.id);
            await applySnapshot(app, loc.id, data, { activateWorkflows: false });
            snapped = true;
          } catch (e) {
            await logSaasEvent(app, loc.id, 'snapshot_failed', (e as Error).message);
          }
        }
        if (!snapped) await starterContent(app, loc.id);
        const userId = id();
        await db.insert('users', { id: userId, email: signup.email, name: signup.name || signup.company, password_hash: signup.password_hash || `!unset-${token(12)}`, role: 'member', locations: [loc.id], permissions: ALL_AREAS, created_at: now(), password_set: signup.password_hash ? 1 : 0 });
        await grantOwnerHr(app, loc.id, userId);
        if (signup.google_sub) await db.insert('auth_identities', { id: id(), user_id: userId, provider: 'google', subject: signup.google_sub, email: signup.email, name: signup.name, created_at: now(), last_login_at: now() });
        const tid = id();
        const trialEnd = !stripe && s.trial_days > 0 ? new Date(Date.now() + s.trial_days * 864e5).toISOString() : null;
        await db.insert('cloud_tenants', { id: tid, name: signup.company, slug, email: signup.email, location_id: loc.id, owner_user_id: userId, coupon: signup.coupon, trial_started_at: s.trial_days > 0 ? now() : null, created_at: now(), updated_at: now() });
        await db.insert('cloud_locations', { location_id: loc.id, tenant_id: tid, role: 'primary', created_at: now() });
        await db.insert('cloud_members', { user_id: userId, tenant_id: tid, role: 'owner', all_locations: 1, created_at: now() });
        const fields = stripe?.sub
          ? await fromStripeSub(app, stripe.sub)
          : stripe
            ? { billing: 'stripe' as const, status: s.trial_days > 0 ? ('trialing' as const) : ('active' as const), stripe_subscription: stripe.subId ?? '', stripe_customer: stripe.customer ?? '' }
            : { billing: 'manual' as const, status: s.trial_days > 0 ? ('trialing' as const) : ('active' as const), trial_end: trialEnd, current_period_end: trialEnd };
        await upsertSubscription(app, { ...fields, interval: signup.interval, location_id: loc.id, plan_id: plan.id, email: signup.email });
        await recordAcceptance(app, { signupId: signup.id, tenantId: tid, userId, ip: signup.ip, versions: JSON.parse(signup.legal || '{}') });
        const b2b = (JSON.parse(signup.legal || '{}') as { b2b?: Business }).b2b;
        if (b2b) await logCloudEvent(app, tid, 'b2b_confirmed', businessNote(b2b));
        await db.run(`UPDATE cloud_signups SET status = 'done', tenant_id = ?, location_id = ?, user_id = ?, password_hash = '', completed_at = ?, error = '' WHERE id = ?`, tid, loc.id, userId, now(), signup.id);
        await logCloudEvent(app, tid, 'provisioned', `${signup.company} · ${PLAN_INFO[signup.plan_key].name} (${signup.interval === 'year' ? 'jährlich' : 'monatlich'}${stripe ? '' : ', ohne Zahlungsmittel'})`);
        if (s.trial_days > 0) await logCloudEvent(app, tid, 'trial_started', `${s.trial_days} Tage`);
        else await logCloudEvent(app, tid, 'subscribed', PLAN_INFO[signup.plan_key].name);
        return { tid, loc, userId };
      }));
      const ba = betterAuthOf(app);
      if (ba) {
        const user = await db.get('SELECT * FROM users WHERE id = ?', out.userId);
        if (user) await ba.syncLegacyUser(user);
        await ba.syncOrganizations();
      }
      await app.services.audit?.({ action: 'cloud.provisioned', summary: `${signup.company} (${signup.plan_key})`, userId: out.userId, locationId: out.loc.id, actor: 'Cloud-Anmeldung' });
      return out;
    }

    async function welcome(tid: string, signup: Signup) {
      const t = (await tenantById(app, tid)) as Tenant;
      const sub = (await db.get<{ trial_end: string | null }>('SELECT trial_end FROM saas_subscriptions WHERE location_id = ?', t.location_id));
      const list = ['Add company details: Settings → Company', 'Set up email sending: Settings → Email & SMS', 'Create or import your first contacts', 'Opening the Academy: short tours for every area'];
      if (entitlements(signup.plan_key, (await cloudSettings(app))).users !== 1) list.push('Inviting colleagues: Settings → Cloud account → Team');
      if (signup.plan_key === 'agency') list.push('Set up your own branding and create your first customer account: Settings → Cloud Account');
      return sendCloudMail(app, 'welcome', signup.email, { name: signup.name, company: signup.company, plan: PLAN_INFO[signup.plan_key].name, trial_end: sub?.trial_end ? fmtDay(sub.trial_end) : '', link: appLink(app, '/app'), checklist: list }, { tenantId: tid, dedupe: 'welcome' });
    }

    /** Stripe confirmed a Checkout (webhook or the customer's return). Safe to call twice. */
    async function completeSignup(session: any) {
      const signup = (await db.get<Signup>('SELECT * FROM cloud_signups WHERE id = ?', String(session?.metadata?.cloud_signup_id ?? '')));
      if (!signup) return { handled: 'unknown_signup' };
      if (signup.status === 'done') return { handled: 'duplicate', locationId: signup.location_id };
      if (session.status && session.status !== 'complete') return { handled: 'not_complete' };
      if (!(await db.run(`UPDATE cloud_signups SET status = 'provisioning', session_id = COALESCE(session_id, ?) WHERE id = ? AND status IN ('pending', 'verified', 'checkout', 'failed')`, session.id ?? null, signup.id)).changes) return { handled: 'in_progress' };
      const subObj = session.subscription && typeof session.subscription === 'object' ? session.subscription : null;
      const subId = String(subObj?.id ?? session.subscription ?? '');
      const customer = String(typeof session.customer === 'object' ? (session.customer?.id ?? '') : (session.customer ?? ''));
      try {
        const sub = subObj ?? (subId ? await fetchSubscription(app, subId) : null);
        const r = (await provision(signup, { sub, subId, customer }));
        await welcome(r.tid, signup);
        return { handled: 'account_created', locationId: r.loc.id, userId: r.userId };
      } catch (e) {
        const msg = (e as Error).message.slice(0, 300);
        await db.run(`UPDATE cloud_signups SET status = 'failed', error = ? WHERE id = ?`, msg, signup.id);
        await logCloudEvent(app, null, 'provision_failed', `${signup.company} <${signup.email}>: ${msg}`);
        // Never leave a customer paying for an account that does not exist.
        if (subId && (await stripeKeyOf(app))) await saasStripe(app, 'DELETE', `/v1/subscriptions/${encodeURIComponent(subId)}`).catch(() => undefined);
        throw e;
      }
    }
    app.services.cloudCompleteSignup = completeSignup;

    /** The signup is verified: pay (Stripe) or – a trial without card – start at once. */
    async function continueSignup(signup: Signup): Promise<RawResult> {
      const s = (await cloudSettings(app));
      const needsStripe = s.card_required || s.trial_days === 0;
      if (needsStripe) {
        if (!(await stripeKeyOf(app))) {
          await logCloudEvent(app, null, 'signup_blocked', 'Stripe has not been set up (Agency → SaaS → Settings)');
          return message('Payment not possible', 'Online payment is currently not available. Please contact the provider.', 503);
        }
        try {
          return redirect(await createCheckout(signup), 303);
        } catch (e) {
          await db.run(`UPDATE cloud_signups SET status = 'failed', error = ? WHERE id = ?`, (e as Error).message.slice(0, 300), signup.id);
          return message('Payment is not possible at the moment', (e as Error).message, 502, { action: ['/cloud', 'Back'] });
        }
      }
      if (!(await db.run(`UPDATE cloud_signups SET status = 'provisioning' WHERE id = ? AND status IN ('pending', 'verified', 'failed')`, signup.id)).changes) return redirect(`/start/done?s=${signup.id}`, 303);
      try {
        const r = (await provision(signup, null));
        await welcome(r.tid, signup);
      } catch (e) {
        await db.run(`UPDATE cloud_signups SET status = 'failed', error = ? WHERE id = ?`, (e as Error).message.slice(0, 300), signup.id);
        return message('That didn’t work out', (e as Error).message, 409, { action: ['/app', 'To register'] });
      }
      return redirect(`/start/done?s=${signup.id}`, 303);
    }

    // --- the form -------------------------------------------------------------------------------------------------------
    router.post('/start', 'public', async (ctx) => {
      const s = (await cloudSettings(app));
      const b = ctx.body ?? {};
      const via = b.via === 'google' ? 'google' : 'email';
      const val = (k: string, max = 200) => String(b[k] ?? '').trim().slice(0, max);
      const values = { plan: val('plan', 20), interval: val('interval', 10) === 'year' ? 'year' : 'month', company: val('company', 130), name: val('name', 130), email: normalizeEmail(val('email', 210)), coupon: val('coupon', 70), vat_id: val('vat_id', 30), business: b.business ? '1' : '' };
      const fail = async (error: string, status = 400) => {
        const d: SignupData = { ...(await pricingData(app)), values, error, token: formToken(app), google: !!(await googleReady()) };
        return servePage(signupPage((await pageCtx(app)), d), status);
      };
      if (!s.signup_open) return fail('New registrations are currently on hold.', 503);
      // Bots fill the hidden field: answer like a success, do nothing.
      if (String(b.website ?? '').trim()) return (await checkMail());
      if (!isPlanKey(values.plan)) return fail('Please select a tariff.');
      if (values.company.length < 2 || values.company.length > 120) return fail('Please enter the company name (2 to 120 characters).');
      if (values.name.length > 120) return fail('The name is too long.');
      // B2B only (cloud settings, default on): a VAT ID or the confirmation of ordering as a business.
      const business = checkBusiness(b, s.b2b_only);
      if (business.error) return fail(business.error);
      if (via === 'email') {
        if (!EMAIL.test(values.email)) return fail('Please enter a valid email address.');
        if (s.block_disposable && isDisposableEmail(values.email, s.extra_blocked_domains)) return fail('Disposable email addresses are not permitted – please use your real email address.');
      }
      const password = String(b.password ?? '');
      if (via === 'email' && (password.length < 8 || password.length > 200)) return fail('The password must be between 8 and 200 characters long.');
      for (const doc of ACCEPTED_DOCS) if (!b[doc]) return fail('Please accept the Terms and Conditions and the General Terms and Conditions of Carriage, and confirm that you have read the Privacy Policy.');
      if (values.coupon && !/^[A-Za-z0-9_-]{1,60}$/.test(values.coupon)) return fail('The voucher code is invalid.');
      // The time token comes after the field checks: someone who sends the empty form at once sees what is missing, not "too fast".
      // An incomplete form changes nothing; every submission that would sign up (or go on to Google) still needs a valid token.
      if (!formTokenOk(app, String(b.t ?? ''))) return fail('That was too quick, or the page is out of date – please submit it again.');
      if (throttled(`start:${ctx.ip}`, s.signups_per_ip_hour)) return fail('Too many attempts from this address – please try again in an hour.', 429);
      if (values.coupon && (await stripeKeyOf(app)) && !(await promotion(values.coupon))) return fail('The voucher code is unknown or has expired.');
      // The business confirmation rides along with the accepted versions (recordAcceptance reads only the documents).
      const legal = { ...Object.fromEntries((await asyncMap(ACCEPTED_DOCS, async (d) => [d, (await legalCurrent(app, d)).version]))), ...(business.data ? { b2b: business.data } : {}) };
      const base = { id: id(), plan_key: values.plan, interval: values.interval, company: values.company, name: values.name, coupon: values.coupon, legal: JSON.stringify(legal), ip: ctx.ip, created_at: now() };

      if (via === 'google') {
        if (!(await googleReady())) return fail('Sign-in with Google has not been set up.');
        const browser = token(24);
        const state = token(24);
        const nonce = token(24);
        const { verifier, challenge } = pkcePair();
        await db.insert('cloud_signups', { ...base, email: '', browser_hash: sha256(browser), google_state: sha256(state), google_verifier: verifier, google_nonce: nonce, status: 'pending' });
        ctx.setCookie(COOKIE, browser, { maxAge: 24 * 3600 });
        const cfg = (await clientConfig(app, 'google'))!;
        const ep = socialEndpoints('google');
        return redirect(buildAuthorizeUrl(ep.authorize, { clientId: cfg.client_id, redirectUri: `${app.baseUrl()}/start/google/callback`, scope: ep.scope, state, nonce, challenge, extra: ep.extra }), 303);
      }

      // Same answer whether or not the address has an account (same cookie, same hashing work): nobody can probe for customers.
      // The cookie binds the form's password to this browser – the link opened anywhere else asks for a password of its own.
      const browser = token(24);
      ctx.setCookie(COOKIE, browser, { maxAge: VERIFY_HOURS * 3600 });
      const passwordHash = await hashPasswordAsync(password);
      if ((await db.get('SELECT id FROM users WHERE email = ?', values.email))) {
        if (!throttled(`exists:${values.email}`, 2)) await sendCloudMail(app, 'account_exists', values.email, { link: appLink(app, '/app') });
        return (await checkMail());
      }
      const recent = Number((await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM cloud_signups WHERE email = ? AND created_at > ?`, values.email, new Date(Date.now() - 3600_000).toISOString()))?.n ?? 0);
      if (recent >= 3) return (await checkMail());
      const verify = token(32);
      await db.insert('cloud_signups', { ...base, email: values.email, password_hash: passwordHash, browser_hash: sha256(browser), verify_hash: sha256(verify), status: 'pending' });
      await sendCloudMail(app, 'verify', values.email, { name: values.name, company: values.company, link: appLink(app, `/start/verify/${verify}`) });
      return (await checkMail());
    });

    // --- e-mail verification: a button, not a GET with side effects (mail scanners open links) ----------------------
    const byVerify = async (t: string): Promise<Signup | undefined> => (/^[A-Za-z0-9_-]{20,100}$/.test(t) ? (await db.get<Signup>('SELECT * FROM cloud_signups WHERE verify_hash = ?', sha256(t))) : undefined);
    const stale = (s: Signup) => new Date(s.created_at).getTime() < Date.now() - VERIFY_HOURS * 3600_000;
    const expired = () => message('Link abgelaufen', 'This link is no longer valid. Please try logging in again.', 410, { action: ['/start', 'Neu anmelden'] });
    /** The browser that sent the form (before the proof) or that verified (after it). */
    const ownBrowser = (ctx: { cookies: Record<string, string> }, s: Signup) => !!s.browser_hash && !!ctx.cookies[COOKIE] && sha256(ctx.cookies[COOKIE]) === s.browser_hash;
    const used = () => message('Link schon benutzt', 'This email address has already been verified. You can only continue in the browser in which it was verified – or you can start the registration process again.', 410, { action: ['/start', 'Neu anmelden'] });
    /** The verification page: the form's password counts only in the browser that sent the form; anywhere else the person sets it here. */
    const verifyPage = (t: string, s: Signup, own: boolean, error = '', status = 200) =>
      own && s.password_hash
        ? message('Fast geschafft', `Please confirm that ${s.email} belongs to you – we’ll then set up “${s.company}”.`, status, { error, method: { action: `/start/verify/${t}`, label: 'Confirm your email address and continue' } })
        : message('Fast geschafft', `Please confirm that ${s.email} belongs to you and set your password – we will then set up “${s.company}”. Any password previously entered on the registration form will not be accepted.`, status, { error, method: { action: `/start/verify/${t}`, label: 'Save password and continue', passwords: true } });
    /** Every other open sign-up for the address dies with the first verification: links, passwords and browser bindings. Those already at Stripe stay – provisioning refuses a second account and cancels their subscription. */
    const closeOthers = async (email: string, keep: string) =>
      (await db.run(`UPDATE cloud_signups SET status = 'superseded', password_hash = '', verify_hash = '', browser_hash = '', google_state = '', error = 'Durch eine spätere Bestätigung der Adresse ersetzt' WHERE email = ? AND id <> ? AND status IN ('pending', 'verified', 'failed') AND session_id IS NULL`, email, keep));

    router.get('/start/verify/:token', 'public', async (ctx) => {
      const s = (await byVerify(ctx.params.token));
      if (!s || stale(s) || s.status === 'superseded') return expired();
      if (s.status === 'done') return message('Your account is already set up', 'You’ve already confirmed this address. Just log in.', 200, { action: ['/app', 'To register'] });
      const own = ownBrowser(ctx, s);
      if (s.verified_at) return own ? message('Address confirmed', 'It picks up where you left off.', 200, { method: { action: `/start/verify/${ctx.params.token}`, label: 'Weiter' } }) : used();
      return verifyPage(ctx.params.token, s, own);
    });
    router.post('/start/verify/:token', 'public', async (ctx) => {
      if (throttled(`verify:${ctx.ip}`, 30)) return message('Zu viele Versuche', 'Please wait a few minutes.', 429);
      const s = (await byVerify(ctx.params.token));
      if (!s || stale(s) || s.status === 'superseded') return expired();
      if (s.status === 'done') return message('Your account is already set up', 'Melde dich einfach an.', 200, { action: ['/app', 'To register'] });
      if ((await db.get('SELECT id FROM users WHERE email = ?', s.email))) return message('There is already an account for this address', 'Please log in.', 409, { action: ['/app', 'To register'] });
      const own = ownBrowser(ctx, s);
      // Verified before (e.g. the payment page failed): only the browser that verified goes on – nobody else can reuse the link.
      if (s.verified_at) return own ? continueSignup(s) : used();
      let passwordHash = s.password_hash;
      if (!own || !passwordHash) {
        const b = ctx.body ?? {};
        const pw = String(b.password ?? '');
        if (pw.length < 8 || pw.length > 200) return verifyPage(ctx.params.token, s, false, 'The password must be between 8 and 200 characters long.', 400);
        if (pw !== String(b.password2 ?? '')) return verifyPage(ctx.params.token, s, false, 'The two passwords are not the same.', 400);
        passwordHash = await hashPasswordAsync(pw);
      }
      // Claim the link: of two parallel clicks only one verifies (and sets the password).
      const browser = token(24);
      if (!(await db.run(`UPDATE cloud_signups SET verified_at = ?, browser_hash = ?, password_hash = ?, status = 'verified' WHERE id = ? AND verified_at IS NULL AND status = 'pending'`, now(), sha256(browser), passwordHash, s.id)).changes) return used();
      await closeOthers(s.email, s.id);
      ctx.setCookie(COOKIE, browser, { maxAge: 24 * 3600 });
      return continueSignup((await db.get<Signup>('SELECT * FROM cloud_signups WHERE id = ?', s.id))!);
    });

    // --- Google: verifies the address itself -------------------------------------------------------------------------
    const googleReady = async () => !!(await clientConfig(app, 'google'));
    app.services.cloudGoogleReady = googleReady;
    const fetcher = (): typeof fetch => app.services.ssoFetch ?? fetch;
    const jwks = new JwksCache((url) => fetchJson(fetcher() as Fetcher, url));

    router.get('/start/google/callback', 'public', async (ctx) => {
      const q = Object.fromEntries(ctx.query);
      const state = String(q.state ?? '');
      const signup = state && state.length < 200 ? (await db.get<Signup>(`SELECT * FROM cloud_signups WHERE google_state = ? AND status = 'pending'`, sha256(state))) : undefined;
      const cookie = ctx.cookies[COOKIE];
      if (!signup || !cookie || sha256(cookie) !== signup.browser_hash || stale(signup)) return message('Anmeldung abgelaufen', 'Please try logging in again.', 400, { action: ['/start', 'Neu anmelden'] });
      await db.run(`UPDATE cloud_signups SET google_state = '' WHERE id = ?`, signup.id);
      if (q.error) return message('Anmeldung abgebrochen', 'You have cancelled the Google sign-in. You can try signing in with your email address and password.', 400, { action: ['/start', 'Back'] });
      try {
        const cfg = (await clientConfig(app, 'google'));
        if (!cfg) throw new Error('The Google app is missing');
        const ep = socialEndpoints('google');
        const t = await oauthExchange(fetcher(), 'google', cfg, { code: String(q.code ?? ''), verifier: signup.google_verifier, redirectUri: `${app.baseUrl()}/start/google/callback`, scopes: ['openid', 'email', 'profile'] });
        if (!t.id_token) throw new Error('Google has not provided an ID token');
        const claims = await verifyIdToken(t.id_token, jwks, ep.jwks!, { issuer: socialIssuerCheck('google'), audience: cfg.client_id, nonce: signup.google_nonce });
        const ident = identityFromClaims('google', claims);
        if (!ident.email || !ident.emailVerified) throw new Error('Google has not provided a verified email address');
        if ((await db.get('SELECT id FROM users WHERE email = ?', ident.email))) return message('There is already an account for this address', `${ident.email} already has an account. Please log in.`, 409, { action: ['/app', 'To register'] });
        await db.run(`UPDATE cloud_signups SET email = ?, name = CASE WHEN name = '' THEN ? ELSE name END, google_sub = ?, verified_at = ?, status = 'verified' WHERE id = ?`, ident.email, ident.name.slice(0, 120), ident.subject, now(), signup.id);
        // Google proved the address: open sign-ups somebody else started for it (with a password of their choosing) end here.
        await closeOthers(ident.email, signup.id);
        return continueSignup((await db.get<Signup>('SELECT * FROM cloud_signups WHERE id = ?', signup.id))!);
      } catch (e) {
        return message('Failed to log in with Google', (e as Error).message.slice(0, 200), 400, { action: ['/start', 'Back'] });
      }
    });

    // --- back from Stripe (or from a trial without card): log the browser that signed up in ---------------------------
    router.get('/start/done', 'public', async (ctx) => {
      const sid = String(ctx.query.get('session_id') ?? '');
      const own = String(ctx.query.get('s') ?? '');
      let signup = /^cs_[A-Za-z0-9_]+$/.test(sid) ? (await db.get<Signup>('SELECT * FROM cloud_signups WHERE session_id = ?', sid)) : /^[A-Za-z0-9]{16}$/.test(own) ? (await db.get<Signup>('SELECT * FROM cloud_signups WHERE id = ?', own)) : undefined;
      if (!signup) return message('Danke!', 'We’ll set up your account. You’ll receive an email shortly.', 200, { action: ['/app', 'To register'] });
      if (sid && ['checkout', 'verified', 'failed'].includes(signup.status)) {
        try {
          const session = await saasStripe(app, 'GET', `/v1/checkout/sessions/${encodeURIComponent(sid)}`, { expand: ['subscription'] });
          if (session?.metadata?.cloud_signup_id === signup.id && session.status === 'complete') await completeSignup(session);
        } catch (e) {
          console.error('[cloud] Check return', (e as Error).message);
        }
        signup = (await db.get<Signup>('SELECT * FROM cloud_signups WHERE id = ?', signup.id))!;
      }
      if (signup.status === 'done') {
        const cookie = ctx.cookies[COOKIE];
        const user = signup.user_id ? (await db.get('SELECT * FROM users WHERE id = ?', signup.user_id)) : undefined;
        if (user && cookie && sha256(cookie) === signup.browser_hash) {
          ctx.setCookie(COOKIE, '', { maxAge: 0 });
          await startSession(ctx, app, user.id);
          await app.services.audit?.({ ctx, action: 'login', summary: `${user.email} (Cloud-Anmeldung)`, userId: user.id, actor: user.name });
          return redirect('/app', 303);
        }
        return message('Your account is ready', `Log in using ${signup.email} – we’ve also sent you an email.`, 200, { action: ['/app', 'To register'] });
      }
      if (signup.status === 'failed') return message('That didn’t work out', signup.error || 'We were unable to create your account. No payment will be taken – please try again or contact the provider.', 409, { action: ['/start', 'Noch einmal'] });
      return message('Just a moment …', 'We are currently confirming your payment and setting up your account. This page will refresh automatically.', 200, { head: '<meta http-equiv="refresh" content="3">' });
    });

    // --- housekeeping: unfinished signups do not stay around ---------------------------------------------------------
    let last = 0;
    app.onTick(async () => {
      if (Date.now() - last < 3600_000) return;
      last = Date.now();
      await db.run(`DELETE FROM cloud_signups WHERE status IN ('pending', 'verified', 'checkout', 'superseded') AND created_at < ?`, new Date(Date.now() - 7 * 864e5).toISOString());
      await db.run(`DELETE FROM cloud_signups WHERE status = 'failed' AND created_at < ?`, new Date(Date.now() - 30 * 864e5).toISOString());
    });

    // --- the operator re-runs a signup whose provisioning failed ---------------------------------------------------------
    router.get('/api/cloud/console/signups', 'admin', async () =>
      (await db.all(`SELECT id, plan_key, interval, company, email, status, error, created_at, completed_at FROM cloud_signups ORDER BY created_at DESC LIMIT 100`)),
    );
    router.post('/api/cloud/console/signups/:id/retry', 'admin', async (ctx) => {
      const s = (await db.get<Signup>('SELECT * FROM cloud_signups WHERE id = ?', ctx.params.id));
      if (!s) throw new HttpError(404, 'Registration not found');
      if (s.status !== 'failed' || !s.session_id) throw new HttpError(400, 'Only unsuccessful registrations for which payment has been made can be repeated');
      const session = await saasStripe(app, 'GET', `/v1/checkout/sessions/${encodeURIComponent(s.session_id)}`, { expand: ['subscription'] });
      return completeSignup(session);
    });
  },
};
