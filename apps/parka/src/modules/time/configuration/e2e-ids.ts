export const TIME_E2E_IDS = [
  'time:day',
  'time:week',
  'time:month',
  'time:year',
  'time:custom',
  'time:main',
  'time:day-toggle',
  'time:day-tile:regular',
  'time:day-tile:recurring',
  'time:tile-skeleton',
  'time:tile-empty:regular',
  'time:tile-empty:recurring',
  'time:tile-clear-filters',
  'time:tile-add:regular',
  'time:tile-add:recurring',
  'time:toast',
  'time:load-error',
  'time:empty',
  'time:skeleton',
  'time:stats',
  'time:stats-status',
  'time:summary',
  'time:stats-skeleton',
  'time:stats-empty',
  'time:stats-completion',
  'time:stats-total',
  'time:stats-per-day',
  'time:stats-overdue',
  'time:stats-active',
  'time:stats-active-empty',
  'time:stats-backlog',
  'time:stats-moves',
  'time:stats-moves-total',
  'time:stats-moves-tasks',
  'time:filters-open',
  'time:filters-drawer',
  'time:filter-direction',
  'time:filters-clear',
  'time:filters-apply',
  'time:filter-query',
  'time:empty-filters',
  'time:empty-clear-filters',
  'time:task-dialog',
  'time:task-save',
  'time:task-delete',
  'time:task-device',
  'time:task-row-device',
  'time:recurring-mark',
  'time:recurring-interval',
  'time:recurring-end-notice',
  'time:recurring-end',
  'time:delete-dialog',
  'time:move-dialog',
  'time:move-date',
  'time:move-confirm',
  'time:delete-confirm',
  'time:category-dialog',
  'time:category-save',
  'time:category-delete',
  'time:category-manage',
  'time:priorities-dialog',
  'time:priority-delete',
  'time:priority-manage',
  'time:priority-save',
  'time:priority-dialog',
  'time:categories-dialog',
  'time:add-menu',
  'time:backlog-open',
  'time:backlog-dialog',
  'time:backlog-add',
  'time:backlog-empty',
  'time:backlog-no-results',
  'time:backlog-filters-note',
  'time:period-dialog',
  'time:period-filters-note',
  'time:period-empty',
  'time:period-no-results',
  'time:period-add',
  'time:backlog-skeleton',
  'time:backlog-form',
  'time:backlog-save',
  'time:form-icons',
  'time:form-icon-search',
  'time:form-icon-groups',
  'time:form-color',
  'time:description-field',
  'time:description-expand',
  'time:description-editor',
  'time:task-details',
  'time:task-details-edit',
  'time:task-details-key',
  'time:description-full',
  'time:attachments',
  'time:attachments-skeleton',
  'time:attachments-error',
  'time:attachment-add',
  'time:attachment-input',
  'time:attachment-viewer',
  'time:attachment-trim',
  'time:comments',
  'time:comments-skeleton',
  'time:comments-error',
  'time:comments-empty',
  'time:comment-add',
  'time:comments-more',
  'time:attachments-more',
  'time:comment-form',
  'time:comment-input',
  'time:comment-save',
  'time:comment-cancel',
  'time:history',
  'time:history-toggle',
  'time:history-skeleton',
  'time:history-error',
  'time:history-empty',
  'time:statuses-dialog',
  'time:statuses-save',
  'time:status-add',
  'time:task-status',
  'time:category-select',
  'time:priority-select',
  'time:templates-dialog',
  'time:template-dialog',
  'time:template-name',
  'time:template-save',
  'time:template-delete',
  'time:template-manage',
  'time:template-select',
  'time:add-trigger',
  'time:add-fab',
  'time:empty-add',
  'time:task-name',
  'time:task-cancel',
  'time:recurring-toggle',
  'time:backlog-name',
  'time:description-input',
  'time:attachment-media',
  'time:trim-start',
  'time:trim-length',
  'time:trim-loading',
  'time:trim-save',
] as const;

export type TimeDynamicE2eId =
  | `time:form-icon:${string}`
  | `time:form-color-option:${string}`
  | `time:day-empty:${string}`
  | `time:day-filtered:${string}`
  | `time:day-clear-filters:${string}`
  | `time:grid-filtered:${string}`
  | `time:grid-clear-filters:${string}`
  | `time:add-day:${string}`
  | `time:range-day:${string}`
  | `time:task:${string | number}`
  | `time:task-group:${string}`
  | `time:task-list:${string}`
  | `time:task-key:${string | number}`
  | `time:task-advance:${string | number}`
  | `time:task-step:${string | number}`
  | `time:task-info:${string | number}`
  | `time:task-edit:${string | number}`
  | `time:task-duplicate:${string | number}`
  | `time:task-move-today:${string | number}`
  | `time:task-move:${string | number}`
  | `time:task-backlog:${string | number}`
  | `time:task-delete:${string | number}`
  | `time:task-more:${string | number}`
  | `time:move-option:${string}`
  | `time:attachment:${string}`
  | `time:attachment-thumb:${string}`
  | `time:attachment-delete:${string}`
  | `time:comment:${string}`
  | `time:comment-avatar:${string}`
  | `time:comment-author:${string}`
  | `time:comment-time:${string}`
  | `time:comment-edit:${string}`
  | `time:comment-delete:${string}`
  | `time:history-entry:${string}`
  | `time:status-name:${string}`
  | `time:status-delete:${string}`
  | `time:add-option:${string}`
  | `time:modal-close:${string}`
  | `time:month-day:${string}`
  | `time:year-month:${number}`
  | `time:month-open:${string}`
  | `time:year-open:${number}`
  | `time:period-day:${string}`
  | `time:attachment-link:${string}`;

export type TimeE2eId = (typeof TIME_E2E_IDS)[number] | TimeDynamicE2eId;
