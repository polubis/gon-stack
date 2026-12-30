// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { saveTimeStatuses } = await import('../save-time-statuses');

const PROGRESS = { id: 'in_progress', name: 'W trakcie' };
const REVIEW = { id: 'review', name: 'Do sprawdzenia' };

const save = (statuses: { id: string; name: string }[]) =>
  call(saveTimeStatuses, { statuses });

const inOrder = (user: string) =>
  db
    .rows('time_statuses')
    .filter((s) => s.user_id === user)
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((s) => s.id);

beforeEach(() => db.reset());

describe('save time statuses', () => {
  it('stores the steps in the order given', async () => {
    const response = await save([REVIEW, PROGRESS]);

    expect(response).toEqual({
      code: 200,
      data: { statuses: [REVIEW, PROGRESS] },
    });
    expect(inOrder(ME)).toEqual(['review', 'in_progress']);
  });

  it("removes own steps that were left out, nobody else's", async () => {
    db.seed(
      'time_statuses',
      { ...REVIEW, user_id: ME, position: 0 },
      { ...REVIEW, user_id: OTHER, position: 0 },
    );

    await save([PROGRESS]);

    expect(inOrder(ME)).toEqual(['in_progress']);
    expect(inOrder(OTHER)).toEqual(['review']);
  });

  it.each([
    ['an empty list', []],
    ['a list without in_progress', [REVIEW]],
    ['a reserved id', [PROGRESS, { id: 'done', name: 'Gotowe' }]],
    ['a repeated id', [PROGRESS, { id: 'in_progress', name: 'Drugi' }]],
    ['a repeated name', [PROGRESS, { id: 'x', name: 'w TRAKCIE' }]],
    ['an id that would break the filter', [PROGRESS, { id: 'a,b', name: 'A' }]],
    [
      'more than ten steps',
      [
        PROGRESS,
        ...Array.from({ length: 10 }, (_, i) => ({
          id: `s${i}`,
          name: `Krok ${i}`,
        })),
      ],
    ],
  ])('refuses %s', async (_label, statuses) => {
    db.seed('time_statuses', { ...REVIEW, user_id: ME, position: 0 });

    expect(await save(statuses)).toMatchObject({ code: 400 });
    expect(inOrder(ME)).toEqual(['review']);
  });
});
