import type { CategoryId, Category, Expense } from './models';

export const KIND_FILTERS = ['all', 'bill', 'recurring', 'single'] as const;
export type KindFilter = (typeof KIND_FILTERS)[number];

export const SOURCE_FILTERS = ['all', 'receipt', 'manual'] as const;
export type SourceFilter = (typeof SOURCE_FILTERS)[number];

export const KIND_LABELS: Record<KindFilter, string> = {
  all: 'Wszystkie',
  bill: 'Rachunki',
  recurring: 'Cykliczne',
  single: 'Jednorazowe',
};

export const SOURCE_LABELS: Record<SourceFilter, string> = {
  all: 'Wszystkie',
  receipt: 'Paragon',
  manual: 'Ręcznie',
};

/** What narrows the finance cards; lives in the URL. */
export type FinanceFilters = {
  query: string;
  categoryId: CategoryId | null;
  paymentMethod: string | null;
  kind: KindFilter;
  source: SourceFilter;
};

export const NO_FILTERS: FinanceFilters = {
  query: '',
  categoryId: null,
  paymentMethod: null,
  kind: 'all',
  source: 'all',
};

export const FILTER_PARAMS = {
  query: 'q',
  categoryId: 'cat',
  paymentMethod: 'pay',
  kind: 'kind',
  source: 'source',
} as const;

const oneOf = <T extends string>(
  options: readonly T[],
  value: string | null,
  fallback: T,
): T => options.find((option) => option === value) ?? fallback;

export const filtersFromParams = (params: URLSearchParams): FinanceFilters => ({
  query: params.get(FILTER_PARAMS.query) ?? '',
  categoryId: (params.get(FILTER_PARAMS.categoryId) ||
    null) as CategoryId | null,
  paymentMethod: params.get(FILTER_PARAMS.paymentMethod) || null,
  kind: oneOf(KIND_FILTERS, params.get(FILTER_PARAMS.kind), 'all'),
  source: oneOf(SOURCE_FILTERS, params.get(FILTER_PARAMS.source), 'all'),
});

/** Param updates for the filters: defaults become `null` (param removed). */
export const filtersToParams = (
  filters: FinanceFilters,
): Record<string, string | null> => ({
  [FILTER_PARAMS.query]: filters.query || null,
  [FILTER_PARAMS.categoryId]: filters.categoryId,
  [FILTER_PARAMS.paymentMethod]: filters.paymentMethod,
  [FILTER_PARAMS.kind]: filters.kind === 'all' ? null : filters.kind,
  [FILTER_PARAMS.source]: filters.source === 'all' ? null : filters.source,
});

export const phraseOf = (query: string): string => query.trim();

export const activeFilterCount = (filters: FinanceFilters): number =>
  [
    phraseOf(filters.query) !== '',
    filters.categoryId !== null,
    filters.paymentMethod !== null,
    filters.kind !== 'all',
    filters.source !== 'all',
  ].filter(Boolean).length;

const kindOf = (expense: Expense): Exclude<KindFilter, 'all'> =>
  expense.isBill ? 'bill' : expense.recurringId ? 'recurring' : 'single';

/** Category match also counts an expense whose products touch the category. */
const touches = (expense: Expense, categoryId: CategoryId): boolean =>
  expense.categoryId === categoryId ||
  expense.items.some((item) => item.categoryId === categoryId);

export const matchesFilters = (
  expense: Expense,
  filters: FinanceFilters,
): boolean => {
  const phrase = phraseOf(filters.query).toLowerCase();
  return (
    (phrase === '' ||
      expense.merchant.toLowerCase().includes(phrase) ||
      expense.items.some((item) => item.name.toLowerCase().includes(phrase))) &&
    (!filters.categoryId || touches(expense, filters.categoryId)) &&
    (!filters.paymentMethod ||
      expense.paymentMethod === filters.paymentMethod) &&
    (filters.kind === 'all' || kindOf(expense) === filters.kind) &&
    (filters.source === 'all' || expense.source === filters.source)
  );
};

/** Same array when nothing narrows: memoized readers keep their identity. */
export const applyFilters = (
  expenses: Expense[],
  filters: FinanceFilters,
): Expense[] =>
  activeFilterCount(filters) === 0
    ? expenses
    : expenses.filter((expense) => matchesFilters(expense, filters));

/** Payment methods in use, for the picker; blank ones are skipped. */
export const paymentMethodsOf = (expenses: readonly Expense[]): string[] =>
  [
    ...new Set(expenses.map((e) => e.paymentMethod.trim()).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

/** Names the narrowing in words, e.g. `„kawa”, Jedzenie, card`. */
export const describeFilters = (
  filters: FinanceFilters,
  categories: readonly Category[],
): string =>
  [
    phraseOf(filters.query) ? `„${phraseOf(filters.query)}”` : null,
    categories.find((c) => c.id === filters.categoryId)?.name,
    filters.paymentMethod,
    filters.kind !== 'all' ? KIND_LABELS[filters.kind] : null,
    filters.source !== 'all' ? SOURCE_LABELS[filters.source] : null,
  ]
    .filter((part): part is string => Boolean(part))
    .join(', ');
