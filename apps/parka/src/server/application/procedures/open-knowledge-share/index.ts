import {
  openKnowledgeShareSchema,
  sharedCatalog,
} from '@schemas/knowledge-shares';
import z from 'zod';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';

const opened = () =>
  z.discriminatedUnion('outcome', [
    z.object({
      outcome: z.literal('ok'),
      data: z.object({
        name: z.string(),
        expiresAt: z.string().nullable(),
        remainingViews: z.number().int().nullable(),
        catalogs: z.array(sharedCatalog()),
      }),
    }),
    z.object({ outcome: z.literal('not_found') }),
    z.object({ outcome: z.literal('password_required') }),
    z.object({ outcome: z.literal('wrong_password') }),
    z.object({ outcome: z.literal('expired') }),
    z.object({ outcome: z.literal('exhausted') }),
    z.object({ outcome: z.literal('locked'), retryAfter: z.number().int() }),
  ]);

/**
 * Anonymous read of a shared tree. Every branch answers with the same shape
 * of error for the same outcome; nothing about the owner is ever returned.
 */
export const openKnowledgeShare = publicProcedure({
  schema: withZodSchema({ schema: openKnowledgeShareSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_share_open', {
      p_slug: input.slug,
      p_password: input.password ?? (null as never),
    });
    if (error) throw fromSupabaseError(error);

    const result = opened().parse(data);
    switch (result.outcome) {
      case 'ok':
        return { code: 200 as const, data: result.data };
      case 'password_required':
        return {
          code: 401 as const,
          type: 'password-required' as const,
          message: 'Password required',
        };
      case 'wrong_password':
        return {
          code: 403 as const,
          type: 'wrong-password' as const,
          message: 'Wrong password',
        };
      case 'not_found':
        return {
          code: 404 as const,
          type: 'not-found' as const,
          message: 'This link does not exist',
        };
      case 'expired':
      case 'exhausted':
        return {
          code: 410 as const,
          type: 'gone' as const,
          reason: result.outcome,
          message:
            result.outcome === 'expired'
              ? 'This link has expired'
              : 'This link reached its view limit',
        };
      case 'locked':
        return {
          code: 429 as const,
          type: 'locked' as const,
          retryAfter: Math.max(1, result.retryAfter),
          message: 'Too many wrong passwords. Try again later',
        };
    }
  },
});
