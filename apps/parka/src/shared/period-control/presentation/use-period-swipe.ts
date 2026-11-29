import {
  canGoNext,
  clampPeriod,
  shiftPeriod,
  type Period,
} from '@/shared/period/period';
import { useSwipeDeck } from '@/shared/swipe-deck/presentation/use-swipe-deck';

/**
 * Drag to step the period: left for the next one, right for the previous one
 * (see `useSwipeDeck`: the neighbours show while dragging, a third of the
 * width completes the move). `go` is the same step for the buttons and
 * pickers. Custom ranges do not swipe; the future is off unless `allowFuture`.
 */
export const usePeriodSwipe = ({
  period,
  today,
  onChange,
  allowFuture = false,
}: {
  period: Period;
  today: string;
  onChange: (period: Period) => void;
  allowFuture?: boolean;
}) => {
  const hasNext = allowFuture || canGoNext(period, today);

  const step = (by: 1 | -1): Period => {
    const next = shiftPeriod(period, by);
    return by === -1 || allowFuture ? next : clampPeriod(next, today);
  };

  const deck = useSwipeDeck({
    enabled: period.kind !== 'custom',
    canStep: (by) => by === -1 || hasNext,
    onStep: (by) => onChange(step(by)),
  });

  const go = (next: Period) => {
    deck.slide(next.from >= period.from);
    onChange(next);
  };

  return { go, deck, gesture: deck.gesture };
};
