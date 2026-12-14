import { Resolver } from 'node:dns/promises';
import { domainToASCII } from 'node:url';

/**
 * E-Mail-Zustellung prüfen: DNS checks for a sending domain – SPF (one record, ends in an "all", at most 10
 * lookups, contains the provider), DKIM (selector per provider, key present and strong enough), DMARC (record,
 * policy, reports), MX (and a provider's return-path record) – with German fix steps and the records to copy.
 * Pure: the resolver and the provider facts come in as arguments, so tests run without a network.
 */

export type Status = 'ok' | 'warn' | 'fail' | 'unknown';
export type CheckKey = 'spf' | 'dkim' | 'dmarc' | 'mx' | 'return_path';

export interface DnsResolver {
  resolveTxt(name: string): Promise<string[][]>;
  resolveMx(name: string): Promise<{ exchange: string; priority: number }[]>;
  resolveCname(name: string): Promise<string[]>;
  resolve4(name: string): Promise<string[]>;
}

export class DnsFailure extends Error {}

/** The system resolver: missing names are empty answers, everything else (timeouts, SERVFAIL) is a DnsFailure. */
export function systemResolver(): DnsResolver {
  const r = new Resolver({ timeout: 3500, tries: 2 });
  const guard =
    <T>(fn: (n: string) => Promise<T>, empty: T) =>
    async (name: string): Promise<T> => {
      try {
        return await fn(name);
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (code === 'ENODATA' || code === 'ENOTFOUND' || code === 'NXDOMAIN' || code === 'NOTFOUND') return empty;
        throw new DnsFailure(`${code ?? 'DNS'}: ${(e as Error).message}`);
      }
    };
  return { resolveTxt: guard((n) => r.resolveTxt(n), []), resolveMx: guard((n) => r.resolveMx(n), []), resolveCname: guard((n) => r.resolveCname(n), []), resolve4: guard((n) => r.resolve4(n), []) };
}

export interface DnsRecord {
  type: 'TXT' | 'CNAME' | 'MX';
  /** Host as DNS panels want it: "@" for the domain itself, otherwise relative ("_dmarc", "resend._domainkey"). */
  host: string;
  fqdn: string;
  value: string;
  priority?: number;
  note?: string;
}

export interface Check {
  key: CheckKey;
  label: string;
  status: Status;
  summary: string;
  found: string[];
  problems: string[];
  /** What to do, in plain German, in order. */
  steps: string[];
  /** Records to create or change – copyable. */
  records: DnsRecord[];
  /** A recommendation (not part of the overall verdict when it only warns). */
  optional?: boolean;
}

export interface DomainResult {
  domain: string;
  provider: string;
  checked_at: string;
  status: Status;
  summary: string;
  checks: Check[];
  notes: string[];
}

// --- providers ---------------------------------------------------------------------------------------------

export const MAIL_PROVIDER_KEYS = ['ses', 'postmark', 'resend', 'brevo', 'mailgun', 'smtp'] as const;
export type MailProviderKey = (typeof MAIL_PROVIDER_KEYS)[number];

export const PROVIDER_LABELS: Record<MailProviderKey, string> = { ses: 'Amazon SES', postmark: 'Postmark', resend: 'Resend', brevo: 'Brevo', mailgun: 'Mailgun', smtp: 'SMTP (eigener Server)' };
export const isMailProviderKey = (v: unknown): v is MailProviderKey => typeof v === 'string' && (MAIL_PROVIDER_KEYS as readonly string[]).includes(v);

/** Facts the provider's API gave us about this domain (expected records), if the account is connected. */
export interface ProviderFacts {
  /** DKIM records the provider wants: host (FQDN), type, expected value. */
  dkim?: { fqdn: string; type: 'TXT' | 'CNAME'; value: string }[];
  /** Other records of the provider: SPF/return path/verification, as the provider lists them. */
  other?: { fqdn: string; type: 'TXT' | 'CNAME' | 'MX'; value: string; priority?: number; note?: string }[];
  /** The provider's own verdict ("verified"). */
  verified?: boolean;
  note?: string;
}

/** SMTP hosts → their SPF include and DKIM selectors (a hint, never a promise). */
const SMTP_HINTS: [RegExp, { include: string; selectors: string[]; name: string }][] = [
  [/(gmail|google)/i, { include: '_spf.google.com', selectors: ['google'], name: 'Google Workspace' }],
  [/(office365|outlook|microsoft)/i, { include: 'spf.protection.outlook.com', selectors: ['selector1', 'selector2'], name: 'Microsoft 365' }],
  [/(ionos|1und1|1and1)/i, { include: '_spf-eu.ionos.com', selectors: ['s1', 's2'], name: 'IONOS' }],
  [/strato/i, { include: 'spf.strato.de', selectors: ['strato'], name: 'Strato' }],
  [/mailbox\.org/i, { include: 'mailbox.org', selectors: ['mbo0001', 'mbo0002'], name: 'mailbox.org' }],
  [/sendgrid/i, { include: 'sendgrid.net', selectors: ['s1', 's2'], name: 'SendGrid' }],
  [/mailjet/i, { include: 'spf.mailjet.com', selectors: ['mailjet'], name: 'Mailjet' }],
  [/(zoho)/i, { include: 'zoho.eu', selectors: ['zoho', 'zmail'], name: 'Zoho' }],
  [/(all-inkl|kasserver)/i, { include: 'spf.kasserver.com', selectors: ['default'], name: 'all-inkl' }],
];
const PROBE_SELECTORS = ['default', 'mail', 'dkim', 'selector1', 'selector2', 'google', 'k1', 'k2', 's1', 's2', 'smtp', 'mandrill'];

export function smtpHint(host: string | undefined) {
  return host ? SMTP_HINTS.find(([re]) => re.test(host))?.[1] : undefined;
}

export const SPF_INCLUDE: Partial<Record<MailProviderKey, string>> = { postmark: 'spf.mtasv.net', brevo: 'spf.brevo.com', mailgun: 'mailgun.org', ses: 'amazonses.com', resend: 'amazonses.com' };

// --- helpers --------------------------------------------------------------------------------------------------

/** Domain as an ASCII hostname, or undefined when it cannot be a sending domain. */
export function cleanDomain(input: unknown): string | undefined {
  let s = String(input ?? '').trim().toLowerCase();
  s = s.replace(/^[^@]*@/, '').replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, '');
  const a = domainToASCII(s);
  if (!a || a.length > 253 || !/^(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(a)) return undefined;
  if (/^(localhost|example\.(com|org|net)|invalid|test|local)$/i.test(a) || /\.(local|localhost|internal|invalid|test|lan|home|corp)$/i.test(a)) return undefined;
  return a;
}

const SECOND_LEVEL = /^(co|com|org|net|ac|gov|edu|or|ne)\.[a-z]{2}$/;
/** The registrable parent of a subdomain (a heuristic: node ships no public-suffix list). */
export function parentDomain(domain: string): string | undefined {
  const parts = domain.split('.');
  const keep = SECOND_LEVEL.test(parts.slice(-2).join('.')) ? 3 : 2;
  return parts.length > keep ? parts.slice(1).join('.') : undefined;
}

const rel = (fqdn: string, domain: string) => (fqdn === domain ? '@' : fqdn.endsWith(`.${domain}`) ? fqdn.slice(0, -domain.length - 1) : fqdn);
const rec = (domain: string, type: DnsRecord['type'], fqdn: string, value: string, extra: Partial<DnsRecord> = {}): DnsRecord => ({ type, host: rel(fqdn, domain), fqdn, value, ...extra });
const joinTxt = (chunks: string[]) => chunks.join('');

async function txt(r: DnsResolver, name: string): Promise<string[]> {
  return (await r.resolveTxt(name)).map(joinTxt);
}

// --- SPF -----------------------------------------------------------------------------------------------------------

const SPF_TERM = /^([+\-~?]?)(all|include|a|mx|ptr|ip4|ip6|exists|redirect|exp)([:=/].*)?$/i;

/** Number of DNS lookups an SPF record causes (include/redirect followed), capped when it is clearly too many. */
export async function spfLookups(r: DnsResolver, record: string, seen = new Set<string>(), depth = 0, budget = { queries: 0 }): Promise<number> {
  let n = 0;
  for (const raw of record.trim().split(/\s+/).slice(1)) {
    const m = SPF_TERM.exec(raw);
    if (!m) continue;
    const mech = m[2].toLowerCase();
    if (['a', 'mx', 'ptr', 'exists'].includes(mech)) n++;
    if (mech === 'include' || mech === 'redirect') {
      n++;
      const target = (m[3] ?? '').replace(/^[:=]/, '').toLowerCase();
      if (!target || seen.has(target) || depth >= 6 || budget.queries >= 24) continue;
      seen.add(target);
      budget.queries++;
      let inner: string[] = [];
      try {
        inner = (await txt(r, target)).filter((x) => /^v=spf1\b/i.test(x));
      } catch {
        /* a failing include is counted as one lookup, nothing more */
      }
      if (inner[0]) n += await spfLookups(r, inner[0], seen, depth + 1, budget);
    }
  }
  return n;
}

const hasInclude = async (r: DnsResolver, record: string, include: string, depth = 0, seen = new Set<string>()): Promise<boolean> => {
  const want = include.toLowerCase();
  for (const raw of record.trim().split(/\s+/).slice(1)) {
    const m = /^[+\-~?]?(include|redirect)[:=](.+)$/i.exec(raw);
    if (!m) continue;
    const target = m[2].toLowerCase();
    if (target === want) return true;
    if (depth < 4 && !seen.has(target)) {
      seen.add(target);
      try {
        const inner = (await txt(r, target)).find((x) => /^v=spf1\b/i.test(x));
        if (inner && (await hasInclude(r, inner, include, depth + 1, seen))) return true;
      } catch {
        /* ignore */
      }
    }
  }
  return false;
};

/** An SPF record with `include:<x>` added before its closing "all". */
export function mergeSpf(record: string | undefined, include: string): string {
  if (!record) return `v=spf1 include:${include} ~all`;
  const parts = record.trim().split(/\s+/);
  const at = parts.findIndex((p) => /^[+\-~?]?all$/i.test(p));
  const add = `include:${include}`;
  if (parts.includes(add)) return record;
  if (at < 0) return `${record.trim()} ${add} ~all`;
  return [...parts.slice(0, at), add, ...parts.slice(at)].join(' ');
}

const GENERIC_STEPS = (what: string, host: string, type: string) => [
  'Open your domain’s DNS management panel – wherever the domain is registered or where its nameservers are hosted (e.g. with your domain provider or Cloudflare).',
  `Create ${what}: Type ${type}, Host/Name “${host}”, value as copied below (if your provider automatically appends the domain, just enter the short host).`,
  'Save and wait a short while (usually a few minutes, at most a couple of hours), then click on ‘Check again’ here.',
];

async function checkSpf(r: DnsResolver, domain: string, provider: MailProviderKey, facts: ProviderFacts | undefined, smtpHost: string | undefined): Promise<Check> {
  const c: Check = { key: 'spf', label: 'SPF', status: 'ok', summary: '', found: [], problems: [], steps: [], records: [] };
  const all = (await txt(r, domain)).filter((x) => /^v=spf1\b/i.test(x));
  c.found = all;
  const include = SPF_INCLUDE[provider] ?? smtpHint(smtpHost)?.include;
  // SES and Resend send with their own return-path domain: the SPF that counts is on that subdomain, not on the main domain.
  const subdomainOnly = provider === 'ses' || provider === 'resend';
  if (!all.length) {
    c.status = 'fail';
    c.summary = 'No SPF entry found';
    c.problems.push('Without SPF, recipients cannot verify whether your provider is authorised to send emails on behalf of this domain – Gmail and Yahoo filter out such emails.');
    const value = subdomainOnly ? 'v=spf1 ~all' : mergeSpf(undefined, include ?? 'DEIN-ANBIETER.example');
    c.records.push(rec(domain, 'TXT', domain, value, include ? undefined : { note: 'Replace YOUR-PROVIDER.example with your email provider’s record (you’ll find this in their help section under ‘SPF’).' }));
    c.steps = GENERIC_STEPS('a TXT record', '@', 'TXT');
    return c;
  }
  if (all.length > 1) {
    c.status = 'fail';
    c.summary = `${all.length} SPF entries – exactly one is permitted`;
    c.problems.push('Having multiple SPF records renders the SPF invalid (‘permerror’). Combine them into a single record.');
    const merged = all.flatMap((x) => x.split(/\s+/).slice(1).filter((p) => /^[+]?(include|a|mx|ip4|ip6)/i.test(p))).filter((p, i, l) => l.indexOf(p) === i);
    c.records.push(rec(domain, 'TXT', domain, `v=spf1 ${merged.join(' ')} ${include && !merged.includes(`include:${include}`) ? `include:${include} ` : ''}~all`.replace(/\s+/g, ' ').trim()));
    c.steps = ['Delete all SPF records (TXT records beginning with ‘v=spf1’) for the domain, leaving just one.', 'Replace the remaining one with the combined value below.', 'Save, wait a moment, then check again.'];
    return c;
  }
  const record = all[0];
  const lookups = await spfLookups(r, record);
  const parts = record.trim().split(/\s+/);
  const allTerm = parts.find((p) => /^[+\-~?]?all$/i.test(p));
  const problems: string[] = [];
  let status: Status = 'ok';
  const lift = (s: Status) => {
    if (s === 'fail' || (s === 'warn' && status === 'ok')) status = s;
  };
  if (lookups > 10) {
    lift('fail');
    problems.push(`The entry triggers ${lookups} DNS queries – 10 are permitted. SPF fails at this point. Remove providers that are no longer in use (include:).`);
  } else if (lookups >= 9) {
    lift('warn');
    problems.push(`The entry triggers ${lookups} with a maximum of 10 DNS queries – any additional provider would cause it to fail.`);
  }
  if (!allTerm) {
    lift('warn');
    problems.push('The entry does not end with ‘~all’ or ‘-all’ – without a closing, it is unclear what should happen to external senders.');
  } else if (/^\+?all$/i.test(allTerm)) {
    lift('fail');
    problems.push('“+all” allows anyone to send messages on your behalf. Change it to “~all” or “-all”.');
  } else if (/^\?all$/i.test(allTerm)) {
    lift('warn');
    problems.push('“?all” is neutral – better to use “~all” (suspicion) or “-all” (rejection).');
  }
  if (parts.some((p) => /^[+\-~?]?ptr/i.test(p))) {
    lift('warn');
    problems.push('The ‘ptr’ mechanism is outdated and slow – remove it.');
  }
  let fixed = record;
  if (include && !subdomainOnly && !(await hasInclude(r, record, include))) {
    lift('warn');
    problems.push(`"include:${include}" is missing – emails via ${PROVIDER_LABELS[provider] ?? 'deinen Anbieter'} may fail the SPF check.`);
    fixed = mergeSpf(record, include);
  }
  if (!allTerm && fixed === record) fixed = `${record.trim()} ~all`;
  c.status = status;
  c.problems = problems;
  c.summary = status === 'ok' ? `SPF OK (${lookups} out of 10 queries)` : problems[0];
  if (subdomainOnly && status === 'ok') c.summary += ` – the outgoing SPF record for ${PROVIDER_LABELS[provider]} is located on a subdomain (see return domain)`;
  if (fixed !== record) {
    c.records.push(rec(domain, 'TXT', domain, fixed, { note: 'Replaces the existing SPF record (do not create an additional one).' }));
    c.steps = ['Open your domain’s DNS management panel and look for the TXT record that begins with “v=spf1”.', 'Replace its value with the one copied below (do not create a second entry).', 'Save, wait a moment, then check again.'];
  }
  void facts;
  return c;
}

// --- DKIM -----------------------------------------------------------------------------------------------------------------

/** Approximate RSA modulus size from the base64 public key (SPKI adds about 38 bytes). */
export function dkimBits(p: string): number {
  const bytes = Math.floor((p.replace(/[^A-Za-z0-9+/]/g, '').length * 3) / 4) - 38;
  return Math.round((bytes * 8) / 256) * 256;
}

interface Probe {
  fqdn: string;
  found: 'key' | 'cname-nokey' | 'revoked' | 'none';
  bits?: number;
  record?: string;
}
async function probeDkim(r: DnsResolver, fqdn: string): Promise<Probe> {
  const records = (await txt(r, fqdn)).filter((x) => /v=DKIM1|p=/i.test(x));
  const key = records.find((x) => /(^|;)\s*p=([A-Za-z0-9+/=\s]+)/i.test(x));
  if (key) {
    const p = /(?:^|;)\s*p=([A-Za-z0-9+/=\s]*)/i.exec(key)?.[1]?.replace(/\s/g, '') ?? '';
    if (p) return { fqdn, found: 'key', bits: dkimBits(p), record: key.slice(0, 120) };
    return { fqdn, found: 'revoked', record: key.slice(0, 120) };
  }
  if (records.some((x) => /(^|;)\s*p=\s*(;|$)/i.test(x))) return { fqdn, found: 'revoked' };
  const cn = await r.resolveCname(fqdn);
  return cn.length ? { fqdn, found: 'cname-nokey', record: `CNAME ${cn[0]}` } : { fqdn, found: 'none' };
}

async function checkDkim(r: DnsResolver, domain: string, provider: MailProviderKey, selector: string, facts: ProviderFacts | undefined, smtpHost: string | undefined): Promise<Check> {
  const c: Check = { key: 'dkim', label: 'DKIM', status: 'ok', summary: '', found: [], problems: [], steps: [], records: [] };
  const sel = selector.trim().toLowerCase().replace(/\._domainkey.*$/, '');
  const hosts: string[] = [];
  let required = 1;
  let probing = false;
  if (facts?.dkim?.length) {
    for (const d of facts.dkim) hosts.push(d.fqdn);
    required = hosts.length;
    c.records.push(...facts.dkim.map((d) => rec(domain, d.type, d.fqdn, d.value)));
  } else if (sel) {
    hosts.push(`${sel}._domainkey.${domain}`);
  } else if (provider === 'resend') {
    hosts.push(`resend._domainkey.${domain}`);
    c.records.push(rec(domain, 'TXT', `resend._domainkey.${domain}`, 'p=… (value from your Resend account: Domains → your domain → DKIM)', { note: 'Resend displays the long value – copy it 1:1.' }));
  } else if (provider === 'brevo') {
    required = 2;
    hosts.push(`brevo1._domainkey.${domain}`, `brevo2._domainkey.${domain}`);
    c.records.push(rec(domain, 'CNAME', `brevo1._domainkey.${domain}`, `b1.${domain.replace(/\./g, '-')}.dkim.brevo.com`), rec(domain, 'CNAME', `brevo2._domainkey.${domain}`, `b2.${domain.replace(/\./g, '-')}.dkim.brevo.com`));
  } else if (provider === 'mailgun') {
    hosts.push(`smtp._domainkey.${domain}`, `mx._domainkey.${domain}`, `k1._domainkey.${domain}`);
    probing = true;
  } else if (provider === 'ses') {
    required = 3;
    c.records.push(rec(domain, 'CNAME', `TOKEN1._domainkey.${domain}`, 'TOKEN1.dkim.amazonses.com', { note: 'Three entries (TOKEN1–3): the values can be found in SES under ‘Verified identities → your domain → DKIM’ – or log in to SES here, and I’ll show them to you straight away.' }));
  } else if (provider === 'postmark') {
    c.records.push(rec(domain, 'TXT', `SELEKTOR._domainkey.${domain}`, 'k=rsa; p=… (value from Postmark: Sender Signatures → DNS Settings)', { note: 'The selector looks like 20240101120000pm and is listed in Postmark – enter it in the ‘DKIM selector’ field at the top, and I’ll check it.' }));
  } else {
    const hint = smtpHint(smtpHost);
    for (const s of hint?.selectors ?? PROBE_SELECTORS) hosts.push(`${s}._domainkey.${domain}`);
    probing = true;
  }
  if (!hosts.length) {
    c.status = 'unknown';
    c.summary = provider === 'postmark' ? 'Selector missing – please enter from Postmark' : 'Selector unknown';
    c.problems.push('Without the provider’s selector, I cannot retrieve the DKIM key.');
    c.steps = ['Go to the DKIM/domain verification page on your provider’s website and copy the selector (the part before ‘._domainkey’).', 'Enter it here in the ‘DKIM selector’ field and check again.'];
    return c;
  }
  const probes: Probe[] = [];
  for (const h of hosts.slice(0, 14)) probes.push(await probeDkim(r, h));
  const good = probes.filter((p) => p.found === 'key');
  c.found = probes.filter((p) => p.found !== 'none').map((p) => `${p.fqdn}: ${p.found === 'key' ? `Key found (≈ ${p.bits} bits)` : p.found === 'revoked' ? 'Key withdrawn (p = empty)' : (p.record ?? 'CNAME without a key')}`);
  if (probing) {
    if (good.length) {
      c.status = 'ok';
      c.summary = `DKIM key found (${good.map((g) => g.fqdn.split('._domainkey')[0]).join(', ')})`;
    } else {
      c.status = 'warn';
      c.summary = `No DKIM key found amongst the usual selectors (${hosts.map((h) => h.split('._domainkey')[0]).join(', ')})`;
      c.problems.push('Your provider is probably using a different selector – or DKIM hasn’t been set up. Without DKIM, emails are more likely to end up in the spam folder.');
      c.steps = ['Go to your provider’s DKIM settings and copy the selector and the entry.', 'Enter the selector here in the ‘DKIM selector’ field so that I can check that specific one.', 'If the entry is not yet in your DNS, create it there as a TXT record (Host: SELEKTOR._domainkey).'];
    }
  } else if (good.length >= required) c.summary = required > 1 ? `All ${required} DKIM records are present` : `DKIM key present (≈ ${good[0].bits} bits)`;
  else if (good.length) {
    c.status = 'warn';
    c.summary = `${good.length} of ${required} DKIM records present`;
  } else {
    c.status = 'fail';
    c.summary = probes.some((p) => p.found === 'revoked') ? 'DKIM key has been revoked' : 'No DKIM key found';
  }
  if (!probing && c.status !== 'ok') {
    c.problems.push(...probes.filter((p) => p.found !== 'key').map((p) => `${p.fqdn}: ${p.found === 'revoked' ? 'Key empty (withdrawn)' : p.found === 'cname-nokey' ? 'points to a target without a key' : 'not found'}`));
    c.steps = GENERIC_STEPS(required > 1 ? `the ${required} entries` : 'the entry', hosts[0] ? rel(hosts[0], domain) : '…', facts?.dkim?.[0]?.type ?? 'TXT/CNAME');
  }
  const weak = good.filter((g) => (g.bits ?? 0) > 0 && (g.bits ?? 0) < 1024);
  if (weak.length) {
    c.status = c.status === 'ok' ? 'warn' : c.status;
    c.problems.push(`The key is only ≈ ${weak[0].bits} bits long – generate one with a length of 2048 bits via your provider.`);
  } else if (good.some((g) => (g.bits ?? 0) === 1024) && c.status === 'ok') {
    c.problems.push('The key is ≈ 1024 bits – valid, but 2048 bits is the norm these days.');
  }
  if (c.status === 'ok' && !c.records.length) c.records = [];
  return c;
}

// --- DMARC ---------------------------------------------------------------------------------------------------------------------

export function parseDmarc(record: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of record.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
  }
  return out;
}

async function checkDmarc(r: DnsResolver, domain: string): Promise<Check> {
  const c: Check = { key: 'dmarc', label: 'DMARC', status: 'ok', summary: '', found: [], problems: [], steps: [], records: [] };
  let name = `_dmarc.${domain}`;
  let recs = (await txt(r, name)).filter((x) => /^v=DMARC1\b/i.test(x.trim()));
  let inherited = '';
  const parent = parentDomain(domain);
  if (!recs.length && parent) {
    const p = (await txt(r, `_dmarc.${parent}`)).filter((x) => /^v=DMARC1\b/i.test(x.trim()));
    if (p.length) {
      recs = p;
      inherited = parent;
      name = `_dmarc.${parent}`;
    }
  }
  c.found = recs;
  if (!recs.length) {
    c.status = 'fail';
    c.summary = 'No DMARC record found';
    c.problems.push('Gmail and Yahoo require senders with high volumes to have a DMARC record – without one, emails are less likely to be delivered.');
    c.records.push(rec(domain, 'TXT', `_dmarc.${domain}`, `v=DMARC1; p=none; rua=mailto:dmarc@${domain}; fo=1`, { note: 'Starts in observation mode (p=none). Create the mailbox dmarc@… or replace the address with your own.' }));
    c.steps = GENERIC_STEPS('a TXT record', '_dmarc', 'TXT');
    return c;
  }
  if (recs.length > 1) {
    c.status = 'fail';
    c.summary = 'Multiple DMARC records – only one is permitted';
    c.problems.push('If there is more than one DMARC record, recipients will ignore them all. Delete all but one.');
    c.steps = ['Open the DNS management interface and delete the duplicate TXT records under ‘_dmarc’ (hosts beginning with v=DMARC1) – leave one.', 'Save, wait a moment, then check again.'];
    return c;
  }
  const t = parseDmarc(recs[0]);
  const p = (t.p ?? '').toLowerCase();
  const where = inherited ? ` (inherited from ${inherited})` : '';
  if (!['none', 'quarantine', 'reject'].includes(p)) {
    c.status = 'fail';
    c.summary = `DMARC policy is missing or invalid${where}`;
    c.problems.push('The entry must be set to p=none, p=quarantine or p=reject.');
    c.records.push(rec(domain, 'TXT', name, `v=DMARC1; p=none; rua=mailto:dmarc@${domain}; fo=1`));
    c.steps = ['Replace the value of the DMARC record with the one copied below.', 'Save, wait a moment, then check again.'];
    return c;
  }
  if (p === 'none') {
    c.status = 'warn';
    c.summary = `DMARC in observation mode (p=none)${where}`;
    c.problems.push('p=none is sufficient for Gmail/Yahoo, but does not protect your domain from misuse. If the reports are clear, set it to p=quarantine, and later to p=reject.');
    c.records.push(rec(domain, 'TXT', name, `v=DMARC1; p=quarantine; pct=25; rua=${t.rua || `mailto:dmarc@${domain}`}; fo=1`, { note: 'Optional, if SPF and DKIM are in order: tighten the requirements gradually.' }));
  } else c.summary = `DMARC active: p=${p}${where}`;
  if (!t.rua) {
    c.problems.push('No return address (rua=): you won’t know who is sending on your behalf or why delivery has failed.');
    if (c.status === 'ok') c.status = 'warn';
    if (!c.records.length) c.records.push(rec(domain, 'TXT', name, `${recs[0].replace(/;\s*$/, '')}; rua=mailto:dmarc@${domain}`));
  }
  if (t.pct && Number(t.pct) < 100 && p !== 'none') c.problems.push(`The policy applies only to ${t.pct} % of emails (pct=${t.pct}).`);
  if (c.records.length && !c.steps.length) c.steps = ['Open the DNS management interface and change the existing TXT record under ‘_dmarc’ to the value shown below.', 'Save, wait a moment, then check again.'];
  return c;
}

// --- MX and return path ----------------------------------------------------------------------------------------------------------

async function checkMx(r: DnsResolver, domain: string): Promise<Check> {
  const c: Check = { key: 'mx', label: 'MX (Receiving)', status: 'ok', summary: '', found: [], problems: [], steps: [], records: [] };
  const mx = await r.resolveMx(domain);
  c.found = mx.sort((a, b) => a.priority - b.priority).map((m) => `${m.priority} ${m.exchange}`);
  if (mx.length) {
    c.summary = `${mx.length} mail ${mx.length === 1 ? 'server' : 'servers'} configured`;
    if (mx.some((m) => !m.exchange || m.exchange === '.')) {
      c.status = 'fail';
      c.summary = 'An MX record points to ‘.’ – the domain is not accepting emails';
      c.problems.push('‘Zero-MX’ means that the domain does not receive any emails. Replies and bounce messages cannot be delivered.');
    }
    return c;
  }
  const a = await r.resolve4(domain);
  if (a.length) {
    c.status = 'warn';
    c.summary = 'No MX record – just an A record';
    c.problems.push('Without MX records, other servers attempt to send emails to the web server. Replies and bounce messages usually do not reach their destination.');
  } else {
    c.status = 'fail';
    c.summary = 'No MX record found';
    c.problems.push('The domain cannot receive emails: replies, bounce messages and unsubscriptions sent by email are lost – some recipients reject emails from such domains.');
  }
  c.records.push(rec(domain, 'MX', domain, 'MAILSERVER.YOUR-PROVIDER.example', { priority: 10, note: 'Your email provider (e.g. Google Workspace, Microsoft 365, IONOS) will tell you the name of the mail server – check there for the value.' }));
  c.steps = GENERIC_STEPS('an MX record', '@', 'MX');
  return c;
}

async function checkReturnPath(r: DnsResolver, domain: string, provider: MailProviderKey, facts: ProviderFacts | undefined): Promise<Check | undefined> {
  const items = (facts?.other ?? []).filter((o) => o.type !== 'TXT' || /spf1/i.test(o.value) === false);
  const defaults: { fqdn: string; type: 'CNAME' | 'MX'; value: string; priority?: number }[] = [];
  if (!items.length) {
    if (provider === 'postmark') defaults.push({ fqdn: `pm-bounces.${domain}`, type: 'CNAME', value: 'pm.mtasv.net' });
    else if (provider === 'mailgun') defaults.push({ fqdn: `email.${domain}`, type: 'CNAME', value: 'mailgun.org' });
  }
  const wanted = items.length ? items.filter((o) => o.type === 'CNAME' || o.type === 'MX') : defaults;
  if (!wanted.length) return undefined;
  const c: Check = { key: 'return_path', label: 'Return path domain (bounces)', status: 'ok', summary: '', found: [], problems: [], steps: [], records: [], optional: true };
  let present = 0;
  for (const w of wanted) {
    let ok = false;
    if (w.type === 'CNAME') {
      const cn = await r.resolveCname(w.fqdn);
      ok = cn.some((x) => x.replace(/\.$/, '').toLowerCase() === w.value.replace(/\.$/, '').toLowerCase());
      if (cn.length) c.found.push(`${w.fqdn}: CNAME ${cn[0]}`);
    } else {
      const mx = await r.resolveMx(w.fqdn);
      ok = mx.length > 0;
      if (mx.length) c.found.push(`${w.fqdn}: MX ${mx[0].priority} ${mx[0].exchange}`);
    }
    if (ok) present++;
    else c.records.push(rec(domain, w.type, w.fqdn, w.value, { priority: (w as any).priority }));
  }
  if (present === wanted.length) {
    c.summary = 'Return-path domain set up';
    c.records = [];
    return c;
  }
  c.status = 'warn';
  c.summary = `${wanted.length - present} entries for the return domain are missing from ${wanted.length}`;
  c.problems.push('Optional, but recommended: If you use your own return-path domain, the sender domain will match in SPF and DMARC (improved delivery).');
  c.steps = GENERIC_STEPS('the entries', rel(c.records[0].fqdn, domain), c.records[0].type);
  return c;
}

// --- the whole check --------------------------------------------------------------------------------------------------------------------

const ORDER: Record<Status, number> = { ok: 0, unknown: 1, warn: 2, fail: 3 };
export const worst = (list: Status[]): Status => list.reduce<Status>((w, s) => (ORDER[s] > ORDER[w] ? s : w), 'ok');

export interface CheckInput {
  domain: string;
  provider: MailProviderKey;
  selector?: string;
  smtpHost?: string;
  facts?: ProviderFacts;
}

async function safe(key: CheckKey, label: string, fn: () => Promise<Check | undefined>): Promise<Check | undefined> {
  try {
    return await fn();
  } catch (e) {
    return { key, label, status: 'unknown', summary: 'DNS query failed', found: [], problems: [`The query failed (${(e as Error).message}). Please try again in a minute.`], steps: ['Click on ‘Check again’. If it doesn’t work several times in a row, it means the domain’s name servers aren’t responding at the moment – check the name servers with your domain provider.'], records: [] };
  }
}

export async function checkDomain(r: DnsResolver, input: CheckInput, at = new Date()): Promise<DomainResult> {
  const { domain, provider } = input;
  const checks = (
    await Promise.all([
      safe('spf', 'SPF', () => checkSpf(r, domain, provider, input.facts, input.smtpHost)),
      safe('dkim', 'DKIM', () => checkDkim(r, domain, provider, input.selector ?? '', input.facts, input.smtpHost)),
      safe('dmarc', 'DMARC', () => checkDmarc(r, domain)),
      safe('mx', 'MX (Receiving)', () => checkMx(r, domain)),
      safe('return_path', 'Return path domain (bounces)', () => checkReturnPath(r, domain, provider, input.facts)),
    ])
  ).filter((c): c is Check => !!c);
  const status = worst(checks.filter((c) => !c.optional || c.status === 'unknown').map((c) => c.status));
  const bad = checks.filter((c) => c.status === 'fail' && !c.optional);
  const warn = checks.filter((c) => c.status === 'warn' && !c.optional);
  const notes: string[] = [];
  if (input.facts?.note) notes.push(input.facts.note);
  if (input.facts?.verified === false) notes.push(`${PROVIDER_LABELS[provider]} does not yet show the domain as confirmed.`);
  return {
    domain,
    provider,
    checked_at: at.toISOString(),
    status,
    summary: status === 'ok' ? 'Everything’s fine – SPF, DKIM, DMARC and MX are set up.' : bad.length ? `${bad.map((c) => c.label).join(', ')} must be repaired.` : warn.length ? `${warn.map((c) => c.label).join(', ')} should be corrected.` : 'Some queries have failed – please check them again.',
    checks,
    notes,
  };
}
