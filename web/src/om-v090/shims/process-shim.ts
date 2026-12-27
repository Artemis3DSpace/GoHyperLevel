// Browser compatibility for Next.js-style process.env reads in the verbatim Open Mercato sources.
const g = globalThis as unknown as { process?: { env: Record<string, string | undefined> } };
if (typeof g.process === 'undefined') g.process = { env: { NODE_ENV: 'production' } };
else if (!g.process.env) g.process.env = { NODE_ENV: 'production' };
export {};
