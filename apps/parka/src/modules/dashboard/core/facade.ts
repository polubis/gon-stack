import { useMemo } from 'react';
import { browserTimeZone } from '@/shared/date/date';
import { todayDay } from '@/shared/period/period';
import { useSortedCategories } from '@/shared/expense-category/sorted';
import { summarizePeriod } from '../domain/summary';
import type { RecurringScope } from '@/shared/recurring/occurrences';
import type { Registry } from './registry';
import type { Store } from './store';
import type {
  Expense,
  ExpenseId,
  Limit,
  LimitId,
  Period,
  Recurring,
  RecurringId,
} from '../domain/models';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  /** Null until the reads landed (or without a period): then nothing to count. */
  const useSummary = (period: Period | null) => {
    const ready = store.$ready.use();
    const expenses = store.$expenses.use();
    const categories = store.$categories.use();
    const limits = store.$limits.use();
    return useMemo(
      () =>
        ready && period
          ? summarizePeriod({
              expenses,
              categories,
              limits,
              period,
              today: todayDay(),
              timeZone: browserTimeZone(),
            })
          : null,
      [ready, period, expenses, categories, limits],
    );
  };

  return {
    load: (period: Period) => trigger('[TRIGGER]_LOAD', { period }),
    refresh: () => trigger('[TRIGGER]_REFRESH'),
    updateExpense: (expense: Expense, period: Period) =>
      trigger('[TRIGGER]_UPDATE_EXPENSE', { expense, period }),
    removeExpense: (
      id: ExpenseId,
      period: Period,
      scope: RecurringScope = 'this',
    ) => trigger('[TRIGGER]_DELETE_EXPENSE', { id, period, scope }),
    createLimit: (limit: Limit) => trigger('[TRIGGER]_CREATE_LIMIT', { limit }),
    updateLimit: (limit: Limit) => trigger('[TRIGGER]_UPDATE_LIMIT', { limit }),
    removeLimit: (id: LimitId) => trigger('[TRIGGER]_DELETE_LIMIT', { id }),
    updateRecurring: (
      recurring: Recurring,
      period: Period,
      scope: RecurringScope,
      occurrenceDate: string,
    ) =>
      trigger('[TRIGGER]_UPDATE_RECURRING', {
        recurring,
        period,
        scope,
        occurrenceDate,
      }),
    removeRecurring: (
      id: RecurringId,
      period: Period,
      scope: RecurringScope,
      occurrenceDate: string,
    ) =>
      trigger('[TRIGGER]_DELETE_RECURRING', {
        id,
        period,
        scope,
        occurrenceDate,
      }),
    dismissNotice: () => trigger('[TRIGGER]_DISMISS_NOTICE'),
    useInitialized: () => store.$initialized.use(),
    useLoading: () => store.$loading.use(),
    useError: () => store.$error.use(),
    useData: () => useSummary(store.$period.use()),
    /** Summary of any period from what is loaded: neighbours need no read. */
    useSummaryOf: (period: Period) => useSummary(period),
    useExpenses: () => store.$expenses.use(),
    useCategories: () => useSortedCategories(store.$categories.use()),
    useLimits: () => store.$limits.use(),
    useRecurring: () => store.$recurring.use(),
    useNotice: () => store.$notice.use(),
    useAvatar: () => store.$avatar.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
