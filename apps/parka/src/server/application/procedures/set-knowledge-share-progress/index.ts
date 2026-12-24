import { setShareProgressSchema } from '@schemas/knowledge-share-progress';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';
import { accessFailure, examAccessOutcome } from '../../shared/knowledge-exam';

const answer = () =>
  z.union([
    z.object({
      outcome: z.literal('ok'),
      savedTo: z.enum(['account', 'device']),
    }),
    examAccessOutcome(),
  ]);

/**
 * Marks a reel of a share link finished or not. Public on purpose, like exam
 * results: a signed-in caller is saved to the account, an anonymous one to the
 * device session. The database checks the link, the reel and the rate limit.
 */
export const setKnowledgeShareProgress = publicProcedure({
  schema: withZodSchema({ schema: setShareProgressSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_share_progress_set', {
      p_reel: input.reelId,
      p_done: input.done,
      p_session: input.session,
      p_slug: input.slug,
      p_password: input.password ?? (null as never),
    });
    if (error) throw fromSupabaseError(error);

    const result = answer().parse(data);
    if (result.outcome !== 'ok') return accessFailure(result, 'progress');
    return { code: 200 as const, data: { savedTo: result.savedTo } };
  },
});
