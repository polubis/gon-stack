import { useMemo } from 'react';
import { localMonth } from '@/shared/date/date';
import { containsDate, shiftPeriod, type Period } from '@/shared/period/period';
import type { ExpenseFacts } from '@/modules/wealth/presentation/overview-section';
import { useContext } from './context';

/** Unfiltered expenses of the period for the overview: filters narrow only the expenses tab. */
export const useExpenseFacts = (period: Period): ExpenseFacts => {
  const expenses = useContext().useAllExpenses();
  const { kind, from, to } = period;
  return useMemo(() => {
    const shown = { kind, from, to };
    const previous = shiftPeriod(shown, -1);
    let total = 0;
    let before = 0;
    const byMonth = new Map<string, number>();
    for (const e of expenses) {
      if (containsDate(shown, e.date)) total += e.amount;
      if (containsDate(previous, e.date)) before += e.amount;
      const month = localMonth(e.date);
      byMonth.set(month, (byMonth.get(month) ?? 0) + e.amount);
    }
    return {
      total: Math.round(total * 100) / 100,
      change: before === 0 ? 0 : ((total - before) / before) * 100,
      byMonth,
    };
  }, [expenses, kind, from, to]);
};
