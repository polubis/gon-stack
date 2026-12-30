import { createKnowledgeDemoSchema } from '@schemas/knowledge';
import z from 'zod';
import { addDays, todayDay } from '@/shared/period/period';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import {
  DEMO_CATALOG,
  DEMO_CATEGORY,
  DEMO_LESSONS,
  DEMO_TAGS,
} from '../../shared/knowledge-demo';

const answer = () =>
  z.object({
    created: z.boolean(),
    categoryId: z.string(),
    catalogId: z.string(),
    topicIds: z.array(z.string()),
  });

/** One lesson a day, from today in the caller's zone. */
const course = (start: string) => ({
  category: DEMO_CATEGORY,
  catalog: DEMO_CATALOG,
  tags: DEMO_TAGS,
  lessons: DEMO_LESSONS.map((lesson, index) => ({
    ...lesson,
    studyDay: addDays(start, index),
  })),
});

/**
 * Creates the sample course once per owner; when it exists the call only reports
 * it (200). The database stores it in one transaction and queues parallel calls,
 * so a failure leaves nothing behind.
 */
export const createKnowledgeDemo = privateProcedure({
  schema: withZodSchema({ schema: createKnowledgeDemoSchema }),
})({
  handler: async (input, { db }) => {
    const { data, error } = await db.rpc('knowledge_demo_create', {
      p_course: course(todayDay(input.tz)),
    });
    if (error) throw fromSupabaseError(error);

    const { created, ...ids } = answer().parse(data);
    return {
      code: created ? (201 as const) : (200 as const),
      data: ids,
    };
  },
});
