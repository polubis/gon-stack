import { updateTimeTemplateSchema } from '@schemas/time';
import { NotFound } from '../../core/error-handling';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { toTimeTemplate } from '../../shared/time';

export const updateTimeTemplate = privateProcedure({
  schema: withZodSchema({ schema: updateTimeTemplateSchema }),
})({
  handler: async (input, { db, user }) => {
    const { data, error } = await db
      .from('time_templates')
      .update({
        title: input.title,
        description: input.description || null,
        category_id: input.categoryId,
        priority_id: input.priorityId,
        at: input.at,
      })
      .eq('id', input.id)
      .eq('user_id', user.id)
      .select()
      .maybeSingle();
    if (error) throw fromSupabaseError(error);
    if (!data) throw new NotFound(undefined, 'Template not found');

    return { code: 200 as const, data: toTimeTemplate(data) };
  },
});
