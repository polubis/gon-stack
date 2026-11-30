import { categoryShares } from '@/shared/expense-category/category';
import type { SupabaseServer } from '@/shared/data-sources/supabase-server';

import { logger } from '../core/logger';
import { loadCategoryNames, recordNotificationOnce } from './notifications';
import { fromSupabaseError } from '../adapter/supabase';

type Db = Pick<SupabaseServer, 'from'>;

const nextMonth = (month: string): string => {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year!, number!, 1)).toISOString().slice(0, 10);
};

/**
 * Tells the user about every limit whose spending in the month of `day`
 * reached its threshold (`alertAt`). A limit always notifies; push on top
 * follows the user's own choice. One limit tells once per month and threshold.
 * Never throws: a missing alert must not fail the user's change.
 */
export const notifyReachedLimits = async (
  db: Db,
  userId: string,
  day: string,
): Promise<void> => {
  try {
    const month = day.slice(0, 7);
    // Limits and the month's expenses (products ride along) are independent: one round trip.
    const [limits, expenses] = await Promise.all([
      db.from('limits').select('id, scope, category_id, amount, alert_at'),
      db
        .from('expenses')
        .select(
          'id, amount, category_id, receipt_items(unit_price, quantity, discount, category_id)',
        )
        .gte('date', `${month}-01`)
        .lt('date', nextMonth(month)),
    ]);
    if (limits.error) throw fromSupabaseError(limits.error);
    if (limits.data.length === 0) return;
    if (expenses.error) throw fromSupabaseError(expenses.error);

    // Read once, only when some limit is reached, shared by all of them.
    let namesLoad: ReturnType<typeof loadCategoryNames> | undefined;
    const categoryNames = () => (namesLoad ??= loadCategoryNames(db));

    const shares = expenses.data.flatMap((e) =>
      categoryShares({
        amount: Number(e.amount),
        categoryId: e.category_id,
        items: e.receipt_items.map((it) => ({
          categoryId: it.category_id,
          unitPrice: Number(it.unit_price),
          quantity: Number(it.quantity),
          discount: Number(it.discount),
        })),
      }),
    );

    const reached = limits.data.map(async (limit) => {
      const amount = Number(limit.amount);
      const spent =
        limit.scope === 'category'
          ? shares
              .filter((s) => s.categoryId === limit.category_id)
              .reduce((total, s) => total + s.amount, 0)
          : expenses.data.reduce((total, e) => total + Number(e.amount), 0);
      if (amount <= 0 || (spent / amount) * 100 < limit.alert_at) return;
      await recordNotificationOnce(
        db,
        userId,
        `limit-reached:${limit.id}:${month}:${limit.alert_at}`,
        {
          kind: 'limit-reached',
          payload: {
            category:
              limit.scope === 'category' && limit.category_id
                ? ((await categoryNames()).get(limit.category_id) ?? null)
                : null,
            month,
            amount,
            spent: Number(spent.toFixed(2)),
            alertAt: limit.alert_at,
          },
        },
      );
    });
    await Promise.all(reached);
  } catch (error) {
    logger(error, 'error');
  }
};
