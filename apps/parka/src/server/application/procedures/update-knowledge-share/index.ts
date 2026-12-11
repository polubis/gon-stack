import { updateKnowledgeShareSchema } from '@schemas/knowledge-shares';
import { Conflict, NotFound } from '../../core/error-handling';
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

export const updateKnowledgeShare = privateProcedure({
  schema: withZodSchema({ schema: updateKnowledgeShareSchema }),
})({
  handler: async (input, { db, user }) => {
    const { data: stored, error: storedError } = await db
      .from('knowledge_shares')
      .select('expires_at, slug')
      .eq('user_id', user.id)
      .eq('id', input.id)
      .maybeSingle();
    if (storedError) throw fromSupabaseError(storedError);
    if (!stored) throw new NotFound(undefined, 'Link not found');

    assertFutureExpiry(input.expiresAt, stored.expires_at);
    await assertOwnSelection(db, user.id, input);

    const { error } = await db.rpc('knowledge_share_save', {
      p_id: input.id,
      // An empty address keeps the current one: the link already handed out must not change by accident.
      p_slug: input.slug || stored.slug,
      p_name: input.name,
      p_password:
        input.password.action === 'set'
          ? input.password.value
          : (null as never),
      p_password_mode: input.password.action,
      p_expires_at: input.expiresAt as never,
      p_max_views: input.maxViews as never,
      p_reset_views: input.resetViews,
      p_catalogs: input.catalogIds,
      p_topics: input.topicIds,
      p_reels: input.reelIds,
    });
    if (error?.code === UNIQUE_VIOLATION)
      throw new Conflict(error, 'Address already taken');
    if (error?.code === 'P0002') throw new NotFound(error, 'Link not found');
    if (error) throw fromSupabaseError(error);

    const { data, error: readError } = await db
      .from('knowledge_shares')
      .select(SHARE_COLUMNS)
      .eq('user_id', user.id)
      .eq('id', input.id)
      .single();
    if (readError) throw fromSupabaseError(readError);

    return { code: 200 as const, data: toShare(data) };
  },
});
