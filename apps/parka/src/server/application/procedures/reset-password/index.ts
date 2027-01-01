import { schema } from '@schemas/reset-password';
import { supabaseStateless } from '@/shared/data-sources/supabase-stateless';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { publicProcedure } from '../../core/procedure';

export const resetPassword = publicProcedure({
  schema: withZodSchema({ schema }),
})({
  handler: async ({ tokenHash, password }) => {
    const db = supabaseStateless();

    // The link is spent here, on submit: mail scanners that open it change nothing.
    const verified = await db.auth.verifyOtp({
      type: 'recovery',
      token_hash: tokenHash,
    });
    if (verified.error) throw fromSupabaseError(verified.error);

    const updated = await db.auth.updateUser({ password });
    // `same_password`: the account already has the password asked for.
    if (updated.error && updated.error.code !== 'same_password') {
      throw fromSupabaseError(updated.error);
    }

    // Every session of the account, on every device, signs in again.
    const signedOut = await db.auth.signOut({ scope: 'global' });
    if (signedOut.error) throw fromSupabaseError(signedOut.error);

    return { code: 200, ok: true };
  },
});
