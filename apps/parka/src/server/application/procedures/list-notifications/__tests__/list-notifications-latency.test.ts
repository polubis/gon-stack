// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const LATENCY_MS = 25;
const DAY_MS = 24 * 60 * 60 * 1000;

type Row = {
  id: string;
  title: string;
  body: string;
  kind: string;
  payload: unknown;
  created_at: string;
  read_at: string | null;
};

let rows: Row[] = [];

const later = <T>(value: () => T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value()), LATENCY_MS));

/** Every round trip costs fixed latency, like a real network call. */
const notifications = () => {
  let op = 'select';
  let head = false;
  let max = Infinity;
  const filters: ((row: Row) => boolean)[] = [];
  const done = () =>
    later(() => {
      const matching = rows.filter((row) => filters.every((f) => f(row)));
      if (op === 'delete') {
        rows = rows.filter((row) => !matching.includes(row));
        return { data: null, count: null, error: null };
      }
      const page = [...matching]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, max);
      return {
        data: head ? null : page,
        count: matching.length,
        error: null,
      };
    });
  const chain: Record<string, unknown> = {
    select: (_columns: string, options?: { head?: boolean }) => (
      (head = options?.head ?? false),
      chain
    ),
    delete: () => ((op = 'delete'), chain),
    lt: (_c: string, value: string) => (
      filters.push((row) => row.created_at < value),
      chain
    ),
    gte: (_c: string, value: string) => (
      filters.push((row) => row.created_at >= value),
      chain
    ),
    is: () => (filters.push((row) => row.read_at === null), chain),
    order: () => chain,
    limit: (value: number) => ((max = value), chain),
    then: (resolve: (value: unknown) => unknown) => done().then(resolve),
  };
  return chain;
};

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'u1', email: 'a@b.c', user_metadata: {} } },
        error: null,
      }),
    },
    from: notifications,
  }),
}));

const { listNotifications } = await import('..');

const row = (id: string, ageDays: number, read: boolean): Row => ({
  id,
  title: `Title ${id}`,
  body: 'Body',
  kind: 'unknown-kind',
  payload: null,
  created_at: new Date(Date.now() - ageDays * DAY_MS).toISOString(),
  read_at: read ? new Date().toISOString() : null,
});

const list = async () => {
  const startedAt = performance.now();
  const response = await listNotifications(async () => ({}), {
    request: new Request('http://localhost/api/notifications/'),
    cookies: {},
  } as unknown as APIContext);
  return { response, ms: performance.now() - startedAt };
};

describe('list notifications', () => {
  beforeEach(() => {
    rows = [
      row('fresh-unread', 1, false),
      row('fresh-read', 2, true),
      row('expired-unread', 31, false),
      row('expired-read', 45, true),
    ];
  });

  it('hides expired notifications and counts only fresh unread ones', async () => {
    const { response } = await list();

    expect(response).toMatchObject({
      code: 200,
      data: [{ id: 'fresh-unread' }, { id: 'fresh-read' }],
      unread: 1,
      nextCursor: null,
    });
  });

  it('removes expired notifications for good', async () => {
    await list();

    expect(rows.map((r) => r.id).sort()).toEqual([
      'fresh-read',
      'fresh-unread',
    ]);
  });

  it('answers in one round trip', async () => {
    const { ms } = await list();

    expect(ms).toBeLessThan(LATENCY_MS * 1.8);
  });
});
