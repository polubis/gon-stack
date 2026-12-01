import {
  useEffect,
  useRef,
  useState,
  type RefObject,
  type TouchEvent,
} from 'react';

/** Share of the width a drag must reach to switch; below it the view returns. */
export const COMMIT_SHARE = 1 / 3;

/** How much more horizontal than vertical a drag must be. */
const MIN_RATIO = 1.5;

/** Share of the finger travel kept where there is nothing further. */
const RUBBER = 0.2;

/** Gap between the view and its neighbours (matches the pane offset). */
const GAP = '1rem';

const MOTION_MS = 220;

const CONTROLS = 'input, textarea, select, [role="slider"]';

export type Lean = -1 | 0 | 1;

const reduced = (): boolean =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Swipe is a touch gesture: off where the main pointer is a mouse. */
const touchPrimary = (): boolean =>
  window.matchMedia?.('(pointer: coarse)').matches ?? true;

/** A swipe that starts in a sideways scroller or a control belongs to it. */
const ownsGesture = (target: EventTarget, root: HTMLElement): boolean => {
  for (let el = target as HTMLElement | null; el; el = el.parentElement) {
    if (el.matches?.(CONTROLS)) return true;
    if (el === root) return false;
    if (el.scrollWidth > el.clientWidth) {
      const overflow = getComputedStyle(el).overflowX;
      if (overflow === 'auto' || overflow === 'scroll') return true;
    }
  }
  return false;
};

/**
 * Drag-to-switch gesture. The track follows the finger one to one with the
 * previous / next view beside it (`lean` tells which one to render). Letting
 * go at a third of the width or more completes the move; below it the track
 * glides back. Where `canStep` says no, the drag only resists. Touch devices
 * only (coarse pointer); motion is off with `prefers-reduced-motion`.
 * `slide` is the short slide-in for moves that did not come from a drag.
 */
export const useSwipeDeck = ({
  canStep,
  onStep,
  enabled = true,
}: {
  canStep: (by: 1 | -1) => boolean;
  onStep: (by: 1 | -1) => void;
  enabled?: boolean;
}) => {
  const start = useRef<{ x: number; y: number } | null>(null);
  const track = useRef<HTMLElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [lean, setLean] = useState<Lean>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const width = () => track.current?.offsetWidth || window.innerWidth;

  const place = (dx: number) => {
    const el = track.current;
    if (!el || reduced()) return;
    const free = canStep(dx < 0 ? 1 : -1);
    el.style.willChange = 'transform';
    el.style.transition = 'none';
    el.style.transform = `translateX(${dx * (free ? 1 : RUBBER)}px)`;
  };

  const settle = (to: string, done: () => void) => {
    const el = track.current;
    if (!el || reduced()) {
      done();
      return;
    }
    el.style.transition = `transform ${MOTION_MS}ms ease-out`;
    el.style.transform = to;
    timer.current = window.setTimeout(() => {
      el.style.transition = '';
      el.style.transform = '';
      el.style.willChange = '';
      done();
    }, MOTION_MS);
  };

  const slide = (forward: boolean) => {
    const el = track.current;
    if (!el || reduced() || typeof el.animate !== 'function') return;
    el.animate(
      [
        { transform: `translateX(${forward ? '' : '-'}18%)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: MOTION_MS, easing: 'ease-out' },
    );
  };

  return {
    slide,
    lean,
    /** Goes on the track that wraps the data: the filters stay put. */
    trackRef: track as RefObject<HTMLDivElement | null>,
    gesture: {
      onTouchStart: (e: TouchEvent<HTMLElement>) => {
        const touch = e.touches[0];
        window.clearTimeout(timer.current);
        start.current =
          enabled &&
          e.touches.length === 1 &&
          touch &&
          e.currentTarget.contains(e.target as Node) &&
          touchPrimary() &&
          !ownsGesture(e.target, e.currentTarget)
            ? { x: touch.clientX, y: touch.clientY }
            : null;
      },
      onTouchMove: (e: TouchEvent<HTMLElement>) => {
        const from = start.current;
        const touch = e.touches[0];
        if (!from || !touch) return;
        const dx = touch.clientX - from.x;
        const dy = touch.clientY - from.y;
        if (Math.abs(dx) < MIN_RATIO * Math.abs(dy)) return;
        const by = dx < 0 ? 1 : -1;
        setLean(canStep(by) ? by : 0);
        place(dx);
      },
      onTouchEnd: (e: TouchEvent<HTMLElement>) => {
        const from = start.current;
        const touch = e.changedTouches[0];
        start.current = null;
        if (!from || !touch) return;
        const dx = touch.clientX - from.x;
        const dy = touch.clientY - from.y;
        const by = dx < 0 ? 1 : -1;
        const commit =
          Math.abs(dx) >= width() * COMMIT_SHARE &&
          Math.abs(dx) >= MIN_RATIO * Math.abs(dy) &&
          canStep(by);
        if (commit) {
          const sign = by === 1 ? '-' : '';
          settle(
            `translateX(calc(${sign}100% ${by === 1 ? '-' : '+'} ${GAP}))`,
            () => {
              onStep(by);
              setLean(0);
            },
          );
        } else {
          settle('', () => setLean(0));
        }
      },
      onTouchCancel: () => {
        start.current = null;
        settle('', () => setLean(0));
      },
    },
  };
};
