import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  currentMonth,
  dateLabel,
  money,
  monthLabel,
  monthOf,
  toMonth,
} from '../domain/format';

const normalize = (text: string) => text.replace(/\s/g, ' ');

afterEach(() => {
  vi.useRealTimers();
});

describe('report formatting', () => {
  it('accepts a well formed month', () => {
    expect(toMonth('2025-04')).toBe('2025-04');
  });

  it.each(['2025-4', '25-04', '2025-04-01', 'april', ''])(
    'rejects "%s" as a month',
    (value) => {
      expect(() => toMonth(value)).toThrow(`Invalid month: "${value}".`);
    },
  );

  it.each([
    [12345.5, '12 345,50 zł'],
    [0, '0,00 zł'],
    [-10, '-10,00 zł'],
    [0.005, '0,01 zł'],
  ])('shows %s as "%s"', (value, label) => {
    expect(normalize(money(value))).toBe(label);
  });

  it.each([
    ['2025-01', 'styczeń 2025'],
    ['2025-04', 'kwiecień 2025'],
    ['2025-12', 'grudzień 2025'],
  ])('names %s as "%s"', (month, label) => {
    expect(monthLabel(toMonth(month))).toBe(label);
  });

  it('shows a date as day.month.year', () => {
    expect(dateLabel('2025-04-09T12:00:00.000Z')).toBe('09.04.2025');
  });

  it('puts an instant into its month', () => {
    expect(monthOf('2025-04-15T12:00:00.000Z')).toBe('2025-04');
  });

  it('takes the current month from today', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-11-15T12:00:00.000Z'));

    expect(currentMonth()).toBe('2025-11');
  });
});
