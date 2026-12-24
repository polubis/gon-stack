import { http, HttpResponse } from 'msw';
import type { SetupServer } from 'msw/node';

/** Every scenario runs in mid April 2025. */
export const TODAY = new Date('2025-04-15T12:00:00.000Z');

export const category = (id: string, name: string) => ({
  id,
  name,
  icon: 'cart',
  color: 'green',
});

export const expense = (
  id: string,
  merchant: string,
  amount: number,
  overrides: Partial<{
    date: string;
    categoryId: string | null;
    isBill: boolean;
    items: { categoryId: string }[];
  }> = {},
) => ({
  id,
  merchant,
  amount,
  date: '2025-04-10T12:00:00.000Z',
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
  ...overrides,
});

export const recurring = (id: string, active = true) => ({
  id,
  name: id,
  cost: 10,
  nextPaymentDate: '2025-05-01',
  active,
  paymentMethod: 'card',
  categoryId: 'c-1',
  history: [],
});

const ok = (data: unknown[]) => HttpResponse.json({ code: 200, data });

/**
 * In-memory answers for the three lists the report reads. Change `data` to act
 * as another device, set `data.failure` to break the API.
 */
export const reportsBackend = (server: SetupServer) => {
  const data = {
    categories: [category('c-1', 'category.groceries'), category('c-2', 'Dom')],
    expenses: [
      expense('e-1', 'Biedronka', 12.5),
      expense('e-2', 'Castorama', 30, {
        categoryId: 'c-2',
        date: '2025-04-12T12:00:00.000Z',
        isBill: true,
      }),
      expense('e-3', 'Stary sklep', 99, { date: '2020-01-15T12:00:00.000Z' }),
    ],
    recurring: [
      recurring('r-1'),
      recurring('r-2'),
      recurring('r-3'),
      recurring('r-4', false),
    ],
    failure: null as string | null,
    /** How many times the expenses were asked for. */
    reads: 0,
  };
  const answer = (list: unknown[]) =>
    data.failure
      ? HttpResponse.json({ code: 500, message: data.failure })
      : ok(list);

  server.use(
    http.get('/api/categories/', () => answer(data.categories)),
    http.get('/api/recurring/', () => answer(data.recurring)),
    http.get('/api/expenses/', () => {
      data.reads += 1;
      return answer(data.expenses);
    }),
  );

  return data;
};
