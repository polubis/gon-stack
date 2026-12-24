import { readShareProgressSchema } from '@schemas/knowledge-share-progress';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';

const answer = () =>
  z.discriminatedUnion('outcome', [
    z.object({
      outcome: z.literal('ok'),
      done: z.array(z.string()),
      savedTo: z.enum(['account', 'device']),
    }),
    z.object({ outcome: z.literal('invalid') }),
  ]);

/** Public: the finished marks of the caller only (account, else device session). */
export const readKnowledgeShareProgress = publicProcedure({
  schema: withZodSchema({ schema: readShareProgressSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_share_progress_read', {
      p_reels: input.reelIds,
      p_session: input.session,
    });
    if (error) throw fromSupabaseError(error);

    const result = answer().parse(data);
    if (result.outcome !== 'ok')
      return {
        code: 400 as const,
        type: 'bad-request' as const,
        message: 'Invalid progress request',
      };
    return {
      code: 200 as const,
      data: { done: result.done, savedTo: result.savedTo },
    };
  },
});
