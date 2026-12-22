import type { RecurringScope } from '@/shared/recurring/occurrences';
import type { TriggerEvent } from '@/libs/eda';
import type {
  BacklogTask,
  Category,
  CategoryId,
  Priority,
  PriorityId,
  Recurring,
  Status,
  Task,
  TaskId,
  Template,
  TemplateId,
  TimeKind,
} from './models';

export type Event =
  | TriggerEvent<'[TRIGGER]_LOAD', { kind: TimeKind; from: string; to: string }>
  | TriggerEvent<'[TRIGGER]_CREATE_TASK', { task: Task }>
  | TriggerEvent<'[TRIGGER]_CREATE_BACKLOG_TASK', { task: BacklogTask }>
  | TriggerEvent<'[TRIGGER]_UPDATE_BACKLOG_TASK', { task: BacklogTask }>
  | TriggerEvent<
      '[TRIGGER]_MOVE_BACKLOG_TASK',
      { id: TaskId; day: string; label: string; done: boolean }
    >
  | TriggerEvent<
      '[TRIGGER]_UPDATE_TASK',
      { task: Task; message?: string; scope: RecurringScope }
    >
  | TriggerEvent<'[TRIGGER]_SEND_TASK_TO_BACKLOG', { id: TaskId }>
  | TriggerEvent<'[TRIGGER]_DELETE_TASK', { id: TaskId; scope: RecurringScope }>
  | TriggerEvent<'[TRIGGER]_CREATE_RECURRING', { recurring: Recurring }>
  | TriggerEvent<'[TRIGGER]_CREATE_CATEGORY', { category: Category }>
  | TriggerEvent<'[TRIGGER]_UPDATE_CATEGORY', { category: Category }>
  | TriggerEvent<'[TRIGGER]_DELETE_CATEGORY', { id: CategoryId }>
  | TriggerEvent<'[TRIGGER]_CREATE_PRIORITY', { priority: Priority }>
  | TriggerEvent<'[TRIGGER]_UPDATE_PRIORITY', { priority: Priority }>
  | TriggerEvent<'[TRIGGER]_DELETE_PRIORITY', { id: PriorityId }>
  | TriggerEvent<'[TRIGGER]_CREATE_TEMPLATE', { template: Template }>
  | TriggerEvent<'[TRIGGER]_UPDATE_TEMPLATE', { template: Template }>
  | TriggerEvent<'[TRIGGER]_DELETE_TEMPLATE', { id: TemplateId }>
  | TriggerEvent<'[TRIGGER]_SAVE_STATUSES', { statuses: Status[] }>
  | TriggerEvent<'[TRIGGER]_REFRESH'>
  | TriggerEvent<'[TRIGGER]_DISMISS_NOTICE'>;
