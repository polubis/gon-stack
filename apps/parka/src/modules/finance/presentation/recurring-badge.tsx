import { CalendarClock, Repeat } from 'lucide-react';

/** The one mark of a recurring expense: list rows and popups alike. */
export const RecurringBadge = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-dark">
    <Repeat className="h-3 w-3" aria-hidden="true" />
    Cykliczny
  </span>
);

/**
 * Subtle list-row mark on the avatar corner, label for screen readers only.
 * Two glyphs: a repeat for a rule already charged, a clock for one still ahead.
 */
export const RecurringMark = ({ upcoming }: { upcoming?: boolean }) => {
  const Glyph = upcoming ? CalendarClock : Repeat;
  return (
    <span
      className="absolute -right-0.5 -bottom-0.5 grid h-5 w-5 place-items-center rounded-full border border-line-strong bg-card text-brand-dark"
      data-e2e={
        upcoming ? 'finance:recurring-mark-upcoming' : 'finance:recurring-mark'
      }
    >
      <Glyph className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">
        {upcoming ? 'Cykliczny, nadchodzący' : 'Cykliczny, naliczony'}
      </span>
    </span>
  );
};

/** Not charged yet: a projection of the rule, outside every sum. */
export const UpcomingBadge = () => (
  <span
    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line-strong px-2 py-0.5 text-xs font-medium text-ink-soft"
    data-e2e="finance:upcoming-badge"
  >
    <CalendarClock className="h-3 w-3 max-sm:hidden" aria-hidden="true" />
    Nadchodzący
  </span>
);
