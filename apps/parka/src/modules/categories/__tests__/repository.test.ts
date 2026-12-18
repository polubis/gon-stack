import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Category, CategoryId } from '../domain/models';
import {
  CategoryInUseError,
  fetchCategories,
  postCategory,
  putCategory,
  removeCategory,
} from '../integration/repository';

const FOOD: Category = {
  id: 'c-1' as CategoryId,
  name: 'Food',
  icon: 'cart',
  color: '#0a0',
};

const failure = (code: number, message: string) =>
  HttpResponse.json({ code, message });

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('categories repository', () => {
  it('loads the categories of the account', async () => {
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json({ code: 200, data: [FOOD] }),
      ),
    );

    const categories = await fetchCategories(new AbortController().signal);

    expect(categories).toEqual([FOOD]);
  });

  it('fails the load with the server message', async () => {
    server.use(http.get('/api/categories/', () => failure(401, 'Sesja')));

    await expect(fetchCategories(new AbortController().signal)).rejects.toThrow(
      'Sesja',
    );
  });

  it('sends a new category and returns the saved one', async () => {
    let sent: unknown;
    server.use(
      http.post('/api/categories/', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ code: 201, data: FOOD });
      }),
    );

    const saved = await postCategory(FOOD);

    expect(sent).toEqual(FOOD);
    expect(saved).toEqual(FOOD);
  });

  it('fails a create with the server message', async () => {
    server.use(http.post('/api/categories/', () => failure(400, 'Za krótka')));

    await expect(postCategory(FOOD)).rejects.toThrow('Za krótka');
  });

  it('sends an edited category to its own address', async () => {
    let sent: unknown;
    server.use(
      http.put('/api/categories/c-1/', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({
          code: 200,
          data: { ...FOOD, name: 'Jedzenie' },
        });
      }),
    );

    const saved = await putCategory({ ...FOOD, name: 'Jedzenie' });

    expect(sent).toEqual({ ...FOOD, name: 'Jedzenie' });
    expect(saved.name).toBe('Jedzenie');
  });

  it('fails an edit with the server message', async () => {
    server.use(http.put('/api/categories/c-1/', () => failure(404, 'Brak')));

    await expect(putCategory(FOOD)).rejects.toThrow('Brak');
  });

  it('deletes a category by its address', async () => {
    server.use(
      http.delete('/api/categories/c-1/', () =>
        HttpResponse.json({ code: 200, data: null }),
      ),
    );

    await expect(removeCategory(FOOD.id)).resolves.toBeUndefined();
  });

  it('tells a category in use from other delete failures', async () => {
    server.use(
      http.delete('/api/categories/c-1/', () => failure(409, 'Używana')),
    );

    await expect(removeCategory(FOOD.id)).rejects.toBeInstanceOf(
      CategoryInUseError,
    );
  });

  it('fails a delete with the server message', async () => {
    server.use(http.delete('/api/categories/c-1/', () => failure(500, 'Błąd')));

    const result = removeCategory(FOOD.id);

    await expect(result).rejects.toThrow('Błąd');
    await expect(result).rejects.not.toBeInstanceOf(CategoryInUseError);
  });
});
