import { weekdayNames } from '@/shared/date/date';
import { APP_ROUTER } from '@/shared/router/routes';
import type { TaskRecurringInterval } from '@/shared/recurring/occurrences';
import type { TimeKind } from '../domain/models';

export const FEATURE_NAME = 'Time';

export const TIME_KINDS: readonly {
  kind: TimeKind;
  label: string;
  /** `to` closes an own range that starts on `date`. */
  href: (date: string, to: string) => string;
}[] = [
  { kind: 'day', label: 'Dzień', href: (date) => APP_ROUTER.time({ date }) },
  {
    kind: 'week',
    label: 'Tydzień',
    href: (date) => APP_ROUTER.timeWeek({ date }),
  },
  {
    kind: 'month',
    label: 'Miesiąc',
    href: (date) => APP_ROUTER.timeMonth({ date }),
  },
  { kind: 'year', label: 'Rok', href: (date) => APP_ROUTER.timeYear({ date }) },
  {
    kind: 'custom',
    label: 'Własny',
    href: (from, to) => APP_ROUTER.timeRange({ from, to }),
  },
];

/** Query param holding the viewed day. */
export const DATE_PARAM = 'date';

export const NAME_MAX_LENGTH = 40;

/** Longer than a name: a task title may be a whole sentence. */
export const TASK_TITLE_MAX_LENGTH = 160;

export const TASK_DESCRIPTION_MAX_LENGTH = 7500;

/** Search phrases, as in the finance and knowledge searches. */
export const QUERY_MAX_LENGTH = 100;

/** Colour presets of a category (same palette as the finance categories). */
export const CATEGORY_COLORS = [
  '#0f7a4f',
  '#2563eb',
  '#7c3aed',
  '#c2410c',
  '#be123c',
  '#0891b2',
  '#a16207',
  '#4b5a52',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#65a30d',
  '#0d9488',
  '#0284c7',
  '#4f46e5',
  '#c026d3',
  '#db2777',
  '#57534e',
  '#0f172a',
] as const;

export const PRIORITY_VALUES: readonly number[] = Array.from(
  { length: 10 },
  (_, i) => i + 1,
);

/** Id of the built-in medium priority, preselected for a new task. */
export const DEFAULT_PRIORITY_ID = 'medium';

export const INTERVALS: { value: TaskRecurringInterval; label: string }[] = [
  { value: 'daily', label: 'Co dzień' },
  { value: 'weekly', label: 'Co tydzień' },
  { value: 'monthly', label: 'Co miesiąc' },
  { value: 'yearly', label: 'Co rok' },
];

export const DEFAULT_TIME = '12:00';

/** Monday to Sunday, written like every other weekday: `pon.`, `wt.`... */
export const WEEKDAY_SHORT: readonly string[] = weekdayNames();

/** Skeleton rows shown while the first load runs. */
export const SKELETON_ROWS = 5;

export const ERROR_CODES = {
  load: 'TIME_LOAD',
  render: 'TIME_RENDER',
} as const;

export const COMMENT_MAX_LENGTH = 3000;

/** Height of the day view task box: a bit taller than other primary lists. */
export const DAY_LIST_BOX = 'h-[calc(var(--list-h)+--spacing(16))]';

/** Week cards: as many columns as fit, a card never narrower than its row needs (`min(100%, ...)` keeps one column on a phone). */
export const WEEK_CARD_GRID =
  'grid-cols-[repeat(auto-fill,minmax(min(100%,--spacing(80)),1fr))]';
