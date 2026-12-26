import {
  categoryLabel,
  MIXED_CATEGORY_LABEL,
} from '@/shared/i18n/category-label';

/** One table for every export format: CSV in the browser, PDF on the server. */
export const toRows = (
  expenses: ExportExpense[],
  categories: ExportCategory[],
  timeZone?: string,
): string[][] => {
  const day = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone,
  });
  const names = new Map(categories.map((c) => [c.id, c.name]));

  return [
    EXPORT_HEADER,
    ...expenses.map((e) => [
      day.format(new Date(e.date)),
      e.merchant,
      e.categoryId === null
        ? MIXED_CATEGORY_LABEL
        : categoryLabel(names.get(e.categoryId) ?? ''),
      e.amount.toFixed(2),
      e.paymentMethod,
    ]),
  ];
};

export const EXPORT_HEADER = [
  'Data',
  'Sklep',
  'Kategoria',
  'Kwota',
  'Metoda płatności',
];

type ExportExpense = {
  date: string;
  merchant: string;
  categoryId: string | null;
  amount: number;
  paymentMethod: string;
};

type ExportCategory = { id: string; name: string };
