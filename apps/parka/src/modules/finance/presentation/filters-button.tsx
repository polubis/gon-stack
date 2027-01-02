import { SlidersHorizontal } from 'lucide-react';
import { openModal } from '@/shared/router/modal-stack';
import { activeFilterCount } from '../domain/filters';
import type { FinanceSection } from '../domain/section';
import { useContext } from './context';
import { FILTERS_MODAL } from './modal-ids';

/** Header button that opens the filters panel; shows how many filters narrow the expense cards. Named from content (WCAG 2.5.3). */
export const FiltersButton = ({ section }: { section: FinanceSection }) => {
  const filters = useContext().useFilters();
  // Other sections are narrowed by the period only.
  const count = section === 'expenses' ? activeFilterCount(filters) : 0;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-e2e="finance:filters-open"
      onClick={() => openModal(FILTERS_MODAL)}
      className="pressable relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink shadow-card hover:bg-brand-softer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:inline-flex md:w-auto md:gap-1.5 md:px-4 md:text-sm md:font-semibold"
    >
      <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
      <span className="sr-only md:not-sr-only">Filtry</span>
      {count > 0 ? (
        <>
          {' '}
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger-strong px-1 text-micro font-bold text-on-brand ring-2 ring-surface md:static md:bg-brand md:px-1.5 md:ring-0">
            {count}
          </span>{' '}
          <span className="sr-only">(aktywne)</span>
        </>
      ) : null}
    </button>
  );
};
