import AutoScroll from 'embla-carousel-auto-scroll';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CarouselApi } from '@/libs/ui/carousel';

type UseAutoScrollOnVisibleOptions = {
  threshold?: number;
  rootMargin?: string;
};

// Embla scrolls from JS, out of CSS reach: the plugin is switched off instead.
// Embla never initialises a switched off plugin but still hands it out, and
// `play` on such a plugin throws: it only runs between `init` and `destroy`.
const createAutoScroll = () => {
  const plugin = AutoScroll({
    speed: 0.5,
    // Only the observer below starts it: a set up (or set up anew after a resize)
    // carousel must not move while the visitor has it paused.
    playOnInit: false,
    breakpoints: { '(prefers-reduced-motion: reduce)': { active: false } },
  });
  let initialised = false;

  return {
    ...plugin,
    init: (...args: Parameters<typeof plugin.init>) => {
      initialised = true;
      plugin.init(...args);
    },
    destroy: () => {
      initialised = false;
      plugin.destroy();
    },
    play: () => {
      if (initialised) plugin.play();
    },
  };
};

const useAutoScrollOnVisible = <TSection extends HTMLElement = HTMLElement>(
  options?: UseAutoScrollOnVisibleOptions,
) => {
  const sectionRef = useRef<TSection>(null);
  const [carouselApi, setCarouselApi] = useState<CarouselApi | null>(null);

  const [paused, setPaused] = useState(false);

  const togglePaused = useCallback(() => setPaused((value) => !value), []);

  const setApi = useCallback((api: CarouselApi) => {
    setCarouselApi(api ?? null);
  }, []);

  // Dragging or tabbing to a slide stops the plugin for good: it counts as the
  // visitor's pause, or the button would claim the carousel still moves.
  useEffect(() => {
    if (!carouselApi) return;

    const pause = () => setPaused(true);
    carouselApi.on('pointerDown', pause);
    carouselApi.on('slideFocusStart', pause);
    return () => {
      carouselApi.off('pointerDown', pause);
      carouselApi.off('slideFocusStart', pause);
    };
  }, [carouselApi]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !carouselApi) return;

    const autoScroll = carouselApi.plugins()?.autoScroll;
    if (!autoScroll) return;
    if (paused) {
      autoScroll.stop();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry?.isIntersecting) {
          autoScroll.play();
        } else {
          autoScroll.stop();
        }
      },
      {
        threshold: options?.threshold ?? 0.1,
        rootMargin: options?.rootMargin ?? '0px',
      },
    );

    // A reInit (resize, motion preference) restarts the plugin even off screen:
    // observing again reports where the section is now.
    const sync = () => {
      observer.unobserve(section);
      observer.observe(section);
    };

    observer.observe(section);
    carouselApi.on('reInit', sync);
    return () => {
      carouselApi.off('reInit', sync);
      observer.disconnect();
    };
  }, [carouselApi, paused, options?.threshold, options?.rootMargin]);

  return { sectionRef, setApi, paused, togglePaused };
};

export { createAutoScroll, useAutoScrollOnVisible };
