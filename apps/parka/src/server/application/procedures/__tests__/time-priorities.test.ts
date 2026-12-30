// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createTimePriority } = await import('../create-time-priority');
const { updateTimePriority } = await import('../update-time-priority');
const { deleteTimePriority } = await import('../delete-time-priority');

const priority = { id: 'high', name: 'Wysoki', value: 8 };
const row = (over: Row = {}): Row => ({ ...priority, user_id: ME, ...over });

beforeEach(() => db.reset());

describe('create time priority', () => {
  it('stores the weight for the signed-in user', async () => {
    const response = await call(createTimePriority, priority);

    expect(response).toEqual({ code: 201, data: priority });
    expect(db.rows('time_priorities')).toEqual([row()]);
  });

  it.each([0, 11, 2.5])('refuses the weight %s', async (value) => {
    const response = await call(createTimePriority, { ...priority, value });

    expect(response).toMatchObject({ code: 400 });
    expect(db.rows('time_priorities')).toEqual([]);
  });
});

describe('update time priority', () => {
  it('changes name and weight of an own priority', async () => {
    db.seed('time_priorities', row());

    const response = await call(updateTimePriority, {
      id: 'high',
      name: 'Pilny',
      value: 10,
    });

    expect(response).toEqual({
      code: 200,
      data: { id: 'high', name: 'Pilny', value: 10 },
    });
    expect(db.rows('time_priorities')).toEqual([
      row({ name: 'Pilny', value: 10 }),
    ]);
  });

  it('answers not found for a priority of someone else', async () => {
    db.seed('time_priorities', row({ user_id: OTHER }));

    expect(await call(updateTimePriority, priority)).toMatchObject({
      code: 404,
    });
  });
});

describe('delete time priority', () => {
  it('removes an unused priority', async () => {
    db.seed('time_priorities', row());

    expect(await call(deleteTimePriority, { id: 'high' })).toMatchObject({
      code: 200,
    });
    expect(db.rows('time_priorities')).toEqual([]);
  });

  it('answers conflict for a priority that tasks still use', async () => {
    db.fail('time_priorities', '23503');

    expect(await call(deleteTimePriority, { id: 'high' })).toMatchObject({
      code: 409,
      message: 'Still referenced by other records',
    });
  });

  it('answers not found for a priority that is already gone', async () => {
    expect(await call(deleteTimePriority, { id: 'high' })).toMatchObject({
      code: 404,
    });
  });
});
