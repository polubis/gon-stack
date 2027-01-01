import { schema } from '@schemas/forgot-password';
import { APP_ROUTER } from '@/shared/router/routes';
import { supabaseStateless } from '@/shared/data-sources/supabase-stateless';
import { createRateLimiter } from '../../../mcp/rate-limit';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { TooManyRequests } from '../../core/error-handling';
import { logger } from '../../core/logger';
import { publicProcedure } from '../../core/procedure';

// Counted per address whether or not it has an account, so a 429 tells nothing.
const limiter = createRateLimiter({ limit: 3, windowMs: 10 * 60_000 });

export const requestPasswordReset = publicProcedure({
  schema: withZodSchema({ schema }),
})({
  handler: async ({ email }, { origin }) => {
    if (!limiter.hit(email).allowed) {
      throw new TooManyRequests(undefined, 'Too many attempts');
    }

    const { error } = await supabaseStateless().auth.resetPasswordForEmail(
      email,
      { redirectTo: `${origin}${APP_ROUTER.resetPassword()}` },
    );

    if (error) {
      // The send limit is hit only by addresses that have an account:
      // answering it would reveal which ones do.
      if (error.code !== 'over_email_send_rate_limit') {
        throw fromSupabaseError(error);
      }
      logger(fromSupabaseError(error), 'warn');
    }

    return { code: 200, ok: true };
  },
});
