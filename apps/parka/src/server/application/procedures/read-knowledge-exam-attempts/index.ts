import { knowledgeExamAttemptsSchema } from '@schemas/knowledge-exams';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';
import { accessFailure, examAccessOutcome } from '../../shared/knowledge-exam';

const answer = () =>
  z.union([
    z.object({
      outcome: z.literal('ok'),
      attemptsUsed: z.number().int(),
      maxAttempts: z.number().int(),
      best: z.object({ score: z.number(), total: z.number() }).nullable(),
    }),
    examAccessOutcome(),
  ]);

/**
 * Attempts used and best result of an exam. Public: a signed-in caller (cookie)
 * reads its account, an anonymous one the device session it sends.
 */
export const readKnowledgeExamAttempts = publicProcedure({
  schema: withZodSchema({ schema: knowledgeExamAttemptsSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_exam_attempts', {
      p_reel: input.reelId,
      p_exam: input.exam,
      p_session: input.session,
      p_slug: input.slug ?? (null as never),
      p_password: input.password ?? (null as never),
    });
    if (error) throw fromSupabaseError(error);

    const result = answer().parse(data);
    if (result.outcome !== 'ok') return accessFailure(result);
    return {
      code: 200 as const,
      data: {
        attemptsUsed: result.attemptsUsed,
        maxAttempts: result.maxAttempts,
        best: result.best,
      },
    };
  },
});
