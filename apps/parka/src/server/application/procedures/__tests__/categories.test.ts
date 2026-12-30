// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createCategory } = await import('../create-category');
const { updateCategory } = await import('../update-category');
const { deleteCategory } = await import('../delete-category');
const { listCategories } = await import('../list-categories');

const food = { id: 'food', name: 'Jedzenie', icon: 'home', color: '#112233' };

/** What the user is told about, as stored in the notification list. */
const told = () =>
  db.rows('notifications').map((n: Row) => [n.kind, n.title, n.body]);

beforeEach(() => db.reset());

describe('expense categories', () => {
  it('stores a new category and notifies about it', async () => {
    const response = await call(createCategory, food);

    expect(response).toEqual({ code: 201, data: food });
    expect(db.rows('categories')).toEqual([{ ...food, user_id: ME }]);
    expect(told()).toEqual([
      ['category-created', 'Dodano kategorię', 'Jedzenie'],
    ]);
  });

  it('still creates the category when the notification fails', async () => {
    db.fail('notifications', '42501');

    expect(await call(createCategory, food)).toMatchObject({ code: 201 });
    expect(db.rows('categories')).toHaveLength(1);
  });

  it('lists stored categories without internal columns', async () => {
    db.seed('categories', { ...food, user_id: ME });

    expect(await call(listCategories)).toEqual({ code: 200, data: [food] });
  });

  it('changes a category and remembers how it looked before', async () => {
    db.seed('categories', food);

    const response = await call(updateCategory, { ...food, name: 'Zakupy' });

    expect(response).toMatchObject({ code: 200, data: { name: 'Zakupy' } });
    expect(db.rows('notifications')[0]!.payload).toMatchObject({
      before: { name: 'Jedzenie' },
      after: { name: 'Zakupy' },
    });
  });

  it('removes a category and says which one', async () => {
    db.seed('categories', food);

    expect(await call(deleteCategory, { id: 'food' })).toMatchObject({
      code: 200,
    });
    expect(db.rows('categories')).toEqual([]);
    expect(told()).toEqual([
      ['category-deleted', 'Usunięto kategorię', 'Jedzenie'],
    ]);
  });

  it.each([
    ['change', () => call(updateCategory, food)],
    ['removal', () => call(deleteCategory, { id: 'food' })],
  ])('answers not found for a %s of a missing one', async (_label, run) => {
    expect(await run()).toMatchObject({ code: 404 });
    expect(told()).toEqual([]);
  });

  it('refuses a category without a name', async () => {
    expect(await call(createCategory, { ...food, name: '' })).toMatchObject({
      code: 400,
    });
    expect(db.rows('categories')).toEqual([]);
  });
});
