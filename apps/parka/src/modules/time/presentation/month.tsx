import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import { Card } from '@/shared/ui/layout';
import { WEEKDAY_SHORT } from '../configuration/constraints';
import { taskCount } from '@/shared/i18n/plural';
import { fullDate } from '../domain/period-title';
import { monthGrid, tasksOn } from '../domain/schedule';
import { AddDayButton } from './add-day-button';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import { periodModal } from './modal-ids';
import { stagger } from './stagger';

const MAX_DOTS = 4;
/** Titles a desktop cell shows before `+N więcej`; the rest sits in the day list. */
const MAX_TITLES = 3;

/** Month view: calendar grid, a dot in the category colour per task. */
export const Main = () => {
  const {
    visibleTasks: tasks,
    categories,
    priorities,
    anchor,
    now,
  } = useContext();
  const { leadingBlanks, days } = monthGrid(anchor);
  if (!tasks.some((task) => days.includes(task.day)))
    return <EmptyPeriod kind="month" />;

  const colorOf = (id: string) =>
    categories.find((item) => item.id === id)?.color;

  return (
    <Card as="section" aria-label="Kalendarz zadań">
      <ul className="grid grid-cols-7 gap-1 md:gap-2" aria-hidden="true">
        {WEEKDAY_SHORT.map((day) => (
          <li key={day} className="text-center text-xs text-ink-soft">
            {day}
          </li>
        ))}
      </ul>
      <ol className="mt-1 grid grid-cols-7 gap-1 md:mt-2 md:gap-2">
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <li key={`blank-${i}`} aria-hidden="true" />
        ))}
        {days.map((day, index) => {
          const marks = tasksOn(tasks, day, priorities);
          const today = day === now.day;
          return (
            <li
              key={day}
              style={stagger(Math.floor((index + leadingBlanks) / 7))}
              aria-current={today ? 'date' : undefined}
              data-e2e={`time:month-day:${day}`}
              aria-label={`${fullDate(day)}, ${marks.length ? taskCount(marks.length) : 'brak zadań'}`}
              className={cn(
                'flex min-h-14 min-w-0 animate-item-in flex-col items-center gap-1 rounded-lg border p-1 md:min-h-32 md:items-start md:p-2 motion-reduce:animate-none',
                today
                  ? 'border-brand bg-brand-softer font-semibold text-brand'
                  : 'border-transparent bg-hover-soft',
              )}
            >
              <span className="flex w-full items-center justify-center gap-1 md:justify-between">
                <span className="text-sm tabular-nums">
                  {Number(day.slice(8))}
                </span>
                <span className="max-md:hidden">
                  <AddDayButton day={day} />
                </span>
              </span>
              {marks.length > 0 ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  data-e2e={`time:month-open:${day}`}
                  onClick={() => openModal(periodModal(day, day))}
                  className="flex w-full min-w-0 flex-1 flex-col items-center gap-1 rounded-md text-left font-normal text-ink hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:items-stretch"
                >
                  {/* Named by the content, so the shown titles are in it (WCAG 2.5.3). */}
                  <span className="sr-only">
                    {`${fullDate(day)}: pokaż ${taskCount(marks.length)}`}
                  </span>{' '}
                  <span className="flex flex-wrap items-center justify-center gap-1 md:hidden">
                    {marks.slice(0, MAX_DOTS).map((task) => (
                      <span
                        key={task.id}
                        className="h-2 w-2 rounded-full"
                        aria-hidden="true"
                        style={{ backgroundColor: colorOf(task.categoryId) }}
                      />
                    ))}
                    {marks.length > MAX_DOTS ? (
                      <span className="text-xs tabular-nums text-ink-soft">
                        +{marks.length - MAX_DOTS}
                      </span>
                    ) : null}
                  </span>
                  <span className="hidden min-w-0 flex-col gap-0.5 md:flex">
                    {marks.slice(0, MAX_TITLES).map((task) => (
                      <span
                        key={task.id}
                        title={task.title}
                        className="flex min-w-0 items-center gap-1 text-xs"
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          aria-hidden="true"
                          style={{ backgroundColor: colorOf(task.categoryId) }}
                        />
                        <span className="truncate">{task.title}</span>{' '}
                      </span>
                    ))}
                    {marks.length > MAX_TITLES ? (
                      <span className="text-xs tabular-nums text-ink-soft">
                        +{marks.length - MAX_TITLES} więcej
                      </span>
                    ) : null}
                  </span>
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </Card>
  );
};
