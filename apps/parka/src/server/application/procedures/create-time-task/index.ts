import { createTimeTaskSchema } from '@schemas/time';
import { BadRequest } from '../../core/error-handling';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { deviceColumns, loadProfiles } from '../../shared/device';
import { TASK_KEY_PLACEHOLDER, toTimeTask } from '../../shared/time';

export const createTimeTask = privateProcedure({
  schema: withZodSchema({ schema: createTimeTaskSchema }),
})({
  handler: async (input, { db, user }) => {
    // Independent of the write: read it alongside. The no-op catch only keeps
    // a failed write from leaving an unhandled rejection behind.
    const profiles = loadProfiles(db);
    profiles.catch(() => undefined);

    const { data, error } = await db
      .from('time_tasks')
      .upsert(
        {
          user_id: user.id,
          id: input.id,
          key: TASK_KEY_PLACEHOLDER,
          title: input.title,
          description: input.description || null,
          category_id: input.categoryId,
          priority_id: input.priorityId,
          day: input.day,
          at: input.at,
          done: input.done,
          in_progress: input.inProgress && !input.done,
          status_id: input.inProgress && !input.done ? input.statusId : null,
          ...deviceColumns(input.device),
        },
        { onConflict: 'user_id,id' },
      )
      .select()
      .single();
    if (error?.code === '23503')
      throw new BadRequest(error, 'Unknown category, priority or status');
    if (error) throw fromSupabaseError(error);

    return {
      code: 201 as const,
      data: toTimeTask(data, await profiles),
    };
  },
});
