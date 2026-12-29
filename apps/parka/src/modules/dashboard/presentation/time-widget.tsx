import {
  CalendarCheck,
  CalendarPlus,
  Check,
  CircleCheck,
  Clock,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { FoldedBox } from '@/shared/ui/folded-box';
import { Ring } from '@/shared/ui/ring';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  ERROR_CODES,
  TODAY_TASKS,
  WEEK_DAYS,
} from '../configuration/constraints';
import { dayNumber, shareOf, weekdayShort } from '../domain/format';
import type { TimeSnapshot } from '../domain/models';
import type { TaskId } from '@/modules/time/domain/models';
import { useContext } from './context';
import {
  NEW_TASK_MODAL,
  viewTaskModal,
} from '@/modules/time/presentation/modal-ids';
import { Widget } from './widget';

const Pill = ({
  label,
  value,
  alert = false,
}: {
  label: string;
  value: number;
  alert?: boolean;
}) => (
  <li
    className={cn(
      'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
      alert && value > 0
        ? 'bg-danger-soft text-danger'
        : 'bg-brand-softer text-ink-soft',
    )}
  >
    <span className="font-semibold tabular-nums">{value}</span>
    {label}
  </li>
);

const TodayList = ({ data }: { data: TimeSnapshot }) =>
  data.todayOpen.length === 0 ? (
    <p className="flex items-center gap-2 rounded-2xl bg-brand-softer px-3 py-2.5 text-sm text-ink-soft">
      <CircleCheck className="size-4 shrink-0 text-brand" aria-hidden="true" />
      {data.todayTotal === 0
        ? 'Na dziś nic nie zaplanowano.'
        : 'Wszystko na dziś zrobione. Brawo!'}
    </p>
  ) : (
    <ul aria-label="Otwarte zadania na dziś" className="flex flex-col gap-1">
      {data.todayOpen.map((task) => (
        <li key={task.id} className="odd:bg-brand-softer rounded-2xl">
          <a
            href={`${APP_ROUTER.time()}?modal=${viewTaskModal(task.id as TaskId)}`}
            className="pressable flex min-h-10 items-center gap-3 rounded-2xl px-3 py-2 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span
              aria-hidden="true"
              className="h-6 w-1 shrink-0 rounded-full bg-track"
              style={task.color ? { backgroundColor: task.color } : undefined}
            />
            <span className="sr-only">Szczegóły zadania:</span>{' '}
            <span className="min-w-0 flex-1 truncate text-sm">
              {task.title}
            </span>{' '}
            <span className="shrink-0 text-xs tabular-nums text-ink-soft">
              {task.at ?? 'Cały dzień'}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );

/**
 * Same two colors as the finance chart: full height ghost, solid done share.
 * Day with all tasks done gets a check on top.
 */
const DayBar = ({ done, total }: { done: number; total: number }) => (
  <span className="relative flex h-10 w-2">
    <span
      aria-hidden="true"
      className="flex size-full items-end overflow-hidden rounded-full bg-brand/25"
    >
      <span
        className={cn('w-full rounded-full bg-brand', done > 0 && 'min-h-0.5')}
        style={{ height: `${shareOf(done, total)}%` }}
      />
    </span>
    {total > 0 && done === total ? (
      <span
        role="img"
        aria-label="Wszystkie zadania zrobione"
        className="absolute -top-1 left-1/2 grid size-4 -translate-x-1/2 place-items-center rounded-full bg-brand text-on-brand"
      >
        <Check className="size-3" aria-hidden="true" />
      </span>
    ) : null}
  </span>
);

/** Next seven days: done share of the tasks planned for each. */
const WeekStrip = ({ data }: { data: TimeSnapshot }) => (
  <ol
    aria-label="Zadania w najbliższym tygodniu"
    className="grid grid-cols-7 gap-1.5 border-t border-line pt-4"
  >
    {data.week.map((d, i) => (
      <li
        key={d.day}
        className={cn(
          'flex h-25 flex-col items-center justify-center gap-1 rounded-2xl',
          i === 0 && 'bg-brand-soft',
        )}
      >
        <span className="sr-only">
          {`${weekdayShort(d.day)} ${dayNumber(d.day)}: zrobione ${d.done} z ${d.total}`}
        </span>
        <span aria-hidden="true" className="text-micro uppercase text-ink-soft">
          {weekdayShort(d.day)}
        </span>
        <DayBar done={d.done} total={d.total} />
        <span
          aria-hidden="true"
          className={cn(
            'text-xs tabular-nums',
            i === 0 ? 'font-semibold' : 'text-ink-soft',
          )}
        >
          {dayNumber(d.day)}
        </span>
      </li>
    ))}
  </ol>
);

const Ready = ({ data }: { data: TimeSnapshot }) => {
  const pct = shareOf(data.todayDone, data.todayTotal);
  return (
    <>
      <div className="flex items-center gap-4">
        <Ring
          pct={pct}
          label={`Zrobiono ${data.todayDone} z ${data.todayTotal} zadań na dziś`}
          className="size-20"
        >
          <span className="text-base">
            {data.todayDone}/{data.todayTotal}
          </span>
        </Ring>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-sm text-ink-soft">Dzisiejsze zadania</p>
          <ul className="flex flex-wrap gap-1.5">
            <Pill label="zaległe" value={data.overdue} alert />
            <Pill label="bez terminu" value={data.backlog} />
          </ul>
        </div>
      </div>
      <FoldedBox
        modal="dashboard-today"
        title="Zadania na dziś"
        overflowing={data.todayOpen.length > TODAY_TASKS}
        className="h-43"
      >
        <TodayList data={data} />
      </FoldedBox>
      <WeekStrip data={data} />
    </>
  );
};

const TimeSkeleton = () => (
  <div className="flex flex-col gap-4">
    <div className="flex items-center gap-4">
      <Skeleton className="size-20 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-44 rounded-full" />
      </div>
    </div>
    <div className="flex h-43 flex-col gap-1">
      {Array.from({ length: TODAY_TASKS }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-2xl" />
      ))}
    </div>
    <div className="grid grid-cols-7 gap-1.5 border-t border-transparent pt-4">
      {Array.from({ length: WEEK_DAYS }, (_, i) => (
        <Skeleton key={i} className="h-25 rounded-2xl" />
      ))}
    </div>
  </div>
);

const isEmpty = (data: TimeSnapshot): boolean =>
  data.overdue === 0 &&
  data.backlog === 0 &&
  data.week.every((d) => d.total === 0);

export const TimeWidget = ({ className }: { className?: string }) => {
  const ctx = useContext();
  const time = ctx.useTime();
  return (
    <Widget
      data-e2e="dashboard:time"
      title="Czas"
      icon={Clock}
      href={APP_ROUTER.time()}
      module="czas"
      order={1}
      className={className}
      resource={time}
      errorTitle="Nie udało się wczytać zadań"
      code={ERROR_CODES.time}
      onRetry={() => ctx.load('time')}
      skeleton={<TimeSkeleton />}
      empty={(data) =>
        isEmpty(data) ? (
          <EmptyState
            variant="card"
            icon={CalendarCheck}
            title="Brak zadań na najbliższe dni"
            description="Zaplanuj dzień, a tu zobaczysz postęp, zaległości i cały tydzień."
            action={
              <Button
                href={`${APP_ROUTER.time()}?modal=${NEW_TASK_MODAL}`}
                className="w-auto px-4 py-2"
              >
                <CalendarPlus className="size-4" aria-hidden="true" /> Zaplanuj
                dzień
              </Button>
            }
          />
        ) : null
      }
    >
      {(data) => <Ready data={data} />}
    </Widget>
  );
};
