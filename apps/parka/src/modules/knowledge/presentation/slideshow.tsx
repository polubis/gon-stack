import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { imageLine, splitParts } from './media-source';
import { Markdown } from './markdown';

const NAV =
  'inline-flex size-9 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-hover-soft disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';
const SWIPE = 40;

const Slide = ({ source }: { source: string }) => {
  const groups: ({ alt: string; src: string } | string)[] = [];
  for (const line of source.split('\n')) {
    const image = imageLine(line);
    const last = groups.at(-1);
    if (image) groups.push(image);
    else if (typeof last === 'string')
      groups[groups.length - 1] = `${last}\n${line}`;
    else groups.push(line);
  }
  return (
    <div className="flex flex-col gap-3">
      {groups.map((group, at) =>
        typeof group === 'string' ? (
          group.trim() ? (
            <Markdown key={at} source={group} />
          ) : null
        ) : (
          <img
            key={at}
            src={group.src}
            alt={group.alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="mx-auto max-h-80 w-auto max-w-full rounded-xl object-contain"
          />
        ),
      )}
    </div>
  );
};

/**
 * ```slideshow``` block: slides split by a `---` line. A slide is Markdown;
 * a line `![alt](https://...)` becomes an image. Buttons, arrow keys, swipe.
 */
export const Slideshow = ({ source }: { source: string }) => {
  const slides = splitParts(source);
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  if (slides.length === 0) return null;
  const last = slides.length - 1;
  const go = (step: number) =>
    setIndex((i) => Math.min(last, Math.max(0, i + step)));

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    event.stopPropagation();
    go(step);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (start.current === null) return;
    const dx = event.clientX - start.current;
    start.current = null;
    if (Math.abs(dx) >= SWIPE) go(dx < 0 ? 1 : -1);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Pokaz slajdów"
      data-no-swipe=""
      onKeyDown={onKeyDown}
      className="flex flex-col gap-2 rounded-2xl border border-line p-3"
    >
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`Slajd ${index + 1} z ${slides.length}`}
        tabIndex={0}
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0) start.current = e.clientX;
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
        className="touch-pan-y rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <div
          key={index}
          className="animate-timeline-in motion-reduce:animate-none"
        >
          <Slide source={slides[index]!} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Poprzedni slajd"
          disabled={index === 0}
          onClick={() => go(-1)}
          className={NAV}
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <span aria-hidden="true" className="text-sm text-ink-soft">
          {index + 1} / {slides.length}
        </span>
        <button
          type="button"
          aria-label="Następny slajd"
          disabled={index === last}
          onClick={() => go(1)}
          className={NAV}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
