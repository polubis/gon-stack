import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { fetchCategories, fetchExpenses } from '../integration/repository';
import { category, expense, exportBackend } from './data-export-backend';

const server = setupServer();
const signal = () => new AbortController().signal;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('export data loading', () => {
  it('loads every expense of the account', async () => {
    const api = exportBackend(server);
    api.expenses = [expense('e-1', 'Shop'), expense('e-2', 'Market')];

    const loaded = await fetchExpenses(signal());

    expect(loaded.map((item) => item.merchant)).toEqual(['Shop', 'Market']);
  });

  it('loads categories by id and name', async () => {
    const api = exportBackend(server);
    api.categories = [category('c-1', 'Food')];

    await expect(fetchCategories(signal())).resolves.toEqual([
      { id: 'c-1', name: 'Food' },
    ]);
  });

  it.each([
    ['expenses', '/api/expenses/', fetchExpenses],
    ['categories', '/api/categories/', fetchCategories],
  ])('fails loading %s with the server message', async (_, path, load) => {
    server.use(
      http.get(path, () =>
        HttpResponse.json({ code: 401, message: 'Sesja wygasła' }),
      ),
    );

    await expect(load(signal())).rejects.toThrow('Sesja wygasła');
  });

  it('gives up when the screen is left', async () => {
    exportBackend(server);
    const controller = new AbortController();

    controller.abort();

    await expect(fetchExpenses(controller.signal)).rejects.toThrow(/abort/i);
  });
});
