/**
 * cache-first: a fresh entry wins, otherwise read and keep.
 * network-first: always read; a failed read falls back to the last entry.
 * stale-while-revalidate: any entry wins at once, an expired one is read
 * again in the background for the next call.
 */
export type CacheStrategy =
  'cache-first' | 'network-first' | 'stale-while-revalidate';

type Options<A extends unknown[]> = {
  /** Groups the entries of one function: `invalidate(name)` drops them all. */
  name: string;
  /** How long an entry stays fresh, in ms. */
  ttl: number;
  strategy?: CacheStrategy;
  /** Entry key per call; defaults to the JSON of the arguments. */
  key?: (...args: A) => string;
};

export type Cached<A extends unknown[], R> = ((...args: A) => Promise<R>) & {
  /** Overwrites the entry, e.g. with what a write or an event just brought. */
  set: (value: R, ...args: A) => void;
  /** Drops the entry; the next call reads. */
  remove: (...args: A) => void;
  /** Reads now, overwrites the entry, returns the fresh value. */
  revalidate: (...args: A) => Promise<R>;
};

type Entry = { value: unknown; at: number };

const names = (store: Map<string, unknown>) =>
  [...store.keys()].map((id) => id.slice(0, id.indexOf('\0')));

/**
 * Decorator cache: `cache.wrap(read, options)` returns `read` with the same
 * signature. Reads in flight are shared. A drop or overwrite also beats
 * reads started before it, so an outdated answer is never stored.
 */
export const createCache = () => {
  const entries = new Map<string, Entry>();
  const inflight = new Map<string, Promise<unknown>>();
  const generations = new Map<string, number>();

  const prefix = (name: string) => `${name}\0`;
  const generationOf = (name: string) => generations.get(name) ?? 0;

  const forget = (name: string, id?: string) => {
    generations.set(name, generationOf(name) + 1);
    for (const store of [entries, inflight] as Map<string, unknown>[])
      for (const stored of [...store.keys()])
        if (id === undefined ? stored.startsWith(prefix(name)) : stored === id)
          store.delete(stored);
  };

  const read = <R>(
    name: string,
    id: string,
    fetcher: () => Promise<R>,
  ): Promise<R> => {
    const running = inflight.get(id);
    if (running) return running as Promise<R>;
    const generation = generationOf(name);
    const promise = fetcher()
      .then((value) => {
        if (generation === generationOf(name))
          entries.set(id, { value, at: Date.now() });
        return value;
      })
      .finally(() => {
        if (inflight.get(id) === promise) inflight.delete(id);
      });
    inflight.set(id, promise);
    return promise;
  };

  return {
    wrap: <A extends unknown[], R>(
      fn: (...args: A) => Promise<R>,
      {
        name,
        ttl,
        strategy = 'cache-first',
        key = (...args) => JSON.stringify(args),
      }: Options<A>,
    ): Cached<A, R> => {
      const idOf = (args: A) => `${prefix(name)}${key(...args)}`;

      const cached = (...args: A): Promise<R> => {
        const id = idOf(args);
        const hit = entries.get(id);
        const fetcher = () => fn(...args);
        const fresh = hit !== undefined && Date.now() - hit.at < ttl;

        if (strategy === 'network-first')
          return read(name, id, fetcher).catch((error: unknown) => {
            const last = entries.get(id);
            if (last) return last.value as R;
            throw error;
          });
        if (hit && fresh) return Promise.resolve(hit.value as R);
        if (hit && strategy === 'stale-while-revalidate') {
          read(name, id, fetcher).catch(() => undefined);
          return Promise.resolve(hit.value as R);
        }
        return read(name, id, fetcher);
      };

      return Object.assign(cached, {
        set: (value: R, ...args: A) => {
          const id = idOf(args);
          forget(name, id);
          entries.set(id, { value, at: Date.now() });
        },
        remove: (...args: A) => forget(name, idOf(args)),
        revalidate: (...args: A) => {
          const id = idOf(args);
          forget(name, id);
          return read(name, id, () => fn(...args));
        },
      });
    },
    /** Drops every entry of one decorated function, reads in flight included. */
    invalidate: (name: string) => forget(name),
    /** Drops everything. */
    clear: () => {
      for (const name of new Set([
        ...generations.keys(),
        ...names(entries),
        ...names(inflight),
      ]))
        forget(name);
    },
  };
};
