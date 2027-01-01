import { useMemo } from 'react';
import { todayDay } from '@/shared/period/period';
import { expectedIn, incomesIn, summarizeIncome } from '../domain/income';
import { portfolioHistory, summarizePortfolio } from '../domain/portfolio';
import type { Registry } from './registry';
import type { Store } from './store';
import type {
  Income,
  IncomeSource,
  Investment,
  InvestmentId,
  Operation,
  Period,
} from '../domain/models';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  /** The period by value: a new `Period` object of the same range (every render makes one) recomputes nothing. */
  const usePeriodMemo = <T>(
    period: Period,
    compute: (today: string) => T,
    deps: unknown[],
  ): T => {
    const key = `${period.kind}|${period.from}|${period.to}`;
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the period; `deps` are the inputs `compute` closes over.
    return useMemo(() => compute(todayDay()), [key, ...deps]);
  };

  return {
    load: () => trigger('[TRIGGER]_LOAD'),
    /** Retry after a failed load. */
    reload: () => {
      store.$ready.set(false);
      trigger('[TRIGGER]_LOAD');
    },
    createIncome: (income: Income, source: IncomeSource | null = null) =>
      trigger('[TRIGGER]_CREATE_INCOME', { income, source }),
    createInvestment: (investment: Investment) =>
      trigger('[TRIGGER]_CREATE_INVESTMENT', { investment }),
    addOperation: (investmentId: InvestmentId, operation: Operation) =>
      trigger('[TRIGGER]_ADD_OPERATION', { investmentId, operation }),
    dismissNotice: () => trigger('[TRIGGER]_DISMISS_NOTICE'),
    useReady: () => store.$ready.use(),
    useLoading: () => store.$loading.use(),
    useError: () => store.$error.use(),
    useNotice: () => store.$notice.use(),
    useSources: () => store.$sources.use(),
    useInvestments: () => store.$investments.use(),
    useIncomesIn: (period: Period) => {
      const incomes = store.$incomes.use();
      return usePeriodMemo(period, () => incomesIn(incomes, period), [incomes]);
    },
    useExpected: (period: Period) => {
      const sources = store.$sources.use();
      const incomes = store.$incomes.use();
      return usePeriodMemo(
        period,
        (today) => expectedIn(sources, incomes, period, today),
        [sources, incomes],
      );
    },
    useIncomeSummary: (period: Period) => {
      const sources = store.$sources.use();
      const incomes = store.$incomes.use();
      return usePeriodMemo(
        period,
        (today) => summarizeIncome(sources, incomes, period, today),
        [sources, incomes],
      );
    },
    /** Received income per `YYYY-MM`, for the cash-flow chart. */
    useIncomeByMonth: () => {
      const incomes = store.$incomes.use();
      return useMemo(() => {
        const byMonth = new Map<string, number>();
        for (const i of incomes)
          byMonth.set(
            i.date.slice(0, 7),
            (byMonth.get(i.date.slice(0, 7)) ?? 0) + i.amount,
          );
        return byMonth;
      }, [incomes]);
    },
    usePortfolio: (period: Period) => {
      const investments = store.$investments.use();
      return usePeriodMemo(
        period,
        (today) => summarizePortfolio(investments, period, today),
        [investments],
      );
    },
    useHistory: (day: string, months: number) => {
      const investments = store.$investments.use();
      return useMemo(
        () => portfolioHistory(investments, day, months),
        [investments, day, months],
      );
    },
  };
};

export type Facade = ReturnType<typeof createFacade>;
