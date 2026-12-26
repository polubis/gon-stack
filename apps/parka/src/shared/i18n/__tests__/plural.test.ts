import { describe, expect, it } from 'vitest';
import { countLabel, taskCount } from '../plural';

describe('Polish count label', () => {
  it.each([
    [0, '0 zadań'],
    [1, '1 zadanie'],
    [2, '2 zadania'],
    [4, '4 zadania'],
    [5, '5 zadań'],
    [12, '12 zadań'],
    [14, '14 zadań'],
    [21, '21 zadań'],
    [22, '22 zadania'],
    [25, '25 zadań'],
    [101, '101 zadań'],
    [102, '102 zadania'],
  ])('writes %i tasks as "%s"', (count, label) => {
    expect(taskCount(count)).toBe(label);
  });

  it.each([
    [1, '1 pytanie'],
    [3, '3 pytania'],
    [7, '7 pytań'],
  ])('picks the given form for %i', (count, label) => {
    expect(countLabel(count, ['pytanie', 'pytania', 'pytań'])).toBe(label);
  });
});
