import { describe, expect, it } from 'vitest';
import {
  DIRECTION_PARAM,
  SORT_DIRECTION_LABELS,
  directed,
  directionOf,
} from '../direction';

describe('sort direction from the URL', () => {
  it('uses the direction written in the URL', () => {
    expect(directionOf('desc', 'asc')).toBe('desc');
    expect(directionOf('asc', 'desc')).toBe('asc');
  });

  it('falls back to the natural direction when the value is missing', () => {
    expect(directionOf(null, 'desc')).toBe('desc');
  });

  it('falls back to the natural direction when the value is unknown', () => {
    expect(directionOf('sideways', 'asc')).toBe('asc');
    expect(directionOf('', 'desc')).toBe('desc');
  });

  it('shares one query param name across modules', () => {
    expect(DIRECTION_PARAM).toBe('dir');
  });

  it('labels both directions for the user', () => {
    expect(SORT_DIRECTION_LABELS).toEqual({
      asc: 'Rosnąco',
      desc: 'Malejąco',
    });
  });
});

describe('ordering a list by direction', () => {
  it('keeps the list when the direction is the natural one', () => {
    expect(directed([1, 2, 3], 'asc', 'asc')).toEqual([1, 2, 3]);
  });

  it('reverses the list when the direction differs from the natural one', () => {
    expect(directed([1, 2, 3], 'asc', 'desc')).toEqual([3, 2, 1]);
    expect(directed([3, 2, 1], 'desc', 'asc')).toEqual([1, 2, 3]);
  });

  it('handles an empty list', () => {
    expect(directed([], 'asc', 'desc')).toEqual([]);
  });
});
