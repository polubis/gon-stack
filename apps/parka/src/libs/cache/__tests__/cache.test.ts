import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCache } from '../cache';

const TTL = 1_000;

const source = () => {
  let n = 0;
  return vi.fn((id: string) => Promise.resolve(`${id}:${++n}`));
};

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('cache-first', () => {
  it('reads once while the entry is fresh', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });

    const first = await get('x');
    vi.advanceTimersByTime(TTL - 1);
    const second = await get('x');

    expect(second).toBe(first);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('reads again after the ttl', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });
    await get('x');

    vi.advanceTimersByTime(TTL);

    expect(await get('x')).toBe('x:2');
  });

  it('keeps arguments apart', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });

    expect(await get('x')).toBe('x:1');
    expect(await get('y')).toBe('y:2');
    expect(await get('x')).toBe('x:1');
  });

  it('uses the given key', async () => {
    const read = vi.fn((a: number, _noise: string) => Promise.resolve(a));
    const get = createCache().wrap(read, {
      name: 'a',
      ttl: TTL,
      key: (a) => String(a),
    });

    await get(1, 'one');
    await get(1, 'other');

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('shares one read between concurrent calls', async () => {
    const gate = deferred<string>();
    const read = vi.fn(() => gate.promise);
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });

    const calls = Promise.all([get(), get()]);
    gate.resolve('v');

    expect(await calls).toEqual(['v', 'v']);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('does not keep a failure', async () => {
    const read = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce('ok');
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });

    await expect(get()).rejects.toThrow('down');

    expect(await get()).toBe('ok');
  });
});

describe('network-first', () => {
  it('reads every time while the network answers', async () => {
    const read = source();
    const get = createCache().wrap(read, {
      name: 'a',
      ttl: TTL,
      strategy: 'network-first',
    });

    expect(await get('x')).toBe('x:1');
    expect(await get('x')).toBe('x:2');
  });

  it('falls back to the last value when the network fails', async () => {
    const read = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('old')
      .mockRejectedValueOnce(new Error('offline'));
    const get = createCache().wrap(read, {
      name: 'a',
      ttl: TTL,
      strategy: 'network-first',
    });
    await get();

    vi.advanceTimersByTime(TTL * 10);

    expect(await get()).toBe('old');
  });

  it('fails when nothing was kept', async () => {
    const get = createCache().wrap(() => Promise.reject(new Error('offline')), {
      name: 'a',
      ttl: TTL,
      strategy: 'network-first',
    });

    await expect(get()).rejects.toThrow('offline');
  });

  it('does not fall back to a dropped value', async () => {
    const read = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('old')
      .mockRejectedValueOnce(new Error('offline'));
    const cache = createCache();
    const get = cache.wrap(read, {
      name: 'a',
      ttl: TTL,
      strategy: 'network-first',
    });
    await get();
    cache.invalidate('a');

    await expect(get()).rejects.toThrow('offline');
  });
});

describe('stale-while-revalidate', () => {
  const setup = () => {
    const read = source();
    const get = createCache().wrap(read, {
      name: 'a',
      ttl: TTL,
      strategy: 'stale-while-revalidate',
    });
    return { read, get };
  };

  it('answers from the entry while it is fresh without reading', async () => {
    const { read, get } = setup();
    await get('x');

    vi.advanceTimersByTime(TTL - 1);

    expect(await get('x')).toBe('x:1');
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('answers with the stale value and refreshes behind it', async () => {
    const { read, get } = setup();
    await get('x');
    vi.advanceTimersByTime(TTL);

    expect(await get('x')).toBe('x:1');
    expect(read).toHaveBeenCalledTimes(2);
    expect(await get('x')).toBe('x:2');
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('waits for the read when nothing was kept', async () => {
    const { get } = setup();

    expect(await get('x')).toBe('x:1');
  });

  it('keeps the stale value when the background read fails', async () => {
    const read = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('old')
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce('new');
    const get = createCache().wrap(read, {
      name: 'a',
      ttl: TTL,
      strategy: 'stale-while-revalidate',
    });
    await get();
    vi.advanceTimersByTime(TTL);

    expect(await get()).toBe('old');
    await vi.advanceTimersByTimeAsync(0);
    expect(await get()).toBe('old');
    await vi.advanceTimersByTimeAsync(0);
    expect(await get()).toBe('new');
  });
});

describe('invalidation', () => {
  it('reads again after remove, for that argument only', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });
    await get('x');
    await get('y');

    get.remove('x');

    expect(await get('x')).toBe('x:3');
    expect(await get('y')).toBe('y:2');
  });

  it('drops every argument of a function by name', async () => {
    const read = source();
    const cache = createCache();
    const get = cache.wrap(read, { name: 'a', ttl: TTL });
    const other = cache.wrap(source(), { name: 'b', ttl: TTL });
    await get('x');
    await get('y');
    await other('z');

    cache.invalidate('a');

    expect(await get('x')).toBe('x:3');
    expect(await get('y')).toBe('y:4');
    expect(await other('z')).toBe('z:1');
  });

  it('drops everything on clear', async () => {
    const cache = createCache();
    const get = cache.wrap(source(), { name: 'a', ttl: TTL });
    const other = cache.wrap(source(), { name: 'b', ttl: TTL });
    await get('x');
    await other('z');

    cache.clear();

    expect(await get('x')).toBe('x:2');
    expect(await other('z')).toBe('z:2');
  });

  it('does not store a read that started before the drop', async () => {
    const gate = deferred<string>();
    const read = vi
      .fn<() => Promise<string>>()
      .mockReturnValueOnce(gate.promise)
      .mockResolvedValueOnce('fresh');
    const cache = createCache();
    const get = cache.wrap(read, { name: 'a', ttl: TTL });

    const stale = get();
    cache.invalidate('a');
    gate.resolve('outdated');

    expect(await stale).toBe('outdated');
    expect(await get()).toBe('fresh');
  });

  it('does not share a read that started before the drop', async () => {
    const gate = deferred<string>();
    const read = vi
      .fn<() => Promise<string>>()
      .mockReturnValueOnce(gate.promise)
      .mockResolvedValueOnce('fresh');
    const cache = createCache();
    const get = cache.wrap(read, { name: 'a', ttl: TTL });
    void get();

    cache.invalidate('a');

    expect(await get()).toBe('fresh');
  });
});

describe('overwrite', () => {
  it('serves the value that was set without reading', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });
    await get('x');

    get.set('written', 'x');

    expect(await get('x')).toBe('written');
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('beats a read that was already running', async () => {
    const gate = deferred<string>();
    const get = createCache().wrap(() => gate.promise, { name: 'a', ttl: TTL });
    const running = get();

    get.set('written');
    gate.resolve('outdated');
    await running;

    expect(await get()).toBe('written');
  });

  it('restarts the ttl', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });
    await get('x');
    vi.advanceTimersByTime(TTL - 1);

    get.set('written', 'x');
    vi.advanceTimersByTime(TTL - 1);

    expect(await get('x')).toBe('written');
  });
});

describe('revalidate', () => {
  it('reads now and keeps the answer', async () => {
    const read = source();
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });
    await get('x');

    expect(await get.revalidate('x')).toBe('x:2');

    expect(await get('x')).toBe('x:2');
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('reads even when the call is not cached yet', async () => {
    const get = createCache().wrap(source(), { name: 'a', ttl: TTL });

    expect(await get.revalidate('x')).toBe('x:1');
    expect(await get('x')).toBe('x:1');
  });

  it('reports a failure and keeps the old entry out of the way', async () => {
    const read = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('old')
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce('again');
    const get = createCache().wrap(read, { name: 'a', ttl: TTL });
    await get();

    await expect(get.revalidate()).rejects.toThrow('down');

    expect(await get()).toBe('again');
  });
});
