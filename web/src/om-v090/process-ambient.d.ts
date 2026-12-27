// Browser/type compatibility for Next.js-style process usage in the verbatim Open Mercato v0.9.0 sources.
declare const process: { env: Record<string, string | undefined>; [key: string]: any };
declare namespace NodeJS {
  type Timeout = ReturnType<typeof setTimeout>;
  interface ProcessEnv extends Record<string, string | undefined> {}
}
declare module "next/headers";
declare module "next/headers.js";
declare module "server-only";

declare module "@mikro-orm/core" {
  export interface EntityMetadata<T = any> { name: string; [key: string]: any }
}
