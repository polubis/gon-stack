// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { listTime } = await import('../list-time');

type Board = {
  code: number;
  data: {
    statuses: { id: string }[];
    tasks: {
      id: string;
      at: string | null;
      recurringInterval: string | null;
    }[];
    backlog: { id: string }[];
    templates: { id: string }[];
  };
};

const task = (id: string, day: string | null, over: Row = {}): Row => ({
  id,
  user_id: ME,
  key: id,
  title: id,
  description: null,
  category_id: 'c',
  priority_id: 'p',
  day,
  at: null,
  done: false,
  in_progress: false,
  status_id: null,
  recurring_id: null,
  occurrence_date: null,
  device_id: null,
  created_at: '2026-10-01T00:00:00.000Z',
  ...over,
});

const list = (input: { from?: string; to: string }) =>
  call<Board>(listTime, input);

const week = () => list({ from: '2026-10-19', to: '2026-10-25' });

beforeEach(() => {
  db.reset();
  // The key trigger replaces whatever the insert carries.
  db.onInsert.time_tasks = (row) => ({
    status_id: null,
    in_progress: false,
    device_id: null,
    ...row,
    key: 'T-1',
  });
});

describe('list time', () => {
  it('returns the tasks of the range, by day', async () => {
    db.seed(
      'time_tasks',
      task('late', '2026-10-25'),
      task('early', '2026-10-19', { at: '08:30:00' }),
      task('outside', '2026-10-26'),
    );

    const { data } = await week();

    expect(data.tasks.map((t) => t.id)).toEqual(['early', 'late']);
    expect(data.tasks[0]!.at).toBe('08:30');
  });

  it('returns every dated task without a start day', async () => {
    db.seed('time_tasks', task('old', '2020-01-01'));

    const { data } = await list({ to: '2026-10-25' });

    expect(data.tasks.map((t) => t.id)).toEqual(['old']);
  });

  it('keeps tasks without a day in the backlog, whatever the range', async () => {
    db.seed('time_tasks', task('someday', null));

    const { data } = await week();

    expect(data.tasks).toEqual([]);
    expect(data.backlog.map((t) => t.id)).toEqual(['someday']);
  });

  it('turns due occurrences of an active rule into tasks', async () => {
    db.seed('time_recurring', {
      id: 'r-1',
      title: 'Spacer',
      description: null,
      category_id: 'c',
      priority_id: 'p',
      at: null,
      interval: 'daily',
      start_date: '2026-10-24',
      end_date: null,
      active: true,
      last_materialized_date: null,
    });

    const { data } = await week();

    expect(data.tasks.map((t) => t.id)).toEqual([
      'r-1:2026-10-24',
      'r-1:2026-10-25',
    ]);
    expect(data.tasks[0]!.recurringInterval).toBe('daily');
    expect(db.rows('time_recurring')[0]!.last_materialized_date).toBe(
      '2026-10-25',
    );
  });

  it('does not bring back a deleted occurrence on the next read', async () => {
    db.seed('time_recurring', {
      id: 'r-1',
      title: 'Spacer',
      at: null,
      interval: 'daily',
      start_date: '2026-10-25',
      end_date: null,
      active: true,
      last_materialized_date: null,
    });
    await week();
    db.tables.time_tasks = [];

    expect((await week()).data.tasks).toEqual([]);
  });

  it('offers the built-in step when the user stored none', async () => {
    const { data } = await week();

    expect(data.statuses).toEqual([{ id: 'in_progress', name: 'W trakcie' }]);
  });

  it.each([
    ['a range that ends before it starts', '2026-10-25', '2026-10-19'],
    ['a range over 400 days', '2024-01-01', '2026-10-19'],
    ['a day that does not exist', '2026-02-30', '2026-10-19'],
  ])('refuses %s', async (_label, from, to) => {
    expect(await list({ from, to })).toMatchObject({ code: 400 });
  });

  it('answers a failed read without database details', async () => {
    db.fail('time_templates', '42501');

    expect(await week()).toMatchObject({
      code: 500,
      message: 'Internal Server Error',
    });
  });
});
