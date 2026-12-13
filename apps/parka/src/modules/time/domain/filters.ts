import {
  DIRECTION_PARAM,
  directionOf,
  type SortDirection,
} from '@/shared/sort/direction';
import type {
  Category,
  CategoryId,
  Priority,
  PriorityId,
  Status,
  Task,
} from './models';
import { stepName, stepOf, workflow, type Step } from './status';

/** Saved by earlier links and devices: any step between open and done. */
const ANY_STARTED = 'started' as Step;

export const TIMING_FILTERS = ['all', 'timed', 'whole-day'] as const;
export type TimingFilter = (typeof TIMING_FILTERS)[number];

export const RECURRING_FILTERS = ['all', 'only', 'none'] as const;
export type RecurringFilter = (typeof RECURRING_FILTERS)[number];

export const TASK_SORTS = [
  'time',
  'priority',
  'title',
  'key',
  'status',
] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

/** Direction each sort starts in (priority: highest first). */
export const TASK_SORT_DIRECTIONS: Record<TaskSort, SortDirection> = {
  time: 'asc',
  priority: 'desc',
  title: 'asc',
  key: 'asc',
  status: 'asc',
};

/** What narrows the task lists and how they are ordered; lives in the URL. */
export type TaskFilters = {
  query: string;
  /** Empty means any status. */
  statuses: Step[];
  /** Empty means any category. */
  categoryIds: CategoryId[];
  /** Empty means any priority. */
  priorityIds: PriorityId[];
  timing: TimingFilter;
  recurring: RecurringFilter;
  sort: TaskSort;
  direction: SortDirection;
};

export const NO_FILTERS: TaskFilters = {
  query: '',
  statuses: [],
  categoryIds: [],
  priorityIds: [],
  timing: 'all',
  recurring: 'all',
  sort: 'time',
  direction: 'asc',
};

/** Query params of the filters (see `filtersFromParams`). */
export const FILTER_PARAMS = {
  query: 'q',
  statuses: 'status',
  categoryIds: 'cat',
  priorityIds: 'prio',
  timing: 'timing',
  recurring: 'rec',
  sort: 'sort',
  direction: DIRECTION_PARAM,
} as const;

const oneOf = <T extends string>(
  options: readonly T[],
  value: string | null,
  fallback: T,
): T => options.find((option) => option === value) ?? fallback;

const listOf = (value: string | null): string[] =>
  value ? value.split(',').filter(Boolean) : [];

export const filtersFromParams = (params: URLSearchParams): TaskFilters => {
  const sort = oneOf(TASK_SORTS, params.get(FILTER_PARAMS.sort), 'time');
  return {
    query: params.get(FILTER_PARAMS.query) ?? '',
    statuses: listOf(params.get(FILTER_PARAMS.statuses)) as Step[],
    categoryIds: listOf(params.get(FILTER_PARAMS.categoryIds)) as CategoryId[],
    priorityIds: listOf(params.get(FILTER_PARAMS.priorityIds)) as PriorityId[],
    timing: oneOf(TIMING_FILTERS, params.get(FILTER_PARAMS.timing), 'all'),
    recurring: oneOf(
      RECURRING_FILTERS,
      params.get(FILTER_PARAMS.recurring),
      'all',
    ),
    sort,
    direction: directionOf(
      params.get(FILTER_PARAMS.direction),
      TASK_SORT_DIRECTIONS[sort],
    ),
  };
};

/** Picked statuses that exist in the workflow, in its order; a removed step is dropped. */
export const withKnownStatuses = (
  filters: TaskFilters,
  statuses: Status[],
): TaskFilters => ({
  ...filters,
  statuses: workflow(statuses).filter(
    (step) =>
      filters.statuses.includes(step) ||
      (step !== 'open' &&
        step !== 'done' &&
        filters.statuses.includes(ANY_STARTED)),
  ),
});

/** Param updates for the filters: defaults become `null` (param removed). */
export const filtersToParams = (
  filters: TaskFilters,
): Record<string, string | null> => ({
  [FILTER_PARAMS.query]: filters.query || null,
  [FILTER_PARAMS.statuses]: filters.statuses.join(',') || null,
  [FILTER_PARAMS.categoryIds]: filters.categoryIds.join(',') || null,
  [FILTER_PARAMS.priorityIds]: filters.priorityIds.join(',') || null,
  [FILTER_PARAMS.timing]: filters.timing === 'all' ? null : filters.timing,
  [FILTER_PARAMS.recurring]:
    filters.recurring === 'all' ? null : filters.recurring,
  [FILTER_PARAMS.sort]: filters.sort === 'time' ? null : filters.sort,
  [FILTER_PARAMS.direction]:
    filters.direction === TASK_SORT_DIRECTIONS[filters.sort]
      ? null
      : filters.direction,
});

const normalized = (text: string): string =>
  text.trim().toLocaleLowerCase('pl');

/** Filters that narrow the lists (sorting does not hide anything). */
export const activeFilterCount = (filters: TaskFilters): number =>
  [
    normalized(filters.query) !== '',
    filters.statuses.length > 0,
    filters.categoryIds.length > 0,
    filters.priorityIds.length > 0,
    filters.timing !== 'all',
    filters.recurring !== 'all',
  ].filter(Boolean).length;

/** Every narrowing dropped; the chosen order stays. */
export const clearedFilters = ({
  sort,
  direction,
}: TaskFilters): TaskFilters => ({ ...NO_FILTERS, sort, direction });

/** What the filters read; a backlog task has no status, time or series. */
type Filterable = Pick<
  Task,
  'title' | 'description' | 'categoryId' | 'priorityId'
> &
  Partial<
    Pick<Task, 'done' | 'inProgress' | 'statusId' | 'at' | 'recurringId'>
  >;

export const applyFilters = <T extends Filterable>(
  tasks: readonly T[],
  filters: TaskFilters,
): T[] => {
  const query = normalized(filters.query);
  return tasks.filter(
    (task) =>
      (query === '' ||
        normalized(task.title).includes(query) ||
        normalized(task.description ?? '').includes(query)) &&
      (filters.statuses.length === 0 ||
        filters.statuses.includes(stepOf(task))) &&
      (filters.categoryIds.length === 0 ||
        filters.categoryIds.includes(task.categoryId)) &&
      (filters.priorityIds.length === 0 ||
        filters.priorityIds.includes(task.priorityId)) &&
      (filters.timing === 'all' ||
        (filters.timing === 'timed') === (task.at != null)) &&
      (filters.recurring === 'all' ||
        (filters.recurring === 'only') === (task.recurringId != null)),
  );
};

/** Names the narrowing in words, e.g. `„raport”, Do zrobienia, Praca`. */
export const describeFilters = (
  filters: TaskFilters,
  categories: readonly Category[],
  priorities: readonly Priority[],
  statuses: Status[],
): string => {
  const names = <T extends { id: string; name: string }>(
    ids: readonly string[],
    items: readonly T[],
  ) => ids.map((id) => items.find((item) => item.id === id)?.name ?? id);
  const query = filters.query.trim();
  return [
    query ? `„${query}”` : null,
    ...filters.statuses.map((step) => stepName(step, statuses)),
    ...names(filters.categoryIds, categories),
    ...names(filters.priorityIds, priorities),
    filters.timing === 'timed' ? 'z godziną' : null,
    filters.timing === 'whole-day' ? 'na cały dzień' : null,
    filters.recurring === 'only' ? 'cykliczne' : null,
    filters.recurring === 'none' ? 'jednorazowe' : null,
  ]
    .filter((part): part is string => part !== null)
    .join(', ');
};

export const toggled = <T>(list: readonly T[], item: T): T[] =>
  list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
