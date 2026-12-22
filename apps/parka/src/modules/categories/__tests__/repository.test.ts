import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Category, CategoryId } from '../domain/models';
import {
  CategoryInUseError,
  fetchCategories,
  postCategory,
  putCategory,
  removeCategory,
} from '../integration/repository';
import { FOOD, server, stubApi } from './categories-backend';

const food = FOOD as Category;
const culture: Category = {
  id: 'c-9' as CategoryId,
  name: 'Kultura',
  icon: 'gift',
  color: '#2563eb',
};

const load = () => fetchCategories(new AbortController().signal);

describe('categories of the account', () => {
  it('are loaded', async () => {
    stubApi([FOOD]);

    await expect(load()).resolves.toEqual([FOOD]);
  });

  it('gain a created one', async () => {
    stubApi([FOOD]);

    const saved = await postCategory(culture);

    expect(saved).toEqual(culture);
    await expect(load()).resolves.toEqual([food, culture]);
  });

  it('keep the edit of one of them', async () => {
    stubApi([FOOD]);

    await putCategory({ ...food, name: 'Jedzenie' });

    await expect(load()).resolves.toEqual([{ ...food, name: 'Jedzenie' }]);
  });

  it('lose a deleted one', async () => {
    stubApi([FOOD]);

    await removeCategory(food.id);

    await expect(load()).resolves.toEqual([]);
  });

  it.each([
    ['loading', 'GET', load],
    ['creating', 'POST', () => postCategory(culture)],
    ['editing', 'PUT', () => putCategory(food)],
    ['deleting', 'DELETE', () => removeCategory(food.id)],
  ] as const)(
    'report the server message when %s fails',
    async (_, method, act) => {
      stubApi().fail(method);

      const result = act();

      await expect(result).rejects.toThrow('Błąd serwera');
      await expect(result).rejects.not.toBeInstanceOf(CategoryInUseError);
    },
  );

  it('tell a category in use from other delete failures', async () => {
    stubApi().markInUse(food.id);

    await expect(removeCategory(food.id)).rejects.toBeInstanceOf(
      CategoryInUseError,
    );
  });

  it('fail to load when there is no connection', async () => {
    server.use(http.get('/api/categories/', () => HttpResponse.error()));

    await expect(load()).rejects.toThrow();
  });
});
