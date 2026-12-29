/** Startup session check: only an explicit 401/403 means the user must sign in. */
export const SESSION_RETRY_DELAYS_MS = [500, 1000, 2000, 4000, 8000, 14500] as const;

export type SessionErrorKind = 'signed-out' | 'retry' | 'error';

export function classifySessionError(error: unknown): SessionErrorKind {
  const status = error && typeof error === 'object' && 'status' in error ? (error as { status?: unknown }).status : undefined;
  if (status === 401 || status === 403) return 'signed-out';
  if (typeof status === 'number') {
    return status === 0 || (status >= 500 && status <= 599) ? 'retry' : 'error';
  }
  // fetch and response-body reads reject with TypeError when the connection drops.
  if (error instanceof TypeError) return 'retry';
  if (error instanceof Error && (error.name === 'NetworkError' || error.name === 'AbortError' || error.name === 'TimeoutError')) return 'retry';
  return 'error';
}

export type SessionResult<T> = { kind: 'signed-in'; me: T } | { kind: 'signed-out' } | { kind: 'error'; error: Error };

export function toSessionError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

export async function loadCurrentSession<T>(
  fetchMe: () => Promise<T>,
  options: { wait?: (ms: number) => Promise<void>; onRetry?: () => void } = {},
): Promise<SessionResult<T>> {
  const wait = options.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  for (let attempt = 0; ; attempt++) {
    try {
      return { kind: 'signed-in', me: await fetchMe() };
    } catch (error) {
      const kind = classifySessionError(error);
      if (kind === 'signed-out') return { kind: 'signed-out' };
      if (kind === 'retry' && attempt < SESSION_RETRY_DELAYS_MS.length) {
        options.onRetry?.();
        await wait(SESSION_RETRY_DELAYS_MS[attempt]);
        continue;
      }
      const status = error && typeof error === 'object' && 'status' in error ? (error as { status?: unknown }).status : undefined;
      if (typeof status === 'number') {
        return { kind: 'error', error: new Error(status ? `Could not load your session (HTTP ${status}). Please reload the page.` : 'Could not connect to the server to load your session. Please reload the page.') };
      }
      if (kind === 'retry') {
        return { kind: 'error', error: new Error('Could not connect to the server to load your session. Please reload the page.') };
      }
      return { kind: 'error', error: toSessionError(error) };
    }
  }
}

/** Optional startup data must not prevent an authenticated user from entering the app. */
export async function optionalSessionData<T>(load: () => Promise<T> | T): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}
