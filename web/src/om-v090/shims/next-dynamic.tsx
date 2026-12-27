/**
 * Vite shim for next/dynamic used by the verbatim Open Mercato v0.9.0 chart wrappers.
 */
import * as React from 'react';

type Loader<P> = () => Promise<{ default: React.ComponentType<P> } | React.ComponentType<P>>;

export default function dynamic<P extends object>(
  loader: Loader<P>,
  options?: { loading?: React.ComponentType<any>; ssr?: boolean },
): React.ComponentType<P> {
  const Lazy = React.lazy(async () => {
    const mod: any = await loader();
    return { default: (mod && mod.default ? mod.default : mod) as React.ComponentType<P> };
  });
  const Loading = options?.loading;
  return function DynamicComponent(props: P) {
    return (
      <React.Suspense fallback={Loading ? <Loading /> : null}>
        <Lazy {...(props as any)} />
      </React.Suspense>
    );
  };
}
