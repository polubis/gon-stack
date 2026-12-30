// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createTimeRecurring } = await import('../create-time-recurring');
const { deleteTimeRecurring } = await import('../delete-time-recurring');

const rule = {
  id: 'r-1',
  title: 'Podlać kwiaty',
  description: null,
  categoryId: 'home',
  priorityId: 'low',
  at: null,
  interval: 'daily',
  startDate: '2026-10-01',
  endDate: null,
  active: true,
};

beforeEach(() => db.reset());

describe('create time recurring', () => {
  it('stores the rule for the signed-in user', async () => {
    const response = await call(createTimeRecurring, rule);

    expect(response).toMatchObject({ code: 201, data: rule });
    expect(db.rows('time_recurring')[0]).toMatchObject({
      user_id: ME,
      start_date: '2026-10-01',
    });
  });

  it('ignores a materialization mark sent by the client', async () => {
    await call(createTimeRecurring, {
      ...rule,
      lastMaterializedDate: '2099-01-01',
    });

    expect(db.rows('time_recurring')[0]).not.toHaveProperty(
      'last_materialized_date',
    );
  });

  it('explains an unknown category or priority', async () => {
    db.fail('time_recurring', '23503');

    expect(await call(createTimeRecurring, rule)).toMatchObject({
      code: 400,
      message: 'Unknown category or priority',
    });
  });

  it.each([
    ['an unknown frequency', { interval: 'hourly' }],
    ['a day that does not exist', { startDate: '2026-02-30' }],
    ['a blank title', { title: ' ' }],
  ])('refuses %s', async (_label, over) => {
    const response = await call(createTimeRecurring, { ...rule, ...over });

    expect(response).toMatchObject({ code: 400 });
    expect(db.rows('time_recurring')).toEqual([]);
  });
});

describe('delete time recurring', () => {
  it('removes an own rule', async () => {
    db.seed('time_recurring', { id: 'r-1', user_id: ME });

    expect(await call(deleteTimeRecurring, { id: 'r-1' })).toMatchObject({
      code: 200,
    });
    expect(db.rows('time_recurring')).toEqual([]);
  });

  it('answers not found for a rule of someone else', async () => {
    db.seed('time_recurring', { id: 'r-1', user_id: OTHER });

    expect(await call(deleteTimeRecurring, { id: 'r-1' })).toMatchObject({
      code: 404,
    });
    expect(db.rows('time_recurring')).toHaveLength(1);
  });
});
