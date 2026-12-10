import { deleteKnowledgeShareSchema } from '@schemas/knowledge-shares';
import { NotFound } from '../../core/error-handling';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';

/** The link stops working at once; the shared lessons stay untouched. */
export const deleteKnowledgeShare = privateProcedure({
  schema: withZodSchema({ schema: deleteKnowledgeShareSchema }),
})({
  handler: async (input, { db, user }) => {
    const { data, error } = await db
      .from('knowledge_shares')
      .delete()
      .eq('user_id', user.id)
      .eq('id', input.id)
      .select('id');
    if (error) throw fromSupabaseError(error);
    if (!data || data.length === 0)
      throw new NotFound(undefined, 'Link not found');

    return { code: 200 as const, ok: true as const };
  },
});
