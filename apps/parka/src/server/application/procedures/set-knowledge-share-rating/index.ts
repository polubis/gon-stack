import { setShareRatingSchema } from '@schemas/knowledge-share-rating';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';
import { accessFailure, examAccessOutcome } from '../../shared/knowledge-exam';

const answer = () =>
  z.union([
    z.object({ outcome: z.literal('ok') }),
    z.object({ outcome: z.literal('rated_on_account') }),
    examAccessOutcome(),
  ]);

/**
 * Rates a reel of a share link, or changes the caller's rating. Public on
 * purpose, like progress: the database checks the link, the reel, the one
 * rating per reel and the rate limit.
 */
export const setKnowledgeShareRating = publicProcedure({
  schema: withZodSchema({ schema: setShareRatingSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_share_rating_set', {
      p_reel: input.reelId,
      p_category: input.category,
      p_session: input.session,
      p_slug: input.slug,
      p_password: input.password ?? (null as never),
    });
    if (error) throw fromSupabaseError(error);

    const result = answer().parse(data);
    if (result.outcome === 'ok') return { code: 200 as const, data: {} };
    if (result.outcome === 'rated_on_account')
      return {
        code: 409 as const,
        type: 'conflict' as const,
        message: 'This reel was already rated on an account',
      };
    return accessFailure(result, 'rating');
  },
});
