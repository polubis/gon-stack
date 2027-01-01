import { useMemo } from 'react';
import { todayDay } from '@/shared/period/period';
import { applyChange } from '../domain/changes';
import { newTicket } from '../domain/ids';
import { expectedIn, incomesIn, summarizeIncome } from '../domain/income';
import { portfolioHistory, summarizePortfolio } from '../domain/portfolio';
import type { Registry } from './registry';
import type { Store } from './store';
import type { Change, Period, WealthData } from '../domain/models';

/** How a write sent by a form is going. */
export type SaveStatus = 'idle' | 'pending' | 'saved' | 'failed';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  /** Confirmed data with the pending writes on top. */
  const useData = (): WealthData => {
    const data = store.$data.use();
    const pending = store.$pending.use();
    const held = store.$held.use();
    return useMemo(
      () =>
        pending
          .filter((write) => !held.includes(write.ticket))
          .reduce((all, write) => applyChange(all, write.change), data),
      [data, pending, held],
    );
  };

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
    /** Sends a write. `held` keeps it off the lists until `release`. */
    commit: (change: Change, held = false): string => {
      const ticket = newTicket();
      if (held) store.$held.set([...store.$held.get(), ticket]);
      trigger('[TRIGGER]_COMMIT', { ticket, change });
      return ticket;
    },
    release: (ticket: string) =>
      store.$held.set(store.$held.get().filter((t) => t !== ticket)),
    dismissNotice: () => trigger('[TRIGGER]_DISMISS_NOTICE'),
    useStatus: (ticket: string | null): SaveStatus => {
      const pending = store.$pending.use();
      const failed = store.$failed.use();
      if (ticket === null) return 'idle';
      if (pending.some((write) => write.ticket === ticket)) return 'pending';
      return failed.includes(ticket) ? 'failed' : 'saved';
    },
    useReady: () => store.$ready.use(),
    useLoading: () => store.$loading.use(),
    useError: () => store.$error.use(),
    useNotice: () => store.$notice.use(),
    useData,
    useIncomesIn: (period: Period) => {
      const { incomes } = useData();
      return usePeriodMemo(period, () => incomesIn(incomes, period), [incomes]);
    },
    useExpected: (period: Period) => {
      const { sources, incomes } = useData();
      return usePeriodMemo(
        period,
        (today) => expectedIn(sources, incomes, period, today),
        [sources, incomes],
      );
    },
    useIncomeSummary: (period: Period) => {
      const { sources, incomes } = useData();
      return usePeriodMemo(
        period,
        (today) => summarizeIncome(sources, incomes, period, today),
        [sources, incomes],
      );
    },
    usePortfolio: (period: Period) => {
      const { investments } = useData();
      return usePeriodMemo(
        period,
        (today) => summarizePortfolio(investments, period, today),
        [investments],
      );
    },
    useHistory: (day: string, months: number) => {
      const { investments } = useData();
      return useMemo(
        () => portfolioHistory(investments, day, months),
        [investments, day, months],
      );
    },
  };
};

export type Facade = ReturnType<typeof createFacade>;
