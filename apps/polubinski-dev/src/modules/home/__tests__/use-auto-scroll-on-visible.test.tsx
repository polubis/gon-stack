import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CarouselApi } from '@/libs/ui/carousel';

import {
  createAutoScroll,
  useAutoScrollOnVisible,
} from '../presentation/use-auto-scroll-on-visible';

let report: (isIntersecting: boolean) => void;
const disconnect = vi.fn();
const observe = vi.fn();

const autoScroll = { play: vi.fn(), stop: vi.fn() };
const handlers: Record<string, () => void> = {};
const events = {
  on: (event: string, handler: () => void) => {
    handlers[event] = handler;
  },
  off: () => {},
};
const carousel = {
  ...events,
  plugins: () => ({ autoScroll }),
} as unknown as CarouselApi;

const Section = ({ api }: { api: CarouselApi }) => {
  const { sectionRef, setApi, togglePaused } = useAutoScrollOnVisible();

  useEffect(() => setApi(api), [api, setApi]);

  return (
    <section ref={sectionRef}>
      <button type="button" onClick={togglePaused}>
        toggle
      </button>
    </section>
  );
};

describe('Carousel auto scroll', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          report = (isIntersecting) =>
            callback(
              [{ isIntersecting } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            );
        }
        observe = observe;
        unobserve() {}
        disconnect = () => {
          disconnect();
          // A disconnected observer reports nothing any more.
          report = () => {};
        };
      },
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('runs while the section is on screen', () => {
    render(<Section api={carousel} />);

    act(() => report(true));

    expect(autoScroll.play).toHaveBeenCalledOnce();
    expect(autoScroll.stop).not.toHaveBeenCalled();
  });

  it('pauses once the section leaves the screen', () => {
    render(<Section api={carousel} />);

    act(() => report(true));
    act(() => report(false));

    expect(autoScroll.stop).toHaveBeenCalledOnce();
  });

  it('stays paused when the section comes back on screen', () => {
    render(<Section api={carousel} />);

    fireEvent.click(screen.getByRole('button'));
    act(() => report(false));
    act(() => report(true));

    expect(autoScroll.stop).toHaveBeenCalled();
    expect(autoScroll.play).not.toHaveBeenCalled();
  });

  it('runs again once resumed', () => {
    render(<Section api={carousel} />);

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('button'));
    act(() => report(true));

    expect(autoScroll.play).toHaveBeenCalledOnce();
  });

  it.each([
    ['drags a slide', 'pointerDown'],
    ['tabs to a slide', 'slideFocusStart'],
  ])('stays paused after the visitor %s', (_, event) => {
    render(<Section api={carousel} />);

    act(() => handlers[event]!());
    act(() => report(false));
    act(() => report(true));

    expect(autoScroll.play).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button'));
    act(() => report(true));

    expect(autoScroll.play).toHaveBeenCalledOnce();
  });

  it('checks the screen again after the carousel sets itself up anew', () => {
    render(<Section api={carousel} />);

    act(() => handlers.reInit!());

    expect(observe).toHaveBeenCalledTimes(2);
  });

  it('stops watching after the section is removed', () => {
    const { unmount } = render(<Section api={carousel} />);

    unmount();

    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('leaves a carousel without auto scroll alone', () => {
    const plain = { ...events, plugins: () => ({}) } as unknown as CarouselApi;

    render(<Section api={plain} />);

    expect(disconnect).not.toHaveBeenCalled();
    expect(autoScroll.play).not.toHaveBeenCalled();
  });
});

describe('Auto scroll Embla never set up', () => {
  it('ignores being told to run or pause', () => {
    const autoScrollPlugin = createAutoScroll();

    expect(() => autoScrollPlugin.play()).not.toThrow();
    expect(() => autoScrollPlugin.stop()).not.toThrow();
  });
});
