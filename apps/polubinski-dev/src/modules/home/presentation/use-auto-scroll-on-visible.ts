import AutoScroll from 'embla-carousel-auto-scroll';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CarouselApi } from '@/libs/ui/carousel';

type UseAutoScrollOnVisibleOptions = {
  threshold?: number;
  rootMargin?: string;
};

// Embla scrolls from JS, out of CSS reach: the plugin is switched off instead.
const createAutoScroll = () =>
  AutoScroll({
    speed: 0.5,
    breakpoints: { '(prefers-reduced-motion: reduce)': { active: false } },
  });

const useAutoScrollOnVisible = <TSection extends HTMLElement = HTMLElement>(
  options?: UseAutoScrollOnVisibleOptions,
) => {
  const sectionRef = useRef<TSection>(null);
  const [carouselApi, setCarouselApi] = useState<CarouselApi | null>(null);

  const setApi = useCallback((api: CarouselApi) => {
    setCarouselApi(api ?? null);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !carouselApi) return;

    const autoScroll = carouselApi.plugins()?.autoScroll;
    if (!autoScroll) return;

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

    observer.observe(section);
    return () => observer.disconnect();
  }, [carouselApi, options?.threshold, options?.rootMargin]);

  return { sectionRef, setApi };
};

export { createAutoScroll, useAutoScrollOnVisible };
