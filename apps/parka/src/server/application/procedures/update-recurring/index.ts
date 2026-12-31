import { updateRecurringSchema } from '@schemas/recurring';
import { MIN_AMOUNT } from '@/shared/expense-form/configuration/constraints';
import { NotFound } from '../../core/error-handling';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import {
  loadRuleItems,
  replaceRuleItems,
  ruleTotals,
  toRule,
} from '../../shared/recurring';
import { fromSupabaseError } from '../../adapter/supabase';
import { assertPositiveAmount } from '../../shared/amount';
import {
  editExpenses,
  editSeriesRule,
  seriesExpenseIds,
} from '../../shared/recurring-scope';
import { assertTextsFit } from '../../shared/text-limits';

/**
 * Without `occurrenceDate` edits the rule only: expenses it already created
 * stay as they are, so a change reaches the following occurrences. With it,
 * `scope` says which occurrences of the series (charged or not) take the
 * change, counted from that one. `last_materialized_date` belongs to the
 * server and is never taken from the request.
 */
export const updateRecurring = privateProcedure({
  schema: withZodSchema({ schema: updateRecurringSchema }),
})({
  handler: async (input, { db, user }) => {
    const { cost, categoryId } = ruleTotals(input);
    const { occurrenceDate } = input;
    // Only a rule already stored with 0 may keep it: read just for that case.
    if (cost < MIN_AMOUNT) {
      const { data, error } = await db
        .from('recurring_expenses')
        .select('cost')
        .eq('id', input.id)
        .maybeSingle();
      if (error) throw fromSupabaseError(error);
      assertPositiveAmount(cost, data ? Number(data.cost) : undefined);
    }
    await assertTextsFit(
      {
        name: [input.name],
        paymentMethod: [input.paymentMethod],
        productName: input.items.map((it) => it.name),
      },
      async () => {
        const [{ data: rule, error }, items] = await Promise.all([
          db
            .from('recurring_expenses')
            .select('name, payment_method')
            .eq('id', input.id)
            .maybeSingle(),
          loadRuleItems(db, input.id),
        ]);
        if (error) throw fromSupabaseError(error);
        if (!rule) throw new NotFound(undefined, 'Recurring expense not found');
        return {
          name: [rule.name],
          paymentMethod: [rule.payment_method],
          productName: items.map((it) => it.name),
        };
      },
    );
    if (occurrenceDate !== undefined) {
      // Both are reads: one round trip. A missing rule still wins over the ids.
      const [{ data: found, error: foundError }, ids] = await Promise.all([
        db
          .from('recurring_expenses')
          .select('id')
          .eq('id', input.id)
          .maybeSingle(),
        seriesExpenseIds(db, input.id, input.scope, occurrenceDate),
      ]);
      if (foundError) throw fromSupabaseError(foundError);
      if (!found) throw new NotFound(undefined, 'Recurring expense not found');

      await editExpenses(db, user.id, ids, {
        merchant: input.name,
        amount: cost,
        categoryId,
        paymentMethod: input.paymentMethod,
        isBill: true,
        items: input.items,
      });
      await editSeriesRule(
        db,
        user.id,
        input.id,
        occurrenceDate,
        input.scope,
        {
          name: input.name,
          cost,
          categoryId,
          paymentMethod: input.paymentMethod,
          items: input.items,
        },
        {
          interval: input.interval,
          startDate: input.startDate,
          endDate: input.endDate,
        },
      );
      return {
        code: 200 as const,
        data: { ...input, cost, categoryId },
      };
    }
    const { data, error } = await db
      .from('recurring_expenses')
      .update({
        name: input.name,
        cost,
        interval: input.interval,
        start_date: input.startDate,
        end_date: input.endDate,
        active: input.active,
        payment_method: input.paymentMethod,
        category_id: categoryId,
      })
      .eq('id', input.id)
      .select()
      .maybeSingle();
    if (error) throw fromSupabaseError(error);
    if (!data) throw new NotFound(undefined, 'Recurring expense not found');

    const items = await replaceRuleItems(db, user.id, input.id, input.items);

    return { code: 200 as const, data: toRule(data, items) };
  },
});
