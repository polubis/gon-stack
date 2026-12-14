import { cn } from '@repo/react-kit/cn';
import { useListChanges } from '@/shared/ui/list-changes';
import { openModal } from '@/shared/router/modal-stack';
import { Card } from '@/shared/ui/layout';
import { FoldedList } from '@/shared/ui/show-all-fade';
import { DAY_LIST_BOX } from '../configuration/constraints';
import { isTimed, nowIndexOf, tasksOn } from '../domain/schedule';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import { periodModal } from './modal-ids';
import { TaskGroups } from './task-groups';

const taskKey = (task: { id: string }) => task.id;

/** Task rows that surely overflow the day box at every breakpoint. */
const FOLD_ROWS = 9;

/**
 * Day view: regular and recurring tasks in one card, split per category, each
 * row marked with its kind. The box never changes height, empty day included.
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
  const rows = useListChanges(day, taskKey, scope);

  return (
    <Card as="section" aria-labelledby="day-plan" data-e2e="time:day-tile">
      <h2 id="day-plan" className="text-base font-semibold">
        {anchor === now.day ? 'Zadania na dziś' : 'Zadania na ten dzień'}
      </h2>
      {/* Rows include the one still leaving: the empty state waits for its exit. */}
      {rows.length ? (
        <FoldedList
          // A new day measures its own overflow, else the fade of the last stays.
          key={scope}
          bleed
          size="list"
          className={DAY_LIST_BOX}
          overflowing={rows.length > FOLD_ROWS}
          onShowAll={() => openModal(periodModal(anchor, anchor))}
          data-e2e="time:day-toggle"
        >
          <TaskGroups
            kindLabels
            data-e2e="time:task-list:day"
            rows={rows}
            nowId={nowTask?.id}
            firstStep={0}
            bleed="card"
          />
        </FoldedList>
      ) : (
        // Same box as the list; the padding keeps the frame off the heading.
        <div className={cn(DAY_LIST_BOX, 'pt-3')}>
          <EmptyPeriod
            kind="day"
            variant="card"
            // A long search phrase must not push the buttons out of the box.
            className="h-full [&_h3]:line-clamp-3 [&_h3]:wrap-anywhere"
          />
        </div>
      )}
    </Card>
  );
};
