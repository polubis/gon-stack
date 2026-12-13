export const EXPENSES_MANAGEMENT_E2E_IDS = [
  'expenses-management:main',
  'expenses-management:load-error',
  'expenses-management:not-found',
  'expenses-management:kind-nav',
  'expenses-management:kind-normal',
  'expenses-management:kind-recurring',
  'expenses-management:modal',
  'expenses-management:modal-close',
  'expenses-management:scanning',
  'expenses-management:scan-error',
  'expenses-management:scan-retry',
  'expenses-management:recurring-form',
  'expenses-management:recurring-name',
  'expenses-management:recurring-cost',
  'expenses-management:recurring-date',
  'expenses-management:recurring-interval',
  'expenses-management:recurring-end',
  'expenses-management:scope-note',
  'expenses-management:recurring-category',
  'expenses-management:recurring-category-manage',
  'expenses-management:no-categories',
  'expenses-management:recurring-method',
  'expenses-management:recurring-save',
  'expenses-management:toast',
] as const;

export type ExpensesManagementE2eId =
  (typeof EXPENSES_MANAGEMENT_E2E_IDS)[number];
