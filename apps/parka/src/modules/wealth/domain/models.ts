import type { Brand } from '@repo/type-beast/brand';

export type { Period } from '@/shared/period/period';
export type IncomeId = Brand<string, 'IncomeId'>;
export type IncomeSourceId = Brand<string, 'IncomeSourceId'>;
export type InvestmentId = Brand<string, 'InvestmentId'>;
export type OperationId = Brand<string, 'OperationId'>;

export type IncomeKind =
  'salary' | 'freelance' | 'rental' | 'benefit' | 'other';

/** Money that arrives every month (salary, rent): what is expected. */
export type IncomeSource = {
  id: IncomeSourceId;
  name: string;
  kind: IncomeKind;
  /** Expected amount of one payment. */
  amount: number;
  /** Day of the month it is paid on, 1-28. */
  dayOfMonth: number;
  /** `YYYY-MM`: first month it is expected. */
  startMonth: string;
  active: boolean;
};

/** Money that arrived: what was received. */
export type Income = {
  id: IncomeId;
  name: string;
  kind: IncomeKind;
  amount: number;
  /** `YYYY-MM-DD`. */
  date: string;
  /** Source it pays; `null` for a one-off income. */
  sourceId: IncomeSourceId | null;
};

export type InvestmentKind =
  'etf' | 'stocks' | 'bonds' | 'deposit' | 'retirement' | 'crypto';

/** Money put in, or what the whole position was worth on a day. */
export type Operation =
  | { id: OperationId; type: 'contribution'; date: string; amount: number }
  | { id: OperationId; type: 'valuation'; date: string; value: number };

/** A position: paid in over time, valued from time to time. */
export type Investment = {
  id: InvestmentId;
  name: string;
  kind: InvestmentKind;
  operations: Operation[];
};

/** Status of one expected payment of a source. */
export type ExpectedStatus = 'received' | 'overdue' | 'upcoming';

export type Expected = {
  source: IncomeSource;
  /** `YYYY-MM-DD` it is expected on. */
  date: string;
  status: ExpectedStatus;
  /** What actually came; `null` until received. */
  received: Income | null;
};

export type NoticeBody =
  | { tone: 'success'; message: string }
  | {
      tone: 'error';
      title: string;
      code: string;
      description: string;
      retry?: () => void;
    };

export type Notice = { id: number } & NoticeBody;

export type WealthData = {
  sources: IncomeSource[];
  incomes: Income[];
  investments: Investment[];
};
