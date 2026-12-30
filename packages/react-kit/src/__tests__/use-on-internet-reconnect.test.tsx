import { act, renderHook } from '@testing-library/react';
import { useOnInternetReconnect } from '../use-on-internet-reconnect.js';
import { goOnline } from './support.js';

describe('Internet reconnect listener', () => {
  it('when the browser regains connectivity, it invokes the callback', () => {
    const onReconnect = vi.fn();

    renderHook(() => useOnInternetReconnect(onReconnect));

    expect(onReconnect).not.toHaveBeenCalled();

    act(() => {
      goOnline();
    });

    expect(onReconnect).toHaveBeenCalledTimes(1);
  });

  it('when the callback changes between renders, it invokes the latest one', () => {
    const first = vi.fn();
    const second = vi.fn();

    const { rerender } = renderHook(
      ({ callback }) => useOnInternetReconnect(callback),
      { initialProps: { callback: first } },
    );

    rerender({ callback: second });

    act(() => {
      goOnline();
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('when unmounted, it removes the listener so later online events are ignored', () => {
    const onReconnect = vi.fn();
    const { unmount } = renderHook(() => useOnInternetReconnect(onReconnect));

    unmount();

    act(() => {
      goOnline();
    });

    expect(onReconnect).not.toHaveBeenCalled();
  });

  it('when the connection drops, it does not invoke the callback', () => {
    const onReconnect = vi.fn();
    renderHook(() => useOnInternetReconnect(onReconnect));

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });

    expect(onReconnect).not.toHaveBeenCalled();
  });

  it('when the connection returns repeatedly, it invokes the callback each time', () => {
    const onReconnect = vi.fn();
    renderHook(() => useOnInternetReconnect(onReconnect));

    act(() => {
      goOnline();
      goOnline();
    });

    expect(onReconnect).toHaveBeenCalledTimes(2);
  });

  it('when one of two listeners unmounts, the other keeps working', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { unmount } = renderHook(() => useOnInternetReconnect(first));
    renderHook(() => useOnInternetReconnect(second));

    unmount();
    act(() => {
      goOnline();
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
