import { createTimeTemplateSchema } from '@schemas/time';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { toTimeTemplate } from '../../shared/time';

export const createTimeTemplate = privateProcedure({
  schema: withZodSchema({ schema: createTimeTemplateSchema }),
})({
  handler: async (input, { db, user }) => {
    const { data, error } = await db
      .from('time_templates')
      .upsert(
        {
          user_id: user.id,
          id: input.id,
          title: input.title,
          description: input.description || null,
          category_id: input.categoryId,
          priority_id: input.priorityId,
          at: input.at,
        },
        { onConflict: 'user_id,id' },
      )
      .select()
      .single();
    if (error) throw fromSupabaseError(error);

    return { code: 201 as const, data: toTimeTemplate(data) };
  },
});
