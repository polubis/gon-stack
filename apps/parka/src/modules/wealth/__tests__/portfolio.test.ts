import { describe, expect, it } from 'vitest';
import type {
  Investment,
  InvestmentId,
  Operation,
  OperationId,
  Period,
} from '../domain/models';
import {
  paidInAt,
  portfolioHistory,
  summarizePortfolio,
  valueAt,
} from '../domain/portfolio';

let next = 0;
const paid = (date: string, amount: number): Operation => ({
  id: `c${next++}` as OperationId,
  type: 'contribution',
  date,
  amount,
});
const valued = (date: string, value: number): Operation => ({
  id: `v${next++}` as OperationId,
  type: 'valuation',
  date,
  value,
});
const withdrawn = (date: string, amount: number): Operation => ({
  id: `w${next++}` as OperationId,
  type: 'withdrawal',
  date,
  amount,
});
const position = (
  id: string,
  kind: Investment['kind'],
  operations: Operation[],
): Investment => ({ id: id as InvestmentId, name: id, kind, operations });

const DECEMBER: Period = {
  kind: 'month',
  from: '2026-12-01',
  to: '2026-12-31',
};

describe('position value', () => {
  it('is the newest valuation plus money paid in after it', () => {
    const etf = position('etf', 'etf', [
      paid('2026-10-12', 1000),
      valued('2026-10-31', 1100),
      paid('2026-11-12', 1000),
    ]);

    expect(paidInAt(etf, '2026-12-15')).toBe(2000);
    expect(valueAt(etf, '2026-12-15')).toBe(2100);
    expect(valueAt(etf, '2026-10-20')).toBe(1000);
  });
});

describe('portfolio summary', () => {
  it('separates the market result of the period from what was paid in', () => {
    const etf = position('etf', 'etf', [
      paid('2026-11-01', 10000),
      valued('2026-11-30', 10500),
      paid('2026-12-12', 1000),
      valued('2026-12-14', 11800),
    ]);
    const btc = position('btc', 'crypto', [
      paid('2026-04-03', 2000),
      valued('2026-11-30', 1600),
    ]);

    const summary = summarizePortfolio([etf, btc], DECEMBER, '2026-12-15');

    expect(summary).toMatchObject({
      value: 13400,
      paidIn: 13000,
      gain: 400,
      contributed: 1000,
      periodResult: 300,
    });
    expect(summary.positions.map((p) => [p.investment.id, p.gain])).toEqual([
      ['etf', 800],
      ['btc', -400],
    ]);
    expect(summary.allocation.map((a) => a.kind)).toEqual(['etf', 'crypto']);
  });

  it('draws month ends up to the given day', () => {
    const etf = position('etf', 'etf', [
      paid('2026-10-12', 500),
      paid('2026-11-12', 500),
    ]);

    const history = portfolioHistory([etf], '2026-12-15', 3);

    expect(history).toEqual([
      { day: '2026-10-31', value: 500, paidIn: 500 },
      { day: '2026-11-30', value: 1000, paidIn: 1000 },
      { day: '2026-12-15', value: 1000, paidIn: 1000 },
    ]);
  });
});

describe('withdrawals', () => {
  it('take from what was paid in and from the worth', () => {
    const p = position('p', 'etf', [
      paid('2026-01-10', 1000),
      valued('2026-02-28', 1500),
      withdrawn('2026-03-05', 600),
    ]);

    expect(paidInAt(p, '2026-12-31')).toBe(400);
    expect(valueAt(p, '2026-12-31')).toBe(900);
  });

  it('count when entered after a valuation of the same day', () => {
    const p = position('p', 'etf', [
      paid('2026-01-10', 1000),
      valued('2026-02-28', 1500),
      withdrawn('2026-02-28', 500),
    ]);

    expect(valueAt(p, '2026-02-28')).toBe(1000);
  });
});
