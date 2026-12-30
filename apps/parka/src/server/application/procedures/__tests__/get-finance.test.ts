// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { getFinance } = await import('../get-finance');

const item = (category_id: string, unit_price: number) => ({
  category_id,
  unit_price,
  quantity: 1,
  discount: 0,
});

const expense = (
  date: string,
  amount: number,
  category_id: string | null,
  receipt_items: ReturnType<typeof item>[] = [],
): Row => ({ date, amount, category_id, receipt_items });

type Finance = {
  code: number;
  data: {
    total: number;
    previousTotal: number;
    transactions: number;
    monthlyLimit: number | null;
    userName: string;
    categories: { categoryId: string; amount: number }[];
  };
};

const january = () =>
  call<Finance>(getFinance, {
    kind: 'custom',
    from: '2020-01-01',
    to: '2020-01-31',
    tz: 'UTC',
  });

const amounts = (response: Finance) =>
  Object.fromEntries(
    response.data.categories.map((c) => [c.categoryId, c.amount]),
  );

beforeEach(() => {
  db.reset();
  db.seed(
    'categories',
    { id: 'food', name: 'Food', color: '#111111' },
    { id: 'home', name: 'Home', color: '#222222' },
  );
  db.seed('profiles', { name: 'Anna' });
});

describe('get finance', () => {
  it('splits an expense with products by their own categories', async () => {
    db.seed(
      'expenses',
      expense('2020-01-10T12:00:00.000Z', 30, null, [
        item('food', 10),
        item('home', 20),
      ]),
    );

    const response = await january();

    expect(response.code).toBe(200);
    expect(response.data).toMatchObject({
      total: 30,
      transactions: 1,
      userName: 'Anna',
    });
    expect(amounts(response)).toMatchObject({ food: 10, home: 20 });
  });

  it('counts an expense without products under its own category', async () => {
    db.seed('expenses', expense('2020-01-12T12:00:00.000Z', 15, 'food'));

    const response = await january();

    expect(response.data.total).toBe(15);
    expect(amounts(response)).toMatchObject({ food: 15 });
  });

  it('keeps the period before apart from the period asked for', async () => {
    db.seed(
      'expenses',
      expense('2020-01-05T12:00:00.000Z', 10, 'food'),
      expense('2019-12-05T12:00:00.000Z', 40, 'food'),
      expense('2019-10-05T12:00:00.000Z', 99, 'food'),
    );

    const response = await january();

    expect(response.data).toMatchObject({ total: 10, previousTotal: 40 });
  });

  it('carries the total limit, not a category one', async () => {
    db.seed(
      'limits',
      { scope: 'category', amount: 50 },
      { scope: 'total', amount: '1000' },
    );

    expect((await january()).data.monthlyLimit).toBe(1000);
  });

  it('answers with zero and no name for an empty account', async () => {
    db.tables.profiles = [];

    expect((await january()).data).toMatchObject({
      total: 0,
      transactions: 0,
      monthlyLimit: null,
      userName: '',
    });
  });

  it('refuses a signed-out visitor', async () => {
    db.signedIn = false;

    expect(await january()).toMatchObject({ code: 401 });
  });

  it('answers a failed read without database details', async () => {
    db.fail('expenses', '42501');

    expect(await january()).toMatchObject({
      code: 500,
      message: 'Internal Server Error',
    });
  });
});
