import { describe, expect, it } from 'vitest';
import type { SupabaseServer } from '@/shared/data-sources/supabase-server';
import { notifyReachedLimits } from '../limit-alerts';

type LimitRow = {
  id: string;
  scope: 'total' | 'category';
  category_id: string | null;
  amount: number;
  alert_at: number;
};

/** Chainable stand-in for a read: every filter returns itself, awaiting yields `data`. */
const read = (data: unknown[]) => {
  const query: Record<string, unknown> = {
    then: (resolve: (value: unknown) => void) => resolve({ data, error: null }),
  };
  for (const name of ['select', 'gte', 'lt', 'in', 'eq'])
    query[name] = () => query;
  return query;
};

const fakeDb = (limits: LimitRow[], expenses: object[]) => {
  const stored = new Map<string, Record<string, unknown>>();
  const db = {
    from: (table: string) => {
      if (table === 'limits') return read(limits);
      if (table === 'expenses') return read(expenses);
      if (table === 'categories')
        return read([{ id: 'c-1', name: 'Jedzenie' }]);
      return {
        upsert: (row: { id: string }) => ({
          select: () => {
            const isNew = !stored.has(row.id);
            stored.set(row.id, row);
            return Promise.resolve({
              data: isNew ? [{ id: row.id }] : [],
              error: null,
            });
          },
        }),
      };
    },
  } as unknown as SupabaseServer;
  return { db, stored };
};

const FOOD: LimitRow = {
  id: 'l-1',
  scope: 'category',
  category_id: 'c-1',
  amount: 100,
  alert_at: 50,
};

const spend = (amount: number) => ({
  id: 'e-1',
  amount,
  category_id: 'c-1',
  receipt_items: [] as object[],
});

describe('limit notifications', () => {
  it('notifies once spending reaches the chosen point of the limit', async () => {
    const { db, stored } = fakeDb([FOOD], [spend(60)]);

    await notifyReachedLimits(db, 'u1', '2026-10-12T10:00:00Z');

    expect([...stored.values()]).toMatchObject([
      {
        id: 'limit-reached:l-1:2026-10:50',
        kind: 'limit-reached',
        payload: {
          category: 'Jedzenie',
          amount: 100,
          spent: 60,
          alertAt: 50,
        },
      },
    ]);
  });

  it('stays quiet below the chosen point', async () => {
    const { db, stored } = fakeDb([FOOD], [spend(40)]);

    await notifyReachedLimits(db, 'u1', '2026-10-12T10:00:00Z');

    expect(stored.size).toBe(0);
  });

  it('counts the whole month toward the total limit', async () => {
    const total: LimitRow = {
      id: 'l-0',
      scope: 'total',
      category_id: null,
      amount: 200,
      alert_at: 100,
    };
    const { db, stored } = fakeDb([total], [spend(120), spend(100)]);

    await notifyReachedLimits(db, 'u1', '2026-10-12T10:00:00Z');

    expect([...stored.values()]).toMatchObject([
      { kind: 'limit-reached', payload: { category: null, spent: 220 } },
    ]);
  });

  it('tells about the same limit only once per month', async () => {
    const { db, stored } = fakeDb([FOOD], [spend(60)]);

    await notifyReachedLimits(db, 'u1', '2026-10-12T10:00:00Z');
    await notifyReachedLimits(db, 'u1', '2026-10-13T10:00:00Z');

    expect(stored.size).toBe(1);
  });

  it('counts a receipt split toward the category of its products', async () => {
    const split = {
      id: 'e-2',
      amount: 80,
      category_id: null,
      receipt_items: [
        { unit_price: 30, quantity: 2, discount: 0, category_id: 'c-1' },
        { unit_price: 20, quantity: 1, discount: 0, category_id: 'c-2' },
      ],
    };
    const { db, stored } = fakeDb([FOOD], [split]);

    await notifyReachedLimits(db, 'u1', '2026-10-12T10:00:00Z');

    expect([...stored.values()]).toMatchObject([
      { payload: { category: 'Jedzenie', spent: 60 } },
    ]);
  });

  it('stays silent when the user has no limits', async () => {
    const { db, stored } = fakeDb([], [spend(500)]);

    await notifyReachedLimits(db, 'u1', '2026-10-12T10:00:00Z');

    expect(stored.size).toBe(0);
  });
});
