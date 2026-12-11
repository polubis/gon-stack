import { useEffect, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { Donut } from '@/shared/ui/charts';
import { ProgressBar } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { FoldedBox } from '@/shared/ui/folded-box';
import { Card } from '@/shared/ui/layout';

/** Legend/list rows that surely overflow the folded box. */
const FOLD_ROWS = 7;
import { Ring } from '@/shared/ui/ring';
import {
  BucketChart,
  BucketLegend,
  CardTitle,
  HeroStat,
  StatRow,
} from '@/shared/ui/stats';
import { dayLabel } from '@/shared/date/date';
import type { TimeKind } from '../domain/models';
import type { PriorityLevel } from '../domain/priority';
import { moveStats, type Move, type MoveStats } from '../domain/moves';
import { fetchMoves } from '../integration/moves';
import { rangeOf } from '../domain/schedule';
import { taskStats, type TaskStats } from '../domain/stats';
import { useContext } from './context';
import { TaskKey } from './task-key';

const PRIORITY_NAMES: Record<PriorityLevel, string> = {
  high: 'Wysoki',
  medium: 'Średni',
  low: 'Niski',
};

const PRIORITY_TONE: Record<PriorityLevel, 'danger' | 'warn' | 'brand'> = {
  high: 'danger',
  medium: 'warn',
  low: 'brand',
};

const decimal = (value: number): string =>
  value.toLocaleString('pl-PL', { maximumFractionDigits: 1 });

const Hero = ({ stats }: { stats: TaskStats }) => (
  <div
    data-e2e="time:summary"
    className="hero-card flex flex-col justify-center gap-5 rounded-4xl p-5 shadow-popover md:p-7 xl:-order-2 xl:col-span-6 xl:h-full"
  >
    <div className="flex items-center gap-5">
      <Ring
        surface="hero"
        pct={stats.completion}
        label={`Zrealizowano ${stats.completion}% zadań (${stats.done} z ${stats.total})`}
        className="size-28 md:size-32"
      >
        <span
          data-e2e="time:stats-completion"
          className="text-2xl tracking-tight md:text-3xl"
        >
          {stats.completion}%
        </span>
      </Ring>
      <div className="min-w-0">
        <p className="text-sm text-on-hero-soft">Zrealizowane zadania</p>
        <p className="animate-rise text-4xl font-semibold tracking-tight tabular-nums motion-reduce:animate-none md:text-5xl">
          {stats.done} z {stats.total}
        </p>
      </div>
    </div>
    <dl className="grid grid-cols-3 divide-x divide-hero-line border-t border-hero-line pt-4">
      <HeroStat label="Wszystkie">
        <span data-e2e="time:stats-total">{stats.total}</span>
      </HeroStat>
      <HeroStat label="Średnio dziennie">
        <span data-e2e="time:stats-per-day">{decimal(stats.perDay)}</span>
      </HeroStat>
      <HeroStat label="Po terminie">
        <span
          data-e2e="time:stats-overdue"
          className={cn(stats.overdue > 0 && 'text-hero-danger')}
        >
          {stats.overdue}
        </span>
      </HeroStat>
    </dl>
  </div>
);

const StatusCard = ({ stats }: { stats: TaskStats }) => (
  <Card
    data-e2e="time:stats-status"
    className="space-y-4 xl:-order-1 xl:col-span-6"
  >
    <CardTitle>Status</CardTitle>
    <Donut
      caption="Podział zadań wg statusu"
      format={(value) => String(value)}
      slices={[
        { label: 'Zrobione', value: stats.done, color: 'var(--brand)' },
        { label: 'W trakcie', value: stats.inProgress, color: 'var(--warn)' },
        {
          label: 'Do zrobienia',
          value: stats.open,
          color: 'var(--track-strong)',
        },
      ]}
    />
  </Card>
);

const CategoriesCard = ({ stats }: { stats: TaskStats }) => (
  <Card data-e2e="time:stats" className="space-y-4 xl:col-span-6">
    <CardTitle>Kategorie</CardTitle>
    <FoldedBox
      modal="stats-categories"
      title="Kategorie"
      overflowing={stats.byCategory.length > FOLD_ROWS}
    >
      <Donut
        caption="Podział zadań wg kategorii"
        format={(value) => String(value)}
        slices={stats.byCategory.map((c) => ({
          label: c.name,
          value: c.count,
          color: c.color,
        }))}
      />
    </FoldedBox>
  </Card>
);

const PrioritiesCard = ({ stats }: { stats: TaskStats }) => (
  <Card className="space-y-4 xl:col-span-6">
    <CardTitle>Priorytety</CardTitle>
    <ul className="space-y-4">
      {stats.byPriority.map((entry) => (
        <li key={entry.level} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-ink-soft">{PRIORITY_NAMES[entry.level]}</span>
            <span className="font-medium tabular-nums">
              {entry.done} z {entry.count}
            </span>
          </div>
          <ProgressBar
            pct={entry.count === 0 ? 0 : (entry.done / entry.count) * 100}
            tone={PRIORITY_TONE[entry.level]}
            label={`Priorytet ${PRIORITY_NAMES[entry.level].toLowerCase()}: zrobione ${entry.done} z ${entry.count}`}
          />
        </li>
      ))}
    </ul>
  </Card>
);

const ActivityCard = ({
  stats,
  kind,
}: {
  stats: TaskStats;
  kind: TimeKind;
}) => {
  const title = kind === 'day' ? 'Zadania wg godziny' : 'Zadania w czasie';
  return (
    <Card className="space-y-4 xl:col-span-12">
      <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        <BucketLegend done="Zrobione" all="Wszystkie" />
      </div>
      <BucketChart buckets={stats.buckets} title={title} doneLabel="zrobione" />
    </Card>
  );
};

const ActiveCard = ({ stats }: { stats: TaskStats }) => (
  <Card
    as="section"
    aria-labelledby="stats-active"
    className="space-y-4 xl:col-span-6"
  >
    <CardTitle id="stats-active">W trakcie</CardTitle>
    {stats.active.length === 0 ? (
      <EmptyState
        variant="card"
        data-e2e="time:stats-active-empty"
        className="h-(--fold-h)"
        icon={ListChecks}
        title="Nic nie jest w toku"
        description="Oznacz zadanie jako w trakcie, a pojawi się tutaj."
      />
    ) : (
      <FoldedBox
        modal="stats-active"
        title="W trakcie"
        overflowing={stats.active.length > FOLD_ROWS}
      >
        <ul data-e2e="time:stats-active" className="flex flex-col gap-2">
          {stats.active.map((task) => (
            <li key={task.id} className="flex items-baseline gap-2 text-sm">
              <TaskKey taskKey={task.key} />
              <span className="min-w-0 flex-1 truncate font-medium">
                {task.title}
              </span>
              <span className="shrink-0 text-xs text-ink-soft tabular-nums">
                {dayLabel(task.day, 'short', false)}
                {task.at ? `, ${task.at}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </FoldedBox>
    )}
  </Card>
);

const DetailsCard = ({ stats }: { stats: TaskStats }) => (
  <Card className="space-y-2 xl:col-span-6">
    <CardTitle>Szczegóły</CardTitle>
    <dl className="divide-y divide-line">
      <StatRow label="Z godziną">{stats.timed}</StatRow>
      <StatRow label="Cały dzień">{stats.allDay}</StatRow>
      <StatRow label="Cykliczne">{stats.recurring}</StatRow>
      {stats.busiest ? (
        <StatRow label="Najbardziej obciążony dzień">
          {dayLabel(stats.busiest.day, 'long', false)} ({stats.busiest.count})
        </StatRow>
      ) : null}
      <StatRow label="W backlogu">
        <span data-e2e="time:stats-backlog">{stats.backlog}</span>
      </StatRow>
    </dl>
  </Card>
);

const MovesCard = ({ moves }: { moves: MoveStats }) => (
  <Card data-e2e="time:stats-moves" className="space-y-2 xl:col-span-6">
    <CardTitle>Przeniesienia</CardTitle>
    <dl className="divide-y divide-line">
      <StatRow label="Przeniesienia terminu">
        <span data-e2e="time:stats-moves-total">{moves.total}</span>
      </StatRow>
      <StatRow label="Przeniesione zadania">
        <span data-e2e="time:stats-moves-tasks">{moves.tasks}</span>
      </StatRow>
    </dl>
  </Card>
);

/**
 * Moves of tasks between days made in the viewed period. Read again when the
 * tasks change, since a move is a change of a task's day, but only with no
 * write in flight: the history row exists once the server has answered.
 */
const useMoves = (kind: TimeKind): MoveStats => {
  const { tasks, anchor, rangeTo, pending } = useContext();
  const { from, to } = rangeOf(kind, anchor, rangeTo);
  const [moves, setMoves] = useState<Move[]>([]);
  useEffect(() => {
    if (pending > 0) return;
    let current = true;
    fetchMoves(from, to)
      .then((items) => {
        if (current) setMoves(items);
      })
      .catch(() => {
        if (current) setMoves([]);
      });
    return () => {
      current = false;
    };
  }, [from, to, tasks, pending]);
  return moveStats(moves, from, to);
};

const useStats = (kind: TimeKind): TaskStats => {
  const { tasks, backlog, categories, priorities, now, anchor, rangeTo } =
    useContext();
  return taskStats({
    tasks,
    backlog,
    categories,
    priorities,
    kind,
    anchor,
    to: rangeTo,
    today: now.day,
  });
};

/** Number of tasks in the period; the stats sections show only with some. */
export const usePeriodTotal = (kind: TimeKind): number => useStats(kind).total;

/** First section of the screen: completion of the period. */
export const Summary = ({ kind }: { kind: TimeKind }) => {
  const stats = useStats(kind);
  if (stats.total === 0) return null;
  return <Hero stats={stats} />;
};

/**
 * Last section of the screen: all statistics cards, below the tasks. On xl the
 * status card moves up beside the summary through `order`.
 */
export const Insights = ({ kind }: { kind: TimeKind }) => {
  const stats = useStats(kind);
  const moves = useMoves(kind);
  if (stats.total === 0) return null;
  return (
    <>
      <StatusCard stats={stats} />
      <CategoriesCard stats={stats} />
      <PrioritiesCard stats={stats} />
      {stats.buckets.some((b) => b.total > 0) ? (
        <ActivityCard stats={stats} kind={kind} />
      ) : null}
      <ActiveCard stats={stats} />
      <DetailsCard stats={stats} />
      <MovesCard moves={moves} />
    </>
  );
};
