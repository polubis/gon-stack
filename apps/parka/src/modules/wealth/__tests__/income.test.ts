import { describe, expect, it } from 'vitest';
import { expectedIn, summarizeIncome } from '../domain/income';
import type {
  Income,
  IncomeId,
  IncomeSource,
  IncomeSourceId,
  Period,
} from '../domain/models';

const DECEMBER: Period = {
  kind: 'month',
  from: '2026-12-01',
  to: '2026-12-31',
};

const source = (
  id: string,
  dayOfMonth: number,
  amount: number,
): IncomeSource => ({
  id: id as IncomeSourceId,
  name: id,
  kind: 'salary',
  amount,
  dayOfMonth,
  startMonth: '2026-01',
  active: true,
});

const income = (
  id: string,
  date: string,
  amount: number,
  sourceId: string | null = null,
): Income => ({
  id: id as IncomeId,
  name: id,
  kind: sourceId ? 'salary' : 'other',
  amount,
  date,
  sourceId: sourceId as IncomeSourceId | null,
});

describe('expected income', () => {
  it('marks a payment received, late or still to come', () => {
    const sources = [
      source('rent', 5, 2300),
      source('salary', 10, 9850),
      source('gig', 20, 3200),
    ];
    const incomes = [income('pay', '2026-12-10', 9900, 'salary')];

    const rows = expectedIn(sources, incomes, DECEMBER, '2026-12-15');

    expect(rows.map((r) => [r.source.id, r.status])).toEqual([
      ['rent', 'overdue'],
      ['salary', 'received'],
      ['gig', 'upcoming'],
    ]);
    expect(rows[1]!.received?.amount).toBe(9900);
  });

  it('expects nothing before a source started or outside the period', () => {
    const later = { ...source('new', 10, 100), startMonth: '2027-01' };
    const week: Period = { kind: 'week', from: '2026-12-14', to: '2026-12-20' };

    expect(expectedIn([later], [], DECEMBER, '2026-12-15')).toEqual([]);
    expect(
      expectedIn([source('early', 5, 100)], [], week, '2026-12-15'),
    ).toEqual([]);
  });
});

describe('income summary', () => {
  it('splits what the sources promise into received and pending', () => {
    const sources = [source('salary', 10, 9850), source('rent', 5, 2300)];
    const incomes = [
      income('pay', '2026-12-10', 9850, 'salary'),
      income('bike', '2026-12-07', 650),
      income('old', '2026-11-10', 10500, 'salary'),
    ];

    const summary = summarizeIncome(sources, incomes, DECEMBER, '2026-12-15');

    expect(summary).toMatchObject({
      received: 10500,
      expected: 12150,
      expectedReceived: 9850,
      pending: 2300,
      previousReceived: 10500,
      change: 0,
    });
    expect(summary.byKind.map((k) => k.kind)).toEqual(['salary', 'other']);
  });
});
