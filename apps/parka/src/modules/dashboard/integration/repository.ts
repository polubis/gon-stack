import type { z } from 'zod';
import type { getFinanceSchema } from '@schemas/finance';
import type { listKnowledgeSchema } from '@schemas/knowledge';
import type { listNotificationsSchema } from '@schemas/notifications';
import type { listTimeSchema } from '@schemas/time';
import { browserTimeZone } from '@/shared/date/date';
import { addDays, todayDay } from '@/shared/period/period';
import { API_ROUTER } from '@/shared/router/routes';
import {
  OVERDUE_DAYS,
  RECENT_NOTIFICATIONS,
  WEEK_DAYS,
} from '../configuration/constraints';
import type { DashboardData, Day } from '../domain/models';
import { toFinance, toKnowledge, toNotifications, toTime } from './mappers';

type Out<TSchema extends () => z.ZodType<{ out: unknown }>> = z.infer<
  ReturnType<TSchema>
>['out'];

const read = async <TJson>(url: string, signal: AbortSignal) => {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });
  return (await response.json()) as TJson;
};

/** This month's finance summary. */
const fetchFinance = async (signal: AbortSignal) => {
  const json = await read<Out<typeof getFinanceSchema>>(
    API_ROUTER.finance({
      kind: 'month',
      from: todayDay(),
      tz: browserTimeZone(),
    }),
    signal,
  );
  if (json.code !== 200) throw new Error(json.message);
  return toFinance(json.data);
};

/** Recent overdue days, today and the coming week. */
const fetchTime = async (signal: AbortSignal) => {
  const today = todayDay() as Day;
  const json = await read<Out<typeof listTimeSchema>>(
    API_ROUTER.time({
      from: addDays(today, -OVERDUE_DAYS),
      to: addDays(today, WEEK_DAYS - 1),
      tz: browserTimeZone(),
    }),
    signal,
  );
  if (json.code !== 200) throw new Error(json.message);
  return toTime(json.data, today);
};

const fetchKnowledge = async (signal: AbortSignal) => {
  const json = await read<Out<typeof listKnowledgeSchema>>(
    API_ROUTER.knowledge(),
    signal,
  );
  if (json.code !== 200) throw new Error(json.message);
  return toKnowledge(json.data, todayDay() as Day);
};

const fetchNotifications = async (signal: AbortSignal) => {
  const json = await read<Out<typeof listNotificationsSchema>>(
    API_ROUTER.notifications({ limit: RECENT_NOTIFICATIONS }),
    signal,
  );
  if (json.code !== 200) throw new Error(json.message);
  return toNotifications(json);
};

/** Nothing else in this module fetches. One reader per widget. */
export const READERS: {
  [K in keyof DashboardData]: (
    signal: AbortSignal,
  ) => Promise<DashboardData[K]>;
} = {
  finance: fetchFinance,
  time: fetchTime,
  knowledge: fetchKnowledge,
  notifications: fetchNotifications,
};
