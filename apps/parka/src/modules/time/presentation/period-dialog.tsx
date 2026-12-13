import { CalendarX, Plus } from 'lucide-react';
import { openModal } from '@/shared/router/modal-stack';
import { addDays, daysBetween } from '@/shared/period/period';
import { monthLabel, rangeLabel } from '@/shared/date/date';
import { BacklogFiltersNote } from '@/shared/ui/backlog-filters-note';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { LIST_BLEED } from '@/shared/ui/list-bleed';
import { ModalFooter } from '@/shared/ui/modal-footer';
import { cn } from '@repo/react-kit/cn';
import { pluralTasks } from '../domain/plural';
import {
  activeFilterCount,
  describeFilters,
  NO_FILTERS,
} from '../domain/filters';
import { fullDate } from '../domain/period-title';
import { tasksOn, tileTasks, type DayTile } from '../domain/schedule';
import { useContext } from './context';
import { NEW_RECURRING_TASK_MODAL, newTaskOnModal } from './modal-ids';
import { ModalShell } from './modal-shell';
import { TaskRow } from './task-row';

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

/** `Grudzień 2026` for a whole month, a day or a range otherwise. */
const titleOf = (from: string, to: string): string => {
  if (from === to) return capitalize(fullDate(from));
  const wholeMonth =
    from.slice(0, 7) === to.slice(0, 7) &&
    from.endsWith('-01') &&
    addDays(to, 1).endsWith('-01');
  return wholeMonth
    ? capitalize(monthLabel(from.slice(0, 7)))
    : rangeLabel(from, to, 'long');
};

/**
 * Tasks of a span (a day of the month grid, a month of the year view), the
 * way the screen sees them: the module filters narrow it, the note on top says
 * so. One section per day, rows in the chosen order. Opened from a day view
 * tile it lists that tile's tasks only.
 */
export const PeriodDialog = ({
  modal,
  from,
  to,
  tile,
}: {
  modal: string;
  from: string;
  to: string;
  tile?: DayTile;
}) => {
  const {
    tasks: allTasks,
    visibleTasks: allVisibleTasks,
    priorities,
    statuses,
    categories,
    filters,
    setFilters,
  } = useContext();
  const tasks = tile ? tileTasks(allTasks, tile) : allTasks;
  const visibleTasks = tile
    ? tileTasks(allVisibleTasks, tile)
    : allVisibleTasks;
  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, i) =>
    addDays(from, i),
  ).filter((day) => visibleTasks.some((task) => task.day === day));
  const total = tasks.filter((t) => t.day >= from && t.day <= to).length;
  const shown = visibleTasks.filter((t) => t.day >= from && t.day <= to).length;
  const narrowed = activeFilterCount(filters) > 0;
  const description = describeFilters(
    filters,
    categories,
    priorities,
    statuses,
  );

  return (
    <ModalShell
      modal={modal}
      data-e2e="time:period-dialog"
      title={
        tile
          ? `${titleOf(from, to)} · ${tile === 'recurring' ? 'cykliczne' : 'zwykłe'}`
          : titleOf(from, to)
      }
      description={
        narrowed ? `${pluralTasks(shown)} z ${total}` : pluralTasks(total)
      }
    >
      <div className="flex flex-col gap-3">
        {narrowed ? (
          <BacklogFiltersNote
            data-e2e="time:period-filters-note"
            lead="Listę zawężają filtry"
            description={description}
            onReset={() =>
              setFilters({
                ...NO_FILTERS,
                sort: filters.sort,
                direction: filters.direction,
              })
            }
          />
        ) : null}
        {days.length === 0 ? (
          <EmptyState
            data-e2e={narrowed ? 'time:period-no-results' : 'time:period-empty'}
            icon={CalendarX}
            title={
              narrowed
                ? `Brak wyników: ${description}`
                : 'Brak zadań w tym okresie'
            }
            description={
              narrowed
                ? 'Żadne zadanie z tego okresu nie pasuje do aktywnych filtrów.'
                : 'Dodaj zadanie, a pojawi się tutaj.'
            }
          />
        ) : (
          <ol className={LIST_BLEED.modal.list}>
            {days.map((day) => (
              <li
                key={day}
                data-e2e={`time:period-day:${day}`}
                className="list-none"
              >
                <section aria-label={fullDate(day)}>
                  {from === to ? null : (
                    <h3
                      className={cn(
                        'pt-3 pb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase',
                        LIST_BLEED.modal.row,
                      )}
                    >
                      {fullDate(day)}
                    </h3>
                  )}
                  <ul>
                    {tasksOn(
                      visibleTasks,
                      day,
                      priorities,
                      filters.sort,
                      statuses,
                      filters.direction,
                    ).map((task) => (
                      <TaskRow key={task.id} flat bleed="modal" task={task} />
                    ))}
                  </ul>
                </section>
              </li>
            ))}
          </ol>
        )}
      </div>
      <ModalFooter className="flex justify-end">
        <Button
          data-e2e="time:period-add"
          onClick={() =>
            openModal(
              tile === 'recurring'
                ? NEW_RECURRING_TASK_MODAL
                : newTaskOnModal(from),
            )
          }
          className="w-auto px-3 py-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />{' '}
          {tile === 'recurring' ? 'Dodaj cykliczne' : 'Dodaj zadanie'}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
