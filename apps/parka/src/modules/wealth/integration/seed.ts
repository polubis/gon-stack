import { shiftMonth, monthEnd } from '../domain/portfolio';
import type {
  Income,
  IncomeSource,
  IncomeSourceId,
  Investment,
  InvestmentKind,
  Operation,
  OperationId,
  WealthData,
} from '../domain/models';

const pad = (value: number): string => String(value).padStart(2, '0');

const source = (
  id: string,
  name: string,
  kind: IncomeSource['kind'],
  amount: number,
  dayOfMonth: number,
  startMonth: string,
): IncomeSource => ({
  id: id as IncomeSourceId,
  name,
  kind,
  amount,
  dayOfMonth,
  startMonth,
  active: true,
});

/**
 * Invented demo data, laid out around `today` so every period has something:
 * a year of monthly sources (the rent of this month is late) and a portfolio.
 */
export const buildSeed = (today: string): WealthData => {
  const month = today.slice(0, 7);
  /** `back` months ago, on `day`. */
  const on = (back: number, day: number): string =>
    `${shiftMonth(month, -back)}-${pad(day)}`;
  const start = shiftMonth(month, -11);

  const sources = [
    source('src-salary', 'Wynagrodzenie', 'salary', 9850, 10, start),
    source('src-rent', 'Najem mieszkania', 'rental', 2300, 5, start),
    source('src-benefit', 'Świadczenie rodzinne', 'benefit', 800, 18, start),
    source(
      'src-freelance',
      'Zlecenie: projekt aplikacji',
      'freelance',
      3200,
      20,
      shiftMonth(month, -3),
    ),
  ];

  const paid = sources.flatMap((s) =>
    Array.from({ length: 12 }, (_, back) => back).flatMap((back) => {
      const date = on(back, s.dayOfMonth);
      // The rent of the running month has not come: the demo shows it late.
      const late = back === 0 && s.id === 'src-rent';
      if (date > today || late || date.slice(0, 7) < s.startMonth) return [];
      return [
        {
          id: `demo-i-${s.id}-${back}` as Income['id'],
          name: s.name,
          kind: s.kind,
          amount: back === 1 && s.id === 'src-salary' ? 12350 : s.amount,
          date,
          sourceId: s.id,
        },
      ];
    }),
  );
  const extra: Income[] = [
    {
      id: 'demo-i-bike' as Income['id'],
      name: 'Sprzedaż roweru',
      kind: 'other',
      amount: 650,
      date: on(0, 1),
      sourceId: null,
    },
    {
      id: 'demo-i-tax' as Income['id'],
      name: 'Zwrot podatku',
      kind: 'other',
      amount: 1240,
      date: on(4, 21),
      sourceId: null,
    },
  ];

  const contribution = (
    id: string,
    date: string,
    amount: number,
  ): Operation => ({
    id: id as OperationId,
    type: 'contribution',
    date,
    amount,
  });
  const valuation = (id: string, date: string, value: number): Operation => ({
    id: id as OperationId,
    type: 'valuation',
    date,
    value,
  });

  /** Paid in every month for `months`, valued at every month end since. */
  const plan = (
    id: string,
    months: number,
    amount: number,
    growth: number,
  ): Operation[] =>
    Array.from({ length: months }, (_, i) => months - i).flatMap((back, i) => [
      contribution(`${id}-c-${i}`, on(back, 12), amount),
      valuation(
        `${id}-v-${i}`,
        monthEnd(shiftMonth(month, -back)),
        Math.round(amount * (i + 1) * (1 + (growth * i) / months)),
      ),
    ]);

  const position = (
    id: string,
    name: string,
    kind: InvestmentKind,
    operations: Operation[],
  ): Investment => ({ id: id as Investment['id'], name, kind, operations });

  return {
    sources,
    incomes: [...paid, ...extra],
    investments: [
      position(
        'inv-etf',
        'ETF na indeks światowy',
        'etf',
        plan('inv-etf', 11, 1500, 0.09),
      ),
      position('inv-bonds', 'Obligacje skarbowe 10-letnie', 'bonds', [
        contribution('inv-bonds-c-0', on(10, 1), 10000),
        contribution('inv-bonds-c-1', on(4, 1), 5000),
        valuation('inv-bonds-v-0', on(2, 28), 15510),
      ]),
      position(
        'inv-ike',
        'IKE: fundusz akcji',
        'retirement',
        plan('inv-ike', 9, 800, 0.07),
      ),
      position('inv-deposit', 'Lokata 6-miesięczna', 'deposit', [
        contribution('inv-deposit-c-0', on(6, 15), 8000),
        valuation('inv-deposit-v-0', on(1, 28), 8196),
      ]),
      position('inv-crypto', 'Bitcoin', 'crypto', [
        contribution('inv-crypto-c-0', on(8, 3), 2000),
        valuation('inv-crypto-v-0', on(3, 28), 2380),
        valuation('inv-crypto-v-1', on(1, 28), 1640),
      ]),
    ],
  };
};
