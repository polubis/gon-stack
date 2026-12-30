// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createTimeTemplate } = await import('../create-time-template');
const { updateTimeTemplate } = await import('../update-time-template');
const { deleteTimeTemplate } = await import('../delete-time-template');

const template = {
  id: 'tpl-1',
  title: 'Trening',
  description: 'Nogi',
  categoryId: 'health',
  priorityId: 'high',
  at: '18:30',
};

beforeEach(() => db.reset());

describe('time templates', () => {
  it('saves a setup for new tasks', async () => {
    const response = await call(createTimeTemplate, template);

    expect(response).toEqual({ code: 201, data: template });
    expect(db.rows('time_templates')[0]).toMatchObject({
      user_id: ME,
      category_id: 'health',
      priority_id: 'high',
    });
  });

  it('stores an empty description as none', async () => {
    await call(createTimeTemplate, { ...template, description: '  ' });

    expect(db.rows('time_templates')[0]!.description).toBeNull();
  });

  it('answers the hour without seconds', async () => {
    db.seed('time_templates', { id: 'tpl-1', user_id: ME, title: 'Trening' });

    const response = await call(updateTimeTemplate, {
      ...template,
      at: '07:05',
    });

    expect(response).toMatchObject({ code: 200, data: { at: '07:05' } });
  });

  it.each(['25:00', '7:05', '12:60'])('refuses the hour %s', async (at) => {
    const response = await call(createTimeTemplate, { ...template, at });

    expect(response).toMatchObject({ code: 400 });
    expect(db.rows('time_templates')).toEqual([]);
  });

  it('answers not found when editing a setup of someone else', async () => {
    db.seed('time_templates', { id: 'tpl-1', user_id: OTHER, title: 'Obcy' });

    expect(await call(updateTimeTemplate, template)).toMatchObject({
      code: 404,
    });
    expect(db.rows('time_templates')[0]!.title).toBe('Obcy');
  });

  it('removes an own setup only', async () => {
    db.seed(
      'time_templates',
      { id: 'tpl-1', user_id: ME },
      { id: 'tpl-2', user_id: OTHER },
    );

    expect(await call(deleteTimeTemplate, { id: 'tpl-1' })).toMatchObject({
      code: 200,
    });
    expect(await call(deleteTimeTemplate, { id: 'tpl-2' })).toMatchObject({
      code: 404,
    });
    expect(db.rows('time_templates').map((t) => t.id)).toEqual(['tpl-2']);
  });
});
