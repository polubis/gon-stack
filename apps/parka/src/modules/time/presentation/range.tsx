import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import { Card } from '@/shared/ui/layout';
import { FoldedList } from '@/shared/ui/show-all-fade';
import { LIST_BLEED } from '@/shared/ui/list-bleed';
import { useListChanges } from '@/shared/ui/list-changes';
import { addDays, daysBetween } from '@/shared/period/period';
import { fullDate } from '../domain/period-title';
import { rangeOf, tasksOn } from '../domain/schedule';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import { periodModal } from './modal-ids';
import { TaskRow } from './task-row';

const taskKey = (task: { id: string }) => task.id;

/** One day of the range: its tasks in the chosen order, changes animate in place. */
const DaySection = ({ day }: { day: string }) => {
  const {
    visibleTasks: tasks,
    priorities,
    statuses,
    now,
    initializing,
    filters,
  } = useContext();
  const rows = useListChanges(
    tasksOn(tasks, day, priorities, filters.sort, statuses, filters.direction),
    taskKey,
    `${day}:${initializing}`,
  );
  if (rows.length === 0) return null;
  return (
    <li
      aria-current={day === now.day ? 'date' : undefined}
      data-e2e={`time:range-day:${day}`}
      className={cn('flex flex-col gap-1', LIST_BLEED.card.list)}
    >
      <h2
        className={cn(
          'border-b border-line pb-1 text-sm font-semibold first-letter:uppercase',
          LIST_BLEED.card.row,
        )}
      >
        {fullDate(day)}
      </h2>
      <ul>
        {rows.map(({ key, item, phase, at }) => (
          <TaskRow key={key} task={item} step={at} phase={phase} bleed="card" />
        ))}
      </ul>
    </li>
  );
};

/** Own range view: every day of the range that has tasks, oldest first. */
export const Main = () => {
  const { visibleTasks: tasks, anchor, rangeTo } = useContext();
  const { from, to } = rangeOf('custom', anchor, rangeTo);
  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, i) =>
    addDays(from, i),
  ).filter((day) => tasks.some((task) => task.day === day));
  if (days.length === 0) return <EmptyPeriod kind="custom" />;
  return (
    <Card as="section" aria-label="Zadania zakresu">
      <FoldedList
        bleed
        size="list"
        overflowing={days.length > 2}
        onShowAll={() => openModal(periodModal(from, to))}
        data-e2e="time:day-toggle"
      >
        <ol className="flex flex-col gap-4">
          {days.map((day) => (
            <DaySection key={day} day={day} />
          ))}
        </ol>
      </FoldedList>
    </Card>
  );
};
