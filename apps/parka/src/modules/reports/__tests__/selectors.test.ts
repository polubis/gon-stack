import { describe, expect, it } from 'vitest';
import {
  buildCsv,
  buildReport,
  expensesForMonth,
  summarize,
} from '../presentation/selectors';
import { toMonth } from '../domain/format';
import type {
  Category,
  CategoryId,
  Expense,
  ExpenseId,
  Recurring,
  RecurringId,
} from '../domain/models';

const expense = (
  date: string,
  amount: number,
  overrides: Partial<Expense> = {},
): Expense => ({
  id: `${date}-${amount}` as ExpenseId,
  merchant: 'Shop',
  date,
  amount,
  categoryId: 'c-1' as CategoryId,
  categoryIds: ['c-1' as CategoryId],
  isBill: false,
  ...overrides,
});

const rows = (csv: string) => csv.split('\n').slice(1);

const CATEGORIES: Category[] = [
  { id: 'c-1' as CategoryId, name: 'category.transport' },
];

const APRIL = toMonth('2025-04');

describe('report calculations', () => {
  it('keeps only the month expenses, newest first', () => {
    const expenses = [
      expense('2025-04-02T10:00:00Z', 1),
      expense('2025-03-02T10:00:00Z', 2),
      expense('2025-04-20T10:00:00Z', 3),
      expense('2024-04-20T10:00:00Z', 4),
    ];

    expect(expensesForMonth(expenses, APRIL).map((e) => e.amount)).toEqual([
      3, 1,
    ]);
  });

  it('sums money, distinct categories and active recurring payments', () => {
    const recurring: Recurring[] = [
      { id: 'r-1' as RecurringId, active: true },
      { id: 'r-2' as RecurringId, active: false },
    ];
    const mixed = expense('2025-04-04T10:00:00Z', 5, {
      categoryId: null,
      categoryIds: ['c-1', 'c-2'] as CategoryId[],
    });

    expect(
      summarize([expense('2025-04-02T10:00:00Z', 15), mixed], recurring),
    ).toEqual({ total: 20, categoryCount: 2, recurringCount: 1 });
  });

  it('counts nothing for an empty month', () => {
    expect(summarize([], [])).toEqual({
      total: 0,
      categoryCount: 0,
      recurringCount: 0,
    });
  });
});

describe('report text', () => {
  it('writes a semicolon CSV with a header and translated category', () => {
    const csv = buildCsv(
      [expense('2025-04-02T10:00:00Z', 12.5, { isBill: true })],
      CATEGORIES,
    );

    expect(csv.split('\n')).toEqual([
      'Data;Sklep;Kategoria;Kwota;Typ',
      '02.04.2025;Shop;Transport;12.50;Rachunek',
    ]);
  });

  it.each([
    ['mixed purchase', { categoryId: null }, 'Wiele kategorii'],
    ['removed category', { categoryId: 'gone' as CategoryId }, ''],
  ])('names the category of a %s', (_, overrides, label) => {
    const csv = buildCsv(
      [expense('2025-04-02T10:00:00Z', 1, overrides)],
      CATEGORIES,
    );

    expect(rows(csv)).toEqual([`02.04.2025;Shop;${label};1.00;Zakup`]);
  });

  it('writes only the header for no expenses', () => {
    expect(buildCsv([], CATEGORIES)).toBe('Data;Sklep;Kategoria;Kwota;Typ');
  });

  it('puts the month summary above the CSV rows', () => {
    const report = buildReport(
      APRIL,
      { total: 1234.5, categoryCount: 2, recurringCount: 1 },
      'header\nrow',
    );

    expect(report.replace(/\u00a0/g, ' ').split('\n')).toEqual([
      'Parka — raport kwiecień 2025',
      'Łączne wydatki: 1234,50 zł',
      'Liczba kategorii: 2',
      'Transakcje cykliczne: 1',
      '',
      'header',
      'row',
    ]);
  });
});
