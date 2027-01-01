import { addDays } from '@/shared/period/period';
import type { Investment, InvestmentKind, Period } from './models';

const round = (value: number): number => Math.round(value * 100) / 100;

/** Money put into the position up to `day` (inclusive). */
export const paidInAt = (investment: Investment, day: string): number =>
  round(
    investment.operations.reduce(
      (total, op) =>
        op.type === 'contribution' && op.date <= day
          ? total + op.amount
          : total,
      0,
    ),
  );

/**
 * Worth of the position on `day`: its newest valuation up to then plus what
 * was paid in after it (at cost). Never valued: what was paid in.
 */
export const valueAt = (investment: Investment, day: string): number => {
  const upTo = investment.operations.filter((op) => op.date <= day);
  const valuation = upTo
    .flatMap((op) => (op.type === 'valuation' ? [op] : []))
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  if (!valuation) return paidInAt(investment, day);
  const after = upTo.reduce(
    (total, op) =>
      op.type === 'contribution' && op.date > valuation.date
        ? total + op.amount
        : total,
    0,
  );
  return round(valuation.value + after);
};

/** Day of the newest valuation up to `day`; `null` when never valued. */
export const valuedOn = (investment: Investment, day: string): string | null =>
  investment.operations
    .flatMap((op) =>
      op.type === 'valuation' && op.date <= day ? [op.date] : [],
    )
    .sort()
    .at(-1) ?? null;

export type Position = {
  investment: Investment;
  value: number;
  paidIn: number;
  gain: number;
  /** `gain` of `paidIn`, in percent; 0 when nothing was paid in. */
  gainPct: number;
  /** Share of the whole portfolio, in percent. */
  share: number;
  valuedOn: string | null;
};

export type PortfolioSummary = {
  value: number;
  paidIn: number;
  gain: number;
  gainPct: number;
  /** Paid in during the period. */
  contributed: number;
  /** Market result of the period: value change minus what was paid in. */
  periodResult: number;
  positions: Position[];
  allocation: { kind: InvestmentKind; value: number }[];
};

const gainPctOf = (gain: number, paidIn: number): number =>
  paidIn === 0 ? 0 : (gain / paidIn) * 100;

/** The portfolio as it stood at the end of the period (never after today). */
export const summarizePortfolio = (
  investments: Investment[],
  period: Period,
  today: string,
): PortfolioSummary => {
  const end = period.to < today ? period.to : today;
  const before = addDays(period.from, -1);
  const rows = investments.map((investment) => ({
    investment,
    value: valueAt(investment, end),
    paidIn: paidInAt(investment, end),
    valuedOn: valuedOn(investment, end),
  }));
  const value = round(rows.reduce((t, r) => t + r.value, 0));
  const paidIn = round(rows.reduce((t, r) => t + r.paidIn, 0));
  const startValue = investments.reduce((t, i) => t + valueAt(i, before), 0);
  const contributed = round(
    investments.reduce((t, i) => t + paidInAt(i, end) - paidInAt(i, before), 0),
  );
  const kinds = [...new Set(investments.map((i) => i.kind))];
  return {
    value,
    paidIn,
    gain: round(value - paidIn),
    gainPct: gainPctOf(value - paidIn, paidIn),
    contributed,
    periodResult: round(value - startValue - contributed),
    positions: rows
      .filter((r) => r.paidIn > 0 || r.value > 0)
      .map((r) => ({
        ...r,
        gain: round(r.value - r.paidIn),
        gainPct: gainPctOf(r.value - r.paidIn, r.paidIn),
        share: value === 0 ? 0 : (r.value / value) * 100,
      }))
      .sort((a, b) => b.value - a.value),
    allocation: kinds
      .map((kind) => ({
        kind,
        value: round(
          rows
            .filter((r) => r.investment.kind === kind)
            .reduce((t, r) => t + r.value, 0),
        ),
      }))
      .filter((a) => a.value > 0)
      .sort((a, b) => b.value - a.value),
  };
};

export type HistoryPoint = { day: string; value: number; paidIn: number };

export const monthEnd = (month: string): string => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

export const shiftMonth = (month: string, steps: number): string => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + steps, 1)).toISOString().slice(0, 7);
};

/** Month-end worth and paid-in of the portfolio, `months` points up to `day`. */
export const portfolioHistory = (
  investments: Investment[],
  day: string,
  months: number,
): HistoryPoint[] =>
  Array.from({ length: months }, (_, i) => {
    const month = shiftMonth(day.slice(0, 7), i - months + 1);
    const at = i === months - 1 ? day : monthEnd(month);
    return {
      day: at,
      value: round(investments.reduce((t, inv) => t + valueAt(inv, at), 0)),
      paidIn: round(investments.reduce((t, inv) => t + paidInAt(inv, at), 0)),
    };
  });
