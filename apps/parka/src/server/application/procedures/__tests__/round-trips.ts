import { vi } from 'vitest';

/**
 * Runs `run` on a fake clock where every round trip costs `latencyMs`, and
 * counts the trips it had to wait for one after another. Overlapping calls
 * cost one. Machine load cannot change the number.
 */
export const roundTrips = async <T>(
  latencyMs: number,
  run: () => Promise<T>,
) => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
  try {
    const start = Date.now();
    const pending = run();
    await vi.runAllTimersAsync();
    const response = await pending;
    return { response, trips: (Date.now() - start) / latencyMs };
  } finally {
    vi.useRealTimers();
  }
};
