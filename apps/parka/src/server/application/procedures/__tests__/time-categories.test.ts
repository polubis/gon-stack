// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createTimeCategory } = await import('../create-time-category');
const { updateTimeCategory } = await import('../update-time-category');
const { deleteTimeCategory } = await import('../delete-time-category');

const category = { id: 'work', name: 'Praca', icon: 'home', color: '#112233' };
const row = (over: Row = {}): Row => ({ ...category, user_id: ME, ...over });

beforeEach(() => db.reset());

describe('create time category', () => {
  it('stores the label for the signed-in user', async () => {
    const response = await call(createTimeCategory, category);

    expect(response).toEqual({ code: 201, data: category });
    expect(db.rows('time_categories')).toEqual([row()]);
  });

  it('writes a repeated create once', async () => {
    await call(createTimeCategory, category);
    await call(createTimeCategory, { ...category, name: 'Biuro' });

    expect(db.rows('time_categories')).toEqual([row({ name: 'Biuro' })]);
  });

  it.each([
    ['a blank name', { name: '  ' }],
    ['a name over 40 characters', { name: 'x'.repeat(41) }],
    ['an unknown icon', { icon: 'nope' }],
    ['a color that is not hex', { color: 'red' }],
  ])('refuses %s', async (_label, over) => {
    const response = await call(createTimeCategory, { ...category, ...over });

    expect(response).toMatchObject({ code: 400 });
    expect(db.rows('time_categories')).toEqual([]);
  });
});

describe('update time category', () => {
  it('changes an own label', async () => {
    db.seed('time_categories', row());

    const response = await call(updateTimeCategory, {
      ...category,
      name: 'Biuro',
    });

    expect(response).toMatchObject({ code: 200, data: { name: 'Biuro' } });
    expect(db.rows('time_categories')[0]!.name).toBe('Biuro');
  });

  it('answers not found and keeps a label of someone else', async () => {
    db.seed('time_categories', row({ user_id: OTHER }));

    const response = await call(updateTimeCategory, {
      ...category,
      name: 'Biuro',
    });

    expect(response).toMatchObject({ code: 404 });
    expect(db.rows('time_categories')[0]!.name).toBe('Praca');
  });
});

describe('delete time category', () => {
  it('removes an unused label', async () => {
    db.seed('time_categories', row());

    expect(await call(deleteTimeCategory, { id: 'work' })).toEqual({
      code: 200,
      ok: true,
    });
    expect(db.rows('time_categories')).toEqual([]);
  });

  it('answers conflict for a label that tasks still use', async () => {
    db.fail('time_categories', '23503');

    expect(await call(deleteTimeCategory, { id: 'work' })).toMatchObject({
      code: 409,
    });
  });

  it('answers not found for a label of someone else', async () => {
    db.seed('time_categories', row({ user_id: OTHER }));

    expect(await call(deleteTimeCategory, { id: 'work' })).toMatchObject({
      code: 404,
    });
    expect(db.rows('time_categories')).toHaveLength(1);
  });
});
