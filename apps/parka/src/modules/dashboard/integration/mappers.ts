import type { z } from 'zod';
import type { getFinanceSchema } from '@schemas/finance';
import type { listKnowledgeSchema } from '@schemas/knowledge';
import type { listNotificationsSchema } from '@schemas/notifications';
import type { listTimeSchema } from '@schemas/time';
import { categoryLabel } from '@/shared/i18n/category-label';
import { addDays } from '@/shared/period/period';
import type { InferOut } from '@/shared/server-contracts/extraction';
import {
  FOCUS_TOPICS,
  RECENT_NOTIFICATIONS,
  TODAY_TASKS,
  TOP_CATEGORIES,
  WEEK_DAYS,
} from '../configuration/constraints';
import type {
  Day,
  FinanceSnapshot,
  KnowledgeSnapshot,
  NotificationsSnapshot,
  TimeSnapshot,
} from '../domain/models';

type FinanceDto = InferOut<
  z.infer<ReturnType<typeof getFinanceSchema>>['out'],
  200
>['data'];

type TimeDto = InferOut<
  z.infer<ReturnType<typeof listTimeSchema>>['out'],
  200
>['data'];

type KnowledgeDto = InferOut<
  z.infer<ReturnType<typeof listKnowledgeSchema>>['out'],
  200
>['data'];

type NotificationsDto = InferOut<
  z.infer<ReturnType<typeof listNotificationsSchema>>['out'],
  200
>;

/** Whole-day tasks first, then by hour. */
const byHour = (a: string | null, b: string | null): number =>
  (a ?? '') < (b ?? '') ? -1 : (a ?? '') > (b ?? '') ? 1 : 0;

export const toFinance = (dto: FinanceDto): FinanceSnapshot => ({
  userName: dto.userName,
  total: dto.total,
  change: dto.change,
  transactions: dto.transactions,
  dailyAverage: dto.dailyAverage,
  monthlyLimit: dto.monthlyLimit,
  topCategories: [...dto.categories]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, TOP_CATEGORIES)
    .map((c) => ({
      name: categoryLabel(c.name),
      color: c.color,
      amount: c.amount,
      pct: c.pct,
    })),
});

export const toTime = (dto: TimeDto, today: Day): TimeSnapshot => {
  const colorOf = new Map(dto.categories.map((c) => [c.id, c.color]));
  const todays = dto.tasks.filter((t) => t.day === today);
  const week = Array.from({ length: WEEK_DAYS }, (_, i) => {
    const day = addDays(today, i) as Day;
    const tasks = dto.tasks.filter((t) => t.day === day);
    return {
      day,
      total: tasks.length,
      done: tasks.filter((t) => t.done).length,
    };
  });
  return {
    todayTotal: todays.length,
    todayDone: todays.filter((t) => t.done).length,
    todayOpen: todays
      .filter((t) => !t.done)
      .sort((a, b) => byHour(a.at, b.at))
      .slice(0, TODAY_TASKS)
      .map((t) => ({
        id: t.id,
        title: t.title,
        at: t.at,
        color: colorOf.get(t.categoryId) ?? '',
        done: t.done,
      })),
    overdue: dto.tasks.filter((t) => t.day < today && !t.done).length,
    backlog: dto.backlog.length,
    week,
  };
};

export const toKnowledge = (
  dto: KnowledgeDto,
  today: Day,
): KnowledgeSnapshot => ({
  topics: dto.summary.topics,
  doneTopics: dto.summary.doneTopics,
  startedTopics: dto.summary.startedTopics,
  reels: dto.summary.reels,
  doneReels: dto.summary.doneReels,
  // Planned from today on first (soonest first), then the started ones.
  focus: dto.topics
    .filter((t) => t.doneCount < t.reelCount)
    .filter(
      (t) => (t.studyDay !== null && t.studyDay >= today) || t.doneCount > 0,
    )
    .sort((a, b) =>
      (a.studyDay ?? '9999') === (b.studyDay ?? '9999')
        ? b.doneCount / b.reelCount - a.doneCount / a.reelCount
        : (a.studyDay ?? '9999') < (b.studyDay ?? '9999')
          ? -1
          : 1,
    )
    .slice(0, FOCUS_TOPICS)
    .map((t) => ({
      id: t.id,
      title: t.title,
      studyDay: t.studyDay as Day | null,
      reelCount: t.reelCount,
      doneCount: t.doneCount,
    })),
});

export const toNotifications = (
  dto: NotificationsDto,
): NotificationsSnapshot => ({
  unread: dto.unread,
  recent: dto.data.slice(0, RECENT_NOTIFICATIONS).map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    createdAt: n.createdAt,
    read: n.read,
  })),
});
