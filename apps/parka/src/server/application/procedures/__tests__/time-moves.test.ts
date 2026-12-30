// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { listTimeMoves } = await import('../list-time-moves');

const move = (task_id: string, over: Row = {}): Row => ({
  task_id,
  user_id: ME,
  kind: 'updated',
  field: 'day',
  old_value: '2026-10-19',
  new_value: '2026-10-21',
  created_at: '2026-10-20T08:00:00.000Z',
  ...over,
});

type Moves = { code: number; data: { items: { taskId: string }[] } };

const moves = (from = '2026-10-19', to = '2026-10-25') =>
  call<Moves>(listTimeMoves, { from, to });

beforeEach(() => db.reset());

describe('list time moves', () => {
  it('lists day changes as task and instant, newest first', async () => {
    db.seed(
      'time_task_history',
      move('t-1'),
      move('t-2', { created_at: '2026-10-22T08:00:00.000Z' }),
    );

    expect(await moves()).toEqual({
      code: 200,
      data: {
        items: [
          { taskId: 't-2', at: '2026-10-22T08:00:00.000Z' },
          { taskId: 't-1', at: '2026-10-20T08:00:00.000Z' },
        ],
      },
    });
  });

  it.each([
    ['planning a backlog task', { old_value: null }],
    ['sending a task to the backlog', { new_value: null }],
    ['a change of another field', { field: 'title' }],
    ['the creation of a task', { kind: 'created' }],
    ['a move by someone else', { user_id: OTHER }],
  ])('does not count %s as a move', async (_label, over: Row) => {
    db.seed('time_task_history', move('t-1', over));

    expect((await moves()).data.items).toEqual([]);
  });

  it('keeps a day of slack around the range and nothing further', async () => {
    db.seed(
      'time_task_history',
      move('before', { created_at: '2026-10-17T23:59:59.000Z' }),
      move('eve', { created_at: '2026-10-18T00:00:00.000Z' }),
      move('after', { created_at: '2026-10-26T23:59:59.000Z' }),
      move('later', { created_at: '2026-10-27T00:00:00.000Z' }),
    );

    expect((await moves()).data.items.map((m) => m.taskId)).toEqual([
      'after',
      'eve',
    ]);
  });

  it('answers a failed read with an error', async () => {
    db.fail('time_task_history', '42501');

    expect(await moves()).toMatchObject({ code: 500 });
  });

  it('refuses a range that ends before it starts', async () => {
    expect(await moves('2026-10-25', '2026-10-19')).toMatchObject({
      code: 400,
    });
  });
});
