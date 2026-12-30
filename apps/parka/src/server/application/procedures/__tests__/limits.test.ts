// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createLimit } = await import('../create-limit');
const { updateLimit } = await import('../update-limit');
const { deleteLimit } = await import('../delete-limit');
const { listLimits } = await import('../list-limits');

const total = { id: 'l-1', scope: 'total', amount: 2000, alertAt: 80 };
const row = (over: Row = {}): Row => ({
  id: 'l-1',
  scope: 'total',
  category_id: null,
  amount: '2000',
  alert_at: 80,
  ...over,
});

beforeEach(() => db.reset());

describe('spending limits', () => {
  it('stores a total limit of the signed-in user without a category', async () => {
    const response = await call(createLimit, total);

    expect(response).toEqual({ code: 201, data: total });
    expect(db.rows('limits')[0]).toMatchObject({
      user_id: ME,
      category_id: null,
    });
  });

  it('answers stored amounts as numbers', async () => {
    db.seed('limits', row({ scope: 'category', category_id: 'food' }));

    expect(await call(listLimits)).toEqual({
      code: 200,
      data: [{ ...total, scope: 'category', categoryId: 'food' }],
    });
  });

  it('changes a stored limit', async () => {
    db.seed('limits', row());

    const response = await call(updateLimit, { ...total, amount: 2500 });

    expect(response).toMatchObject({ code: 200, data: { amount: 2500 } });
    expect(db.rows('limits')[0]!.amount).toBe(2500);
  });

  it('removes a limit', async () => {
    db.seed('limits', row());

    expect(await call(deleteLimit, { id: 'l-1' })).toMatchObject({
      code: 200,
    });
    expect(db.rows('limits')).toEqual([]);
  });

  it.each([
    ['change', () => call(updateLimit, total)],
    ['removal', () => call(deleteLimit, { id: 'l-1' })],
  ])('answers not found for a %s of a missing limit', async (_label, run) => {
    expect(await run()).toMatchObject({ code: 404 });
  });

  it.each([0, 101, 50.5])('refuses an alert at %s percent', async (alertAt) => {
    const response = await call(createLimit, { ...total, alertAt });

    expect(response).toMatchObject({ code: 400 });
    expect(db.rows('limits')).toEqual([]);
  });

  it('refuses a signed-out visitor', async () => {
    db.signedIn = false;

    expect(await call(listLimits)).toMatchObject({ code: 401 });
  });
});
