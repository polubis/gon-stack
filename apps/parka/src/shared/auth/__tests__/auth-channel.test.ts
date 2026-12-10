import { afterEach, describe, expect, it, vi } from 'vitest';
import { announceAuthChange, onAuthChange } from '../integration/auth-channel';

afterEach(() => vi.unstubAllGlobals());

describe('auth change between tabs', () => {
  it('tells a listening tab that the account changed', async () => {
    const heard = vi.fn();
    const stop = onAuthChange(heard);

    announceAuthChange();

    await vi.waitFor(() => expect(heard).toHaveBeenCalledTimes(1));
    stop();
  });

  it('stops telling a tab that unsubscribed', async () => {
    const heard = vi.fn();
    const stop = onAuthChange(heard);
    const other = vi.fn();
    const stopOther = onAuthChange(other);
    stop();

    announceAuthChange();

    await vi.waitFor(() => expect(other).toHaveBeenCalled());
    expect(heard).not.toHaveBeenCalled();
    stopOther();
  });

  it('stays silent where tabs cannot talk to each other', () => {
    vi.stubGlobal('BroadcastChannel', undefined);

    const stop = onAuthChange(vi.fn());

    expect(() => announceAuthChange()).not.toThrow();
    expect(() => stop()).not.toThrow();
  });
});
