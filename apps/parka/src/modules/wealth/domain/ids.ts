import type {
  IncomeId,
  IncomeSourceId,
  InvestmentId,
  OperationId,
} from './models';

const randomPart = (): string => crypto.randomUUID();

export const newIncomeId = (): IncomeId => `income-${randomPart()}` as IncomeId;

export const newIncomeSourceId = (): IncomeSourceId =>
  `source-${randomPart()}` as IncomeSourceId;

export const newInvestmentId = (): InvestmentId =>
  `investment-${randomPart()}` as InvestmentId;

export const newOperationId = (): OperationId =>
  `op-${randomPart()}` as OperationId;

export const newTicket = (): string => randomPart();
