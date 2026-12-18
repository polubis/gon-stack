import { Fragment } from 'react';
import { CalendarPlus, FilterX } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { EmptyState } from '@/shared/ui/empty-state';
import { openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { LIST_BLEED } from '@/shared/ui/list-bleed';
import { FoldedList } from '@/shared/ui/show-all-fade';
import { useListChanges } from '@/shared/ui/list-changes';
import { WEEK_CARD_GRID } from '../configuration/constraints';
import { monthNameLabel, weekdayLabel } from '@/shared/date/date';
import { clearedFilters, describeFilters } from '../domain/filters';
import { fullDate } from '../domain/period-title';
import { pluralTasks } from '../domain/plural';
import { isTimed, nowIndexOf, tasksOn, weekDays } from '../domain/schedule';
import { AddDayButton } from './add-day-button';
import type { TimeE2eId } from '../configuration/e2e-ids';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import { periodModal } from './modal-ids';
import { NowMarker } from './now-marker';
import { TaskRow } from './task-row';
import { stagger } from './stagger';

/** Weekday, day and month for sighted users, the full date for screen readers. */
const DayName = ({ day }: { day: string }) => (
  <>
    <span aria-hidden="true">{weekdayLabel(day)}</span>
    <span className="sr-only">{fullDate(day)}</span>{' '}
    <span aria-hidden="true" className="font-normal text-ink-soft">
      {Number(day.slice(8))}{' '}
      {monthNameLabel(Number(day.slice(5, 7)) - 1, 'short')}
    </span>
  </>
);

const taskKey = (task: { id: string }) => task.id;

/**
 * A day with no rows may still hold tasks the filters hide: then it is not
 * free, so name the filters, count what they hide and offer to clear them.
 */
const useHiddenDay = (day: string) => {
  const { tasks, filters, setFilters, categories, priorities, statuses } =
    useContext();
  const count = tasks.filter((task) => task.day === day).length;
  return {
    count,
    title: `Brak wyników: ${describeFilters(filters, categories, priorities, statuses)}`,
    description: `Filtry ukrywają: ${pluralTasks(count)}.`,
    clear: () => setFilters(clearedFilters(filters)),
  };
};

const ClearButton = ({
  onClick,
  'data-e2e': dataE2e,
}: {
  onClick: () => void;
  'data-e2e': TimeE2eId;
}) => (
  <Button
    variant="ghost"
    className="w-auto px-3 py-1.5"
    onClick={onClick}
    data-e2e={dataE2e}
  >
    Wyczyść filtry
  </Button>
);

/** Empty day card: free, or emptied by the filters. */
const EmptyDay = ({ day }: { day: string }) => {
  const hidden = useHiddenDay(day);
  if (hidden.count === 0)
    return (
      <EmptyState
        variant="card"
        icon={CalendarPlus}
        className="h-full"
        data-e2e={`time:day-empty:${day}`}
        title="Wolny dzień"
        description="Nic nie zaplanowano. Dodaj zadanie plusem."
      />
    );
  return (
    <EmptyState
      variant="card"
      icon={FilterX}
      // A long search phrase must not push the button out of the fixed box.
      className="h-full [&_h3]:line-clamp-3 [&_h3]:wrap-anywhere"
      data-e2e={`time:day-filtered:${day}`}
      title={hidden.title}
      description={hidden.description}
      action={
        <ClearButton
          data-e2e={`time:day-clear-filters:${day}`}
          onClick={hidden.clear}
        />
      }
    />
  );
};

/** Task rows that surely overflow a day card's folded box. */
const FOLD_ROWS = 4;

/** One day card: tasks in time order (all-day first); changes animate in place. */
const DayCard = ({ day, index }: { day: string; index: number }) => {
  const {
    visibleTasks: tasks,
    priorities,
    statuses,
    now,
    initializing,
    filters,
  } = useContext();
  const scope = `${day}:${initializing}`;
  const today = day === now.day;
  const ofDay = tasksOn(
    tasks,
    day,
    priorities,
    filters.sort,
    statuses,
    filters.direction,
  );
  // Title and priority orders ignore the hour: one list, not two groups.
  const byHour = filters.sort === 'time' && filters.direction === 'asc';
  const timed = byHour ? ofDay.filter(isTimed) : [];
  const nowIndex = today ? nowIndexOf(timed, now.time) : -1;
  const allDayRows = useListChanges(
    byHour ? ofDay.filter((task) => task.at === null) : ofDay,
    taskKey,
    scope,
  );
  const timedRows = useListChanges(timed, taskKey, scope);
  return (
    <li
      style={stagger(index)}
      aria-current={today ? 'date' : undefined}
      className={cn(
        'flex animate-item-in flex-col gap-1 rounded-3xl border bg-card p-4 motion-reduce:animate-none',
        today ? 'border-brand' : 'border-line',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className={cn('text-base font-semibold', today && 'text-brand')}>
          <DayName day={day} />
        </h2>
        <AddDayButton day={day} />
      </div>
      <FoldedList
        bleed
        overflowing={allDayRows.length + timedRows.length > FOLD_ROWS}
        onShowAll={() => openModal(periodModal(day, day))}
        data-e2e="time:day-toggle"
      >
        {allDayRows.length + timedRows.length ? (
          <ul className={LIST_BLEED.card.list}>
            {allDayRows.map(({ key, item, phase }) => (
              <TaskRow key={key} task={item} phase={phase} bleed="card" />
            ))}
            {timedRows.map(({ key, item, phase, at }) => (
              <Fragment key={key}>
                <TaskRow
                  task={item}
                  now={at >= 0 && at === nowIndex}
                  phase={phase}
                  bleed="card"
                />
                {at >= 0 && at === nowIndex ? (
                  <NowMarker time={now.time} />
                ) : null}
              </Fragment>
            ))}
          </ul>
        ) : (
          <EmptyDay day={day} />
        )}
      </FoldedList>
    </li>
  );
};

/** One light card per day; columns fill the width, never narrower than `WEEK_CARD_GRID` allows. */
const DayCards = ({ days }: { days: string[] }) => (
  <ol className={cn('grid gap-3 md:gap-4', WEEK_CARD_GRID)}>
    {days.map((day, index) => (
      <DayCard key={day} day={day} index={index} />
    ))}
  </ol>
);

/** Week view: all-day tasks apart from tasks pinned to an hour. */
export const Main = () => {
  const { visibleTasks: tasks, anchor } = useContext();
  const days = weekDays(anchor);
  if (!tasks.some((task) => days.includes(task.day)))
    return <EmptyPeriod kind="week" />;
  return <DayCards days={days} />;
};
