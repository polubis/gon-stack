import { completeKnowledgeProgressSchema } from '@schemas/knowledge';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { requireOwned } from '../../shared/knowledge';

/** Marks every reel of a topic finished; reels finished before keep their date. */
export const completeKnowledgeProgress = privateProcedure({
  schema: withZodSchema({ schema: completeKnowledgeProgressSchema }),
})({
  handler: async (input, { db, user }) => {
    await requireOwned(
      db,
      user.id,
      'knowledge_topics',
      input.id,
      'Topic not found',
    );

    const { data, error } = await db
      .from('knowledge_reels')
      .select('id')
      .eq('user_id', user.id)
      .eq('topic_id', input.id);
    if (error) throw fromSupabaseError(error);

    if (data && data.length > 0) {
      const { error: saveError } = await db
        .from('knowledge_reel_progress')
        .upsert(
          data.map((reel) => ({ user_id: user.id, reel_id: reel.id })),
          { onConflict: 'user_id,reel_id', ignoreDuplicates: true },
        );
      if (saveError) throw fromSupabaseError(saveError);
    }

    return { code: 200 as const, data: { topicId: input.id } };
  },
});
