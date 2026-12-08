import type { Brand } from '@repo/type-beast/brand';

export type Day = Brand<string, 'Day'>;

export type WidgetKey = 'finance' | 'time' | 'knowledge' | 'notifications';

/** One widget's own load state: widgets never wait for nor break each other. */
export type Resource<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

export type CategoryShare = {
  name: string;
  color: string;
  amount: number;
  pct: number;
};

export type FinanceSnapshot = {
  userName: string;
  total: number;
  /** Percent vs the previous month. */
  change: number;
  transactions: number;
  dailyAverage: number;
  monthlyLimit: number | null;
  topCategories: CategoryShare[];
};

export type TaskLine = {
  id: string;
  title: string;
  /** `HH:MM`; `null` lasts the whole day. */
  at: string | null;
  color: string;
  done: boolean;
};

export type DayLoad = {
  day: Day;
  total: number;
  done: number;
};

export type TimeSnapshot = {
  todayTotal: number;
  todayDone: number;
  /** Open tasks of today, timed first by hour. */
  todayOpen: TaskLine[];
  overdue: number;
  backlog: number;
  week: DayLoad[];
};

export type FocusTopic = {
  id: string;
  title: string;
  studyDay: Day | null;
  reelCount: number;
  doneCount: number;
};

export type KnowledgeSnapshot = {
  topics: number;
  doneTopics: number;
  startedTopics: number;
  reels: number;
  doneReels: number;
  focus: FocusTopic[];
};

export type NotificationLine = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
};

export type NotificationsSnapshot = {
  unread: number;
  recent: NotificationLine[];
};

export type DashboardData = {
  finance: FinanceSnapshot;
  time: TimeSnapshot;
  knowledge: KnowledgeSnapshot;
  notifications: NotificationsSnapshot;
};
