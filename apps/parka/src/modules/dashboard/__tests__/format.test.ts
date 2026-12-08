import { describe, expect, it } from 'vitest';
import { greetingAt, shareOf, whenLabel } from '../domain/format';

describe('dashboard wording', () => {
  it('says good evening late and good morning by day', () => {
    expect(greetingAt(21)).toBe('Dobry wieczór');
    expect(greetingAt(3)).toBe('Dobry wieczór');
    expect(greetingAt(9)).toBe('Dzień dobry');
  });

  it('shows only the hour for today and the date for older events', () => {
    const at = new Date(2026, 11, 8, 14, 30).toISOString();

    expect(whenLabel(at, '2026-12-08')).toBe('14:30');
    expect(whenLabel(at, '2026-12-10')).toBe('8 gru');
  });

  it('counts an empty whole as zero percent', () => {
    expect(shareOf(3, 0)).toBe(0);
    expect(shareOf(1, 4)).toBe(25);
  });
});
