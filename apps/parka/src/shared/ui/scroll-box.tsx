import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@repo/react-kit/cn';
import type { E2eId } from '@/__e2e__/selectors';
import { LIST_BLEED } from '@/shared/ui/list-bleed';

/**
 * A bleeding box sits one card padding (`1rem`) above the card's bottom edge and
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

/** Ref of a row just added at the end of a box: brings it into view once. */
export const scrollToNew = (el: HTMLElement | null) =>
  el?.scrollIntoView?.({ block: 'nearest' });

/**
 * Fixed-height box (`--fold-h`, one rem value per supported breakpoint) holding
 * a whole list: what does not fit is reached by scrolling. The box never changes
 * size, so data arriving causes no jump. While it scrolls it takes focus, so the
 * keyboard can reach every row.
 */
export const ScrollBox = ({
  label,
  size = 'card',
  bleed = false,
  'data-e2e': dataE2e,
  className,
  children,
}: {
  label: string;
  size?: 'card' | 'list';
  /** Content bleeds out of the card padding: the box bleeds with it, so nothing is clipped. */
  bleed?: boolean;
  'data-e2e'?: E2eId;
  className?: string;
  children: ReactNode;
}) => {
  const box = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setScrolls(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [children]);
  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      tabIndex={scrolls ? 0 : undefined}
      data-e2e={dataE2e}
      className={cn(
        'relative overflow-x-hidden overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
        size === 'list' ? LIST_BOX : FOLD_BOX,
        bleed ? [LIST_BLEED.card.list, CARD_BOTTOM_CORNER] : 'pr-2',
        className,
      )}
    >
      {bleed ? (
        <div className={cn(LIST_BLEED.card.row, 'h-full')}>{children}</div>
      ) : (
        children
      )}
    </div>
  );
};
