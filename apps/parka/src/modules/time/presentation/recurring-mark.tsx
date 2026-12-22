import { Repeat } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';

/** The one mark of a task made by a recurring rule: avatar-corner icon in rows (same as finance), labelled pill in the popup. */
export const RecurringMark = ({ labelled }: { labelled?: boolean }) => (
  <span
    className={cn(
      labelled
        ? 'inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-dark'
        : 'pointer-events-none absolute -right-0.5 -bottom-0.5 grid h-5 w-5 place-items-center rounded-full border border-line-strong bg-card text-brand-dark',
    )}
    data-e2e="time:recurring-mark"
  >
    <Repeat className="h-3 w-3" aria-hidden="true" />
    <span className={cn(!labelled && 'sr-only')}>Cykliczne</span>
  </span>
);
