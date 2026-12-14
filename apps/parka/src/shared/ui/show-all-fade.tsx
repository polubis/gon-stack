import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@repo/react-kit/cn';
import type { E2eId } from '@/__e2e__/selectors';
import { Button } from '@/shared/ui/controls';
import { LIST_BLEED } from '@/shared/ui/list-bleed';

/** "Pokaż wszystkie" pinned over a fade at the bottom of a capped list box. */
export const ShowAllFade = ({
  onClick,
  'data-e2e': dataE2e,
}: {
  onClick: () => void;
  'data-e2e': E2eId;
}) => (
  <div className="absolute inset-x-0 bottom-0 flex h-16 items-end justify-center bg-linear-to-t from-card from-40% to-transparent">
    <Button
      variant="ghost"
      className="w-auto px-3 py-1.5"
      onClick={onClick}
      data-e2e={dataE2e}
    >
      Pokaż wszystkie
    </Button>
  </div>
);

/**
 * For every box holding the "show all" fade at the bottom of a card:
 * a bleeding box sits one card padding (`1rem`) above the card's bottom edge and
 * reaches its sides, so its square corners would poke out of the card's round
 * ones. The corner radius that stays tangent inside the card frame is the card
 * radius minus its 1px border minus that padding.
 */
export const CARD_BOTTOM_CORNER =
  'rounded-b-[calc(var(--radius-3xl)-1px-1rem)]';

/** Height of the box is a token: the same for skeleton, empty state and list. */
export const FOLD_BOX = 'h-(--fold-h)';

/** Primary lists of a screen (tasks, topics): taller, like the finance expenses list. */
export const LIST_BOX = 'h-(--list-h)';

/**
 * Fixed-height box (`--fold-h`, one rem value per supported breakpoint) for a
 * list that may grow: the rest hides behind the fade, the button opens the
 * full list in a popup. The box never changes size, so data arriving causes
 * no jump. `overflowing` forces the fade (known row count); otherwise it
 * shows when the content measures taller than the box.
 *
 * The box clips without being a scroll container, so revealing a changed row
 * scrolls the page only and the fade stays put. It may scroll just while the
 * keyboard is inside, to show a focused row from below the fold.
 */
export const FoldedList = ({
  overflowing = false,
  size = 'card',
  bleed = false,
  onShowAll,
  'data-e2e': dataE2e,
  className,
  children,
}: {
  overflowing?: boolean;
  size?: 'card' | 'list';
  /** Content bleeds out of the card padding: the box bleeds with it, so nothing is clipped. */
  bleed?: boolean;
  onShowAll: () => void;
  'data-e2e': E2eId;
  className?: string;
  children: ReactNode;
}) => {
  const box = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setMeasured(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={box}
      data-fold
      className={cn(
        // Unlike `hidden`, `clip` keeps the automatic minimum width.
        'relative min-w-0 overflow-clip has-focus-visible:overflow-hidden',
        size === 'list' ? LIST_BOX : FOLD_BOX,
        bleed && [LIST_BLEED.card.list, CARD_BOTTOM_CORNER],
        className,
      )}
    >
      {bleed ? (
        <div className={cn(LIST_BLEED.card.row, 'h-full')}>{children}</div>
      ) : (
        children
      )}
      {overflowing || measured ? (
        <ShowAllFade onClick={onShowAll} data-e2e={dataE2e} />
      ) : null}
    </div>
  );
};
