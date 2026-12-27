import { withSeen, type Seen } from '../domain/seen';

/** `app` = the owner's knowledge; a shared link remembers on its own. */
export type SeenScope = 'app' | `share:${string}`;

const keyOf = (scope: SeenScope) => `parka:knowledge-seen:${scope}`;

const listeners = new Set<() => void>();
// Parsed once per stored string: `useSyncExternalStore` needs a stable value.
const parsed = new Map<string, { raw: string; value: Seen | null }>();

const parse = (raw: string): Seen | null => {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null ? (value as Seen) : null;
  } catch {
    return null;
  }
};

export const readSeen = (scope: SeenScope): Seen | null => {
  const key = keyOf(scope);
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    // Blocked storage: nothing is remembered, so nothing is marked new.
  }
  if (raw === null) return null;
  const cached = parsed.get(key);
  if (cached?.raw === raw) return cached.value;
  const value = parse(raw);
  parsed.set(key, { raw, value });
  return value;
};

export const writeSeen = (scope: SeenScope, seen: Seen | null): void => {
  try {
    if (seen) window.localStorage.setItem(keyOf(scope), JSON.stringify(seen));
    else window.localStorage.removeItem(keyOf(scope));
  } catch {
    // Storage full or blocked: the badges just do not persist.
  }
  listeners.forEach((listener) => listener());
};

/** Marks one lesson; before the first visit there is nothing to add to. */
export const markSeen = (
  scope: SeenScope,
  lesson: { id: string; reelCount: number },
): void => {
  const seen = readSeen(scope);
  if (seen && seen[lesson.id] !== lesson.reelCount)
    writeSeen(scope, withSeen(seen, lesson));
};

export const subscribeSeen = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
