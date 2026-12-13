import {
  addDays,
  periodContaining,
  resolvePeriod,
} from '@/shared/period/period';
import { directed, type SortDirection } from '@/shared/sort/direction';
import { TASK_SORT_DIRECTIONS, type TaskSort } from './filters';
import type { Priority, Status, Task, TimeKind } from './models';
import { priorityWeight } from './priority';
import { DEFAULT_STATUSES, stepOf, workflow } from './status';

/**
 * Timed tasks first (by hour), then whole-day ones. Within the same hour (or
 * among whole-day tasks) the highest priority goes first, then title. Status
 * never affects order.
 */
export const sortTasks = (
  tasks: readonly Task[],
  priorities: readonly Priority[] = [],
): Task[] =>
  [...tasks].sort((a, b) => {
    if (a.at !== b.at) {
      if (a.at === null) return 1;
      if (b.at === null) return -1;
      return a.at.localeCompare(b.at);
    }
    return (
      priorityWeight(priorities, b.priorityId) -
        priorityWeight(priorities, a.priorityId) ||
      a.title.localeCompare(b.title, 'pl')
    );
  });

const byTitle = (a: Task, b: Task): number =>
  a.title.localeCompare(b.title, 'pl');

/** `ABC-2` before `ABC-10`; tasks without a key go last. */
const byKey = (a: Task, b: Task): number => {
  if (a.key === b.key) return 0;
  if (a.key === null) return 1;
  if (b.key === null) return -1;
  return a.key.localeCompare(b.key, 'en', { numeric: true });
};

/**
 * Tasks of a day in the chosen order (`time` is the default `sortTasks`).
 * `status` follows the workflow: open, the steps in order, done.
 */
export const tasksOn = (
  tasks: readonly Task[],
  day: string,
  priorities: readonly Priority[],
  sort: TaskSort = 'time',
  statuses: Status[] = DEFAULT_STATUSES,
  direction: SortDirection = TASK_SORT_DIRECTIONS[sort],
): Task[] =>
  directed(
    naturalTasksOn(tasks, day, priorities, sort, statuses),
    TASK_SORT_DIRECTIONS[sort],
    direction,
  );

const naturalTasksOn = (
  tasks: readonly Task[],
  day: string,
  priorities: readonly Priority[],
  sort: TaskSort,
  statuses: Status[],
): Task[] => {
  const ofDay = sortTasks(
    tasks.filter((task) => task.day === day),
    priorities,
  );
  if (sort === 'title') return ofDay.sort(byTitle);
  if (sort === 'key') return ofDay.sort(byKey);
  if (sort === 'status') {
    const steps = workflow(statuses);
    // A removed step reads as the first started one, like `nextStep`.
    const rank = (task: Task) => {
      const at = steps.indexOf(stepOf(task));
      return at === -1 ? 1 : at;
    };
    return ofDay.sort((a, b) => rank(a) - rank(b));
  }
  // Stable: ties keep the time order.
  if (sort === 'priority')
    return ofDay.sort(
      (a, b) =>
        priorityWeight(priorities, b.priorityId) -
        priorityWeight(priorities, a.priorityId),
    );
  return ofDay;
};

export const isTimed = (task: Task): task is Task & { at: string } =>
  task.at !== null;

/** Index of the last timed task already started at `time` (`HH:MM`), or -1. */
export const nowIndexOf = (tasks: readonly Task[], time: string): number =>
  tasks.findLastIndex((task) => task.at !== null && task.at <= time);

/** The seven days (Monday first) of the week containing `anchor`. */
export const weekDays = (anchor: string): string[] => {
  const { from } = periodContaining('week', anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(from, i));
};

/** Leading empty cells and the days of the month containing `anchor`. */
export const monthGrid = (anchor: string) => {
  const { from, to } = periodContaining('month', anchor);
  const first = new Date(`${from}T00:00:00Z`);
  return {
    leadingBlanks: (first.getUTCDay() + 6) % 7,
    days: Array.from({ length: Number(to.slice(8)) }, (_, i) =>
      addDays(from, i),
    ),
  };
};

/** Task count per month (index 0 = January) of the year containing `anchor`. */
export const countsByMonth = (
  tasks: readonly Task[],
  anchor: string,
): number[] => {
  const year = anchor.slice(0, 4);
  const counts = Array.from({ length: 12 }, () => 0);
  for (const task of tasks)
    if (task.day.startsWith(year)) counts[Number(task.day.slice(5, 7)) - 1]++;
  return counts;
};

/** Hours (08..20) a week grid shows, widened by tasks outside them. */
export const gridHours = (tasks: readonly Task[]): number[] => {
  const hours = tasks
    .filter(isTimed)
    .map((task) => Number(task.at.slice(0, 2)));
  const first = Math.min(8, ...hours);
  const last = Math.max(20, ...hours);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
};

/**
 * First and last day (inclusive) of the period of `kind` around `anchor`; an
 * own range starts on `anchor` and ends on `last`.
 */
export const rangeOf = (kind: TimeKind, anchor: string, last?: string) => {
  const { from, to } = resolvePeriod(kind, anchor, last);
  return { from, to };
};

/** The two task tiles of the day view. */
export type DayTile = 'regular' | 'recurring';

export const tileTasks = <T extends Pick<Task, 'recurringId'>>(
  tasks: readonly T[],
  tile: DayTile,
): T[] =>
  tasks.filter(
    (task) => (task.recurringId !== null) === (tile === 'recurring'),
  );
