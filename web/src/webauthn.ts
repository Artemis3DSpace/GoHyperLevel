/** Browser side of passkeys: JSON options from the server ⇄ navigator.credentials (base64url ⇄ ArrayBuffer). */
import { tr } from './i18n';

const t = tr('login');

const toBuf = (s: string): ArrayBuffer => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
};
const toB64u = (b: ArrayBuffer | null): string => {
  if (!b) return '';
  const bytes = new Uint8Array(b);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const passkeysSupported = () => typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials;

const descriptors = (list: any[] | undefined) => (list ?? []).map((c) => ({ ...c, id: toBuf(c.id) }));

/** Readable message for the usual WebAuthn errors (in the UI language). */
export function passkeyError(e: unknown): string {
  const name = (e as DOMException)?.name;
  if (name === 'NotAllowedError') return t('Cancelled, or no matching passkey found');
  if (name === 'InvalidStateError') return t('This passkey is already registered on the device');
  if (name === 'SecurityError') return t('Passkeys only work over HTTPS on the right domain');
  if (name === 'NotSupportedError') return t('This device does not support passkeys');
  return (e as Error)?.message || t('The passkey did not work');
}

export async function createPasskey(options: any) {
  const cred = (await navigator.credentials.create({
    publicKey: { ...options, challenge: toBuf(options.challenge), user: { ...options.user, id: toBuf(options.user.id) }, excludeCredentials: descriptors(options.excludeCredentials) },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error(t('No passkey created'));
  const r = cred.response as AuthenticatorAttestationResponse;
  return { id: cred.id, rawId: toB64u(cred.rawId), type: cred.type, response: { clientDataJSON: toB64u(r.clientDataJSON), attestationObject: toB64u(r.attestationObject), transports: r.getTransports?.() ?? [] } };
}

export async function getPasskey(options: any) {
  const cred = (await navigator.credentials.get({ publicKey: { ...options, challenge: toBuf(options.challenge), allowCredentials: descriptors(options.allowCredentials) } })) as PublicKeyCredential | null;
  if (!cred) throw new Error(t('No passkey chosen'));
  const r = cred.response as AuthenticatorAssertionResponse;
  return { id: cred.id, rawId: toB64u(cred.rawId), type: cred.type, response: { clientDataJSON: toB64u(r.clientDataJSON), authenticatorData: toB64u(r.authenticatorData), signature: toB64u(r.signature), userHandle: r.userHandle ? toB64u(r.userHandle) : null } };
}
