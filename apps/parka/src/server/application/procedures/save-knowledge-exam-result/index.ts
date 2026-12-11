import { saveKnowledgeExamResultSchema } from '@schemas/knowledge-exams';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';
import { accessFailure, examAccessOutcome } from '../../shared/knowledge-exam';

const answer = () =>
  z.union([
    z.object({
      outcome: z.literal('ok'),
      attempt: z.number().int(),
      attemptsUsed: z.number().int(),
      maxAttempts: z.number().int(),
      savedTo: z.enum(['account', 'device']),
    }),
    z.object({ outcome: z.literal('attempts_exhausted') }).passthrough(),
    examAccessOutcome(),
  ]);

/**
 * Saves one finished exam attempt. Public on purpose: a signed-in caller is
 * saved to the account, an anonymous one (shared link) to the device session.
 * The database checks the reel, the attempts limit and the rate limit.
 */
export const saveKnowledgeExamResult = publicProcedure({
  schema: withZodSchema({ schema: saveKnowledgeExamResultSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_exam_submit', {
      p_reel: input.reelId,
      p_exam: input.exam,
      p_session: input.session,
      p_slug: input.slug ?? (null as never),
      p_password: input.password ?? (null as never),
      p_score: input.score,
      p_total: input.total,
      p_duration_ms: input.durationMs,
      p_timed_out: input.timedOut,
    });
    if (error) throw fromSupabaseError(error);

    const result = answer().parse(data);
    if (result.outcome === 'attempts_exhausted')
      return {
        code: 409 as const,
        type: 'attempts-exhausted' as const,
        message: 'No attempts left in this exam',
      };
    if (result.outcome !== 'ok') return accessFailure(result);
    return {
      code: 201 as const,
      data: {
        attempt: result.attempt,
        attemptsUsed: result.attemptsUsed,
        maxAttempts: result.maxAttempts,
        savedTo: result.savedTo,
      },
    };
  },
});
