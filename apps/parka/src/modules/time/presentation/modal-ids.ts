import type {
  CategoryId,
  PriorityId,
  TaskId,
  TemplateId,
} from '../domain/models';
import type { DayTile } from '../domain/schedule';

/** URL ids of the time modals (see `shared/router/modal-stack`). */
export const NEW_TASK_MODAL = 'task-new';
export const NEW_RECURRING_TASK_MODAL = 'task-new-recurring';

const PERIOD_PREFIX = 'period:';

/**
 * List of the tasks of a day, a month, any span (`from`, `to` inclusive);
 * `tile` keeps only the tasks of one day view tile.
 */
export const periodModal = (from: string, to: string, tile?: DayTile): string =>
  `${PERIOD_PREFIX}${from}_${to}${tile ? `_${tile}` : ''}`;

export const periodOfModal = (
  modal: string,
): { from: string; to: string; tile?: DayTile } | null => {
  if (!modal.startsWith(PERIOD_PREFIX)) return null;
  const [from, to, tile] = modal.slice(PERIOD_PREFIX.length).split('_');
  if (!from || !to) return null;
  return tile === 'regular' || tile === 'recurring'
    ? { from, to, tile }
    : { from, to };
};

export const BACKLOG_MODAL = 'backlog';
export const NEW_BACKLOG_MODAL = 'backlog-new';

/** Side panel with the filters and sorting of the task lists. */
export const FILTERS_MODAL = 'filters';

/** Fullscreen editor of a task description, stacked over the task form. */
export const DESCRIPTION_EDITOR_MODAL = 'description-editor';

export const NEW_CATEGORY_MODAL = 'category-new';
export const NEW_PRIORITY_MODAL = 'priority-new';
export const CATEGORIES_MODAL = 'categories';
export const PRIORITIES_MODAL = 'priorities';
export const STATUSES_MODAL = 'statuses';
export const TEMPLATES_MODAL = 'templates';
export const NEW_TEMPLATE_MODAL = 'template-new';

const EDIT_CATEGORY_PREFIX = 'category-edit:';
const DELETE_CATEGORY_PREFIX = 'category-delete:';
const EDIT_TEMPLATE_PREFIX = 'template-edit:';
const DELETE_TEMPLATE_PREFIX = 'template-delete:';
const EDIT_PRIORITY_PREFIX = 'priority-edit:';
const DELETE_PRIORITY_PREFIX = 'priority-delete:';
const NEW_TASK_ON_PREFIX = 'task-new:';
const EDIT_BACKLOG_PREFIX = 'backlog-edit:';
const EDIT_PREFIX = 'task-edit:';
const DELETE_PREFIX = 'task-delete:';
const VIEW_PREFIX = 'task-view:';
const DUPLICATE_PREFIX = 'task-duplicate:';
const MOVE_PREFIX = 'task-move:';

/** Add-task form with the day already filled in. */
export const newTaskOnModal = (day: string): string =>
  `${NEW_TASK_ON_PREFIX}${day}`;

export const newTaskDayOf = (modal: string): string | null =>
  modal.startsWith(NEW_TASK_ON_PREFIX)
    ? modal.slice(NEW_TASK_ON_PREFIX.length)
    : null;

export const editTaskModal = (id: TaskId): string => `${EDIT_PREFIX}${id}`;

/** Add form (task or backlog task) prefilled from an existing one. */
export const duplicateTaskModal = (id: TaskId): string =>
  `${DUPLICATE_PREFIX}${id}`;

export const duplicatedIdOf = (modal: string): TaskId | null =>
  modal.startsWith(DUPLICATE_PREFIX)
    ? (modal.slice(DUPLICATE_PREFIX.length) as TaskId)
    : null;

/** Choice of where to move a task or backlog task. */
export const moveTaskModal = (id: TaskId): string => `${MOVE_PREFIX}${id}`;

export const movedIdOf = (modal: string): TaskId | null =>
  modal.startsWith(MOVE_PREFIX)
    ? (modal.slice(MOVE_PREFIX.length) as TaskId)
    : null;

export const deleteTaskModal = (id: TaskId): string => `${DELETE_PREFIX}${id}`;

export const editBacklogModal = (id: TaskId): string =>
  `${EDIT_BACKLOG_PREFIX}${id}`;

export const editedBacklogIdOf = (modal: string): TaskId | null =>
  modal.startsWith(EDIT_BACKLOG_PREFIX)
    ? (modal.slice(EDIT_BACKLOG_PREFIX.length) as TaskId)
    : null;

export const editedIdOf = (modal: string): TaskId | null =>
  modal.startsWith(EDIT_PREFIX)
    ? (modal.slice(EDIT_PREFIX.length) as TaskId)
    : null;

export const deletedIdOf = (modal: string): TaskId | null =>
  modal.startsWith(DELETE_PREFIX)
    ? (modal.slice(DELETE_PREFIX.length) as TaskId)
    : null;

/** Read-only details of a task or backlog task. */
export const viewTaskModal = (id: TaskId): string => `${VIEW_PREFIX}${id}`;

export const viewedIdOf = (modal: string): TaskId | null =>
  modal.startsWith(VIEW_PREFIX)
    ? (modal.slice(VIEW_PREFIX.length) as TaskId)
    : null;

export const editCategoryModal = (id: CategoryId): string =>
  `${EDIT_CATEGORY_PREFIX}${id}`;

export const editedCategoryIdOf = (modal: string): CategoryId | null =>
  modal.startsWith(EDIT_CATEGORY_PREFIX)
    ? (modal.slice(EDIT_CATEGORY_PREFIX.length) as CategoryId)
    : null;

export const deleteCategoryModal = (id: CategoryId): string =>
  `${DELETE_CATEGORY_PREFIX}${id}`;

export const deletedCategoryIdOf = (modal: string): CategoryId | null =>
  modal.startsWith(DELETE_CATEGORY_PREFIX)
    ? (modal.slice(DELETE_CATEGORY_PREFIX.length) as CategoryId)
    : null;

const DELETE_ATTACHMENT_PREFIX = 'attachment-delete:';

export const deleteAttachmentModal = (id: string): string =>
  `${DELETE_ATTACHMENT_PREFIX}${id}`;

export const deletedAttachmentIdOf = (modal: string): string | null =>
  modal.startsWith(DELETE_ATTACHMENT_PREFIX)
    ? modal.slice(DELETE_ATTACHMENT_PREFIX.length)
    : null;

const VIEW_ATTACHMENT_PREFIX = 'attachment-view:';

/** Full-screen view of an image or video attachment. */
export const viewAttachmentModal = (id: string): string =>
  `${VIEW_ATTACHMENT_PREFIX}${id}`;

export const viewedAttachmentIdOf = (modal: string): string | null =>
  modal.startsWith(VIEW_ATTACHMENT_PREFIX)
    ? modal.slice(VIEW_ATTACHMENT_PREFIX.length)
    : null;

const DELETE_COMMENT_PREFIX = 'comment-delete:';

export const deleteCommentModal = (id: string): string =>
  `${DELETE_COMMENT_PREFIX}${id}`;

export const deletedCommentIdOf = (modal: string): string | null =>
  modal.startsWith(DELETE_COMMENT_PREFIX)
    ? modal.slice(DELETE_COMMENT_PREFIX.length)
    : null;

/** Trim step shown after a video is picked (the file itself lives in state). */
export const TRIM_ATTACHMENT_MODAL = 'attachment-trim';

export const editPriorityModal = (id: PriorityId): string =>
  `${EDIT_PRIORITY_PREFIX}${id}`;

export const editedPriorityIdOf = (modal: string): PriorityId | null =>
  modal.startsWith(EDIT_PRIORITY_PREFIX)
    ? (modal.slice(EDIT_PRIORITY_PREFIX.length) as PriorityId)
    : null;

export const deletePriorityModal = (id: PriorityId): string =>
  `${DELETE_PRIORITY_PREFIX}${id}`;

export const deletedPriorityIdOf = (modal: string): PriorityId | null =>
  modal.startsWith(DELETE_PRIORITY_PREFIX)
    ? (modal.slice(DELETE_PRIORITY_PREFIX.length) as PriorityId)
    : null;

export const editTemplateModal = (id: TemplateId): string =>
  `${EDIT_TEMPLATE_PREFIX}${id}`;

export const editedTemplateIdOf = (modal: string): TemplateId | null =>
  modal.startsWith(EDIT_TEMPLATE_PREFIX)
    ? (modal.slice(EDIT_TEMPLATE_PREFIX.length) as TemplateId)
    : null;

export const deleteTemplateModal = (id: TemplateId): string =>
  `${DELETE_TEMPLATE_PREFIX}${id}`;

export const deletedTemplateIdOf = (modal: string): TemplateId | null =>
  modal.startsWith(DELETE_TEMPLATE_PREFIX)
    ? (modal.slice(DELETE_TEMPLATE_PREFIX.length) as TemplateId)
    : null;
