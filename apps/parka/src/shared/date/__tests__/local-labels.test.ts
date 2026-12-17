import { describe, expect, it } from 'vitest';
import {
  browserTimeZone,
  instantDateTimeLabel,
  instantDayLabel,
  isTimeZone,
  localHour,
  toDateTimeInput,
  weekdayNames,
} from '../date';

const INSTANT = new Date('2026-10-19T14:30:00.000Z');

describe('hour of an instant', () => {
  it('reads the hour in the given zone', () => {
    expect(localHour(INSTANT, 'UTC')).toBe(14);
    expect(localHour(INSTANT, 'Europe/Warsaw')).toBe(16);
    expect(localHour(INSTANT, 'America/Los_Angeles')).toBe(7);
  });

  it('shows midnight as hour 0, not 24', () => {
    expect(localHour(new Date('2026-10-19T00:00:00.000Z'), 'UTC')).toBe(0);
  });
});

describe('browser time zone', () => {
  it('is a zone the app can read dates in', () => {
    expect(isTimeZone(browserTimeZone())).toBe(true);
  });
});

describe('weekday names', () => {
  it('lists the week from Monday in short form', () => {
    expect(weekdayNames()).toEqual([
      'pon.',
      'wt.',
      'śr.',
      'czw.',
      'pt.',
      'sob.',
      'niedz.',
    ]);
  });

  it('lists the week from Monday in long form', () => {
    expect(weekdayNames('long')).toEqual([
      'poniedziałek',
      'wtorek',
      'środa',
      'czwartek',
      'piątek',
      'sobota',
      'niedziela',
    ]);
  });
});

describe('labels of an instant in the local zone', () => {
  it('writes a plain day as it is, whatever the zone', () => {
    expect(instantDayLabel('2026-10-19')).toBe('pon. 19 paź 2026');
    expect(instantDayLabel('2026-10-19', 'long')).toBe(
      'poniedziałek, 19 października 2026',
    );
  });

  it('writes the day of an instant', () => {
    expect(instantDayLabel(new Date(2026, 9, 19, 12, 0))).toBe(
      'pon. 19 paź 2026',
    );
  });

  it('adds the local time to the day', () => {
    expect(instantDateTimeLabel(new Date(2026, 9, 19, 14, 30))).toBe(
      'pon. 19 paź 2026, 14:30',
    );
  });

  it('pads the time with zeros', () => {
    expect(instantDateTimeLabel(new Date(2026, 9, 19, 7, 5), 'long')).toBe(
      'poniedziałek, 19 października 2026, 07:05',
    );
  });

  it('agrees with the value of a datetime-local input', () => {
    const date = new Date(2026, 0, 5, 23, 59);
    expect(toDateTimeInput(date)).toBe('2026-01-05T23:59');
    expect(instantDateTimeLabel(date)).toBe('pon. 5 sty 2026, 23:59');
  });
});
