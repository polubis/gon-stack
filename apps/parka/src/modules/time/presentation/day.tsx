import { CalendarPlus, FilterX } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { useListChanges } from '@/shared/ui/list-changes';
import { openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card } from '@/shared/ui/layout';
import { FoldedList, LIST_BOX } from '@/shared/ui/show-all-fade';
import { describeFilters, NO_FILTERS } from '../domain/filters';
import { pluralTasks } from '../domain/plural';
import {
  isTimed,
  nowIndexOf,
  tasksOn,
  tileTasks,
  type DayTile,
} from '../domain/schedule';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import {
  NEW_RECURRING_TASK_MODAL,
  NEW_TASK_MODAL,
  periodModal,
} from './modal-ids';
import { TaskGroups, type TaskGroupRow } from './task-groups';

const taskKey = (task: { id: string }) => task.id;

/** Task rows that surely overflow the folded box. */
const FOLD_ROWS = 6;

const TILES = {
  regular: {
    headingId: 'day-plan',
    add: { modal: NEW_TASK_MODAL, label: 'Dodaj zadanie' },
    empty: 'Brak zadań zwykłych',
  },
  recurring: {
    headingId: 'day-recurring',
    add: { modal: NEW_RECURRING_TASK_MODAL, label: 'Dodaj cykliczne' },
    empty: 'Brak zadań cyklicznych',
  },
} as const;

/** A tile with no rows: nothing planned, or all of it hidden by the filters. */
const EmptyTile = ({ tile }: { tile: DayTile }) => {
  const {
    tasks,
    anchor,
    filters,
    setFilters,
    categories,
    priorities,
    statuses,
  } = useContext();
  const hidden = tileTasks(tasks, tile).filter(
    (task) => task.day === anchor,
  ).length;
  const { add, empty } = TILES[tile];
  return (
    // Same box as the list; the padding keeps the frame off the heading.
    <div className={cn(LIST_BOX, 'pt-3')}>
      <EmptyState
        variant="card"
        // A long search phrase must not push the button out of the fixed box.
        className="h-full [&_h3]:line-clamp-3 [&_h3]:wrap-anywhere"
        data-e2e={`time:tile-empty:${tile}`}
        {...(hidden
          ? {
              icon: FilterX,
              title: `Brak wyników: ${describeFilters(filters, categories, priorities, statuses)}`,
              description: `Filtry ukrywają: ${pluralTasks(hidden)}.`,
              action: (
                <Button
                  variant="ghost"
                  className="w-auto px-3 py-1.5"
                  onClick={() =>
                    setFilters({
                      ...NO_FILTERS,
                      sort: filters.sort,
                      direction: filters.direction,
                    })
                  }
                  data-e2e="time:tile-clear-filters"
                >
                  Wyczyść filtry
                </Button>
              ),
            }
          : {
              icon: CalendarPlus,
              title: empty,
              description: 'Nic nie zaplanowano na ten dzień.',
              action: (
                <Button
                  variant="ghost"
                  className="w-auto px-3 py-1.5"
                  onClick={() => openModal(add.modal)}
                  data-e2e={`time:tile-add:${tile}`}
                >
                  {add.label}
                </Button>
              ),
            })}
      />
    </div>
  );
};

const Tile = ({
  tile,
  title,
  rows,
  nowId,
  firstStep,
}: {
  tile: DayTile;
  title: string;
  rows: readonly TaskGroupRow[];
  nowId?: string;
  firstStep: number;
}) => {
  const { anchor } = useContext();
  const { headingId } = TILES[tile];
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      data-e2e={`time:day-tile:${tile}`}
    >
      <h2 id={headingId} className="text-base font-semibold">
        {title}
      </h2>
      {rows.length ? (
        <FoldedList
          bleed
          size="list"
          overflowing={rows.length > FOLD_ROWS}
          onShowAll={() => openModal(periodModal(anchor, anchor, tile))}
          data-e2e="time:day-toggle"
        >
          <TaskGroups
            data-e2e={`time:task-list:${tile}`}
            rows={rows}
            nowId={nowId}
            firstStep={firstStep}
            bleed="card"
          />
        </FoldedList>
      ) : (
        <EmptyTile tile={tile} />
      )}
    </Card>
  );
};

/**
 * Day view: regular and recurring tasks in two tiles of one fixed size, each
 * split per category.
 */
export const Main = () => {
  const {
    visibleTasks: tasks,
    priorities,
    statuses,
    anchor,
    now,
    initializing,
    filters,
  } = useContext();
  const scope = `${anchor}:${initializing}`;
  const day = tasksOn(
    tasks,
    anchor,
    priorities,
    filters.sort,
    statuses,
    filters.direction,
  );
  const nowTask =
    anchor === now.day && filters.sort === 'time' && filters.direction === 'asc'
      ? day.filter(isTimed)[nowIndexOf(day.filter(isTimed), now.time)]
      : undefined;
  const regular = useListChanges(tileTasks(day, 'regular'), taskKey, scope);
  const recurring = useListChanges(tileTasks(day, 'recurring'), taskKey, scope);
  // Rows include the one still leaving: the empty state waits for its exit.
  if (regular.length + recurring.length === 0)
    return <EmptyPeriod kind="day" />;

  return (
    <div className="flex w-full flex-col gap-3">
      <Tile
        tile="regular"
        title={anchor === now.day ? 'Zadania na dziś' : 'Zadania na ten dzień'}
        rows={regular}
        nowId={nowTask?.id}
        firstStep={0}
      />
      <Tile
        tile="recurring"
        title="Zadania cykliczne"
        rows={recurring}
        nowId={nowTask?.id}
        firstStep={regular.length}
      />
    </div>
  );
};
