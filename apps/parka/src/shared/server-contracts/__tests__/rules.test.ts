import { describe, expect, it } from 'vitest';
import { createCategorySchema } from '@schemas/categories';
import {
  deleteExpenseSchema,
  listExpensesSchema,
  updateExpenseSchema,
} from '@schemas/expenses';
import { createLimitSchema } from '@schemas/limits';
import {
  deleteRecurringSchema,
  updateRecurringSchema,
} from '@schemas/recurring';

const expense = {
  id: 'e1',
  merchant: 'Biedronka',
  date: '2026-11-30',
  amount: 12.5,
  categoryId: 'c1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
};

const rule = {
  id: 'r1',
  name: 'Netflix',
  cost: 49,
  interval: 'monthly',
  startDate: '2026-11-01',
  active: true,
  paymentMethod: 'card',
  categoryId: 'c1',
};

const limit = { id: 'l1', scope: 'total', amount: 1000, alertAt: 80 };

describe('expense contract', () => {
  it('changes only this occurrence when no scope is sent', () => {
    const result = updateExpenseSchema().shape.in.parse(expense);

    expect(result.scope).toBe('this');
  });

  it('deletes only this occurrence when no scope is sent', () => {
    const result = deleteExpenseSchema().shape.in.parse({ id: 'e1' });

    expect(result.scope).toBe('this');
  });

  it('rejects an unknown scope', () => {
    const result = deleteExpenseSchema().shape.in.safeParse({
      id: 'e1',
      scope: 'everything',
    });

    expect(result.success).toBe(false);
  });

  it('rejects deleting without an id', () => {
    const result = deleteExpenseSchema().shape.in.safeParse({ id: '' });

    expect(result.success).toBe(false);
  });

  it('turns a numeric string amount into a number', () => {
    const result = updateExpenseSchema().shape.in.parse({
      ...expense,
      amount: '19.99',
    });

    expect(result.amount).toBe(19.99);
  });

  it('accepts an expense split across categories', () => {
    const result = updateExpenseSchema().shape.in.safeParse({
      ...expense,
      categoryId: null,
    });

    expect(result.success).toBe(true);
  });

  it('rejects an expense from an unknown source', () => {
    const result = updateExpenseSchema().shape.in.safeParse({
      ...expense,
      source: 'import',
    });

    expect(result.success).toBe(false);
  });

  it('treats a missing device as unknown', () => {
    const result = updateExpenseSchema().shape.in.parse(expense);

    expect(result.device).toBeNull();
  });

  it('lists with no time zone', () => {
    expect(listExpensesSchema().shape.in.safeParse({}).success).toBe(true);
  });

  it('lists with a known time zone', () => {
    const result = listExpensesSchema().shape.in.safeParse({
      tz: 'Europe/Warsaw',
    });

    expect(result.success).toBe(true);
  });

  it('rejects an unknown time zone', () => {
    const result = listExpensesSchema().shape.in.safeParse({ tz: 'Mars/Base' });

    expect(result.success).toBe(false);
  });
});

describe('recurring contract', () => {
  it('changes this and following occurrences when no scope is sent', () => {
    const result = updateRecurringSchema().shape.in.parse(rule);

    expect(result.scope).toBe('thisAndFollowing');
  });

  it('deletes the whole series when no scope is sent', () => {
    const result = deleteRecurringSchema().shape.in.parse({ id: 'r1' });

    expect(result.scope).toBe('all');
  });

  it('accepts an occurrence day', () => {
    const result = deleteRecurringSchema().shape.in.safeParse({
      id: 'r1',
      occurrenceDate: '2026-12-01',
    });

    expect(result.success).toBe(true);
  });

  it('rejects an occurrence day in another format', () => {
    const result = deleteRecurringSchema().shape.in.safeParse({
      id: 'r1',
      occurrenceDate: '01.12.2026',
    });

    expect(result.success).toBe(false);
  });

  it('rejects a daily rule for expenses', () => {
    const result = updateRecurringSchema().shape.in.safeParse({
      ...rule,
      interval: 'daily',
    });

    expect(result.success).toBe(false);
  });

  it('leaves a rule without end running forever', () => {
    const result = updateRecurringSchema().shape.in.parse(rule);

    expect(result.endDate).toBeNull();
  });

  it('starts a rule with no products as an empty list', () => {
    const result = updateRecurringSchema().shape.in.parse(rule);

    expect(result.items).toEqual([]);
  });
});

describe('limit contract', () => {
  it('accepts a limit alerting at 80 percent', () => {
    expect(createLimitSchema().shape.in.safeParse(limit).success).toBe(true);
  });

  it.each([1, 100])('accepts an alert at the edge of %i percent', (alertAt) => {
    const result = createLimitSchema().shape.in.safeParse({
      ...limit,
      alertAt,
    });

    expect(result.success).toBe(true);
  });

  it.each([0, 101, 50.5, -5])('rejects an alert at %s percent', (alertAt) => {
    const result = createLimitSchema().shape.in.safeParse({
      ...limit,
      alertAt,
    });

    expect(result.success).toBe(false);
  });

  it('rejects a limit of an unknown scope', () => {
    const result = createLimitSchema().shape.in.safeParse({
      ...limit,
      scope: 'month',
    });

    expect(result.success).toBe(false);
  });

  it('accepts a category limit naming its category', () => {
    const result = createLimitSchema().shape.in.safeParse({
      ...limit,
      scope: 'category',
      categoryId: 'c1',
    });

    expect(result.success).toBe(true);
  });
});

describe('category contract', () => {
  it('accepts a complete category', () => {
    const result = createCategorySchema().shape.in.safeParse({
      id: 'c1',
      name: 'Food',
      icon: 'apple',
      color: '#ff0000',
    });

    expect(result.success).toBe(true);
  });

  it.each(['name', 'icon', 'color'])(
    'rejects a category with empty %s',
    (field) => {
      const result = createCategorySchema().shape.in.safeParse({
        id: 'c1',
        name: 'Food',
        icon: 'apple',
        color: '#ff0000',
        [field]: '',
      });

      expect(result.success).toBe(false);
    },
  );
});
