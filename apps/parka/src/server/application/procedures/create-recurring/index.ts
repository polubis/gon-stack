import { createRecurringSchema } from '@schemas/recurring';

import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { replaceRuleItems, ruleTotals, toRule } from '../../shared/recurring';
import { fromSupabaseError } from '../../adapter/supabase';
import { assertPositiveAmount } from '../../shared/amount';
import { assertTextsFit } from '../../shared/text-limits';

export const createRecurring = privateProcedure({
  schema: withZodSchema({ schema: createRecurringSchema }),
})({
  handler: async (input, { db, user }) => {
    const { cost, categoryId } = ruleTotals(input);
    assertPositiveAmount(cost);
    await assertTextsFit({
      name: [input.name],
      paymentMethod: [input.paymentMethod],
      productName: input.items.map((it) => it.name),
    });
    const { data, error } = await db
      .from('recurring_expenses')
      .insert({
        user_id: user.id,
        id: input.id,
        name: input.name,
        cost,
        interval: input.interval,
        start_date: input.startDate,
        end_date: input.endDate,
        active: input.active,
        payment_method: input.paymentMethod,
        category_id: categoryId,
      })
      .select()
      .single();
    if (error) throw fromSupabaseError(error);

    const items = await replaceRuleItems(db, user.id, input.id, input.items);

    return { code: 201 as const, data: toRule(data, items) };
  },
});
