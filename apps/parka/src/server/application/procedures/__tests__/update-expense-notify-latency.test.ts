// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Result = { data: unknown; error: null };

const ME = 'u-1';
const LATENCY_MS = 25;

const EXPENSE = {
  id: 'e-1',
  user_id: ME,
  merchant: 'Biedronka',
  date: '2020-01-10',
  amount: 30,
  category_id: 'food',
  payment_method: 'card',
  is_bill: false,
  source: 'manual',
  recurring_id: null,
  occurrence_date: null,
  device_id: null,
  device_name: null,
  device_type: null,
};

/** Rows per table; every call costs fixed latency, like a network round trip. */
let rows: Record<string, unknown> = {};
let calls: string[] = [];
let log: string[] = [];

const later = (data: unknown) =>
  new Promise<Result>((resolve) =>
    setTimeout(() => resolve({ data, error: null }), LATENCY_MS),
  );

const query = (table: string) => {
  calls.push(table);
  let op = 'read';
  const done = () => {
    log.push(`${op}:${table}`);
    return later(rows[table] ?? []);
  };
  const chain: Record<string, unknown> = {};
  for (const name of ['insert', 'update', 'upsert', 'delete']) {
    chain[name] = () => {
      op = name;
      return chain;
    };
  }
  for (const name of ['select', 'eq', 'in', 'gte', 'lt', 'order']) {
    chain[name] = () => chain;
  }
  chain.single = done;
  chain.maybeSingle = done;
  chain.then = (resolve: (value: Result) => unknown) => done().then(resolve);
  return chain;
};

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: ME, email: 'anna@parka.test', user_metadata: {} } },
        error: null,
      }),
    },
    from: query,
    storage: {
      from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }),
    },
  }),
}));

const { updateExpense } = await import('../update-expense');

const context = {
  request: new Request('http://localhost/api/'),
  cookies: {},
} as unknown as APIContext;

const body = {
  id: 'e-1',
  merchant: 'Biedronka',
  date: '2020-01-10',
  amount: 30,
  categoryId: 'food',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [
    {
      id: 'i-1',
      name: 'Milk',
      unitPrice: 10,
      quantity: 3,
      discount: 0,
      categoryId: 'food',
    },
  ],
  device: null,
};

beforeEach(() => {
  calls = [];
  log = [];
  rows = {
    expenses: EXPENSE,
    categories: [{ id: 'food', name: 'Food' }],
    device_profiles: [],
    limits: [],
    notifications: [],
  };
});

describe('update expense with products', () => {
  it('returns the updated expense with its products', async () => {
    const response = await updateExpense(async () => body, context);

    expect(response).toMatchObject({
      code: 200,
      data: { id: 'e-1', merchant: 'Biedronka', items: body.items },
    });
  });

  it('records the change once, while the products are still rewritten', async () => {
    const start = performance.now();
    await updateExpense(async () => body, context);
    const ms = performance.now() - start;

    console.info(`update-expense notify: ${Math.round(ms)} ms`);
    expect(log.filter((c) => c === 'insert:notifications')).toHaveLength(1);
    expect(log.indexOf('insert:notifications')).toBeLessThan(
      log.indexOf('insert:receipt_items'),
    );
    // previous, update, wipe, insert, limits: notification rides along the rewrite
    expect(ms).toBeLessThan(LATENCY_MS * 5.6);
  });

  it('reads limits only after the change is recorded and products stored', async () => {
    await updateExpense(async () => body, context);

    const limits = log.indexOf('read:limits');
    expect(limits).toBeGreaterThan(log.indexOf('insert:notifications'));
    expect(limits).toBeGreaterThan(log.indexOf('insert:receipt_items'));
  });
});
