import { describe, expect, it } from 'vitest';
import {
  toCategory,
  toExpense,
  type CategoryDto,
  type ExpenseDto,
} from '../integration/mappers';
import { category, expense } from './data-export-backend';

describe('export data mapping', () => {
  it('keeps only the exported fields of an expense', () => {
    const dto = expense('e-1', 'Shop', {
      amount: 12.5,
      isBill: true,
    }) as unknown as ExpenseDto;

    expect(toExpense(dto)).toEqual({
      id: 'e-1',
      merchant: 'Shop',
      date: '2025-04-02T12:00:00.000Z',
      amount: 12.5,
      categoryId: 'c-1',
      paymentMethod: 'card',
    });
  });

  it('keeps the empty category of a mixed expense', () => {
    const dto = expense('e-2', 'Shop', {
      categoryId: null,
    }) as unknown as ExpenseDto;

    expect(toExpense(dto).categoryId).toBeNull();
  });

  it('keeps only the name of a category', () => {
    const dto = category('c-1', 'Food') as unknown as CategoryDto;

    expect(toCategory(dto)).toEqual({ id: 'c-1', name: 'Food' });
  });
});
