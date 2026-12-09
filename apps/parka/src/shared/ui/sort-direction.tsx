import type { ComponentProps } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import {
  SORT_DIRECTION_LABELS,
  SORT_DIRECTIONS,
  type SortDirection,
} from '@/shared/sort/direction';

/** Ascending / descending choice that goes right under the "sort by" group. */
export const SortDirectionRadios = ({
  value,
  onChange,
  'data-e2e': e2e,
}: Pick<ComponentProps<'div'>, 'data-e2e'> & {
  value: SortDirection;
  onChange: (value: SortDirection) => void;
}) => (
  <div
    role="radiogroup"
    aria-label="Kierunek sortowania"
    data-e2e={e2e}
    className="flex flex-col gap-2 border-b border-line pb-4"
  >
    <span aria-hidden="true" className="text-sm font-semibold text-ink">
      Kierunek sortowania
    </span>
    <div className="flex flex-wrap gap-2">
      {SORT_DIRECTIONS.map((direction) => {
        const Icon = direction === 'asc' ? ArrowUp : ArrowDown;
        return (
          <button
            key={direction}
            type="button"
            role="radio"
            aria-checked={direction === value}
            onClick={() => onChange(direction)}
            className={cn(
              'pressable inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand',
              direction === value
                ? 'border-brand bg-brand text-on-brand'
                : 'border-line bg-card text-ink hover:bg-brand-softer',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {SORT_DIRECTION_LABELS[direction]}
          </button>
        );
      })}
    </div>
  </div>
);
