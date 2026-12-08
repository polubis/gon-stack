import { dayLabel, localDay } from '@/shared/date/date';
import type { Day } from './models';

const plMoney = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const plWeekday = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'short',
  timeZone: 'UTC',
});

const plDayNumber = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  timeZone: 'UTC',
});

const plToday = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const plTime = new Intl.DateTimeFormat('pl-PL', {
  hour: '2-digit',
  minute: '2-digit',
});

export const money = (value: number): string => plMoney.format(value);

export const percent = (value: number): string =>
  `${value > 0 ? '+' : ''}${Math.round(value)}%`;

/** Whole percent of `part` in `whole`; 0 for an empty whole. */
export const shareOf = (part: number, whole: number): number =>
  whole <= 0 ? 0 : Math.round((part / whole) * 100);

/** `2026-12-08` → `wt.`. */
export const weekdayShort = (day: Day): string =>
  plWeekday.format(new Date(`${day}T00:00:00Z`));

/** `2026-12-08` → `8`. */
export const dayNumber = (day: Day): string =>
  plDayNumber.format(new Date(`${day}T00:00:00Z`));

/** Instant → `14:30` when it is today, else `8 gru`. Short for tight rows. */
export const whenLabel = (iso: string, today: string): string =>
  localDay(iso) === today
    ? plTime.format(new Date(iso))
    : dayLabel(localDay(iso), 'short', false).replace(/^\S+\s/, '');

/** Now → `wtorek, 8 grudnia`. */
export const todayLabel = (now: Date): string => plToday.format(now);

/** Hour-aware hello, e.g. `Dobry wieczór` after 18:00. */
export const greetingAt = (hour: number): string =>
  hour < 5 || hour >= 18 ? 'Dobry wieczór' : 'Dzień dobry';

export type Tone = 'brand' | 'warn' | 'danger';

export const limitTone = (pct: number, warnPct: number): Tone =>
  pct >= 100 ? 'danger' : pct >= warnPct ? 'warn' : 'brand';
