import { listKnowledgeSharesSchema } from '@schemas/knowledge-shares';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { SHARE_COLUMNS, toShare } from '../../shared/knowledge-share';

export const listKnowledgeShares = privateProcedure({
  schema: withZodSchema({ schema: listKnowledgeSharesSchema }),
})({
  handler: async (_input, { db, user }) => {
    const { data, error } = await db
      .from('knowledge_shares')
      .select(SHARE_COLUMNS)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw fromSupabaseError(error);

    return {
      code: 200 as const,
      data: { shares: (data ?? []).map(toShare) },
    };
  },
});
