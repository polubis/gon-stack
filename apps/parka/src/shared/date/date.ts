/**
 * The one place for date handling. Instants are stored as UTC ISO strings;
 * every "day" or "month" a person sees is read in their time zone. A calendar
 * date without time (`YYYY-MM-DD`, e.g. a recurring payment day) is a plain
 * day: it never shifts between zones.
 */

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const formatters = new Map<string, Intl.DateTimeFormat>();

const partsOf = (date: Date, timeZone: string | undefined) => {
  const key = timeZone ?? '';
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(key, formatter);
  }
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }
  return parts as Record<'year' | 'month' | 'day' | 'hour' | 'minute', string>;
};

/**
 * Instants repeat: a summary reads every expense many times, and an
 * `Intl` conversion is the costly part. Per zone, bounded.
 */
const DAY_CACHE_LIMIT = 20_000;
const dayCache = new Map<string, Map<string, string>>();

const rememberDay = (zone: string, value: string, day: string) => {
  let days = dayCache.get(zone);
  if (!days) {
    days = new Map();
    dayCache.set(zone, days);
  }
  if (days.size >= DAY_CACHE_LIMIT) days.clear();
  days.set(value, day);
};

export const isTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

/** Time zone of the running browser (the server runs in UTC). */
export const browserTimeZone = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Day (`YYYY-MM-DD`) an instant falls on in `timeZone` (default: the local
 * one). A plain `YYYY-MM-DD` is returned unchanged.
 */
export const localDay = (value: string | Date, timeZone?: string): string => {
  if (typeof value === 'string') {
    if (DAY_PATTERN.test(value)) return value;
    const cached = dayCache.get(timeZone ?? '')?.get(value);
    if (cached) return cached;
  }
  const { year, month, day } = partsOf(new Date(value), timeZone);
  const local = `${year}-${month}-${day}`;
  if (typeof value === 'string') rememberDay(timeZone ?? '', value, local);
  return local;
};

/** Month (`YYYY-MM`) an instant falls in, in `timeZone` (default: local). */
export const localMonth = (value: string | Date, timeZone?: string): string =>
  localDay(value, timeZone).slice(0, 7);

/** Hour of day (0-23) an instant falls on in `timeZone` (default: local). */
export const localHour = (value: Date, timeZone?: string): number =>
  Number(partsOf(value, timeZone).hour);

/** Today (`YYYY-MM-DD`) in `timeZone` (default: local). */
export const today = (timeZone?: string): string =>
  localDay(new Date(), timeZone);

/** Instant → local `YYYY-MM-DDTHH:mm`, the value of a `datetime-local` input. */
export const toDateTimeInput = (value: string | Date): string => {
  const { year, month, day, hour, minute } = partsOf(
    new Date(value),
    undefined,
  );
  return `${year}-${month}-${day}T${hour}:${minute}`;
};

/** Current moment as a `datetime-local` value: the form's default. */
export const nowDateTimeInput = (now: Date = new Date()): string =>
  toDateTimeInput(now);

/** Local `YYYY-MM-DDTHH:mm` → UTC ISO instant; `null` for an empty/bad value. */
export const fromDateTimeInput = (value: string): string | null => {
  if (!DATE_TIME_PATTERN.test(value)) return null;
  const [date = '', time = ''] = value.split('T');
  const [y = 0, m = 0, d = 0] = date.split('-').map(Number);
  const [h = 0, min = 0] = time.split(':').map(Number);
  const local = new Date(y, m - 1, d, h, min);
  // Overflowing parts (month 13, hour 99) roll over: such a value is invalid.
  return Number.isNaN(local.getTime()) || toDateTimeInput(local) !== value
    ? null
    : local.toISOString();
};

/**
 * Plain day → instant on that local day at the current local time of day
 * (never midnight UTC). Anything that is not a plain day is returned as is.
 */
export const dayAtCurrentTime = (
  value: string,
  now: Date = new Date(),
): string => {
  if (!DAY_PATTERN.test(value)) return value;
  const [y = 0, m = 0, d = 0] = value.split('-').map(Number);
  return new Date(
    y,
    m - 1,
    d,
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds(),
  ).toISOString();
};

/** Plain day → instant of that local day's start. */
export const dayStart = (day: string): string => {
  const [y = 0, m = 0, d = 0] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toISOString();
};

/**
 * Labels for people (pl-PL), the one wording used across the app. They read a
 * plain day (`YYYY-MM-DD`), so a time zone never shifts them.
 *
 * - short: `pon. 19 paź 2026`, `pon. 19 – ndz. 25 paź 2026`, `paź 2026`
 * - long: `poniedziałek, 19 października 2026`, `październik 2026`
 */
export type LabelStyle = 'short' | 'long';

const labelFormatters = new Map<string, Intl.DateTimeFormat>();

const labelFormat = (
  options: Intl.DateTimeFormatOptions,
  day: string,
): string => {
  const key = JSON.stringify(options);
  let formatter = labelFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'UTC',
      ...options,
    });
    labelFormatters.set(key, formatter);
  }
  // Intl writes `pon., 19`; the dot already separates, so drop the comma.
  return formatter.format(new Date(`${day}T00:00:00Z`)).replaceAll('.,', '.');
};

/** `2026-10-19` → `pon. 19 paź 2026` / `poniedziałek, 19 października 2026`. */
export const dayLabel = (
  day: string,
  style: LabelStyle = 'short',
  withYear = true,
): string =>
  labelFormat(
    {
      weekday: style,
      day: 'numeric',
      month: style,
      ...(withYear ? { year: 'numeric' } : {}),
    },
    day,
  );

/**
 * Instant (or plain day) → day label in the local zone: `pon. 19 paź 2026`.
 * The one wording for a date shown next to data (expenses, comments...).
 */
export const instantDayLabel = (
  value: string | Date,
  style: LabelStyle = 'short',
): string => dayLabel(localDay(value), style);

/** Instant → `pon. 19 paź 2026, 14:30` in the local zone. */
export const instantDateTimeLabel = (
  value: string | Date,
  style: LabelStyle = 'short',
): string => {
  const { hour, minute } = partsOf(new Date(value), undefined);
  return `${instantDayLabel(value, style)}, ${hour}:${minute}`;
};

/** Weekday only: `pon.` / `poniedziałek`. */
export const weekdayLabel = (
  day: string,
  style: LabelStyle = 'short',
): string => labelFormat({ weekday: style }, day);

/** Monday to Sunday: `pon.`, `wt.`... / `poniedziałek`, `wtorek`... */
export const weekdayNames = (style: LabelStyle = 'short'): string[] =>
  Array.from({ length: 7 }, (_, i) =>
    // 2026-10-19 is a Monday.
    weekdayLabel(`2026-10-${String(19 + i)}`, style),
  );

/** `2026-10` → `paź 2026` / `październik 2026`. */
export const monthLabel = (month: string, style: LabelStyle = 'long'): string =>
  labelFormat({ month: style, year: 'numeric' }, `${month}-01`);

/** Month name alone, `monthIndex` 0-11: `paź` / `październik`. */
export const monthNameLabel = (
  monthIndex: number,
  style: LabelStyle = 'long',
): string =>
  labelFormat(
    { month: style },
    `2026-${String(monthIndex + 1).padStart(2, '0')}-01`,
  );

/**
 * Range of days, shared parts written once:
 * `pon. 19 – ndz. 25 paź 2026`, `pon. 28 wrz – ndz. 4 paź 2026`,
 * `pon. 29 gru 2025 – ndz. 4 sty 2026`. One day collapses to a day label.
 */
export const rangeLabel = (
  from: string,
  to: string,
  style: LabelStyle = 'short',
): string => {
  if (from === to) return dayLabel(from, style);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const sameMonth = sameYear && from.slice(5, 7) === to.slice(5, 7);
  const start = labelFormat(
    {
      weekday: style,
      day: 'numeric',
      ...(sameMonth ? {} : { month: style }),
      ...(sameYear ? {} : { year: 'numeric' }),
    },
    from,
  );
  return `${start} – ${dayLabel(to, style)}`;
};
