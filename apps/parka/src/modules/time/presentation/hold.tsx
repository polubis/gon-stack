import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { cn } from '@repo/react-kit/cn';

/** How long a press must last to send a task to the last step. */
export const HOLD_MS = 1500;

/** A pointer that travels further is dragging or swiping, not holding. */
const SLOP_PX = 10;

/** Press (pointer or Enter/Space) on a control: a short one calls `onPress`, a hold of `HOLD_MS` calls `onHold` instead. */
export const useHold = (onPress: () => void, onHold: () => void) => {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (timer.current) return;
    held.current = false;
    setHolding(true);
    timer.current = setTimeout(() => {
      held.current = true;
      stop();
      onHold();
    }, HOLD_MS);
  };
  const release = () => {
    const pending = timer.current !== null;
    stop();
    return pending;
  };
  useEffect(() => stop, []);
  return {
    holding,
    bind: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        origin.current = { x: event.clientX, y: event.clientY };
        start();
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const { x, y } = origin.current;
        if (Math.hypot(event.clientX - x, event.clientY - y) > SLOP_PX) stop();
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onContextMenu: (event: { preventDefault: () => void }) =>
        event.preventDefault(),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        // Auto repeat of a key still down must not start a second hold.
        if (!event.repeat) start();
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (release()) onPress();
      },
      onClick: (event: { detail: number }) => {
        // Keyboard activation (detail 0) is handled on key up.
        if (event.detail === 0) return;
        if (held.current) {
          held.current = false;
          return;
        }
        onPress();
      },
    },
  };
};

/** Tinted bar filling its positioned parent from the left while a press is held. */
export const HoldFill = ({
  holding,
  className,
}: {
  holding: boolean;
  className?: string;
}) => (
  <span
    aria-hidden="true"
    data-holding={holding}
    className={cn(
      'pointer-events-none absolute inset-y-0 left-0 w-0 bg-brand/15 transition-[width] duration-0 data-[holding=true]:w-full data-[holding=true]:duration-1500 data-[holding=true]:ease-linear motion-reduce:hidden',
      className,
    )}
  />
);
