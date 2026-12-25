import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMinDelay } from '../presentation/use-min-delay';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('minimum delay', () => {
  it('is not elapsed right after mount', () => {
    const { result } = renderHook(() => useMinDelay(500));

    expect(result.current).toBe(false);
  });

  it('turns elapsed once the time has passed', () => {
    const { result } = renderHook(() => useMinDelay(500));

    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it('never turns elapsed when unmounted early', () => {
    const { unmount } = renderHook(() => useMinDelay(500));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
