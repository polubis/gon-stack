import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  fetchCategories,
  fetchExpenses,
  fetchRecurring,
} from '../integration/repository';
import { category, expense, recurring } from './reports-backend';

const server = setupServer();
const signal = () => new AbortController().signal;
const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const answer = (path: string, data: unknown[]) =>
  server.use(http.get(path, () => HttpResponse.json({ code: 200, data })));

describe('report data loading', () => {
  it('loads expenses with the categories they touch', async () => {
    answer('/api/expenses/', [
      expense('e-1', 'Shop', 12.5, {
        categoryId: null,
        items: [{ categoryId: 'c-1' }, { categoryId: 'c-2' }],
      }),
    ]);

    const [loaded] = await fetchExpenses(signal());

    expect(loaded).toMatchObject({
      id: 'e-1',
      categoryId: null,
      categoryIds: ['c-1', 'c-2'],
    });
  });

  it('loads categories by id and name', async () => {
    answer('/api/categories/', [category('c-1', 'Food')]);

    await expect(fetchCategories(signal())).resolves.toEqual([
      { id: 'c-1', name: 'Food' },
    ]);
  });

  it('loads recurring payments with their state', async () => {
    answer('/api/recurring/', [recurring('r-1')]);

    await expect(fetchRecurring(signal())).resolves.toEqual([
      { id: 'r-1', active: true },
    ]);
  });

  it.each([
    ['expenses', '/api/expenses/', fetchExpenses],
    ['recurring payments', '/api/recurring/', fetchRecurring],
  ])('asks for %s in the browser time zone', async (_, path, load) => {
    let zone: string | null = null;
    server.use(
      http.get(path, ({ request }) => {
        zone = new URL(request.url).searchParams.get('tz');
        return HttpResponse.json({ code: 200, data: [] });
      }),
    );

    await load(signal());

    expect(zone).toBe(browserZone);
  });

  it.each([
    ['expenses', '/api/expenses/', fetchExpenses],
    ['categories', '/api/categories/', fetchCategories],
    ['recurring payments', '/api/recurring/', fetchRecurring],
  ])('fails loading %s with the server message', async (_, path, load) => {
    server.use(
      http.get(path, () =>
        HttpResponse.json({ code: 401, message: 'Sesja wygasła' }),
      ),
    );

    await expect(load(signal())).rejects.toThrow('Sesja wygasła');
  });

  it('gives up when the screen is left', async () => {
    answer('/api/expenses/', []);
    const controller = new AbortController();

    controller.abort();

    await expect(fetchExpenses(controller.signal)).rejects.toThrow(/abort/i);
  });
});
