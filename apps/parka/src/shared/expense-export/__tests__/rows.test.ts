import { describe, expect, it } from 'vitest';
import { MIXED_CATEGORY_LABEL } from '@/shared/i18n/category-label';
import { EXPORT_HEADER, toRows } from '../rows';

const CATEGORIES = [
  { id: 'c-1', name: 'category.groceries' },
  { id: 'c-2', name: 'Pets' },
];

const expense = (overrides = {}) => ({
  merchant: 'Shop',
  date: '2025-04-02T12:00:00.000Z',
  amount: 12.5,
  categoryId: 'c-1' as string | null,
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
      EXPORT_HEADER,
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
    const [, row] = toRows([expense({ categoryId })], CATEGORIES);

    expect(row[2]).toBe(label);
  });

  it('dates an expense in the given time zone', () => {
    const [, row] = toRows(
      [expense({ date: '2025-04-02T23:30:00.000Z' })],
      CATEGORIES,
      'Europe/Warsaw',
    );

    expect(row[0]).toBe('03.04.2025');
  });

  it('holds only the header without expenses', () => {
    expect(toRows([], CATEGORIES)).toEqual([EXPORT_HEADER]);
  });
});
