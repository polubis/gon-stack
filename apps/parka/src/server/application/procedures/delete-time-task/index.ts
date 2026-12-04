import { deleteTimeTaskSchema } from '@schemas/time';
import { NotFound } from '../../core/error-handling';
import {
  TASK_ATTACHMENT_BUCKET,
  taskAttachmentPath,
} from '../../shared/task-attachment';
import { fromSupabaseError } from '../../adapter/supabase';
import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { deleteTaskSeries } from '../../shared/time-scope';

export const deleteTimeTask = privateProcedure({
  schema: withZodSchema({ schema: deleteTimeTaskSchema }),
})({
  handler: async (input, { db, user }) => {
    // The files read does not depend on the series check: both start at once
    // when the task may belong to a series. A series ignores that read.
    const readAttachments = () =>
      db
        .from('time_task_attachments')
        .select('id')
        .eq('user_id', user.id)
        .eq('task_id', input.id);
    const [previous, attachments] = await Promise.all([
      input.scope === 'this'
        ? null
        : db
            .from('time_tasks')
            .select('recurring_id, occurrence_date')
            .eq('id', input.id)
            .eq('user_id', user.id)
            .maybeSingle(),
      readAttachments(),
    ]);
    if (previous) {
      // The series is read from the stored row, never from the request.
      if (previous.error) throw fromSupabaseError(previous.error);
      if (previous.data?.recurring_id && previous.data.occurrence_date) {
        await deleteTaskSeries(
          db,
          user.id,
          previous.data.recurring_id,
          previous.data.occurrence_date,
          input.scope,
        );
        return { code: 200 as const, ok: true as const };
      }
    }

    // The rows go with the task; the files do not, so they leave first.
    if (attachments.error) throw fromSupabaseError(attachments.error);
    if (attachments.data.length > 0) {
      const removed = await db.storage
        .from(TASK_ATTACHMENT_BUCKET)
        .remove(
          attachments.data.map((row) => taskAttachmentPath(user.id, row.id)),
        );
      if (removed.error) throw fromSupabaseError(removed.error);
    }

    const { data, error } = await db
      .from('time_tasks')
      .delete()
      .eq('id', input.id)
      .eq('user_id', user.id)
      .select();
    if (error) throw fromSupabaseError(error);
    if (!data || data.length === 0)
      throw new NotFound(undefined, 'Task not found');

    return { code: 200 as const, ok: true as const };
  },
});
