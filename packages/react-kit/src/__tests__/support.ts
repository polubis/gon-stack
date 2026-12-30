export const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

/** Rejects with an `AbortError` once the signal aborts, like `fetch` does. */
export const rejectOnAbort = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () =>
      reject(new DOMException('Aborted', 'AbortError')),
    );
  });

export const goOnline = () => window.dispatchEvent(new Event('online'));

/** Holds code that `check-types` must accept or reject but must never run. */
export const typeOnly = (_code: () => unknown) => {};
