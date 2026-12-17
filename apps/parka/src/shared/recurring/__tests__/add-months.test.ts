import { describe, expect, it } from 'vitest';
import { addMonths, RECURRING_SCOPES } from '../occurrences';

describe('moving a day by months', () => {
  it('keeps the day of month', () => {
    expect(addMonths('2026-10-15', 1)).toBe('2026-11-15');
    expect(addMonths('2026-10-15', 3)).toBe('2027-01-15');
  });

  it('clamps to the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-03-31', 1)).toBe('2026-04-30');
  });

  it('goes back in time with negative months', () => {
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2026-01-10', -2)).toBe('2025-11-10');
  });

  it('crosses many years at once', () => {
    expect(addMonths('2026-10-15', 24)).toBe('2028-10-15');
    expect(addMonths('2026-10-15', -120)).toBe('2016-10-15');
  });

  it('stays on the same day for zero months', () => {
    expect(addMonths('2026-10-15', 0)).toBe('2026-10-15');
  });
});

describe('recurring scopes', () => {
  it('offers every way to change a series, the whole one first', () => {
    expect(RECURRING_SCOPES).toEqual([
      'all',
      'this',
      'thisAndFollowing',
      'following',
    ]);
  });
});
