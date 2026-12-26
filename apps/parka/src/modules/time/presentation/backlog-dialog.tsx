import { Inbox, Plus } from 'lucide-react';
import { openModal } from '@/shared/router/modal-stack';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { BacklogFiltersNote } from '@/shared/ui/backlog-filters-note';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { useListChanges } from '@/shared/ui/list-changes';
import { Skeleton } from '@/shared/ui/skeleton';
import { ERROR_CODES, SKELETON_ROWS } from '../configuration/constraints';
import {
  activeFilterCount,
  applyFilters,
  describeFilters,
  NO_FILTERS,
} from '../domain/filters';
import { sortByPriority } from '../domain/priority';
import type { Period } from '@/shared/period/period';
import { useContext } from './context';
import { NEW_BACKLOG_MODAL } from './modal-ids';
import { ModalShell } from './modal-shell';
import { TaskGroups } from './task-groups';

const rows = Array.from({ length: SKELETON_ROWS }, (_, i) => i);

/** Tasks without a day; the row menu puts a task on a day. */
export const BacklogDialog = ({
  modal,
  period,
}: {
  modal: string;
  period: Period;
}) => {
  const {
    backlog,
    priorities,
    categories,
    statuses,
    filters,
    setFilters,
    initializing,
    horizon,
    error,
    load,
  } = useContext();
  const visible = applyFilters(backlog, filters);
  const rowsOf = useListChanges(
    sortByPriority(visible, priorities),
    (task) => task.id,
    String(initializing),
  );
  return (
    <ModalShell
      modal={modal}
      data-e2e="time:backlog-dialog"
      title="Backlog"
      description="Zadania bez terminu. Przenieś zadanie na wybrany dzień z menu „Więcej”."
    >
      <div className="flex flex-col gap-3">
        {error && horizon === null ? (
          <ErrorState
            data-e2e="time:backlog-load-error"
            title="Nie udało się wczytać backlogu"
            code={ERROR_CODES.load}
            description={error}
            onRetry={() => load(period.kind, period.from, period.to)}
            backHref={APP_ROUTER.finance()}
          />
        ) : initializing ? (
          <ul
            data-e2e="time:backlog-skeleton"
            aria-busy="true"
            className="flex flex-col gap-2"
          >
            {rows.map((i) => (
              <li
                key={i}
                className="flex items-center gap-3 rounded-xl border border-line p-3"
              >
                <Skeleton className="h-3 w-3 shrink-0 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-9 w-16 shrink-0 rounded-full" />
              </li>
            ))}
          </ul>
        ) : backlog.length === 0 && rowsOf.length === 0 ? (
          <EmptyState
            data-e2e="time:backlog-empty"
            icon={Inbox}
            title="Backlog jest pusty"
            description="Zapisuj tu zadania bez terminu, a potem przenoś je na wybrany dzień."
            action={
              <Button
                onClick={() => openModal(NEW_BACKLOG_MODAL)}
                className="w-auto px-3 py-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Dodaj do
                backlogu
              </Button>
            }
          />
        ) : (
          <>
            {activeFilterCount(filters) > 0 ? (
              <BacklogFiltersNote
                data-e2e="time:backlog-filters-note"
                description={describeFilters(
                  filters,
                  categories,
                  priorities,
                  statuses,
                )}
                onReset={() =>
                  setFilters({
                    ...NO_FILTERS,
                    sort: filters.sort,
                    direction: filters.direction,
                  })
                }
              />
            ) : null}
            {backlog.length > 0 && visible.length === 0 ? (
              <EmptyState
                data-e2e="time:backlog-no-results"
                icon={Inbox}
                title={`Brak wyników: ${describeFilters(filters, categories, priorities, statuses)}`}
                description="Żadne zadanie z backlogu nie pasuje do aktywnych filtrów."
              />
            ) : null}
            <TaskGroups
              rows={rowsOf}
              bleed="modal"
              data-e2e="time:task-list:backlog"
            />
            <div className="sticky -bottom-5 modal-bleed-5 -mb-5 flex justify-end bg-card modal-px-5 pb-5 pt-3">
              <Button
                data-e2e="time:backlog-add"
                onClick={() => openModal(NEW_BACKLOG_MODAL)}
                className="w-auto px-3 py-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Dodaj do
                backlogu
              </Button>
            </div>
          </>
        )}
      </div>
    </ModalShell>
  );
};
