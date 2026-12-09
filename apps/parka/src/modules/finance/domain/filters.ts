import {
  DIRECTION_PARAM,
  directed,
  directionOf,
  type SortDirection,
} from '@/shared/sort/direction';
import type { CategoryId, Category, Expense } from './models';

export const EXPENSE_SORTS = ['date', 'amount'] as const;
export type ExpenseSort = (typeof EXPENSE_SORTS)[number];

export const EXPENSE_SORT_LABELS: Record<ExpenseSort, string> = {
  date: 'Data',
  amount: 'Kwota',
};

/** Both orders start with the newest / biggest on top. */
export const EXPENSE_SORT_DIRECTIONS: Record<ExpenseSort, SortDirection> = {
  date: 'desc',
  amount: 'desc',
};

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
  sort: ExpenseSort;
  direction: SortDirection;
};

export const NO_FILTERS: FinanceFilters = {
  query: '',
  categoryId: null,
  paymentMethod: null,
  kind: 'all',
  source: 'all',
  sort: 'date',
  direction: 'desc',
};

export const FILTER_PARAMS = {
  query: 'q',
  categoryId: 'cat',
  paymentMethod: 'pay',
  kind: 'kind',
  source: 'source',
  sort: 'sort',
  direction: DIRECTION_PARAM,
} as const;

const oneOf = <T extends string>(
  options: readonly T[],
  value: string | null,
  fallback: T,
): T => options.find((option) => option === value) ?? fallback;

export const filtersFromParams = (params: URLSearchParams): FinanceFilters => {
  const sort = oneOf(EXPENSE_SORTS, params.get(FILTER_PARAMS.sort), 'date');
  return {
    query: params.get(FILTER_PARAMS.query) ?? '',
    categoryId: (params.get(FILTER_PARAMS.categoryId) ||
      null) as CategoryId | null,
    paymentMethod: params.get(FILTER_PARAMS.paymentMethod) || null,
    kind: oneOf(KIND_FILTERS, params.get(FILTER_PARAMS.kind), 'all'),
    source: oneOf(SOURCE_FILTERS, params.get(FILTER_PARAMS.source), 'all'),
    sort,
    direction: directionOf(
      params.get(FILTER_PARAMS.direction),
      EXPENSE_SORT_DIRECTIONS[sort],
    ),
  };
};

/** Param updates for the filters: defaults become `null` (param removed). */
export const filtersToParams = (
  filters: FinanceFilters,
): Record<string, string | null> => ({
  [FILTER_PARAMS.query]: filters.query || null,
  [FILTER_PARAMS.categoryId]: filters.categoryId,
  [FILTER_PARAMS.paymentMethod]: filters.paymentMethod,
  [FILTER_PARAMS.kind]: filters.kind === 'all' ? null : filters.kind,
  [FILTER_PARAMS.source]: filters.source === 'all' ? null : filters.source,
  [FILTER_PARAMS.sort]: filters.sort === 'date' ? null : filters.sort,
  [FILTER_PARAMS.direction]:
    filters.direction === EXPENSE_SORT_DIRECTIONS[filters.sort]
      ? null
      : filters.direction,
});

/** Expenses in the chosen order (the list is not changed). */
export const sortExpenses = (
  expenses: readonly Expense[],
  sort: ExpenseSort,
  direction: SortDirection,
): Expense[] =>
  directed(
    [...expenses].sort(
      sort === 'amount'
        ? (a, b) => b.amount - a.amount
        : (a, b) => Date.parse(b.date) - Date.parse(a.date),
    ),
    EXPENSE_SORT_DIRECTIONS[sort],
    direction,
  );

/** Sorting does not hide anything, so it is not counted. */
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
