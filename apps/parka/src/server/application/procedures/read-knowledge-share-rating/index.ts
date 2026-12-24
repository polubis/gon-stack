import {
  RATING_CATEGORIES,
  readShareRatingSchema,
} from '@schemas/knowledge-share-rating';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';

const answer = () =>
  z.discriminatedUnion('outcome', [
    z.object({
      outcome: z.literal('ok'),
      ratings: z.record(z.string(), z.enum(RATING_CATEGORIES)),
    }),
    z.object({ outcome: z.literal('invalid') }),
  ]);

/** Public: the ratings of the caller only (account, else device session). */
export const readKnowledgeShareRating = publicProcedure({
  schema: withZodSchema({ schema: readShareRatingSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_share_rating_read', {
      p_reels: input.reelIds,
      p_session: input.session,
    });
    if (error) throw fromSupabaseError(error);

    const result = answer().parse(data);
    if (result.outcome !== 'ok')
      return {
        code: 400 as const,
        type: 'bad-request' as const,
        message: 'Invalid rating request',
      };
    return { code: 200 as const, data: { ratings: result.ratings } };
  },
});
