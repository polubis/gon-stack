import { useMemo } from 'react';
import { browserTimeZone } from '@/shared/date/date';
import { todayDay } from '@/shared/period/period';
import { useSortedCategories } from '@/shared/expense-category/sorted';
import { writeQueryParams } from '@/shared/router/navigation';
import { writeFilterMemory } from '@/shared/filter-memory/integration/storage';
import {
  applyFilters,
  filtersToParams,
  paymentMethodsOf,
  type FinanceFilters,
} from '../domain/filters';
import { filtersFromUrl } from './store';
import { summarizePeriod } from '../domain/summary';
import type { RecurringScope } from '@/shared/recurring/occurrences';
import type { Registry } from './registry';
import type { Store } from './store';
import type {
  Category,
  Expense,
  ExpenseId,
  Limit,
  LimitId,
  Period,
  Recurring,
  RecurringId,
  Summary,
} from '../domain/models';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  /**
   * A period is counted once per loaded data: the neighbour a swipe leans on
   * is the very summary the view shows after the move, and a new `Period`
   * object of the same range (every render makes one) costs nothing.
   */
  const counted = new WeakMap<
    Expense[],
    Map<string, { categories: Category[]; limits: Limit[]; summary: Summary }>
  >();

  const summaryOf = (
    expenses: Expense[],
    categories: Category[],
    limits: Limit[],
    period: Period,
  ): Summary => {
    const today = todayDay();
    const timeZone = browserTimeZone();
    const key = `${period.kind}|${period.from}|${period.to}|${today}|${timeZone}`;
    let byPeriod = counted.get(expenses);
    if (!byPeriod) {
      byPeriod = new Map();
      counted.set(expenses, byPeriod);
    }
    const hit = byPeriod.get(key);
    if (hit && hit.categories === categories && hit.limits === limits)
      return hit.summary;
    const summary = summarizePeriod({
      expenses,
      categories,
      limits,
      period,
      today,
      timeZone,
    });
    byPeriod.set(key, { categories, limits, summary });
    return summary;
  };

  /** Expenses the filters let through; the very array of the store when none narrow. */
  const useFiltered = () => {
    const expenses = store.$expenses.use();
    const filters = store.$filters.use();
    return useMemo(() => applyFilters(expenses, filters), [expenses, filters]);
  };

  /** Null until the reads landed (or without a period): then nothing to count. */
  const useSummary = (period: Period | null) => {
    const ready = store.$ready.use();
    const expenses = useFiltered();
    const categories = store.$categories.use();
    const limits = store.$limits.use();
    const kind = period?.kind;
    const from = period?.from;
    const to = period?.to;
    return useMemo(
      () =>
        ready && kind && from && to
          ? summaryOf(expenses, categories, limits, { kind, from, to })
          : null,
      // `kind/from/to` stand for the period: its identity changes per render.
      [ready, kind, from, to, expenses, categories, limits],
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
    /** Filtered: what the cards show. */
    useExpenses: useFiltered,
    /** Unfiltered: limits and popups look at everything. */
    useAllExpenses: () => store.$expenses.use(),
    useFilters: () => store.$filters.use(),
    usePaymentMethods: () => {
      const expenses = store.$expenses.use();
      return useMemo(() => paymentMethodsOf(expenses), [expenses]);
    },
    setFilters: (next: FinanceFilters) => {
      store.$filters.set(next);
      writeQueryParams(filtersToParams(next));
      writeFilterMemory('finance', filtersToParams(next));
    },
    /** Back / Forward landed on other filters. */
    syncFilters: () => store.$filters.set(filtersFromUrl()),
    useCategories: () => useSortedCategories(store.$categories.use()),
    useLimits: () => store.$limits.use(),
    useRecurring: () => store.$recurring.use(),
    useNotice: () => store.$notice.use(),
    useAvatar: () => store.$avatar.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
