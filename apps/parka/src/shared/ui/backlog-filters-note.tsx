import type { ComponentProps } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';

type Props = Omit<ComponentProps<'div'>, 'children'> & {
  /** Active filters in words, e.g. `Praca, Niezrobione`. */
  description: string;
  onReset: () => void;
};

/** Top of a backlog list: says the module filters narrow it too, with a reset. */
export const BacklogFiltersNote = ({
  description,
  onReset,
  className,
  ...props
}: Props) => (
  <div
    role="note"
    {...props}
    className={cn(
      'flex items-center gap-2 rounded-xl bg-brand-softer p-3 text-sm text-ink',
      className,
    )}
  >
    <SlidersHorizontal
      className="h-4 w-4 shrink-0 text-brand-dark"
      aria-hidden="true"
    />
    <span className="min-w-0 flex-1">
      Backlog zawężają filtry: {description}
    </span>
    <button
      type="button"
      onClick={onReset}
      className="pressable shrink-0 rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold text-ink hover:bg-brand-softer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      Resetuj filtry
    </button>
  </div>
);
