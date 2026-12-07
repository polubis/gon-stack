import type { z } from 'zod';
import type { listTaskHistorySchema } from '@schemas/time';
import { API_ROUTER } from '@/shared/router/routes';
import { TIME_TTL } from '../configuration/constraints';
import type { TaskHistoryEntry, TaskId } from '../domain/models';
import { timeCache } from './cache';

const readHistory = async (id: TaskId): Promise<TaskHistoryEntry[]> => {
  const response = await fetch(API_ROUTER.timeTaskHistory(id), {
    headers: { Accept: 'application/json' },
  });
  const json = (await response.json()) as z.infer<
    ReturnType<typeof listTaskHistorySchema>
  >['out'];
  if (json.code !== 200) throw new Error(json.message);
  return json.data.items;
};

/** Comments change it outside any write here: always ask, keep a copy for offline. */
export const fetchHistory = timeCache.wrap(readHistory, {
  name: 'time-history',
  ttl: TIME_TTL.history,
  strategy: 'network-first',
});
