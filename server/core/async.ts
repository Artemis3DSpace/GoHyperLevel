/**
 * Sequential, order-preserving async array helpers for PostgreSQL-backed code.
 * Sequential execution preserves transaction/savepoint safety on a single PG connection.
 */

export async function asyncMap<T, U>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<U> | U): Promise<U[]> {
  const out: U[] = [];
  for (let i = 0; i < items.length; i++) out.push(await fn(items[i], i, items));
  return out;
}

export async function asyncForEach<T>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<unknown> | unknown): Promise<void> {
  for (let i = 0; i < items.length; i++) await fn(items[i], i, items);
}

export async function asyncFilter<T>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<unknown> | unknown): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < items.length; i++) {
    if (await fn(items[i], i, items)) out.push(items[i]);
  }
  return out;
}

export async function asyncSome<T>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<unknown> | unknown): Promise<boolean> {
  for (let i = 0; i < items.length; i++) {
    if (await fn(items[i], i, items)) return true;
  }
  return false;
}

export async function asyncEvery<T>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<unknown> | unknown): Promise<boolean> {
  for (let i = 0; i < items.length; i++) {
    if (!(await fn(items[i], i, items))) return false;
  }
  return true;
}

export async function asyncFind<T>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<unknown> | unknown): Promise<T | undefined> {
  for (let i = 0; i < items.length; i++) {
    if (await fn(items[i], i, items)) return items[i];
  }
  return undefined;
}

export async function asyncFlatMap<T, U>(items: readonly T[], fn: (item: T, index: number, array: readonly T[]) => Promise<readonly U[] | U> | readonly U[] | U): Promise<U[]> {
  const out: U[] = [];
  for (let i = 0; i < items.length; i++) {
    const res = await fn(items[i], i, items);
    if (Array.isArray(res)) out.push(...res);
    else out.push(res as U);
  }
  return out;
}

export async function asyncReduce<T, U>(
  items: readonly T[],
  fn: (acc: U, item: T, index: number, array: readonly T[]) => Promise<U> | U,
  initial: U,
): Promise<U> {
  let acc = initial;
  for (let i = 0; i < items.length; i++) acc = await fn(acc, items[i], i, items);
  return acc;
}

export async function asyncReplace(
  input: string,
  regex: RegExp,
  fn: (...args: any[]) => Promise<string> | string,
): Promise<string> {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  let out = '';
  let last = 0;
  for (const m of input.matchAll(re)) {
    const idx = m.index ?? 0;
    out += input.slice(last, idx);
    out += await fn(...m, idx, input);
    last = idx + m[0].length;
  }
  return out + input.slice(last);
}
