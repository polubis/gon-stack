// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, supabaseServerMock } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', () => supabaseServerMock);

const { createExpense } = await import('../create-expense');
const { updateExpense } = await import('../update-expense');
const { createRecurring } = await import('../create-recurring');
const { updateRecurring } = await import('../update-recurring');

const of = (length: number, char = 'a') => char.repeat(length);

const item = (name: string) => ({
  id: 'i-1',
  name,
  unitPrice: 5,
  quantity: 1,
  discount: 0,
  categoryId: 'c-1',
});

const expense = (change: object = {}) => ({
  id: 'e-1',
  merchant: 'Sklep',
  date: '2026-05-10T10:00:00.000Z',
  amount: 5,
  categoryId: 'c-1',
  paymentMethod: 'Karta',
  isBill: false,
  source: 'manual',
  items: [],
  ...change,
});

const rule = (change: object = {}) => ({
  id: 'r-1',
  name: 'Abonament',
  cost: 5,
  interval: 'monthly',
  startDate: '2027-01-05',
  endDate: null,
  active: true,
  paymentMethod: 'Karta',
  categoryId: 'c-1',
  items: [],
  ...change,
});

/** Rows saved before the limits existed. */
const legacy = {
  shop: of(150, 's'),
  method: of(150, 'm'),
  product: of(250, 'p'),
};

const seedLegacy = () => {
  db.seed('expenses', {
    id: 'e-1',
    user_id: ME,
    merchant: `${legacy.shop} `,
    payment_method: legacy.method,
    date: '2026-05-10T10:00:00.000Z',
    amount: 5,
    category_id: 'c-1',
    recurring_id: null,
    occurrence_date: null,
  });
  db.seed('receipt_items', {
    id: 'i-1',
    expense_id: 'e-1',
    name: legacy.product,
  });
  db.seed('recurring_expenses', {
    id: 'r-1',
    user_id: ME,
    name: legacy.shop,
    payment_method: legacy.method,
    cost: 5,
    interval: 'monthly',
    start_date: '2027-01-05',
    end_date: null,
    last_materialized_date: null,
    active: true,
    category_id: 'c-1',
  });
  db.seed('recurring_items', {
    id: 'i-1',
    recurring_id: 'r-1',
    name: legacy.product,
  });
};

const kept = () => ({
  merchant: legacy.shop,
  paymentMethod: legacy.method,
  items: [item(legacy.product)],
});

beforeEach(() => db.reset());

describe('new expense and recurring text', () => {
  it.each([
    ['shop', { merchant: of(101) }],
    ['payment method', { paymentMethod: of(101) }],
    ['product name', { items: [item(of(201))] }],
  ])('refuses an expense with a too long %s', async (_, change) => {
    expect(await call(createExpense, expense(change))).toMatchObject({
      code: 400,
    });
    expect(db.rows('expenses')).toEqual([]);
  });

  it.each([
    ['name', { name: of(101) }],
    ['payment method', { paymentMethod: of(101) }],
    ['product name', { items: [item(of(201))] }],
  ])('refuses a recurring rule with a too long %s', async (_, change) => {
    expect(await call(createRecurring, rule(change))).toMatchObject({
      code: 400,
    });
    expect(db.rows('recurring_expenses')).toEqual([]);
  });

  it('saves texts exactly at the limits', async () => {
    const full = { paymentMethod: of(100), items: [item(of(200))] };

    expect(
      await call(createExpense, expense({ ...full, merchant: of(100) })),
    ).toMatchObject({ code: 201 });
    expect(
      await call(createRecurring, rule({ ...full, name: of(100) })),
    ).toMatchObject({ code: 201 });
  });
});

describe('rows saved before the limits', () => {
  beforeEach(seedLegacy);

  it('saves another change of a long expense', async () => {
    expect(
      await call(updateExpense, expense({ ...kept(), amount: 9 })),
    ).toMatchObject({ code: 200 });
    expect(db.rows('expenses')[0]).toMatchObject({ amount: 9 });
  });

  it.each([
    ['shop', { merchant: of(150) }],
    ['payment method', { paymentMethod: of(150) }],
    ['product name', { items: [item(of(250))] }],
  ])('refuses a changed expense %s that is too long', async (_, change) => {
    expect(
      await call(updateExpense, expense({ ...kept(), ...change })),
    ).toMatchObject({ code: 400 });
    expect(db.rows('expenses')[0]).toMatchObject({ amount: 5 });
    expect(db.rows('receipt_items')).toHaveLength(1);
  });

  it.each([
    ['rule', {}],
    ['series from a payment', { occurrenceDate: '2027-01-05' }],
  ])('saves another change of a long %s', async (_, target) => {
    const edit = rule({ ...kept(), name: legacy.shop, ...target });

    expect(
      await call(updateRecurring, { ...edit, endDate: '2027-12-05' }),
    ).toMatchObject({ code: 200 });
  });

  it.each([
    ['name', { name: of(150) }],
    ['payment method', { paymentMethod: of(150) }],
    ['product name', { items: [item(of(250))] }],
  ])('refuses a changed rule %s that is too long', async (_, change) => {
    const edit = rule({ ...kept(), name: legacy.shop, ...change });

    expect(await call(updateRecurring, edit)).toMatchObject({ code: 400 });
    expect(db.rows('recurring_items')).toHaveLength(1);
  });
});
