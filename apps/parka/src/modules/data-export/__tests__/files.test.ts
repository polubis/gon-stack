import { describe, expect, it } from 'vitest';
import { toCsvFile } from '../domain/files';
import type { Expense } from '../domain/models';

describe('CSV file', () => {
  it('joins the cells with semicolons under a header', () => {
    const expense = {
      date: '2025-04-02T12:00:00.000Z',
      merchant: 'Shop',
      amount: 12.5,
      categoryId: null,
      paymentMethod: 'card',
    } as Expense;

    expect(toCsvFile([expense], [])).toEqual({
      name: 'parka-dane.csv',
      type: 'text/csv;charset=utf-8',
      content:
        'Data;Sklep;Kategoria;Kwota;Metoda płatności\n02.04.2025;Shop;Wiele kategorii;12.50;card',
    });
  });
});
