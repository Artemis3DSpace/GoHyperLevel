import type { App } from './app.js';
import { HttpError, type Auth, type Ctx } from './http.js';

/** Synchronous callers must refuse access until their full call chain can await asynchronous guards. */
export function runSynchronousGuards(app: App, ctx: Ctx, auth: Auth): void {
  for (const guard of app.guards) {
    const result = guard(ctx, auth);
    if (result && typeof result.then === 'function') {
      void result.catch(() => {});
      throw new HttpError(503, 'Zugriffsprüfung vorübergehend nicht verfügbar');
    }
  }
}
