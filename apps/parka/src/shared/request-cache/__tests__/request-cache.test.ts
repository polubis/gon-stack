import { describe, expect, it, vi } from 'vitest';
import { createRequestCache, createSharedRead } from '../request-cache';

describe('request cache', () => {
  it('reads once for the same key', async () => {
    const cache = createRequestCache();
    const fetcher = vi.fn(() => Promise.resolve('a'));

    await Promise.all([cache.read('k', fetcher), cache.read('k', fetcher)]);
    await cache.read('k', fetcher);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('shares a prefetch with the read that follows', async () => {
    const cache = createRequestCache();
    const fetcher = vi.fn(() => Promise.resolve('a'));

    cache.prefetch('k', fetcher);

    expect(await cache.read('k', fetcher)).toBe('a');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('reads again after clear', async () => {
    const cache = createRequestCache();
    const fetcher = vi.fn(() => Promise.resolve('a'));
    await cache.read('k', fetcher);

    cache.clear();
    await cache.read('k', fetcher);

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('reads again after a failed prefetch, which stays quiet', async () => {
    const cache = createRequestCache();
    const fetcher = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue('a');

    cache.prefetch('k', fetcher);
    await Promise.resolve();
    await Promise.resolve();

    expect(await cache.read('k', fetcher)).toBe('a');
  });

  it('reads again after the time to live', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const cache = createRequestCache();
    const fetcher = vi.fn(() => Promise.resolve('a'));
    await cache.read('k', fetcher);

    vi.setSystemTime(Date.now() + 60_000);
    await cache.read('k', fetcher);
    vi.useRealTimers();

    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

describe('shared read', () => {
  it('shares the read in flight', async () => {
    const fetcher = vi.fn(() => Promise.resolve('a'));
    const shared = createSharedRead(fetcher);

    const answers = await Promise.all([shared.read(), shared.read()]);

    expect(answers).toEqual(['a', 'a']);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an answer', () => Promise.resolve('a')],
    ['a failure', () => Promise.reject(new Error('boom'))],
  ])('asks again after %s', async (_, answer) => {
    const fetcher = vi.fn(answer);
    const shared = createSharedRead(fetcher);
    await shared.read().catch(() => undefined);

    await shared.read().catch(() => undefined);

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('does not join a read started before a reset', async () => {
    let answer = 'old';
    const shared = createSharedRead(() => Promise.resolve(answer));
    const before = shared.read();

    shared.reset();
    answer = 'new';
    const after = shared.read();

    expect(await before).toBe('old');
    expect(await after).toBe('new');
  });
});
