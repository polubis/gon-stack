// @vitest-environment node
import type { APIContext } from 'astro';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const LATENCY_MS = 25;
const TASK_ID = '11111111-1111-4111-8111-111111111111';

type Result = { data: unknown; error: { code: string } | null };

let results: Record<string, Result> = {};
let calls: string[] = [];

const ok = (data: unknown): Result => ({ data, error: null });

/** Every round trip costs fixed latency, like a real network call. */
const later = <T>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), LATENCY_MS));

const query = (table: string) => {
  let op = 'select';
  const done = () => {
    calls.push(`${table}.${op}`);
    return later(results[`${table}.${op}`] ?? ok(null));
  };
  const chain: Record<string, unknown> = {
    select: () => chain,
    delete: () => ((op = 'delete'), chain),
    eq: () => chain,
    in: () => chain,
    maybeSingle: done,
    then: (resolve: (value: unknown) => unknown) => done().then(resolve),
  };
  return chain;
};

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: () =>
        later({
          data: {
            user: {
              id: 'u-1',
              email: 'anna@parka.test',
              user_metadata: { full_name: 'Anna Kowalska' },
            },
          },
          error: null,
        }),
    },
    from: query,
    storage: {
      from: () => ({
        remove: () => {
          calls.push('storage.remove');
          return later(results['storage.remove'] ?? ok(null));
        },
      }),
    },
  }),
}));

const { deleteTimeTask } = await import('../delete-time-task');

const context = {
  request: new Request('http://localhost/api/'),
  cookies: {},
} as unknown as APIContext;

/** Simulated milliseconds until the call settles. */
const elapsedMs = async (call: Promise<unknown>) => {
  let settled = false;
  void call.then(
    () => (settled = true),
    () => (settled = true),
  );
  let elapsed = 0;
  while (!settled && elapsed < LATENCY_MS * 20) {
    await vi.advanceTimersByTimeAsync(1);
    elapsed += 1;
  }
  return elapsed;
};

const run = (scope: 'this' | 'following' | 'all') =>
  deleteTimeTask(async () => ({ id: TASK_ID, scope }), context);

beforeEach(() => {
  calls = [];
  results = {
    'time_tasks.select': ok({ recurring_id: null, occurrence_date: null }),
    'time_task_attachments.select': ok([]),
    'time_tasks.delete': ok([{ id: TASK_ID }]),
  };
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('delete time task latency', () => {
  it('reads attachments alongside the series check for a task outside a series', async () => {
    const call = run('following');

    const ms = await elapsedMs(call);

    expect(await call).toMatchObject({ code: 200, ok: true });
    // sign-in, series check with attachments, delete
    expect(ms).toBeLessThanOrEqual(LATENCY_MS * 3 + 5);
  });

  it('removes files before the task row', async () => {
    results['time_task_attachments.select'] = ok([{ id: 'a-1' }]);

    const call = run('all');
    await elapsedMs(call);

    expect(await call).toMatchObject({ code: 200 });
    expect(calls.indexOf('storage.remove')).toBeLessThan(
      calls.indexOf('time_tasks.delete'),
    );
  });

  it('keeps the task when the attachment read fails', async () => {
    results['time_task_attachments.select'] = {
      data: null,
      error: { code: '500' },
    };

    const call = run('following');
    await elapsedMs(call);

    expect(await call).toMatchObject({ code: 500 });
    expect(calls).not.toContain('time_tasks.delete');
  });

  it('answers not found when no task row was deleted', async () => {
    results['time_tasks.delete'] = ok([]);

    const call = run('this');
    await elapsedMs(call);

    expect(await call).toMatchObject({ code: 404 });
  });
});
