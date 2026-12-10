import {
  createKnowledgeShareSchema,
  SHARE_MAX_LINKS,
} from '@schemas/knowledge-shares';
import { BadRequest, Conflict } from '../../core/error-handling';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { UNIQUE_VIOLATION } from '../../shared/knowledge';
import {
  assertFutureExpiry,
  assertOwnSelection,
  SHARE_COLUMNS,
  toShare,
} from '../../shared/knowledge-share';

export const createKnowledgeShare = privateProcedure({
  schema: withZodSchema({ schema: createKnowledgeShareSchema }),
})({
  handler: async (input, { db, user }) => {
    assertFutureExpiry(input.expiresAt);
    await assertOwnSelection(db, user.id, input);

    const { count, error: countError } = await db
      .from('knowledge_shares')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);
    if (countError) throw fromSupabaseError(countError);
    if ((count ?? 0) >= SHARE_MAX_LINKS)
      throw new BadRequest(undefined, `At most ${SHARE_MAX_LINKS} links`);

    const { data: id, error } = await db.rpc('knowledge_share_save', {
      p_id: null as never,
      p_slug: input.slug ?? '',
      p_name: input.name,
      p_password:
        input.password.action === 'set'
          ? input.password.value
          : (null as never),
      p_password_mode: input.password.action,
      p_expires_at: input.expiresAt as never,
      p_max_views: input.maxViews as never,
      p_reset_views: false,
      p_catalogs: input.catalogIds,
      p_topics: input.topicIds,
      p_reels: input.reelIds,
    });
    if (error?.code === UNIQUE_VIOLATION)
      throw new Conflict(error, 'Address already taken');
    if (error) throw fromSupabaseError(error);

    const { data, error: readError } = await db
      .from('knowledge_shares')
      .select(SHARE_COLUMNS)
      .eq('user_id', user.id)
      .eq('id', id)
      .single();
    if (readError) throw fromSupabaseError(readError);

    return { code: 201 as const, data: toShare(data) };
  },
});
