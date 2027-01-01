export const FEATURE_NAME = 'Wealth';

export const ERROR_CODES = {
  load: 'WEALTH_LOAD_FAILED',
  incomeSave: 'INCOME_SAVE_FAILED',
  incomeDelete: 'INCOME_DELETE_FAILED',
  sourceSave: 'INCOME_SOURCE_SAVE_FAILED',
  sourceDelete: 'INCOME_SOURCE_DELETE_FAILED',
  investmentSave: 'INVESTMENT_SAVE_FAILED',
  investmentDelete: 'INVESTMENT_DELETE_FAILED',
  operationSave: 'INVESTMENT_OPERATION_FAILED',
  operationDelete: 'INVESTMENT_OPERATION_DELETE_FAILED',
} as const;

/** Months the value-over-time chart covers. */
export const HISTORY_MONTHS = 12;

export const NAME_MAX_LENGTH = 60;

/** Last day of the month a monthly source may be paid on: every month has it. */
export const MAX_PAY_DAY = 28;

/** Default answer time of the in-app mock. */
export const MOCK_DELAY_MS = 600;
