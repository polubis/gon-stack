import { cn } from '@repo/react-kit/cn';
import { addDays } from '@/shared/period/period';
import { openModal } from '@/shared/router/modal-stack';
import { Card } from '@/shared/ui/layout';
import { pluralTasks } from '../domain/plural';
import { monthName } from '../domain/period-title';
import { countsByMonth } from '../domain/schedule';
import { useContext } from './context';
import { EmptyPeriod } from './empty-period';
import { periodModal } from './modal-ids';
import { stagger } from './stagger';

/** First and last day of a month of the year of `anchor` (`index` from 0). */
const spanOf = (anchor: string, index: number) => {
  const from = `${anchor.slice(0, 4)}-${String(index + 1).padStart(2, '0')}-01`;
  const next =
    index === 11
      ? `${Number(anchor.slice(0, 4)) + 1}-01-01`
      : `${anchor.slice(0, 4)}-${String(index + 2).padStart(2, '0')}-01`;
  return { from, to: addDays(next, -1) };
};

/** Year view: twelve months, task count and density each. */
export const Main = () => {
  const { visibleTasks: tasks, anchor, now } = useContext();
  const counts = countsByMonth(tasks, anchor);
  const peak = Math.max(...counts);
  if (peak === 0) return <EmptyPeriod kind="year" />;

  const currentMonth =
    now.day.slice(0, 4) === anchor.slice(0, 4)
      ? Number(now.day.slice(5, 7)) - 1
      : -1;

  return (
    <ol className="grid gap-2 sm:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {counts.map((count, index) => {
        const current = index === currentMonth;
        return (
          <Card
            as="li"
            key={index}
            style={stagger(index)}
            aria-current={current ? 'date' : undefined}
            data-e2e={`time:year-month:${index}`}
            className={cn(
              'flex animate-item-in flex-col gap-2 motion-reduce:animate-none',
              current && 'border-brand bg-brand-softer',
            )}
          >
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${monthName(index)}: pokaż ${pluralTasks(count)}`}
              data-e2e={`time:year-open:${index}`}
              onClick={() => {
                const { from, to } = spanOf(anchor, index);
                openModal(periodModal(from, to));
              }}
              className="flex w-full flex-col gap-2 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  className={cn(
                    'text-base font-semibold',
                    current && 'text-brand',
                  )}
                >
                  {monthName(index)}
                </h2>
                <p className="text-xs tabular-nums text-ink-soft">
                  {pluralTasks(count)}
                </p>
              </div>
              <div
                aria-hidden="true"
                className="h-2 w-full overflow-hidden rounded-full bg-track"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${(count / peak) * 100}%` }}
                />
              </div>
            </button>
          </Card>
        );
      })}
    </ol>
  );
};
