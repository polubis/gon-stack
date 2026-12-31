import { createExpenseSchema } from '@schemas/expenses';
import { deriveExpenseCategory } from '@/shared/expense-category/category';
import { BadRequest } from '../../core/error-handling';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { deviceColumns, loadProfiles, toDevice } from '../../shared/device';
import {
  expenseSnapshot,
  loadCategoryNames,
  tryRecordNotifications,
} from '../../shared/notifications';
import { notifyReachedLimits } from '../../shared/limit-alerts';
import { fromSupabaseError } from '../../adapter/supabase';
import { assertPositiveAmount } from '../../shared/amount';
import { assertTextsFit } from '../../shared/text-limits';

export const createExpense = privateProcedure({
  schema: withZodSchema({ schema: createExpenseSchema }),
})({
  handler: async (input, { db, user }) => {
    const uid = user.id;
    const categoryId = deriveExpenseCategory(input.items, input.categoryId);
    if (!categoryId && input.items.length === 0) {
      throw new BadRequest(undefined, 'Expense needs a category');
    }
    assertPositiveAmount(input.amount);
    await assertTextsFit({
      merchant: [input.merchant],
      paymentMethod: [input.paymentMethod],
      productName: input.items.map((it) => it.name),
    });
    const { data, error } = await db
      .from('expenses')
      .insert({
        user_id: uid,
        id: input.id,
        merchant: input.merchant,
        date: input.date,
        amount: input.amount,
        category_id: categoryId,
        payment_method: input.paymentMethod,
        is_bill: input.isBill,
        source: input.source,
        ...deviceColumns(input.device),
      })
      .select()
      .single();
    if (error) throw fromSupabaseError(error);

    const insertItems = async () => {
      if (input.items.length === 0) return;
      const { error: itemsError } = await db.from('receipt_items').insert(
        input.items.map((it) => ({
          user_id: uid,
          id: it.id,
          expense_id: input.id,
          name: it.name,
          unit_price: it.unitPrice,
          quantity: it.quantity,
          discount: it.discount,
          category_id: it.categoryId,
        })),
      );
      if (itemsError) throw fromSupabaseError(itemsError);
    };

    // Independent reads overlap the items write; limits need the items stored.
    const [profiles] = await Promise.all([
      loadProfiles(db),
      (async () => {
        const [names] = await Promise.all([
          loadCategoryNames(db),
          insertItems(),
        ]);
        await tryRecordNotifications(db, uid, [
          {
            kind: 'expense-created',
            payload: { expense: expenseSnapshot(data, names) },
          },
        ]);
        await notifyReachedLimits(db, uid, data.date);
      })(),
    ]);

    return {
      code: 201 as const,
      data: {
        id: data.id,
        merchant: data.merchant,
        date: data.date,
        amount: Number(data.amount),
        categoryId: data.category_id,
        paymentMethod: data.payment_method,
        isBill: data.is_bill,
        source: data.source as 'receipt' | 'manual',
        device: toDevice(data, profiles),
        recurringId: data.recurring_id,
        occurrenceDate: data.occurrence_date,
        items: input.items,
      },
    };
  },
});
