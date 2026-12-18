import { Receipt } from 'lucide-react';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { BacklogFiltersNote } from '@/shared/ui/backlog-filters-note';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { rangeLabel, monthLabel } from '@/shared/date/date';
import { addDays, type Period } from '@/shared/period/period';
import {
  describeFilters,
  NO_FILTERS,
  activeFilterCount,
  sortExpenses,
} from '../domain/filters';
import { money } from '../domain/format';
import { useContext } from './context';
import { DetailDialog, DialogActions } from './detail-dialog';
import { daySums, ExpenseList } from './month-expenses';
import { expenseModal } from './modal-ids';
import { expensesInPeriod, sumAmount } from './selectors';

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

/** `Grudzień 2026` for a whole month, a date or a range otherwise. */
const titleOf = (from: string, to: string): string => {
  const wholeMonth =
    from !== to &&
    from.slice(0, 7) === to.slice(0, 7) &&
    from.endsWith('-01') &&
    addDays(to, 1).endsWith('-01');
  return wholeMonth
    ? capitalize(monthLabel(from.slice(0, 7)))
    : capitalize(rangeLabel(from, to, 'long'));
};

/**
 * Expenses of one chart bucket (a day or a month of the period), the way the
 * screen sees them: the module filters narrow the list, the note on top says
 * so. Rows sit under day headings with their sums.
 */
export const BucketDialog = ({
  modal,
  from,
  to,
  period,
}: {
  modal: string;
  from: string;
  to: string;
  /** Period of the screen; a moved expense reloads it. */
  period: Period;
}) => {
  const ctx = useContext();
  const expenses = ctx.useExpenses();
  const categories = ctx.useCategories();
  const filters = ctx.useFilters();
  const narrowed = activeFilterCount(filters) > 0;
  const span: Period = { kind: 'custom', from, to };
  const visible = sortExpenses(
    expensesInPeriod(expenses, span),
    filters.sort,
    filters.direction,
  );
  const description = describeFilters(filters, categories);
  const title = titleOf(from, to);
  const resetFilters = () =>
    ctx.setFilters({
      ...NO_FILTERS,
      sort: filters.sort,
      direction: filters.direction,
    });

  return (
    <DetailDialog
      modal={modal}
      data-e2e="finance:bucket-dialog"
      title={title}
      description={`${visible.length} · ${money(sumAmount(visible))}`}
      onClose={() => closeModal(modal)}
    >
      <div className="flex flex-col gap-3">
        {narrowed && visible.length > 0 ? (
          <BacklogFiltersNote
            data-e2e="finance:bucket-filters-note"
            lead="Listę zawężają filtry"
            description={description}
            onReset={resetFilters}
          />
        ) : null}
        {visible.length === 0 ? (
          <EmptyState
            data-e2e={
              narrowed ? 'finance:bucket-no-results' : 'finance:bucket-empty'
            }
            icon={Receipt}
            title={
              narrowed
                ? `Brak wyników dla ${description}`
                : 'Brak wydatków w tym okresie'
            }
            description={
              narrowed
                ? `Żaden wydatek (${title}) nie pasuje do filtrów.`
                : `Nie dodano wydatków: ${title}.`
            }
            action={
              narrowed ? (
                <Button
                  variant="ghost"
                  data-e2e="finance:bucket-filters-reset"
                  className="w-auto px-3 py-1.5"
                  onClick={resetFilters}
                >
                  Wyczyść filtry
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ExpenseList
            expenses={visible}
            categories={categories}
            onSelect={(id) => openModal(expenseModal(id))}
            scope={`${from}_${to}`}
            menuScope="bucket"
            period={period}
            bleed="modal"
            sums={daySums(visible)}
          />
        )}
      </div>
      <DialogActions>
        <Button
          variant="ghost"
          data-e2e="finance:bucket-close"
          onClick={() => closeModal(modal)}
          className="w-auto px-4 py-2"
        >
          Zamknij
        </Button>
      </DialogActions>
    </DetailDialog>
  );
};
