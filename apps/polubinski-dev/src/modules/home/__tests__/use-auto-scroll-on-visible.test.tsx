import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CarouselApi } from '@/libs/ui/carousel';

import { useAutoScrollOnVisible } from '../presentation/use-auto-scroll-on-visible';

let report: (isIntersecting: boolean) => void;
const disconnect = vi.fn();

const autoScroll = { play: vi.fn(), stop: vi.fn() };
const carousel = {
  plugins: () => ({ autoScroll }),
} as unknown as CarouselApi;

const Section = ({ api }: { api: CarouselApi }) => {
  const { sectionRef, setApi } = useAutoScrollOnVisible();

  useEffect(() => setApi(api), [api, setApi]);

  return <section ref={sectionRef} />;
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
        observe() {}
        disconnect = disconnect;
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

  it('stops watching after the section is removed', () => {
    const { unmount } = render(<Section api={carousel} />);

    unmount();

    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('leaves a carousel without auto scroll alone', () => {
    const plain = { plugins: () => ({}) } as unknown as CarouselApi;

    render(<Section api={plain} />);

    expect(disconnect).not.toHaveBeenCalled();
    expect(autoScroll.play).not.toHaveBeenCalled();
  });
});
