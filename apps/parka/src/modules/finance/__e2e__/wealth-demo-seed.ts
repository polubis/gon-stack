import type { Seed } from './fake-backend';

/** Mid-month present of the demo: some payments came, some are still due. */
export const DEMO_TODAY = '2026-12-15';

const CATEGORIES = [
  { id: 'cat-food', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' },
  { id: 'cat-home', name: 'Dom i rachunki', icon: 'home', color: '#1d4ed8' },
  { id: 'cat-transport', name: 'Transport', icon: 'car', color: '#b45309' },
  { id: 'cat-fun', name: 'Rozrywka', icon: 'popcorn', color: '#7c3aed' },
  { id: 'cat-health', name: 'Zdrowie', icon: 'heart', color: '#be123c' },
];

const SHOPS: [string, string, number][] = [
  ['Biedronka', 'cat-food', 95],
  ['Lidl', 'cat-food', 120],
  ['Piekarnia Zielona', 'cat-food', 24],
  ['Orlen', 'cat-transport', 210],
  ['Bilet miesięczny ZTM', 'cat-transport', 110],
  ['Kino Helios', 'cat-fun', 64],
  ['Księgarnia', 'cat-fun', 58],
  ['Apteka', 'cat-health', 46],
  ['Castorama', 'cat-home', 180],
  ['Prąd', 'cat-home', 240],
];

const MONTHS = [
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
  '2026-12',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Deterministic noise: the same demo on every run. */
const noise = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const expenses = MONTHS.flatMap((month, m) =>
  Array.from({ length: 26 }, (_, i) => {
    const day = 1 + Math.floor(noise(m * 100 + i) * 28);
    const [merchant, categoryId, base] = SHOPS[i % SHOPS.length]!;
    return {
      id: `demo-e-${month}-${i}`,
      merchant,
      date: `${month}-${pad(day)}T11:00:00.000Z`,
      amount: Math.round(base * (0.6 + noise(m * 7 + i * 3) * 0.9) * 100) / 100,
      categoryId,
      paymentMethod: i % 3 === 0 ? 'Gotówka' : 'Karta',
      isBill: categoryId === 'cat-home',
      source: 'manual' as const,
      items: [],
    };
  }).filter((e) => e.date.slice(0, 10) <= DEMO_TODAY),
);

const SOURCES = [
  {
    id: 'src-salary',
    name: 'Wynagrodzenie',
    kind: 'salary',
    amount: 9850,
    dayOfMonth: 10,
    startMonth: '2026-01',
    active: true,
  },
  {
    id: 'src-rent',
    name: 'Najem mieszkania',
    kind: 'rental',
    amount: 2300,
    dayOfMonth: 5,
    startMonth: '2026-01',
    active: true,
  },
  {
    id: 'src-benefit',
    name: 'Świadczenie 800+',
    kind: 'benefit',
    amount: 800,
    dayOfMonth: 18,
    startMonth: '2026-01',
    active: true,
  },
  {
    id: 'src-freelance',
    name: 'Zlecenie: projekt aplikacji',
    kind: 'freelance',
    amount: 3200,
    dayOfMonth: 20,
    startMonth: '2026-09',
    active: true,
  },
];

/** What came per source and month; a missing entry was never paid. */
const PAID: Record<string, Record<string, number>> = {
  'src-salary': {
    '2026-07': 9850,
    '2026-08': 9850,
    '2026-09': 9850,
    '2026-10': 9850,
    '2026-11': 12350,
    '2026-12': 9850,
  },
  // December rent is late: the demo shows an overdue payment.
  'src-rent': {
    '2026-07': 2300,
    '2026-08': 2300,
    '2026-09': 2300,
    '2026-10': 2300,
    '2026-11': 2300,
  },
  'src-benefit': {
    '2026-07': 800,
    '2026-08': 800,
    '2026-09': 800,
    '2026-10': 800,
    '2026-11': 800,
  },
  'src-freelance': { '2026-09': 2800, '2026-10': 3200, '2026-11': 3600 },
};

const incomes = [
  ...SOURCES.flatMap((source) =>
    Object.entries(PAID[source.id] ?? {}).map(([month, amount]) => ({
      id: `demo-i-${source.id}-${month}`,
      name: source.name,
      kind: source.kind,
      amount,
      date: `${month}-${pad(source.dayOfMonth + (month === '2026-11' ? 1 : 0))}`,
      sourceId: source.id,
    })),
  ),
  {
    id: 'demo-i-olx',
    name: 'Sprzedaż roweru',
    kind: 'other',
    amount: 650,
    date: '2026-12-07',
    sourceId: null,
  },
  {
    id: 'demo-i-tax',
    name: 'Zwrot podatku',
    kind: 'other',
    amount: 1240,
    date: '2026-08-21',
    sourceId: null,
  },
];

/** Standing order: `amount` on the 12th of every month from month index `from`. */
const monthly = (id: string, from: number, amount: number) =>
  Array.from({ length: 12 - from }, (_, i) => ({
    id: `${id}-c-${i}`,
    type: 'contribution' as const,
    date: `2026-${pad(from + i + 1)}-12`,
    amount,
  })).filter((op) => op.date <= DEMO_TODAY);

const valuations = (id: string, days: string[], values: number[]) =>
  days.map((date, i) => ({
    id: `${id}-v-${i}`,
    type: 'valuation' as const,
    date,
    value: values[i]!,
  }));

const MONTH_ENDS = [
  '2026-01-31',
  '2026-02-28',
  '2026-03-31',
  '2026-04-30',
  '2026-05-31',
  '2026-06-30',
  '2026-07-31',
  '2026-08-31',
  '2026-09-30',
  '2026-10-31',
  '2026-11-30',
];

const investments = [
  {
    id: 'inv-etf',
    name: 'ETF na indeks światowy',
    kind: 'etf',
    operations: [
      ...monthly('inv-etf', 0, 1500),
      ...valuations(
        'inv-etf',
        MONTH_ENDS,
        [1520, 3070, 4590, 6240, 7820, 9310, 11050, 12180, 14020, 15890, 17760],
      ),
    ],
  },
  {
    id: 'inv-bonds',
    name: 'Obligacje skarbowe 10-letnie',
    kind: 'bonds',
    operations: [
      {
        id: 'inv-bonds-c-0',
        type: 'contribution' as const,
        date: '2026-02-01',
        amount: 10000,
      },
      {
        id: 'inv-bonds-c-1',
        type: 'contribution' as const,
        date: '2026-09-01',
        amount: 5000,
      },
      ...valuations(
        'inv-bonds',
        ['2026-04-30', '2026-07-31', '2026-10-31'],
        [10110, 10280, 15510],
      ),
    ],
  },
  {
    id: 'inv-ike',
    name: 'IKE: fundusz akcji',
    kind: 'retirement',
    operations: [
      ...monthly('inv-ike', 2, 800),
      ...valuations(
        'inv-ike',
        MONTH_ENDS.slice(2),
        [790, 1640, 2480, 3300, 4060, 4810, 5720, 6610, 7550],
      ),
    ],
  },
  {
    id: 'inv-deposit',
    name: 'Lokata 6-miesięczna',
    kind: 'deposit',
    operations: [
      {
        id: 'inv-deposit-c-0',
        type: 'contribution' as const,
        date: '2026-06-15',
        amount: 8000,
      },
      ...valuations('inv-deposit', ['2026-12-01'], [8196]),
    ],
  },
  {
    id: 'inv-crypto',
    name: 'Bitcoin',
    kind: 'crypto',
    operations: [
      {
        id: 'inv-crypto-c-0',
        type: 'contribution' as const,
        date: '2026-04-03',
        amount: 2000,
      },
      ...valuations(
        'inv-crypto',
        ['2026-06-30', '2026-09-30', '2026-11-30'],
        [2380, 1910, 1640],
      ),
    ],
  },
];

/** Half a year of expenses, four income sources and a five-position portfolio. */
export const DEMO_SEED: Seed = {
  categories: CATEGORIES,
  expenses,
  limits: [{ id: 'l-total', scope: 'total', amount: 7500, alertAt: 80 }],
  recurring: [],
  incomeSources: SOURCES,
  incomes,
  investments,
};
