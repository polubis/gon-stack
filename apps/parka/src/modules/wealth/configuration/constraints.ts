export const FEATURE_NAME = 'Wealth';

export const ERROR_CODES = {
  load: 'WEALTH_LOAD_FAILED',
  incomeCreate: 'INCOME_CREATE_FAILED',
  investmentCreate: 'INVESTMENT_CREATE_FAILED',
  operationCreate: 'INVESTMENT_OPERATION_FAILED',
} as const;

/** Months the value-over-time chart and the cash-flow chart cover. */
export const HISTORY_MONTHS = 12;
export const FLOW_MONTHS = 6;

/** Days ahead within which an expected income counts as "soon". */
export const SOON_DAYS = 7;
