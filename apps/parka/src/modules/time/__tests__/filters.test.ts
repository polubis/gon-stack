import { describe, expect, it } from 'vitest';
import {
  activeFilterCount,
  applyFilters,
  filtersFromParams,
  filtersToParams,
  NO_FILTERS,
  withKnownStatuses,
} from '../domain/filters';
import type { CategoryId, PriorityId, Task, TaskId } from '../domain/models';
import { DEFAULT_STATUSES, type Step } from '../domain/status';

const make = (overrides: Partial<Task>): Task => ({
  id: 't' as TaskId,
  key: null,
  title: 'Raport',
  description: null,
  categoryId: 'work' as CategoryId,
  priorityId: 'high' as PriorityId,
  day: '2026-10-20',
  at: '09:00',
  done: false,
  inProgress: false,
  statusId: null,
  device: null,
  recurringId: null,
  recurringInterval: null,
  ...overrides,
});

describe('task filters', () => {
  it('keeps every task when nothing is picked', () => {
    const tasks = [make({}), make({ done: true })];

    expect(applyFilters(tasks, NO_FILTERS)).toHaveLength(2);
  });

  it('matches the phrase in title and description regardless of case', () => {
    const tasks = [
      make({ title: 'Umówić DENTYSTĘ' }),
      make({ description: 'zadzwonić do dentysty' }),
      make({ title: 'Inne' }),
    ];

    const found = applyFilters(tasks, { ...NO_FILTERS, query: 'dentyst' });

    expect(found).toHaveLength(2);
  });

  it('combines status, timing and recurring as AND', () => {
    const tasks = [
      make({ title: 'a', done: true, at: null }),
      make({ title: 'b', done: true, at: '10:00' }),
      make({ title: 'c', inProgress: true }),
    ];

    const found = applyFilters(tasks, {
      ...NO_FILTERS,
      statuses: ['done'],
      timing: 'whole-day',
    });

    expect(found.map((task) => task.title)).toEqual(['a']);
  });

  it('reads the sort direction from the link and falls back to the natural one', () => {
    const read = (query: string) =>
      filtersFromParams(new URLSearchParams(query)).direction;
    expect(read('sort=title&dir=desc')).toBe('desc');
    expect(read('sort=priority')).toBe('desc');
    expect(read('dir=zzz')).toBe('asc');
  });

  it('writes the direction only when it differs from the sort default', () => {
    expect(filtersToParams({ ...NO_FILTERS, direction: 'asc' }).dir).toBeNull();
    expect(filtersToParams({ ...NO_FILTERS, direction: 'desc' }).dir).toBe(
      'desc',
    );
  });

  it('counts only filters that narrow, not the sort', () => {
    expect(activeFilterCount({ ...NO_FILTERS, sort: 'title' })).toBe(0);
    expect(
      activeFilterCount({ ...NO_FILTERS, query: ' ', statuses: ['done'] }),
    ).toBe(1);
  });

  it('survives a round trip through the query params', () => {
    const filters = {
      ...NO_FILTERS,
      query: 'raport',
      statuses: ['open', 'done'] satisfies Step[],
      categoryIds: ['work' as CategoryId],
      timing: 'timed' as const,
      sort: 'priority' as const,
    };
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(filtersToParams(filters)))
      if (value !== null) params.set(name, value);

    expect(filtersFromParams(params)).toEqual(filters);
  });

  it('falls back to defaults for unknown params', () => {
    const params = new URLSearchParams('status=zzz&timing=zzz&sort=zzz');

    expect(
      withKnownStatuses(filtersFromParams(params), DEFAULT_STATUSES),
    ).toEqual(NO_FILTERS);
  });
});
