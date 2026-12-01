import { useEffect, useState } from 'react';

/** Longest entrance animation (ring: 1.1s + 0.15s delay) with some slack. */
const REVEAL_MS = 1500;

/**
 * Entrance animations belong to the first reveal of a screen. Spread the
 * result on the screen root: once `ready` has held for `REVEAL_MS` the root
 * is marked static and `index.css` turns the entrance animations of its
 * descendants off, so swiping between periods or catalogs neither replays
 * them nor pays for them. Row create/update/delete transitions stay.
 */
export const useStaticAfterReveal = (ready: boolean) => {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!ready || revealed) return;
    const timer = window.setTimeout(() => setRevealed(true), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [ready, revealed]);

  return { 'data-static': revealed ? '' : undefined };
};
