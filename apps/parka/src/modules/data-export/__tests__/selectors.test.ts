import { describe, expect, it } from 'vitest';
import { toFile, toRows } from '../presentation/selectors';
import { MIXED_CATEGORY_LABEL } from '@/shared/i18n/category-label';
import type {
  Category,
  CategoryId,
  Expense,
  ExpenseId,
} from '../domain/models';

const CATEGORIES: Category[] = [
  { id: 'c-1' as CategoryId, name: 'category.groceries' },
  { id: 'c-2' as CategoryId, name: 'Pets' },
];

const HEADER = ['Data', 'Sklep', 'Kategoria', 'Kwota', 'Metoda płatności'];

const expense = (overrides: Partial<Expense> = {}): Expense => ({
  id: 'e-1' as ExpenseId,
  merchant: 'Shop',
  date: '2025-04-02T12:00:00.000Z',
  amount: 12.5,
  categoryId: 'c-1' as CategoryId,
  paymentMethod: 'card',
  ...overrides,
});

describe('export rows', () => {
  it('starts with a header and keeps the order of expenses', () => {
    const rows = toRows(
      [expense(), expense({ merchant: 'Market', amount: 3 })],
      CATEGORIES,
    );

    expect(rows).toEqual([
      HEADER,
      ['02.04.2025', 'Shop', 'Spożywcze', '12.50', 'card'],
      ['02.04.2025', 'Market', 'Spożywcze', '3.00', 'card'],
    ]);
  });

  it.each([
    ['default category', 'c-1', 'Spożywcze'],
    ['user category', 'c-2', 'Pets'],
    ['removed category', 'gone', ''],
    ['mixed purchase', null, MIXED_CATEGORY_LABEL],
  ])('names the %s', (_, categoryId, label) => {
    const [, row] = toRows(
      [expense({ categoryId: categoryId as CategoryId | null })],
      CATEGORIES,
    );

    expect(row[2]).toBe(label);
  });

  it('holds only the header without expenses', () => {
    expect(toRows([], CATEGORIES)).toEqual([HEADER]);
  });
});

describe('export file', () => {
  const rows = [
    ['a', 'b'],
    ['c', 'd'],
  ];

  it('joins CSV cells with semicolons', () => {
    expect(toFile('csv', rows)).toEqual({
      name: 'parka-dane.csv',
      type: 'text/csv;charset=utf-8',
      content: 'a;b\nc;d',
    });
  });

  it('writes the PDF placeholder as plain text', () => {
    expect(toFile('pdf', rows)).toEqual({
      name: 'parka-dane.txt',
      type: 'text/plain;charset=utf-8',
      content: 'Parka — eksport danych (PDF placeholder)\n\na | b\nc | d',
    });
  });
});
