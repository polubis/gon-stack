import type { RecurringScope } from '@/shared/recurring/occurrences';
import type { NoticeBody } from '../domain/models';
import { notify } from './actions/notify';
import type { Registry } from './registry';
import type { Store } from './store';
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
} from '../domain/models';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  return {
    load: (kind: TimeKind, from: string, to: string) =>
      trigger('[TRIGGER]_LOAD', { kind, from, to }),
    refresh: () => trigger('[TRIGGER]_REFRESH'),
    createTask: (task: Task) => trigger('[TRIGGER]_CREATE_TASK', { task }),
    createBacklogTask: (task: BacklogTask) =>
      trigger('[TRIGGER]_CREATE_BACKLOG_TASK', { task }),
    updateBacklogTask: (task: BacklogTask) =>
      trigger('[TRIGGER]_UPDATE_BACKLOG_TASK', { task }),
    moveBacklogTask: (id: TaskId, day: string, label: string, done = false) =>
      trigger('[TRIGGER]_MOVE_BACKLOG_TASK', { id, day, label, done }),
    updateTask: (
      task: Task,
      message?: string,
      scope: RecurringScope = 'this',
    ) => trigger('[TRIGGER]_UPDATE_TASK', { task, message, scope }),
    sendTaskToBacklog: (id: TaskId) =>
      trigger('[TRIGGER]_SEND_TASK_TO_BACKLOG', { id }),
    deleteTask: (id: TaskId, scope: RecurringScope = 'this') =>
      trigger('[TRIGGER]_DELETE_TASK', { id, scope }),
    createRecurring: (recurring: Recurring) =>
      trigger('[TRIGGER]_CREATE_RECURRING', { recurring }),
    createCategory: (category: Category) =>
      trigger('[TRIGGER]_CREATE_CATEGORY', { category }),
    updateCategory: (category: Category) =>
      trigger('[TRIGGER]_UPDATE_CATEGORY', { category }),
    deleteCategory: (id: CategoryId) =>
      trigger('[TRIGGER]_DELETE_CATEGORY', { id }),
    createPriority: (priority: Priority) =>
      trigger('[TRIGGER]_CREATE_PRIORITY', { priority }),
    updatePriority: (priority: Priority) =>
      trigger('[TRIGGER]_UPDATE_PRIORITY', { priority }),
    deletePriority: (id: PriorityId) =>
      trigger('[TRIGGER]_DELETE_PRIORITY', { id }),
    createTemplate: (template: Template) =>
      trigger('[TRIGGER]_CREATE_TEMPLATE', { template }),
    updateTemplate: (template: Template) =>
      trigger('[TRIGGER]_UPDATE_TEMPLATE', { template }),
    deleteTemplate: (id: TemplateId) =>
      trigger('[TRIGGER]_DELETE_TEMPLATE', { id }),
    saveStatuses: (statuses: Status[]) =>
      trigger('[TRIGGER]_SAVE_STATUSES', { statuses }),
    notify: (notice: NoticeBody) => notify(store, notice),
    dismissNotice: () => trigger('[TRIGGER]_DISMISS_NOTICE'),
    useTasks: () => store.$tasks.use(),
    useBacklog: () => store.$backlog.use(),
    useCategories: () => store.$categories.use(),
    usePriorities: () => store.$priorities.use(),
    useTemplates: () => store.$templates.use(),
    useStatuses: () => store.$statuses.use(),
    useLoaded: () => store.$horizon.use() !== null,
    useHorizon: () => store.$horizon.use(),
    useInitializing: () => store.$initializing.use(),
    usePending: () => store.$pending.use(),
    useIsLoading: () => store.$isLoading.use(),
    useError: () => store.$error.use(),
    useNotice: () => store.$notice.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
