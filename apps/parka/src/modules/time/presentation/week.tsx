import { Fragment } from 'react';
import { CalendarPlus, FilterX } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { EmptyState } from '@/shared/ui/empty-state';
import { openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { LIST_BLEED } from '@/shared/ui/list-bleed';
import { FoldedList } from '@/shared/ui/show-all-fade';
import { useListChanges } from '@/shared/ui/list-changes';
import { ALL_DAY_LABEL } from '../configuration/constraints';
import { monthNameLabel, weekdayLabel } from '@/shared/date/date';
import { clearedFilters, describeFilters } from '../domain/filters';
import { fullDate } from '../domain/period-title';
import { pluralTasks } from '../domain/plural';
import {
  gridHours,
  isTimed,
  nowIndexOf,
  tasksOn,
  weekDays,
} from '../domain/schedule';
import { AddDayButton } from './add-day-button';
import type { TimeE2eId } from '../configuration/e2e-ids';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import { periodModal } from './modal-ids';
import { hourOffset, NowAxisLabel, NowLine, NowMarker } from './now-marker';
import { TaskRow } from './task-row';
import { stagger } from './stagger';

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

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

/** Same message in the hour grid, sized for its narrow all-day cell. */
const HiddenDayNote = ({ day }: { day: string }) => {
  const hidden = useHiddenDay(day);
  if (hidden.count === 0) return null;
  return (
    <div
      role="status"
      data-e2e={`time:grid-filtered:${day}`}
      className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-line-strong p-2 text-center text-xs text-ink-soft"
    >
      <FilterX className="h-4 w-4 text-brand" aria-hidden="true" />
      <p className="line-clamp-3 font-semibold wrap-anywhere text-ink">
        {hidden.title}
      </p>
      <p>{hidden.description}</p>
      <ClearButton
        data-e2e={`time:grid-clear-filters:${day}`}
        onClick={hidden.clear}
      />
    </div>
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

/** Phone to desktop: one light card per day. */
const DayCards = ({ days }: { days: string[] }) => (
  <ol className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:hidden">
    {days.map((day, index) => (
      <DayCard key={day} day={day} index={index} />
    ))}
  </ol>
);

/** Extra wide screens (2xl+): all-day row on top, then an hour axis with tasks at their hour. */
const HourGrid = ({ days }: { days: string[] }) => {
  const {
    visibleTasks: tasks,
    priorities,
    statuses,
    now,
    filters,
  } = useContext();
  const timedOf = (day: string) =>
    tasksOn(
      tasks,
      day,
      priorities,
      filters.sort,
      statuses,
      filters.direction,
    ).filter(isTimed);
  const nowHour = hourLabel(Number(now.time.slice(0, 2)));
  return (
    <FoldedList
      size="list"
      className="hidden rounded-2xl border border-line bg-card 2xl:block"
      onShowAll={() => openModal(periodModal(days[0], days[days.length - 1]))}
      data-e2e="time:day-toggle"
    >
      <div>
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">
            Zadania w tygodniu według godzin
          </caption>
          <colgroup>
            <col className="w-20" />
            {days.map((day) => (
              <col key={day} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="p-2">
                <span className="sr-only">Godzina</span>
              </th>
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  aria-current={day === now.day ? 'date' : undefined}
                  className={cn(
                    'p-2 text-sm font-semibold',
                    day === now.day && 'bg-brand-softer text-brand',
                  )}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span>
                      <DayName day={day} />
                    </span>
                    <AddDayButton day={day} />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line-strong bg-hover-soft">
              <th
                scope="row"
                className="whitespace-nowrap p-1 align-top text-xs font-medium text-ink-soft"
              >
                {ALL_DAY_LABEL}
              </th>
              {days.map((day) => {
                const allDay = tasksOn(
                  tasks,
                  day,
                  priorities,
                  filters.sort,
                  statuses,
                  filters.direction,
                ).filter((task) => task.at === null);
                return (
                  <td key={day} className="p-1 align-top">
                    <ul className="flex min-h-9 flex-col gap-2">
                      {allDay.map((task) => (
                        <TaskRow key={task.id} task={task} />
                      ))}
                    </ul>
                    {tasks.some((task) => task.day === day) ? null : (
                      <HiddenDayNote day={day} />
                    )}
                  </td>
                );
              })}
            </tr>
            {gridHours(tasks.filter((task) => days.includes(task.day))).map(
              (hour) => (
                <tr key={hour} className="border-t border-line">
                  <th
                    scope="row"
                    className="relative p-1 align-top text-xs font-normal tabular-nums text-ink-soft"
                  >
                    <time>{hourLabel(hour)}</time>
                    {hourLabel(hour) === nowHour ? (
                      <NowAxisLabel
                        offset={hourOffset(now.time)}
                        time={now.time}
                      />
                    ) : null}
                  </th>
                  {days.map((day) => {
                    const ofHour = timedOf(day).filter(
                      (task) =>
                        task.at.slice(0, 2) === hourLabel(hour).slice(0, 2),
                    );
                    return (
                      <td
                        key={day}
                        className={cn(
                          'relative h-12 border-l border-line p-1 align-top',
                          day === now.day && 'bg-brand-softer',
                        )}
                      >
                        {day === now.day && hourLabel(hour) === nowHour ? (
                          <NowLine offset={hourOffset(now.time)} />
                        ) : null}
                        {ofHour.length ? (
                          <ul className="flex flex-col gap-2">
                            {ofHour.map((task) => (
                              <TaskRow key={task.id} task={task} />
                            ))}
                          </ul>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </FoldedList>
  );
};

/** Week view: all-day tasks apart from tasks pinned to an hour. */
export const Main = () => {
  const { visibleTasks: tasks, anchor } = useContext();
  const days = weekDays(anchor);
  if (!tasks.some((task) => days.includes(task.day)))
    return <EmptyPeriod kind="week" />;
  return (
    <>
      <DayCards days={days} />
      <HourGrid days={days} />
    </>
  );
};
