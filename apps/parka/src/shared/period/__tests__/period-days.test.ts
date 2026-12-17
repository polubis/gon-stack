import { describe, expect, it } from 'vitest';
import {
  CUSTOM_MAX_DAYS,
  addDays,
  bucketOf,
  containsDate,
  containsDay,
  customPeriod,
  daysBetween,
  isDay,
  periodDays,
  resolvePeriod,
} from '../period';

describe('calendar days', () => {
  it('accepts a real calendar day', () => {
    expect(isDay('2026-02-28')).toBe(true);
    expect(isDay('2028-02-29')).toBe(true);
  });

  it('rejects a day that does not exist or is badly written', () => {
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('2026-13-01')).toBe(false);
    expect(isDay('2026-2-3')).toBe(false);
    expect(isDay('')).toBe(false);
  });

  it('adds days across a month and a year edge', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts days between two days, negative when going back', () => {
    expect(daysBetween('2026-10-01', '2026-10-10')).toBe(9);
    expect(daysBetween('2026-10-10', '2026-10-01')).toBe(-9);
    expect(daysBetween('2026-10-10', '2026-10-10')).toBe(0);
  });

  it('counts days across the clock change without drifting', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });
});

describe('custom range', () => {
  it('keeps both ends of a range', () => {
    expect(customPeriod('2026-10-01', '2026-10-05')).toEqual({
      kind: 'custom',
      from: '2026-10-01',
      to: '2026-10-05',
    });
  });

  it('fixes a swapped pair', () => {
    expect(customPeriod('2026-10-05', '2026-10-01')).toEqual({
      kind: 'custom',
      from: '2026-10-01',
      to: '2026-10-05',
    });
  });

  it('cuts a range longer than the limit', () => {
    const range = customPeriod('2020-01-01', '2030-01-01');
    expect(periodDays(range)).toBe(CUSTOM_MAX_DAYS);
    expect(range.from).toBe('2020-01-01');
  });

  it('is read from its own end by resolvePeriod', () => {
    expect(resolvePeriod('custom', '2026-10-01', '2026-10-03')).toEqual({
      kind: 'custom',
      from: '2026-10-01',
      to: '2026-10-03',
    });
  });

  it('falls back to the default week-long span without an end', () => {
    const range = resolvePeriod('custom', '2026-10-10');
    expect(range.to).toBe('2026-10-10');
    expect(periodDays(range)).toBe(7);
  });

  it('ignores the end for a ready-made kind', () => {
    expect(resolvePeriod('month', '2026-10-10', '2026-10-12')).toEqual({
      kind: 'month',
      from: '2026-10-01',
      to: '2026-10-31',
    });
  });
});

describe('what a period contains', () => {
  const week = { kind: 'week', from: '2026-10-05', to: '2026-10-11' } as const;

  it('includes both edge days', () => {
    expect(containsDay(week, '2026-10-05')).toBe(true);
    expect(containsDay(week, '2026-10-11')).toBe(true);
  });

  it('excludes the days around it', () => {
    expect(containsDay(week, '2026-10-04')).toBe(false);
    expect(containsDay(week, '2026-10-12')).toBe(false);
  });

  it('reads an instant in the given time zone', () => {
    const instant = '2026-10-11T23:30:00Z';
    expect(containsDate(week, instant, 'UTC')).toBe(true);
    expect(containsDate(week, instant, 'Pacific/Auckland')).toBe(false);
  });
});

describe('chart granularity', () => {
  it('reads a year month by month', () => {
    expect(
      bucketOf({ kind: 'year', from: '2026-01-01', to: '2026-12-31' }),
    ).toBe('month');
  });

  it('reads a day, a week and a month day by day', () => {
    expect(
      bucketOf({ kind: 'day', from: '2026-10-10', to: '2026-10-10' }),
    ).toBe('day');
    expect(
      bucketOf({ kind: 'week', from: '2026-10-05', to: '2026-10-11' }),
    ).toBe('day');
    expect(
      bucketOf({ kind: 'month', from: '2026-10-01', to: '2026-10-31' }),
    ).toBe('day');
  });

  it('reads a custom range day by day up to 92 days', () => {
    expect(bucketOf(customPeriod('2026-01-01', '2026-04-02'))).toBe('day');
  });

  it('reads a longer custom range month by month', () => {
    expect(bucketOf(customPeriod('2026-01-01', '2026-04-03'))).toBe('month');
  });
});
