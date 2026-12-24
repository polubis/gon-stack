import { http, HttpResponse } from 'msw';
import type { SetupServer } from 'msw/node';

export const category = (id: string, name: string) => ({
  id,
  name,
  icon: 'cart',
  color: 'green',
});

export const expense = (
  id: string,
  merchant: string,
  overrides: Partial<{
    date: string;
    amount: number;
    categoryId: string | null;
    paymentMethod: string;
    isBill: boolean;
  }> = {},
) => ({
  id,
  merchant,
  date: '2025-04-02T12:00:00.000Z',
  amount: 10,
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
  ...overrides,
});

/** In-memory answers for the two lists the export reads; `failure` breaks it. */
export const exportBackend = (server: SetupServer) => {
  const data = {
    categories: [category('c-1', 'category.groceries')],
    expenses: [expense('e-1', 'Shop')],
    failure: null as string | null,
  };
  const answer = (list: unknown[]) =>
    HttpResponse.json(
      data.failure
        ? { code: 500, message: data.failure }
        : { code: 200, data: list },
    );

  server.use(
    http.get('/api/categories/', () => answer(data.categories)),
    http.get('/api/expenses/', () => answer(data.expenses)),
  );

  return data;
};
