import { closeModal } from '@/shared/router/modal-stack';
import { BacklogFiltersNote } from '@/shared/ui/backlog-filters-note';
import { Button } from '@/shared/ui/controls';
import { STATS_MODAL } from '@/shared/ui/stats-button';
import type { Period } from '@/shared/period/period';
import {
  activeFilterCount,
  describeFilters,
  NO_FILTERS,
} from '../domain/filters';
import { periodTitle } from '../domain/period';
import { CategoriesCard } from './categories-card';
import { useContext } from './context';
import { DetailDialog, DialogActions } from './detail-dialog';
import { LimitsCard } from './limits-card';
import { StatsSkeleton } from './skeleton';
import { SpendingChart } from './spending-chart';

/**
 * Statistics of the shown period: categories, limits and spending over time.
 * Mounted only while open, so moving between periods never draws them.
 */
export const FinanceStats = ({ period }: { period: Period }) => {
  const ctx = useContext();
  const initialized = ctx.useInitialized();
  const summary = ctx.useSummaryOf(period);
  const categories = ctx.useCategories();
  const filters = ctx.useFilters();
  const close = () => closeModal(STATS_MODAL);

  return (
    <DetailDialog
      wide
      modal={STATS_MODAL}
      data-e2e="finance:stats-dialog"
      title="Statystyki"
      description={periodTitle(period)}
      onClose={close}
    >
      {activeFilterCount(filters) > 0 ? (
        <BacklogFiltersNote
          data-e2e="finance:stats-filters-note"
          className="mb-3"
          lead="Kategorie i wykres zawężają filtry"
          description={describeFilters(filters, categories)}
          onReset={() =>
            ctx.setFilters({
              ...NO_FILTERS,
              sort: filters.sort,
              direction: filters.direction,
            })
          }
        />
      ) : null}
      <div className="grid gap-3 md:gap-4 lg:grid-cols-2">
        {initialized && summary ? (
          <>
            <CategoriesCard period={period} summary={summary} />
            <LimitsCard period={period} />
            <SpendingChart period={period} summary={summary} />
          </>
        ) : (
          <StatsSkeleton />
        )}
      </div>
      <DialogActions>
        <Button
          variant="ghost"
          data-e2e="finance:stats-close"
          onClick={close}
          className="w-auto px-4 py-2"
        >
          Zamknij
        </Button>
      </DialogActions>
    </DetailDialog>
  );
};
