/* Clean English i18n shim matching Open Mercato's useT() contract */
export type TranslateFn = (key: string, fallback?: string) => string;

export function useT(): TranslateFn {
  return (key: string, fallback?: string) => fallback ?? key;
}
