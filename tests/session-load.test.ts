import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadCurrentSession, optionalSessionData, SESSION_RETRY_DELAYS_MS } from '../web/src/session-load';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const user = { user: { id: 'demo-admin' }, locations: [] };

describe('startup session loading during tunnel interruptions', () => {
  it.each([401, 403])('treats %i as signed out without retrying', async (status) => {
    const fetchMe = vi.fn().mockRejectedValue(new ApiError(status, 'Not signed in'));
    const wait = vi.fn(async () => {});
    expect(await loadCurrentSession(fetchMe, { wait })).toEqual({ kind: 'signed-out' });
    expect(fetchMe).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it.each([
    ['network error', new TypeError('Failed to fetch')],
    ['status 0', new ApiError(0, 'Network error')],
    ['500', new ApiError(500, 'Server error')],
    ['502', new ApiError(502, 'Bad gateway')],
    ['503', new ApiError(503, 'Service unavailable')],
    ['504', new ApiError(504, 'Gateway timeout')],
    ['530', new ApiError(530, 'Tunnel unavailable')],
  ])('retries after %s and signs in when /api/me succeeds', async (_name, error) => {
    const fetchMe = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce(user);
    const wait = vi.fn(async (_ms: number) => {});
    const onRetry = vi.fn();
    expect(await loadCurrentSession(fetchMe, { wait, onRetry })).toEqual({ kind: 'signed-in', me: user });
    expect(fetchMe).toHaveBeenCalledTimes(2);
    expect(wait.mock.calls).toEqual([[500]]);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows a startup error after exhausting the retry window', async () => {
    const error = new ApiError(502, 'Bad gateway');
    const fetchMe = vi.fn().mockRejectedValue(error);
    const delays: number[] = [];
    const result = await loadCurrentSession(fetchMe, { wait: async (ms) => { delays.push(ms); } });
    expect(result).toEqual({ kind: 'error', error: new Error('Could not load your session (HTTP 502). Please reload the page.') });
    expect(delays).toEqual([...SESSION_RETRY_DELAYS_MS]);
    expect(delays.reduce((a, b) => a + b, 0)).toBe(30000);
    expect(fetchMe).toHaveBeenCalledTimes(delays.length + 1);
  });

  it('stops retrying if a later attempt reports that the user is signed out', async () => {
    const fetchMe = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockRejectedValueOnce(new ApiError(401, 'Not signed in'));
    expect(await loadCurrentSession(fetchMe, { wait: async () => {} })).toEqual({ kind: 'signed-out' });
    expect(fetchMe).toHaveBeenCalledTimes(2);
  });

  it('does not treat other client errors as signed out', async () => {
    const error = new ApiError(404, 'Not found');
    const fetchMe = vi.fn().mockRejectedValue(error);
    expect(await loadCurrentSession(fetchMe, { wait: async () => {} })).toEqual({ kind: 'error', error: new Error('Could not load your session (HTTP 404). Please reload the page.') });
    expect(fetchMe).toHaveBeenCalledTimes(1);
  });

  it('makes secondary startup failures non-fatal and preserves a successful 2FA gate', async () => {
    const gate = { require_2fa: true };
    const results = await Promise.all([
      optionalSessionData(async () => gate),
      optionalSessionData(async () => { throw new ApiError(502, 'Bad gateway'); }),
      optionalSessionData(() => { throw new TypeError('Failed to fetch'); }),
    ]);
    expect(results).toEqual([gate, null, null]);
  });

  it('wires startup retries and the existing fallback into the app while preserving the 2FA gate', () => {
    const main = readFileSync(resolve(__dirname, '../web/src/main.tsx'), 'utf8');
    expect(main).toContain("loadCurrentSession(() => api.get('/api/me')");
    expect(main).toContain("if (current.kind === 'error') return setState({ loading: false, error: current.error });");
    expect(main).toContain('if (state.error) return <BootFallback error={state.error} />;');
    expect(main).toContain("optionalSessionData(() => api.get('/api/auth/gate'))");
    expect(main).toContain('optionalSessionData(loadSaasAccount)');
    expect(main).toContain('optionalSessionData(loadHrAccess)');
    expect(main).toContain('if (gate?.require_2fa) return setState({ loading: false, gate: true,');
  });
});
