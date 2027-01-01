import { containsDay, periodMonths, shiftPeriod } from '@/shared/period/period';
import type {
  Expected,
  Income,
  IncomeKind,
  IncomeSource,
  Period,
} from './models';

const pad = (value: number): string => String(value).padStart(2, '0');

const sum = (values: number[]): number =>
  Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100;

/** Incomes whose day falls inside the period. */
export const incomesIn = (incomes: Income[], period: Period): Income[] =>
  incomes.filter((income) => containsDay(period, income.date));

/**
 * Payments the sources promise inside the period, oldest first. One a month;
 * received when an income of that source landed in the same month.
 */
export const expectedIn = (
  sources: IncomeSource[],
  incomes: Income[],
  period: Period,
  today: string,
): Expected[] =>
  periodMonths(period)
    .flatMap((month) =>
      sources
        .filter((source) => source.active && source.startMonth <= month)
        .map((source) => {
          const date = `${month}-${pad(source.dayOfMonth)}`;
          const received =
            incomes.find(
              (income) =>
                income.sourceId === source.id &&
                income.date.slice(0, 7) === month,
            ) ?? null;
          const status: Expected['status'] = received
            ? 'received'
            : date < today
              ? 'overdue'
              : 'upcoming';
          return { source, date, status, received };
        })
        .filter((expected) => containsDay(period, expected.date)),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

export type IncomeSummary = {
  received: number;
  /** What the sources promise in the period. */
  expected: number;
  /** Part of `expected` that already came. */
  expectedReceived: number;
  /** Promised and not come yet (overdue and upcoming). */
  pending: number;
  previousReceived: number;
  /** Received vs the previous period, in percent. */
  change: number;
  byKind: { kind: IncomeKind; amount: number }[];
};

export const summarizeIncome = (
  sources: IncomeSource[],
  incomes: Income[],
  period: Period,
  today: string,
): IncomeSummary => {
  const shown = incomesIn(incomes, period);
  const expected = expectedIn(sources, incomes, period, today);
  const received = sum(shown.map((i) => i.amount));
  const previousReceived = sum(
    incomesIn(incomes, shiftPeriod(period, -1)).map((i) => i.amount),
  );
  const kinds = [...new Set(shown.map((i) => i.kind))];
  return {
    received,
    expected: sum(expected.map((e) => e.source.amount)),
    expectedReceived: sum(
      expected.flatMap((e) => (e.received ? [e.source.amount] : [])),
    ),
    pending: sum(
      expected.flatMap((e) => (e.received ? [] : [e.source.amount])),
    ),
    previousReceived,
    change:
      previousReceived === 0
        ? 0
        : ((received - previousReceived) / previousReceived) * 100,
    byKind: kinds
      .map((kind) => ({
        kind,
        amount: sum(shown.filter((i) => i.kind === kind).map((i) => i.amount)),
      }))
      .sort((a, b) => b.amount - a.amount),
  };
};
