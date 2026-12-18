import { createAuthClient } from 'better-auth/react';
import { organizationClient } from 'better-auth/client/plugins';

/**
 * Better Auth 1.6.27 browser client (same runtime as the server module).
 * basePath matches the server mount at /api/auth; the existing login form keeps
 * posting to /api/auth/login so GoHyperLevel's 2FA, passkey and SSO flows stay unchanged.
 */
export const authClient = createAuthClient({
  basePath: '/api/auth',
  plugins: [organizationClient()],
});
