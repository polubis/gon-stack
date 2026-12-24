import { describe, expect, it } from 'vitest';
import { toCategory, toExpense, toRecurring } from '../integration/mappers';
import { category, expense, recurring } from './reports-backend';

type ExpenseDto = Parameters<typeof toExpense>[0];

const dto = (categoryId: string | null, itemCategoryIds: string[] = []) =>
  expense('e-1', 'Shop', 12.5, {
    categoryId,
    items: itemCategoryIds.map((id) => ({ categoryId: id })),
  }) as unknown as ExpenseDto;

describe('report data mapping', () => {
  it('keeps only what the report needs of an expense', () => {
    expect(toExpense(dto('c-1'))).toEqual({
      id: 'e-1',
      merchant: 'Shop',
      date: '2025-04-10T12:00:00.000Z',
      amount: 12.5,
      categoryId: 'c-1',
      categoryIds: ['c-1'],
      isBill: false,
    });
  });

  it.each([
    ['product categories when it has none', null, ['c-1', 'c-2']],
    ['a shared category once', 'c-1', ['c-1', 'c-2', 'c-2']],
  ])('collects %s', (_, own, items) => {
    expect(toExpense(dto(own, items)).categoryIds).toEqual(['c-1', 'c-2']);
  });

  it('leaves an expense without any category uncategorised', () => {
    expect(toExpense(dto(null))).toMatchObject({
      categoryId: null,
      categoryIds: [],
    });
  });

  it('keeps only the name of a category', () => {
    const source = category('c-1', 'Food') as unknown as Parameters<
      typeof toCategory
    >[0];

    expect(toCategory(source)).toEqual({ id: 'c-1', name: 'Food' });
  });

  it('keeps only the state of a recurring payment', () => {
    const source = recurring('r-1', false) as unknown as Parameters<
      typeof toRecurring
    >[0];

    expect(toRecurring(source)).toEqual({ id: 'r-1', active: false });
  });
});
