import { dayLabel, monthLabel, rangeLabel } from '@/shared/date/date';
import {
  currentPeriod,
  shiftPeriod,
  toInputValue,
  type Period,
  type PeriodKind,
} from '@/shared/period/period';

export const PERIOD_KIND_LABELS: Record<PeriodKind, string> = {
  day: 'Dzień',
  week: 'Tydzień',
  month: 'Miesiąc',
  year: 'Rok',
  custom: 'Własny',
};

/**
 * Heading of a period with weekday and month names: `wt. 20 paź 2026`,
 * `pon. 19 – niedz. 25 paź 2026`, `październik 2026`, `2026`. Same shape in
 * every module that uses the control.
 */
export const periodLabel = (period: Period): string => {
  switch (period.kind) {
    case 'day':
      return dayLabel(period.from);
    case 'week':
    case 'custom':
      return rangeLabel(period.from, period.to);
    case 'month':
      return monthLabel(period.from.slice(0, 7));
    case 'year':
      return period.from.slice(0, 4);
  }
};

const two = (n: string) => n.padStart(2, '0');

/**
 * Shortest numeric form of an own range, never repeating what is shared:
 * `03–25.10.26`, `03.10–25.12.26`, `03.10.25–25.12.26`.
 */
export const compactRange = (from: string, to: string): string => {
  const [fy = '', fm = '', fd = ''] = from.split('-');
  const [ty = '', tm = '', td = ''] = to.split('-');
  const end = `${two(td)}.${two(tm)}.${ty.slice(2)}`;
  if (from === to) return end;
  if (fy !== ty) return `${two(fd)}.${two(fm)}.${fy.slice(2)}–${end}`;
  if (fm !== tm) return `${two(fd)}.${two(fm)}–${end}`;
  return `${two(fd)}–${end}`;
};

/** What the control shows on one line: own ranges numeric and short, the rest as `periodLabel`. */
export const periodShortLabel = (period: Period): string =>
  period.kind === 'custom'
    ? compactRange(period.from, period.to)
    : periodLabel(period);

/** Screen headline: a month of this year goes without the year. */
export const periodHeadingLabel = (period: Period, today: string): string =>
  period.kind === 'month' && period.from.slice(0, 4) === today.slice(0, 4)
    ? periodLabel(period).replace(/ \d{4}$/, '')
    : periodShortLabel(period);

/** How far back / ahead the pickers reach, per kind chosen from a list. */
const BACK = { week: 53, month: 60, year: 10 } as const;
const AHEAD = { week: 26, month: 24, year: 5 } as const;

export type PickerOption = { value: string; label: string };

/**
 * Choices of a list picker, newest first. Later than the present only when
 * `allowFuture`.
 */
export const pickerOptions = (
  period: Period,
  today: string,
  allowFuture: boolean,
): PickerOption[] => {
  if (period.kind === 'day' || period.kind === 'custom') return [];
  const ahead = allowFuture ? AHEAD[period.kind] : 0;
  const present = currentPeriod(period.kind, today);
  const periods = Array.from({ length: ahead + BACK[period.kind] }, (_, i) =>
    shiftPeriod(present, ahead - i),
  );
  if (!periods.some((p) => p.from === period.from)) periods.push(period);
  return periods.map((p) => ({
    value: toInputValue(p),
    label: periodLabel(p),
  }));
};
