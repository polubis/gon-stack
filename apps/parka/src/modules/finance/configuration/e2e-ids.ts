export const FINANCE_E2E_IDS = [
  'finance:main',
  'finance:total',
  'finance:change',
  'finance:daily-average',
  'finance:transactions',
  'finance:limit-left',
  'finance:expenses',
  'finance:expenses-empty',
  'finance:expense-empty-new',
  'finance:categories-empty',
  'finance:chart-empty',
  'finance:limits-empty',
  'finance:summary-error',
  'finance:limits',
  'finance:limit-total',
  'finance:limit-total-new',
  'finance:limit-total-set',
  'finance:limit-list',
  'finance:limit-new',
  'finance:category-new',
  'finance:categories-manage',
  'finance:categories-toggle',
  'finance:categories-dialog',
  'finance:expenses-toggle',
  'finance:expenses-dialog',
  'finance:bucket-dialog',
  'finance:bucket-filters-note',
  'finance:bucket-filters-reset',
  'finance:bucket-empty',
  'finance:bucket-no-results',
  'finance:bucket-close',
  'finance:limit-form',
  'finance:limit-form-category',
  'finance:limit-form-amount',
  'finance:limit-form-save',
  'finance:limit-delete',
  'finance:limit-form-alert-at',
  'finance:limits-manage',
  'finance:limits-dialog',
  'finance:limits-dialog-empty',
  'finance:limits-dialog-list',
  'finance:limits-dialog-add',
  'finance:limit-dialog',
  'finance:recurring-dialog',
  'finance:recurring-detail',
  'finance:expense-new',
  'finance:expense-fab',
  'finance:add-menu',
  'finance:section-indicator',
  'finance:recurring-form',
  'finance:recurring-form-name',
  'finance:recurring-form-cost',
  'finance:recurring-form-date',
  'finance:recurring-form-interval',
  'finance:recurring-form-end',
  'finance:recurring-form-category',
  'finance:recurring-form-method',
  'finance:recurring-form-save',
  'finance:recurring-delete',
  'finance:toast',
  'finance:detail',
  'finance:detail-device-name',
  'finance:edit',
  'finance:delete',
  'finance:delete-dialog',
  'finance:delete-scope',
  'finance:delete-confirm',
  'finance:scope-note',
  'finance:upcoming-badge',
  'finance:recurring-mark',
  'finance:recurring-mark-upcoming',
  'finance:limit-link',
  'finance:filter-row',
  'finance:filters-open',
  'finance:period',
  'finance:filters-drawer',
  'finance:modal-close:filters',
  'finance:filter-query',
  'finance:filter-direction',
  'finance:filters-clear',
  'finance:filters-apply',
  'finance:filters-reset',
] as const;

export type FinanceDynamicE2eId =
  | `finance:expense:${string | number}`
  | `finance:expense-day:${string}`
  | `finance:chart-bucket:${number}`
  | `finance:expense-more:${string | number}`
  | `finance:expense-duplicate:${string | number}`
  | `finance:expense-move-today:${string | number}`
  | `finance:upcoming:${string}`
  | `finance:limit-edit:${string | number}`
  | `finance:filter:${string | number}`
  | `finance:expense-device-name:${string}`
  | `finance:add-option:${string}`
  | `finance:dialog-close:${string}`
  | `finance:section:${string}`;

export type FinanceE2eId =
  (typeof FINANCE_E2E_IDS)[number] | FinanceDynamicE2eId;
