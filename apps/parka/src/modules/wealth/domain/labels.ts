import type { IncomeKind, InvestmentKind, Operation } from './models';
import type { PeriodKind } from '@/shared/period/period';

export const INCOME_KIND_LABEL: Record<IncomeKind, string> = {
  salary: 'Wynagrodzenie',
  freelance: 'Zlecenia i B2B',
  rental: 'Najem',
  benefit: 'Świadczenia',
  other: 'Inne',
};

export const INVESTMENT_KIND_LABEL: Record<InvestmentKind, string> = {
  etf: 'ETF',
  stocks: 'Akcje',
  bonds: 'Obligacje',
  deposit: 'Lokaty',
  retirement: 'IKE / IKZE',
  crypto: 'Kryptowaluty',
};

/** Theme-aware ink per kind (device palette, >= 4.5:1 in both themes). */
export const INVESTMENT_KIND_COLOR: Record<InvestmentKind, string> = {
  etf: 'var(--on-device-1)',
  stocks: 'var(--on-device-2)',
  bonds: 'var(--on-device-5)',
  deposit: 'var(--on-device-6)',
  retirement: 'var(--on-device-3)',
  crypto: 'var(--on-device-4)',
};

export const INCOME_KIND_COLOR: Record<IncomeKind, string> = {
  salary: 'var(--on-device-5)',
  freelance: 'var(--on-device-1)',
  rental: 'var(--on-device-2)',
  benefit: 'var(--on-device-6)',
  other: 'var(--on-device-4)',
};

const plMoney = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const plWhole = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  maximumFractionDigits: 0,
});

export const money = (value: number): string => plMoney.format(value);

/** Whole złoty for tight spots (chart axes, tiles). */
export const wholeMoney = (value: number): string => plWhole.format(value);

/** Always signed: `+1 200,00 zł`, `-80,00 zł`. */
export const signedMoney = (value: number): string =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${plMoney.format(Math.abs(value))}`;

export const signedPercent = (value: number): string =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('pl-PL', { maximumFractionDigits: 1 })}%`;

/** `Przychody w tym miesiącu`: what the period covers, as a phrase. */
export const PERIOD_PHRASE: Record<PeriodKind, string> = {
  day: 'w tym dniu',
  week: 'w tym tygodniu',
  month: 'w tym miesiącu',
  year: 'w tym roku',
  custom: 'w wybranym okresie',
};

const plShortDay = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** `2026-11-30` → `30 lis`: a day in tight rows. */
export const shortDay = (day: string): string =>
  plShortDay.format(new Date(`${day}T00:00:00Z`));

export const OPERATION_LABEL: Record<Operation['type'], string> = {
  valuation: 'Wycena',
  contribution: 'Dopłata',
  withdrawal: 'Wypłata',
};
