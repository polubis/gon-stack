import { WRITTEN_BATCH_MS, WRITTEN_TTL_MS } from '../configuration/constraints';

const written = new Map<string, number>();
const listeners = new Set<(id: string) => void>();

/** Remembers the id of an element a successful create/edit just wrote. */
export const rememberWritten = (id: string): void => {
  const now = Date.now();
  // A new write supersedes older ones, except those of the same batch.
  for (const [key, at] of written)
    if (now - at > WRITTEN_BATCH_MS) written.delete(key);
  written.set(id, now);
  listeners.forEach((listener) => listener(id));
};

/**
 * True when `id` was written moments ago. Lets a list that mounts after the
 * write (the edit form was a page of its own) still reveal the row.
 */
export const wasJustWritten = (id: string): boolean => {
  const at = written.get(id);
  return at !== undefined && Date.now() - at <= WRITTEN_TTL_MS;
};

/** Calls `listener` for every element written from now on; returns the unsubscribe. */
export const onWritten = (listener: (id: string) => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
