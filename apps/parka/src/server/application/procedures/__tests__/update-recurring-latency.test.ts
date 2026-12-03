// @vitest-environment node
import type { APIContext } from 'astro';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const LATENCY_MS = 25;
const RULE_ID = 'r-1';

const RULE = {
  id: RULE_ID,
  name: 'Netflix',
  cost: 50,
  interval: 'monthly',
  start_date: '2026-01-10',
  end_date: null,
  last_materialized_date: null,
  active: true,
  payment_method: 'card',
  category_id: 'c-1',
};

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
    insert: () => ((op = 'insert'), chain),
    update: () => ((op = 'update'), chain),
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
  }),
}));

const { updateRecurring } = await import('../update-recurring');

const context = {
  request: new Request('http://localhost/api/'),
  cookies: {},
} as unknown as APIContext;

const input = {
  id: RULE_ID,
  name: 'Netflix HD',
  cost: 60,
  interval: 'monthly' as const,
  startDate: '2026-01-10',
  endDate: null,
  lastMaterializedDate: null,
  active: true,
  paymentMethod: 'card',
  categoryId: 'c-1',
  items: [],
  scope: 'all' as const,
  occurrenceDate: '2026-03-10',
};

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

beforeEach(() => {
  calls = [];
  results = {
    'recurring_expenses.select': ok(RULE),
    'expenses.select': ok([
      { id: 'e-1', occurrence_date: '2026-02-10' },
      { id: 'e-2', occurrence_date: '2026-03-10' },
    ]),
  };
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('update recurring occurrence latency', () => {
  it('edits the series in fewer round trips by reading rule and expenses together', async () => {
    const call = updateRecurring(async () => input, context);

    const ms = await elapsedMs(call);

    expect(await call).toMatchObject({
      code: 200,
      data: { id: RULE_ID, name: 'Netflix HD' },
    });
    // sign-in, reads, expenses update, items wipe, rule read, rule update, rule items wipe
    expect(ms).toBeLessThanOrEqual(LATENCY_MS * 7 + 5);
  });

  it('says not found and writes nothing when the rule is gone', async () => {
    results['recurring_expenses.select'] = ok(null);

    const call = updateRecurring(async () => input, context);
    await elapsedMs(call);

    expect(await call).toMatchObject({ code: 404 });
    expect(calls).not.toContain('expenses.update');
  });

  it('raises when the expenses read fails and writes nothing', async () => {
    results['expenses.select'] = { data: null, error: { code: '500' } };

    const call = updateRecurring(async () => input, context);
    await elapsedMs(call);

    expect(await call).toMatchObject({ code: 500 });
    expect(calls).not.toContain('expenses.update');
  });
});
