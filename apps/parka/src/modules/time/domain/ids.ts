import type {
  CategoryId,
  PriorityId,
  RecurringId,
  StatusId,
  TaskId,
  TemplateId,
} from './models';

/** Client-generated ids, valid for the server (`min(1)`). */
export const newTaskId = (): TaskId => `task-${crypto.randomUUID()}` as TaskId;

export const newCategoryId = (): CategoryId =>
  `tcat-${crypto.randomUUID()}` as CategoryId;

export const newPriorityId = (): PriorityId =>
  `tprio-${crypto.randomUUID()}` as PriorityId;

export const newRecurringId = (): RecurringId =>
  `trec-${crypto.randomUUID()}` as RecurringId;

export const newStatusId = (): StatusId =>
  `tstatus-${crypto.randomUUID()}` as StatusId;

export const newTemplateId = (): TemplateId =>
  `ttpl-${crypto.randomUUID()}` as TemplateId;
