import { createKnowledgeTopicSchema } from '@schemas/knowledge';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import {
  loadTopic,
  requireOwnedWithTags,
  writeTopicTags,
} from '../../shared/knowledge';

export const createKnowledgeTopic = privateProcedure({
  schema: withZodSchema({ schema: createKnowledgeTopicSchema }),
})({
  handler: async (input, { db, user }) => {
    await requireOwnedWithTags(
      db,
      user.id,
      input.catalogId,
      input.tagIds ?? [],
    );

    const { data, error } = await db
      .from('knowledge_topics')
      .insert({
        user_id: user.id,
        catalog_id: input.catalogId,
        title: input.title,
        description: input.description,
        position: input.position,
        study_day: input.studyDay,
        // No flag given: the old meaning, no day = backlog.
        in_backlog: input.inBacklog ?? (input.studyDay ?? null) === null,
      })
      .select('id')
      .single();
    if (error) throw fromSupabaseError(error);
    await writeTopicTags(db, user.id, data.id, input.tagIds ?? [], {
      fresh: true,
    });

    return {
      code: 201 as const,
      data: await loadTopic(db, user.id, data.id),
    };
  },
});
