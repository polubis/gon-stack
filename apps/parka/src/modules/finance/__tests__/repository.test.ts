import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import type { ExpenseId, LimitId } from '../domain/models';
import {
  deleteExpense,
  deleteLimit,
  fetchFinance,
  resetFinanceReads,
} from '../integration/repository';

const LISTS = ['expenses', 'categories', 'limits', 'recurring'] as const;

const server = setupServer();

/** Every list answers empty; the count tells how often each was asked. */
const serveLists = () => {
  const asked = { expenses: 0, categories: 0, limits: 0, recurring: 0 };
  server.use(
    ...LISTS.map((list) =>
      http.get(`/api/${list}/`, () => {
        asked[list] += 1;
        return HttpResponse.json({ code: 200, data: [] });
      }),
    ),
  );
  return asked;
};

const total = (asked: Record<string, number>) =>
  Object.values(asked).reduce((sum, n) => sum + n, 0);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetFinanceReads());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('finance repository', () => {
  it('loads expenses, categories, limits and recurring rules together', async () => {
    serveLists();

    const data = await fetchFinance();

    expect(data).toEqual({
      expenses: [],
      categories: [],
      limits: [],
      recurring: [],
    });
  });

  it('shares a recent load instead of asking again', async () => {
    const asked = serveLists();

    await fetchFinance();
    await fetchFinance();

    expect(total(asked)).toBe(LISTS.length);
  });

  it('asks again after the reads are reset', async () => {
    const asked = serveLists();

    await fetchFinance();
    resetFinanceReads();
    await fetchFinance();

    expect(total(asked)).toBe(LISTS.length * 2);
  });

  it('asks again after a write', async () => {
    const asked = serveLists();
    server.use(
      http.delete('/api/limits/l-1/', () =>
        HttpResponse.json({ code: 200, data: null }),
      ),
    );

    await fetchFinance();
    await deleteLimit('l-1' as LimitId);
    await fetchFinance();

    expect(total(asked)).toBe(LISTS.length * 2);
  });

  it('asks again after a write that failed', async () => {
    const asked = serveLists();
    server.use(
      http.delete('/api/limits/l-1/', () =>
        HttpResponse.json({ code: 500, message: 'Awaria' }),
      ),
    );

    await fetchFinance();
    await expect(deleteLimit('l-1' as LimitId)).rejects.toThrow('Awaria');
    await fetchFinance();

    expect(total(asked)).toBe(LISTS.length * 2);
  });

  it('fails all of the load when one list fails', async () => {
    serveLists();
    server.use(
      http.get('/api/limits/', () =>
        HttpResponse.json({ code: 500, message: 'Limity niedostępne' }),
      ),
    );

    await expect(fetchFinance()).rejects.toThrow('Limity niedostępne');
  });

  it('retries a failed list on the next load', async () => {
    serveLists();
    server.use(
      http.get('/api/limits/', () =>
        HttpResponse.json({ code: 500, message: 'Chwilowo' }),
      ),
    );
    await expect(fetchFinance()).rejects.toThrow('Chwilowo');
    serveLists();

    await expect(fetchFinance()).resolves.toMatchObject({ limits: [] });
  });

  it('deletes an expense for this occurrence unless told otherwise', async () => {
    let body: unknown;
    server.use(
      http.delete('/api/expenses/e-1/', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ code: 200, data: null });
      }),
    );

    await deleteExpense('e-1' as ExpenseId);

    expect(body).toEqual({ scope: 'this' });
  });

  it('deletes an expense with the chosen recurring scope', async () => {
    let body: unknown;
    server.use(
      http.delete('/api/expenses/e-1/', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ code: 200, data: null });
      }),
    );

    await deleteExpense('e-1' as ExpenseId, 'all');

    expect(body).toEqual({ scope: 'all' });
  });

  it('fails an expense delete with the server message', async () => {
    server.use(
      http.delete('/api/expenses/e-1/', () =>
        HttpResponse.json({ code: 404, message: 'Brak wydatku' }),
      ),
    );

    await expect(deleteExpense('e-1' as ExpenseId)).rejects.toThrow(
      'Brak wydatku',
    );
  });
});
