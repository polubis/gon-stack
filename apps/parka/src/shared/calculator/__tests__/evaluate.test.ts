import { describe, expect, it } from 'vitest';
import { evaluate, formatResult } from '../evaluate';

describe('calculator expressions', () => {
  it.each([
    ['2+3*4', 14],
    ['(2+3)*4', 20],
    ['12,5 × 3', 37.5],
    ['10 ÷ 4', 2.5],
    ['10 − 3 − 2', 5],
    ['-5 + 8', 3],
    ['  7 ', 7],
  ])('computes %s', (text, expected) => {
    expect(evaluate(text)).toBe(expected);
  });

  it.each(['', '  ', '2+', '(2+3', '2 3', 'abc', '1/0', '2**3', 'alert(1)'])(
    'rejects "%s"',
    (text) => {
      expect(evaluate(text)).toBeNull();
    },
  );
});

describe('formatting a result', () => {
  it('trims float noise', () => {
    expect(formatResult(0.1 + 0.2, false)).toBe('0.3');
  });

  it('rounds to whole for integer fields', () => {
    expect(formatResult(7.5, true)).toBe('8');
  });
});
