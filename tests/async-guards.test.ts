import { expect, it } from 'vitest';
import type { App } from '../server/core/app.js';
import { runSynchronousGuards } from '../server/core/guards.js';
import { HttpError, type Ctx } from '../server/core/http.js';
import { callRoute } from '../server/services/route-call.js';

it('refuses access in synchronous callers when a guard returns a promise', () => {
  const app = { guards: [async () => { throw new HttpError(403, 'denied'); }] } as unknown as App;
  expect(() => runSynchronousGuards(app, {} as Ctx, 'location')).toThrowError(expect.objectContaining({ status: 503 }));
});

it('awaits asynchronous guards before invoking an in-process route', async () => {
  let called = false;
  const app = { guards: [async () => { await Promise.resolve(); throw new HttpError(403, 'denied'); }], router: { match: () => ({ route: { auth: 'user', handler: () => { called = true; } }, params: {} }) } } as unknown as App;
  const ctx = { user: { id: 'test', role: 'member', locations: [] }, locationId: '', via: 'session' } as Ctx;
  await expect(callRoute(app, ctx, 'GET', '/api/example')).rejects.toMatchObject({ status: 403 });
  expect(called).toBe(false);
});
