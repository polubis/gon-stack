import { act, renderHook, waitFor } from '@testing-library/react';
import { useApi, APIError, Cache } from '../use-api.js';
import type { Fetcher, Result } from '../use-api.js';
import { deferred, goOnline, rejectOnAbort, typeOnly } from './support.js';

type Todo = { id: number; title: string };

const TODO: Todo = { id: 1, title: 'Buy milk' };

const okFetcher =
  (data: Todo = TODO): Fetcher<Todo> =>
  async () =>
    data;

const failFetcher =
  (message = 'Network down'): Fetcher<Todo> =>
  async () => {
    throw new Error(message);
  };

describe('Api fetch utility', () => {
  it('when enabled by default, it fetches automatically and resolves to an ok state', async () => {
    const { result } = renderHook(() => useApi(okFetcher()));

    await waitFor(() => {
      expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    });
  });

  it('when a request is pending, it exposes a busy state', async () => {
    const { promise, resolve } = deferred<Todo>();
    const fn: Fetcher<Todo> = async () => promise;

    const { result } = renderHook(() => useApi(fn));

    expect(result.current.state).toEqual({ is: 'busy' });

    await act(async () => {
      resolve(TODO);
      await promise;
    });

    await waitFor(() => {
      expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    });
  });

  it('when enabled is false, it skips the automatic fetch while call() still works', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result } = renderHook(() => useApi(fn, { enabled: false }));

    expect(result.current.state).toEqual({ is: 'idle' });
    expect(calls).toBe(0);

    await act(async () => {
      await result.current.call();
    });

    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    expect(calls).toBe(1);
  });

  it('when the request fails, it exposes a fail state with a normalized error', async () => {
    const { result } = renderHook(() =>
      useApi(failFetcher('Network down'), { enabled: false }),
    );

    await act(async () => {
      await result.current.call();
    });

    expect(result.current.state.is).toBe('fail');
    if (result.current.state.is === 'fail') {
      expect(result.current.state.error).toBeInstanceOf(APIError);
      expect(result.current.state.error.message).toBe('Network down');
    }
  });

  it('when multiple calls overlap, it keeps only the result of the most recently invoked one', async () => {
    const first = deferred<Todo>();
    const second = deferred<Todo>();
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return calls === 1 ? first.promise : second.promise;
    };

    const { result } = renderHook(() => useApi(fn, { enabled: false }));

    const secondData: Todo = { id: 2, title: 'Second' };

    await act(async () => {
      const firstCall = result.current.call();
      const secondCall = result.current.call();

      second.resolve(secondData);
      await secondCall;

      first.resolve({ id: 1, title: 'First' });
      await firstCall;
    });

    expect(result.current.state).toEqual({ is: 'ok', data: secondData });
  });

  it('when an earlier overlapping call fails, it ignores its error and keeps the latest result', async () => {
    const first = deferred<Todo>();
    const second = deferred<Todo>();
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return calls === 1 ? first.promise : second.promise;
    };

    const { result } = renderHook(() => useApi(fn, { enabled: false }));

    const secondData: Todo = { id: 2, title: 'Second' };

    await act(async () => {
      const firstCall = result.current.call();
      const secondCall = result.current.call();

      second.resolve(secondData);
      await secondCall;

      first.reject(new Error('First failed'));
      await firstCall;
    });

    expect(result.current.state).toEqual({ is: 'ok', data: secondData });
  });

  it('when the browser regains connectivity, it refetches automatically', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    renderHook(() => useApi(fn));

    await waitFor(() => expect(calls).toBe(1));

    act(() => {
      goOnline();
    });

    await waitFor(() => expect(calls).toBe(2));
  });

  it('when unmounted while a request is in flight, it aborts the underlying request', async () => {
    const { promise } = deferred<Todo>();
    let capturedSignal: AbortSignal | undefined;
    const fn: Fetcher<Todo> = async (signal) => {
      capturedSignal = signal;
      return promise;
    };

    const { unmount } = renderHook(() => useApi(fn));

    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);

    unmount();

    expect(capturedSignal?.aborted).toBe(true);
  });

  it('when abort() is called during an in-flight request, it settles to a fail state with an aborted APIError', async () => {
    const fn: Fetcher<Todo> = rejectOnAbort;

    const { result } = renderHook(() => useApi(fn, { enabled: false }));

    let callResult!: Promise<Result<Todo>>;
    act(() => {
      callResult = result.current.call();
    });

    expect(result.current.state).toEqual({ is: 'busy' });

    act(() => {
      result.current.abort();
    });

    await act(async () => {
      await callResult;
    });

    expect(result.current.state.is).toBe('fail');
    if (result.current.state.is === 'fail') {
      expect(result.current.state.error).toBeInstanceOf(APIError);
      expect(result.current.state.error.isAborted).toBe(true);
    }
  });

  it('when abort() is called with no request in flight, it does nothing', () => {
    const { result } = renderHook(() =>
      useApi(okFetcher(), { enabled: false }),
    );

    expect(result.current.state).toEqual({ is: 'idle' });

    act(() => {
      result.current.abort();
    });

    expect(result.current.state).toEqual({ is: 'idle' });
  });

  it('when unmounted, it no longer refetches once the browser regains connectivity', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { unmount } = renderHook(() => useApi(fn));

    await waitFor(() => expect(calls).toBe(1));

    unmount();

    act(() => {
      goOnline();
    });

    expect(calls).toBe(1);
  });

  it('when unmounted while a request is in flight, it does not update state once it later settles', async () => {
    const { promise, resolve } = deferred<Todo>();
    const fn: Fetcher<Todo> = async () => promise;

    const { result, unmount } = renderHook(() => useApi(fn));

    expect(result.current.state).toEqual({ is: 'busy' });

    unmount();

    await act(async () => {
      resolve(TODO);
      await promise;
    });

    expect(result.current.state).toEqual({ is: 'busy' });
  });

  it('when no key is set, it ignores any default cache and always fetches fresh', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result } = renderHook(() => useApi(fn, { enabled: false }));

    await act(async () => {
      await result.current.call();
    });

    await act(async () => {
      await result.current.call();
    });

    expect(calls).toBe(2);
  });

  it('when no cache is passed but a key is, it defaults to a private cache scoped to this hook call', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result } = renderHook(() =>
      useApi(fn, { key: 'todo', enabled: false }),
    );

    await act(async () => {
      await result.current.call();
    });

    await act(async () => {
      await result.current.call();
    });

    expect(calls).toBe(1);
    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
  });

  it('when two hook instances default their own cache, it keeps entries isolated between them', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result: first } = renderHook(() =>
      useApi(fn, { key: 'todo', enabled: false }),
    );
    const { result: second } = renderHook(() =>
      useApi(fn, { key: 'todo', enabled: false }),
    );

    await act(async () => {
      await first.current.call();
    });
    await act(async () => {
      await second.current.call();
    });

    expect(calls).toBe(2);
  });

  it('with cache-first strategy and an empty cache, it fetches and populates it', async () => {
    const cache = new Cache();
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result } = renderHook(() =>
      useApi(fn, { cache, key: 'todo', enabled: false }),
    );

    await act(async () => {
      await result.current.call();
    });

    expect(calls).toBe(1);
    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    expect(cache.get('todo')).toEqual(TODO);
  });

  it('with cache-first strategy and a populated cache, it skips the network call entirely', async () => {
    const cache = new Cache();
    cache.set('todo', TODO);

    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result } = renderHook(() =>
      useApi(fn, { cache, key: 'todo', enabled: false }),
    );

    let callResult!: Result<Todo>;
    await act(async () => {
      callResult = await result.current.call();
    });

    expect(calls).toBe(0);
    expect(callResult).toEqual({ is: 'ok', data: TODO });
    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
  });

  it('with stale-while-revalidate and a warm cache, it shows cached data and revalidates in background', async () => {
    const cache = new Cache({ strategy: 'stale-while-revalidate' });
    const cached: Todo = { id: 1, title: 'Stale title' };
    cache.set('todo', cached);

    const { promise, resolve } = deferred<Todo>();
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return promise;
    };

    const { result } = renderHook(() =>
      useApi(fn, {
        cache,
        key: 'todo',
        enabled: false,
      }),
    );

    let callResult!: Promise<Result<Todo>>;
    act(() => {
      callResult = result.current.call();
    });

    expect(result.current.state).toEqual({ is: 'ok', data: cached });
    expect(calls).toBe(1);

    await act(async () => {
      resolve(TODO);
      await callResult;
    });

    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    expect(cache.get('todo')).toEqual(TODO);
  });

  it('when a stale-while-revalidate refetch fails, it drops the stale data from view', async () => {
    const cache = new Cache({ strategy: 'stale-while-revalidate' });
    cache.set('todo', TODO);

    const { result } = renderHook(() =>
      useApi(failFetcher('Network down'), {
        cache,
        key: 'todo',
        enabled: false,
      }),
    );

    await act(async () => {
      await result.current.call();
    });

    expect(result.current.state.is).toBe('fail');
    if (result.current.state.is === 'fail') {
      expect(result.current.state.error.message).toBe('Network down');
    }
  });

  it('when a call fails with caching enabled, it never writes the failed result to the cache', async () => {
    const cache = new Cache();

    const { result } = renderHook(() =>
      useApi(failFetcher('Network down'), {
        cache,
        key: 'todo',
        enabled: false,
      }),
    );

    await act(async () => {
      await result.current.call();
    });

    expect(cache.has('todo')).toBe(false);
  });
});

describe('Api retry and re-call', () => {
  it('when called again, it aborts the request still in flight', () => {
    const signals: AbortSignal[] = [];
    const fn: Fetcher<Todo> = (signal) => {
      signals.push(signal);
      return rejectOnAbort(signal);
    };
    const { result } = renderHook(() => useApi(fn, { enabled: false }));

    act(() => {
      void result.current.call();
      void result.current.call();
    });

    expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
  });

  it('when a failed request is retried, it shows busy and then the data', async () => {
    const retry = deferred<Todo>();
    const fn = vi
      .fn<Fetcher<Todo>>()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockReturnValueOnce(retry.promise);
    const { result } = renderHook(() => useApi(fn, { enabled: false }));
    await act(async () => {
      await result.current.call();
    });

    let call!: Promise<Result<Todo>>;
    act(() => {
      call = result.current.call();
    });
    expect(result.current.state).toEqual({ is: 'busy' });
    await act(async () => {
      retry.resolve(TODO);
      await call;
    });

    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
  });

  it('when enabled turns on later, it fetches then', async () => {
    const fn = okFetcher();
    const { result, rerender } = renderHook(
      (enabled: boolean) => useApi(fn, { enabled }),
      { initialProps: false },
    );
    expect(result.current.state).toEqual({ is: 'idle' });

    rerender(true);

    await waitFor(() => {
      expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    });
  });

  it('when the key changes, it loads the entry for the new key', async () => {
    const cache = new Cache();
    cache.set('first', { id: 1, title: 'First' });
    cache.set('second', { id: 2, title: 'Second' });
    const { result, rerender } = renderHook(
      (key: string) => useApi(okFetcher(), { cache, key, enabled: false }),
      { initialProps: 'first' },
    );
    rerender('second');

    await act(async () => {
      await result.current.call();
    });

    expect(result.current.state).toEqual({
      is: 'ok',
      data: { id: 2, title: 'Second' },
    });
  });

  it('when a custom cache is passed, it serves entries from it', async () => {
    const storage = {
      strategy: 'cache-first' as const,
      get: () => TODO,
      has: () => true,
      set: () => {},
    };
    const fn = vi.fn<Fetcher<Todo>>();
    const { result } = renderHook(() =>
      useApi(fn, { cache: storage, key: 'todo', enabled: false }),
    );

    await act(async () => {
      await result.current.call();
    });

    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('Api types', () => {
  it('carries the fetcher data type into state and results', () => {
    const { result } = renderHook(() =>
      useApi(okFetcher(), { enabled: false }),
    );

    expectTypeOf(result.current.call).returns.resolves.toEqualTypeOf<
      Result<Todo>
    >();
    // @ts-expect-error data exists only after narrowing to ok
    typeOnly(() => result.current.state.data);
    // @ts-expect-error unknown cache strategy
    typeOnly(() => new Cache({ strategy: 'network-first' }));
  });
});

describe('Cache', () => {
  it('when a key was never set, it reports it as absent', () => {
    const cache = new Cache();

    expect(cache.has('todos')).toBe(false);
    expect(cache.get('todos')).toBeUndefined();
  });

  it('when a value is set, it makes it readable under the same key', () => {
    const cache = new Cache();

    cache.set('todos', ['Buy milk']);

    expect(cache.has('todos')).toBe(true);
    expect(cache.get('todos')).toEqual(['Buy milk']);
  });

  it('when a key is set twice, it overwrites the previous value', () => {
    const cache = new Cache();

    cache.set('todos', ['Buy milk']);
    cache.set('todos', ['Buy bread']);

    expect(cache.get('todos')).toEqual(['Buy bread']);
  });

  it('when two instances are created, it keeps their entries isolated', () => {
    const first = new Cache();
    const second = new Cache();

    first.set('todos', ['Buy milk']);

    expect(second.has('todos')).toBe(false);
  });

  it('when no strategy is given, it defaults to cache-first', () => {
    const cache = new Cache();

    expect(cache.strategy).toBe('cache-first');
  });

  it('when a strategy is given, it exposes it as-is', () => {
    const cache = new Cache({ strategy: 'stale-while-revalidate' });

    expect(cache.strategy).toBe('stale-while-revalidate');
  });
});

describe('Real-world usage scenarios', () => {
  it('a hook without a cache serves every later trigger from its own warm cache', async () => {
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return TODO;
    };

    const { result, unmount } = renderHook(() => useApi(fn, { key: 'todo' }));

    // Cold cache on mount: fetches once and warms the hook's own cache.
    await waitFor(() => {
      expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    });
    expect(calls).toBe(1);

    // Reconnect trigger hits the now-warm cache: no extra network call.
    act(() => {
      goOnline();
    });
    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    expect(calls).toBe(1);

    // A consumer-triggered manual refresh still prefers the cache.
    await act(async () => {
      await result.current.call();
    });
    expect(result.current.state).toEqual({ is: 'ok', data: TODO });
    expect(calls).toBe(1);

    // Unmount aborts cleanly even though nothing is in flight.
    expect(() => unmount()).not.toThrow();
  });

  it('two hooks sharing a stale-while-revalidate cache warm it once and revalidate in background', async () => {
    const cache = new Cache({ strategy: 'stale-while-revalidate' });
    let calls = 0;
    const fn: Fetcher<Todo> = async () => {
      calls += 1;
      return { id: calls, title: `Version ${calls}` };
    };

    // First component: cache is cold, so the strategy doesn't matter yet —
    // it just fetches and populates the shared cache.
    const first = renderHook(() => useApi(fn, { cache, key: 'todo' }));

    await waitFor(() => {
      expect(first.result.current.state).toEqual({
        is: 'ok',
        data: { id: 1, title: 'Version 1' },
      });
    });
    expect(calls).toBe(1);

    first.unmount();

    // Second component: same shared cache is already warm, and its
    // stale-while-revalidate strategy renders the cached value immediately,
    // then revalidates in the background.
    const second = renderHook(() => useApi(fn, { cache, key: 'todo' }));

    expect(second.result.current.state).toEqual({
      is: 'ok',
      data: { id: 1, title: 'Version 1' },
    });

    await waitFor(() => {
      expect(second.result.current.state).toEqual({
        is: 'ok',
        data: { id: 2, title: 'Version 2' },
      });
    });
    expect(cache.get('todo')).toEqual({ id: 2, title: 'Version 2' });

    // A manual "refresh" still serves the cache instantly, then revalidates again.
    let refreshResult!: Promise<Result<Todo>>;
    act(() => {
      refreshResult = second.result.current.call();
    });
    expect(second.result.current.state).toEqual({
      is: 'ok',
      data: { id: 2, title: 'Version 2' },
    });

    await act(async () => {
      await refreshResult;
    });
    expect(second.result.current.state).toEqual({
      is: 'ok',
      data: { id: 3, title: 'Version 3' },
    });
    expect(cache.get('todo')).toEqual({ id: 3, title: 'Version 3' });
    expect(calls).toBe(3);

    expect(() => second.unmount()).not.toThrow();
  });

  it('a failed background revalidation hides stale data but keeps the shared cache entry intact', async () => {
    const cache = new Cache({ strategy: 'stale-while-revalidate' });
    cache.set('todo', TODO);

    const { result, unmount } = renderHook(() =>
      useApi(failFetcher('Network down'), { cache, key: 'todo' }),
    );

    // Immediately serves the stale cached value...
    expect(result.current.state).toEqual({ is: 'ok', data: TODO });

    // ...then the background revalidation fails and replaces it with a fail state.
    await waitFor(() => {
      expect(result.current.state.is).toBe('fail');
    });
    if (result.current.state.is === 'fail') {
      expect(result.current.state.error).toBeInstanceOf(APIError);
      expect(result.current.state.error.message).toBe('Network down');
    }

    // The last known-good value survives in the cache untouched.
    expect(cache.get('todo')).toEqual(TODO);

    expect(() => unmount()).not.toThrow();
  });
});

describe('Api error normalization', () => {
  it('when given a native error, it preserves its message and cause', () => {
    const original = new Error('boom');
    const apiError = APIError.from(original);

    expect(apiError).toBeInstanceOf(APIError);
    expect(apiError.message).toBe('boom');
    expect(apiError.cause).toBe(original);
  });

  it('when given an already-normalized error, it returns the same instance', () => {
    const apiError = APIError.from(new Error('boom'));

    expect(APIError.from(apiError)).toBe(apiError);
  });

  it('when given a non-error value, it falls back to a generic message', () => {
    const apiError = APIError.from('just a string');

    expect(apiError.message).toBe('Unknown error');
    expect(apiError.cause).toBe('just a string');
  });

  it('when given an aborted request error, it reports it as aborted', () => {
    const apiError = APIError.from(new DOMException('Aborted', 'AbortError'));

    expect(apiError.isAborted).toBe(true);
  });

  it('when given a non-aborted error, it reports it as not aborted', () => {
    const apiError = APIError.from(new Error('boom'));

    expect(apiError.isAborted).toBe(false);
  });
});
