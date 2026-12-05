import { extendMcpTokenSchema } from '@schemas/mcp-tokens';
import { BadRequest, Conflict, NotFound } from '../../core/error-handling';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { isValidMcpTokenExtension } from '../../../domain/mcp-token';
import { MCP_TOKEN_COLUMNS, toMcpToken } from '../../shared/mcp-token';
import { fromSupabaseError } from '../../adapter/supabase';

/** Same secret, later expiry picked by the owner: must be in the future and after the current one. */
export const extendMcpToken = privateProcedure({
  schema: withZodSchema({ schema: extendMcpTokenSchema }),
})({
  handler: async (input, { db, user }) => {
    const current = await db
      .from('mcp_tokens')
      .select('expires_at, revoked_at')
      .eq('id', input.id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (current.error) throw fromSupabaseError(current.error);
    if (!current.data) throw new NotFound(undefined, 'Token not found');
    if (current.data.revoked_at)
      throw new Conflict(undefined, 'A disabled token cannot be extended');
    if (current.data.expires_at === null)
      throw new Conflict(undefined, 'This token never expires');

    const now = new Date();
    if (
      !isValidMcpTokenExtension(current.data.expires_at, input.expiresAt, now)
    )
      throw new BadRequest(
        undefined,
        'The new expiry must be in the future and after the current one',
      );
    const expiresAt = new Date(input.expiresAt).toISOString();
    const { data, error } = await db
      .from('mcp_tokens')
      .update({ expires_at: expiresAt })
      .eq('id', input.id)
      .eq('user_id', user.id)
      .is('revoked_at', null)
      .select(MCP_TOKEN_COLUMNS)
      .maybeSingle();
    if (error) throw fromSupabaseError(error);
    if (!data)
      throw new Conflict(undefined, 'The token changed. Reload and retry');

    return { code: 200 as const, data: toMcpToken(data, now) };
  },
});
