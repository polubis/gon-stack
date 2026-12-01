import type { ReactNode, RefObject } from 'react';
import { cn } from '@repo/react-kit/cn';
import type { Lean } from './use-swipe-deck';

/**
 * The data area as a track: the view in the middle, the previous and next one
 * beside it (rendered only while a drag leans that way). A neighbour is the
 * real view when its data is at hand, else a placeholder of the same shape.
 * Neighbours are decoration: hidden from assistive tech and inert.
 */
export const SwipeDeck = ({
  lean,
  trackRef,
  className,
  previous,
  next,
  children,
}: {
  lean: Lean;
  trackRef: RefObject<HTMLDivElement | null>;
  className?: string;
  previous: ReactNode;
  next: ReactNode;
  children: ReactNode;
}) => (
  <div ref={trackRef} className="relative">
    <div className={className}>{children}</div>
    {lean === -1 ? (
      <div
        aria-hidden="true"
        data-static=""
        inert
        className={cn(
          className,
          'pointer-events-none absolute top-0 w-full -left-[calc(100%+1rem)]',
        )}
      >
        {previous}
      </div>
    ) : null}
    {lean === 1 ? (
      <div
        aria-hidden="true"
        data-static=""
        inert
        className={cn(
          className,
          'pointer-events-none absolute top-0 w-full left-[calc(100%+1rem)]',
        )}
      >
        {next}
      </div>
    ) : null}
  </div>
);
