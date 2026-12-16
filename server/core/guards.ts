import type { App } from './app.js';
import { HttpError, type Auth, type Ctx } from './http.js';

/** Runs all registered request guards sequentially, awaiting async guards. */
export async function runGuards(app: App, ctx: Ctx, auth: Auth): Promise<void> {
  for (const guard of app.guards) {
    await guard(ctx, auth);
  }
}

/** Legacy wrapper kept for callers until converted to `await runGuards(...)`. */
export function runSynchronousGuards(app: App, ctx: Ctx, auth: Auth): void {
  for (const guard of app.guards) {
    const result = guard(ctx, auth);
    if (result && typeof result.then === 'function') {
      void result.catch(() => {});
      throw new HttpError(503, 'Zugriffsprüfung vorübergehend nicht verfügbar');
    }
  }
}
