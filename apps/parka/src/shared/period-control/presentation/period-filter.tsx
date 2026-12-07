import type { ReactNode } from 'react';

/**
 * "Okres" field of a filters panel. Holds the period control of the main view
 * (set to the period the view shows), so the panel's counters and the lists
 * agree.
 */
export const PeriodFilter = ({ children }: { children: ReactNode }) => (
  <div
    role="group"
    aria-label="Okres filtrów"
    className="flex flex-col gap-2 border-b border-line pb-4"
  >
    <span aria-hidden="true" className="text-sm font-semibold text-ink">
      Okres
    </span>
    {children}
  </div>
);
