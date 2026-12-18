import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  fetchCategories,
  fetchExpenses,
  fetchRecurring,
} from '../integration/repository';

const failure = (code: number, message: string) =>
  HttpResponse.json({ code, message });

const server = setupServer();
const signal = () => new AbortController().signal;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('reports repository', () => {
  it('loads expenses with the categories they touch', async () => {
    server.use(
      http.get('/api/expenses/', () =>
        HttpResponse.json({
          code: 200,
          data: [
            {
              id: 'e-1',
              merchant: 'Shop',
              date: '2025-04-09T12:00:00.000Z',
              amount: 12.5,
              categoryId: null,
              isBill: false,
              items: [{ categoryId: 'c-1' }, { categoryId: 'c-2' }],
            },
          ],
        }),
      ),
    );

    const [expense] = await fetchExpenses(signal());

    expect(expense).toMatchObject({
      id: 'e-1',
      categoryId: null,
      categoryIds: ['c-1', 'c-2'],
    });
  });

  it('asks for expenses in the time zone of the browser', async () => {
    let tz: string | null = null;
    server.use(
      http.get('/api/expenses/', ({ request }) => {
        tz = new URL(request.url).searchParams.get('tz');
        return HttpResponse.json({ code: 200, data: [] });
      }),
    );

    await fetchExpenses(signal());

    expect(tz).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('fails the expenses load with the server message', async () => {
    server.use(http.get('/api/expenses/', () => failure(500, 'Awaria')));

    await expect(fetchExpenses(signal())).rejects.toThrow('Awaria');
  });

  it('loads categories reduced to id and name', async () => {
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json({
          code: 200,
          data: [{ id: 'c-1', name: 'Food', icon: 'cart', color: '#0a0' }],
        }),
      ),
    );

    expect(await fetchCategories(signal())).toEqual([
      { id: 'c-1', name: 'Food' },
    ]);
  });

  it('fails the categories load with the server message', async () => {
    server.use(http.get('/api/categories/', () => failure(401, 'Sesja')));

    await expect(fetchCategories(signal())).rejects.toThrow('Sesja');
  });

  it('loads recurring rules reduced to id and active flag', async () => {
    server.use(
      http.get('/api/recurring/', () =>
        HttpResponse.json({
          code: 200,
          data: [{ id: 'r-1', active: true, name: 'Rent' }],
        }),
      ),
    );

    expect(await fetchRecurring(signal())).toEqual([
      { id: 'r-1', active: true },
    ]);
  });

  it('fails the recurring load with the server message', async () => {
    server.use(http.get('/api/recurring/', () => failure(500, 'Awaria')));

    await expect(fetchRecurring(signal())).rejects.toThrow('Awaria');
  });
});
