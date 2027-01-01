import type { TaskEvent, TriggerEvent } from '@/libs/eda';
import type {
  Income,
  IncomeSource,
  Investment,
  InvestmentId,
  Operation,
} from './models';

export type Event =
  | TriggerEvent<'[TRIGGER]_LOAD'>
  | TaskEvent<'[TASK]_LOAD'>
  | TriggerEvent<
      '[TRIGGER]_CREATE_INCOME',
      { income: Income; source: IncomeSource | null }
    >
  | TriggerEvent<'[TRIGGER]_CREATE_INVESTMENT', { investment: Investment }>
  | TriggerEvent<
      '[TRIGGER]_ADD_OPERATION',
      { investmentId: InvestmentId; operation: Operation }
    >
  | TriggerEvent<'[TRIGGER]_DISMISS_NOTICE'>;
