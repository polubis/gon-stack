import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 700;

/** Slow start, very fast finish: cubic ease-in. */
export const easeIn = (t: number): number => t * t * t;

/**
 * One frame of the swap: characters before the cursor already belong to
 * `to`, the rest still show `from`. Progress 1 is always exactly `to`.
 */
export const typedFrame = (
  from: string,
  to: string,
  progress: number,
): string => {
  const length = Math.max(from.length, to.length);
  const cursor = Math.floor(
    easeIn(Math.min(1, Math.max(0, progress))) * length,
  );
  if (progress >= 1) return to;
  return (
    to.slice(0, cursor) + from.slice(cursor, Math.min(from.length, length))
  );
};

/** No matchMedia (tests) counts as reduced, like list changes: text just swaps. */
const reduced = () =>
  typeof window.matchMedia !== 'function' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The text as it is while it swaps to `text`, character by character with an
 * ease-in pace. A new `text` mid-swap restarts from what is on screen right
 * now, so characters are replaced in place and the swap never stalls.
 * Reduced motion: the text changes at once. Show the result aria-hidden and
 * keep the full `text` for assistive tech elsewhere.
 */
export const useTypedText = (text: string): string => {
  const [shown, setShown] = useState(text);
  const shownRef = useRef(text);

  useEffect(() => {
    if (shownRef.current === text) return;
    if (reduced()) {
      shownRef.current = text;
      return;
    }
    const from = shownRef.current;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const progress = (performance.now() - start) / DURATION_MS;
      const next = typedFrame(from, text, progress);
      shownRef.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text]);

  return reduced() ? text : shown;
};
