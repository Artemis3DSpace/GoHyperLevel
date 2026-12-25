import { bad, str } from '../core/http.js';

/**
 * Shared authentication throttles and password policy used by both the legacy
 * GoHyperLevel login route and the native Better Auth compatibility endpoints.
 * Keeping one store means an attacker cannot reset or bypass a lockout by
 * switching between `/api/auth/login` and `/api/auth/sign-in/email`.
 */

const loginAttempts = new Map<string, { n: number; until: number }>();
const accountFails = new Map<string, number[]>();
const ACCOUNT_WINDOW_MS = 15 * 60_000;
const ACCOUNT_MAX_FAILS = 10;
const IP_MAX_FAILS = 5;
const IP_LOCK_MS = 60_000;

export function loginIpBlocked(ip: string): boolean {
  const att = loginAttempts.get(ip);
  return !!(att && att.until > Date.now());
}

/** Count a failed login against both the IP bucket and the account bucket. */
export function recordLoginFailure(ip: string, account: string): void {
  const att = loginAttempts.get(ip);
  const n = (att?.n ?? 0) + 1;
  loginAttempts.set(ip, { n, until: n >= IP_MAX_FAILS ? Date.now() + IP_LOCK_MS : 0 });
  if (loginAttempts.size > 50_000) loginAttempts.clear();
  recordAccountFailure(account);
}

export function clearLoginFailure(ip: string, account: string): void {
  loginAttempts.delete(ip);
  accountFails.delete(account);
}

export function accountLocked(account: string): boolean {
  const t = Date.now();
  const list = (accountFails.get(account) ?? []).filter((x) => t - x < ACCOUNT_WINDOW_MS);
  if (accountFails.size > 100_000) accountFails.clear();
  accountFails.set(account, list);
  return list.length >= ACCOUNT_MAX_FAILS;
}

export function recordAccountFailure(account: string): void {
  const t = Date.now();
  const list = (accountFails.get(account) ?? []).filter((x) => t - x < ACCOUNT_WINDOW_MS);
  list.push(t);
  accountFails.set(account, list);
}

export function clearAccountFailures(account: string): void {
  accountFails.delete(account);
}

/** New passwords: 8 to 1024 characters (scrypt input stays bounded). */
export function checkPasswordPolicy(v: unknown, field: string): string {
  const pw = str(v, field, { required: true });
  if (pw.length < 8) throw bad('Passwort braucht mindestens 8 Zeichen');
  if (pw.length > 1024) throw bad('The password is too long');
  return pw;
}
