// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { listNotifications } = await import('../list-notifications');
const { markNotificationRead } = await import('../mark-notification-read');
const { markAllNotificationsRead } =
  await import('../mark-all-notifications-read');
const { deleteNotification } = await import('../delete-notification');
const { deleteNotifications } = await import('../delete-notifications');

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const note = (id: string, over: Row = {}): Row => ({
  id,
  title: id,
  body: '',
  kind: 'legacy',
  payload: null,
  created_at: daysAgo(1),
  read_at: null,
  ...over,
});

type Page = {
  code: number;
  data: { id: string; kind: string; read: boolean }[];
  nextCursor: string | null;
  unread: number;
};

const page = (input: { limit?: number; cursor?: string } = {}) =>
  call<Page>(listNotifications, input);

const ids = (response: Page) => response.data.map((n) => n.id);

beforeEach(() => db.reset());

describe('list notifications', () => {
  it('pages newest first without skipping rows of the same instant', async () => {
    const same = daysAgo(2);
    db.seed(
      'notifications',
      note('a', { created_at: same }),
      note('b', { created_at: same }),
      note('new'),
    );

    const first = await page({ limit: 2 });
    const second = await page({ limit: 2, cursor: first.nextCursor! });

    expect(ids(first)).toEqual(['new', 'b']);
    expect(ids(second)).toEqual(['a']);
    expect(second.nextCursor).toBeNull();
  });

  it('counts unread across all pages', async () => {
    db.seed(
      'notifications',
      note('a'),
      note('b'),
      note('c', { read_at: daysAgo(0) }),
    );

    expect((await page({ limit: 1 })).unread).toBe(2);
  });

  it('drops rows older than 30 days for good', async () => {
    db.seed(
      'notifications',
      note('fresh'),
      note('stale', { created_at: daysAgo(31) }),
    );

    expect(ids(await page())).toEqual(['fresh']);
    expect(db.rows('notifications').map((n) => n.id)).toEqual(['fresh']);
  });

  it('shows a row with an unknown payload as other', async () => {
    db.seed('notifications', note('a'));

    expect((await page()).data[0]).toMatchObject({
      kind: 'other',
      read: false,
    });
  });

  it.each(['garbage', '|a', 'not-a-date|a', '2026-10-01T00:00:00.000Z|'])(
    'refuses the cursor %s',
    async (cursor) => {
      expect(await page({ cursor })).toMatchObject({ code: 400 });
    },
  );

  it('refuses a page over 50 rows', async () => {
    expect(await page({ limit: 51 })).toMatchObject({ code: 400 });
  });
});

describe('read notifications', () => {
  it('marks one as read and accepts a repeat', async () => {
    db.seed('notifications', note('a'), note('b'));

    await call(markNotificationRead, { id: 'a' });
    const readAt = db.rows('notifications')[0]!.read_at;
    const again = await call(markNotificationRead, { id: 'a' });

    expect(again).toEqual({ code: 200, ok: true });
    expect(db.rows('notifications')[0]!.read_at).toBe(readAt);
    expect((await page()).unread).toBe(1);
  });

  it('answers not found for a missing notification', async () => {
    expect(await call(markNotificationRead, { id: 'x' })).toMatchObject({
      code: 404,
    });
  });

  it('marks all as read and keeps earlier read times', async () => {
    const before = daysAgo(1);
    db.seed('notifications', note('a'), note('b', { read_at: before }));

    await call(markAllNotificationsRead);

    expect((await page()).unread).toBe(0);
    expect(db.rows('notifications').find((n) => n.id === 'b')!.read_at).toBe(
      before,
    );
  });
});

describe('delete notifications', () => {
  it('removes one', async () => {
    db.seed('notifications', note('a'), note('b'));

    await call(deleteNotification, { id: 'a' });

    expect(ids(await page())).toEqual(['b']);
  });

  it('answers not found when it is already gone', async () => {
    expect(await call(deleteNotification, { id: 'a' })).toMatchObject({
      code: 404,
    });
  });

  it('removes the chosen ones and counts only those still there', async () => {
    db.seed('notifications', note('a'), note('b'), note('c'));

    const response = await call(deleteNotifications, {
      ids: ['a', 'b', 'gone'],
    });

    expect(response).toEqual({ code: 200, deleted: 2 });
    expect(ids(await page())).toEqual(['c']);
  });

  it.each([
    ['no', 0],
    ['over 100', 101],
  ])('refuses %s ids at once', async (_label, count) => {
    const chosen = Array.from({ length: count }, (_, i) => `n${i}`);

    expect(await call(deleteNotifications, { ids: chosen })).toMatchObject({
      code: 400,
    });
  });
});
