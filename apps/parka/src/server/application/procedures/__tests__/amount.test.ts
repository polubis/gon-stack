// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, supabaseServerMock } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', () => supabaseServerMock);

const { createExpense } = await import('../create-expense');
const { updateExpense } = await import('../update-expense');
const { createRecurring } = await import('../create-recurring');
const { updateRecurring } = await import('../update-recurring');

const expense = (amount: number) => ({
  id: 'e-1',
  merchant: 'Sklep',
  date: '2026-05-10T10:00:00.000Z',
  amount,
  categoryId: 'c-1',
  paymentMethod: 'Karta',
  isBill: false,
  source: 'manual',
  items: [],
});

const rule = (cost: number) => ({
  id: 'r-1',
  name: 'Abonament',
  cost,
  interval: 'monthly',
  startDate: '2027-01-05',
  endDate: null,
  active: true,
  paymentMethod: 'Karta',
  categoryId: 'c-1',
  items: [],
});

const seed = (amount: number) => {
  db.seed('expenses', {
    id: 'e-1',
    user_id: ME,
    merchant: 'Sklep',
    payment_method: 'Karta',
    date: '2026-05-10T10:00:00.000Z',
    amount,
    category_id: 'c-1',
    recurring_id: null,
    occurrence_date: null,
  });
  db.seed('recurring_expenses', {
    id: 'r-1',
    user_id: ME,
    name: 'Abonament',
    payment_method: 'Karta',
    cost: amount,
    interval: 'monthly',
    start_date: '2027-01-05',
    end_date: null,
    last_materialized_date: null,
    active: true,
    category_id: 'c-1',
  });
};

beforeEach(() => db.reset());

describe('amount of an expense', () => {
  it.each([0, -5, 0.001])('refuses a new expense of %s', async (amount) => {
    expect(await call(createExpense, expense(amount))).toMatchObject({
      code: 400,
    });
    expect(db.rows('expenses')).toEqual([]);
  });

  it.each([0, -5])('refuses a new recurring rule of %s', async (cost) => {
    expect(await call(createRecurring, rule(cost))).toMatchObject({
      code: 400,
    });
    expect(db.rows('recurring_expenses')).toEqual([]);
  });

  it('refuses to lower a stored amount to zero', async () => {
    seed(5);

    expect(await call(updateExpense, expense(0))).toMatchObject({ code: 400 });
    expect(await call(updateRecurring, rule(0))).toMatchObject({ code: 400 });
    expect(db.rows('expenses')[0]).toMatchObject({ amount: 5 });
  });

  it('still saves a row stored with zero, unchanged or raised', async () => {
    seed(0);

    expect(await call(updateExpense, expense(0))).toMatchObject({ code: 200 });
    expect(await call(updateRecurring, rule(0))).toMatchObject({ code: 200 });
    expect(await call(updateExpense, expense(7))).toMatchObject({ code: 200 });
  });
});
