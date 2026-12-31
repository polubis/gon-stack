import { Fragment, useState, type ReactNode } from 'react';
import { Plus, Receipt } from 'lucide-react';
import { useModal } from '@/shared/router/modal-stack';
import { categoryLabel } from '@/shared/i18n/category-label';
import { countLabel } from '@/shared/i18n/plural';
import { APP_ROUTER } from '@/shared/router/routes';
import { CategoryAvatar } from '@/shared/ui/category-chip';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import {
  changeProps,
  revealChange,
  useListChanges,
} from '@/shared/ui/list-changes';
import { Card } from '@/shared/ui/layout';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import { cn } from '@repo/react-kit/cn';
import {
  EXPENSES_LIST_HEIGHT,
  MAX_VISIBLE_EXPENSES,
} from '../configuration/constraints';
import { containsDate, todayDay, type Period } from '@/shared/period/period';
import {
  dayHeading,
  dayOf,
  money,
  plainDateLabel,
  spentMoney,
} from '../domain/format';
import {
  activeFilterCount,
  applyFilters,
  describeFilters,
  NO_FILTERS,
  sortExpenses,
} from '../domain/filters';
import { periodTitle } from '../domain/period';
import type {
  Category,
  CategoryId,
  Expense,
  ExpenseId,
} from '../domain/models';
import { DetailDialog } from './detail-dialog';
import { DeviceBadge } from './device-badge';
import { useContext } from './context';
import { ExpenseMenu } from './expense-menu';
import { EXPENSES_MODAL } from './modal-ids';
import { RecurringMark } from './recurring-badge';
import { CARD_BOTTOM_CORNER, FoldedList } from '@/shared/ui/show-all-fade';
import {
  categoryOf,
  categoryTabs,
  expensesInPeriod,
  sumAmount,
  isUpcoming,
  touchesCategory,
  toUpcomingRow,
  UPCOMING_LIMIT,
  upcomingCharges,
} from './selectors';

const Chip = ({
  active,
  onClick,
  color,
  children,
  'data-e2e': dataE2e,
}: {
  active: boolean;
  onClick: () => void;
  color?: string;
  children: string;
  'data-e2e': `finance:filter:${string}`;
}) => (
  <button
    type="button"
    aria-pressed={active}
    data-e2e={dataE2e}
    onClick={onClick}
    className={cn(
      'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
      active
        ? 'border-transparent bg-brand text-on-brand'
        : 'border-line-strong bg-card text-ink-soft hover:bg-hover-soft',
    )}
  >
    {color ? (
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
    ) : null}
    {children}
  </button>
);

/** Expense rows sit flush: the day heading above carries the list's alignment. */
const EXPENSE_ROW_CLASS = 'flex w-full items-center gap-3 py-2 text-left';

/** Every row, stored or upcoming, opens its edit popup. */
const Row = ({
  id,
  onSelect,
  children,
  'data-e2e': dataE2e,
}: {
  id: ExpenseId;
  onSelect: (id: ExpenseId) => void;
  children: ReactNode;
  'data-e2e': `finance:expense:${string}` | `finance:upcoming:${string}`;
}) => (
  <button
    type="button"
    onClick={() => onSelect(id)}
    data-e2e={dataE2e}
    className={cn(EXPENSE_ROW_CLASS, 'min-w-0 flex-1 hover:bg-hover-soft')}
  >
    {children}
  </button>
);

const expenseKey = (e: Expense) => e.id;

const expenseCount = (count: number): string =>
  countLabel(count, ['wydatek', 'wydatki', 'wydatków']);

/** Spent per local day, over every expense: a truncated list still shows true sums. */
export const daySums = (expenses: Expense[]): Map<string, number> => {
  const sums = new Map<string, number>();
  for (const e of expenses) {
    const day = dayOf(e.date);
    sums.set(day, (sums.get(day) ?? 0) + e.amount);
  }
  return sums;
};

/** Day heading: label left, day total right. */
const DayHeading = ({
  day,
  sum,
  bleed,
}: {
  day: string;
  sum: number | undefined;
  bleed: ListBleed;
}) => (
  <li
    data-e2e={`finance:expense-day:${day}`}
    className={cn(
      'flex items-baseline justify-between gap-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase first:pt-0',
      LIST_BLEED[bleed].row,
    )}
  >
    <h3>{dayHeading(day, todayDay())}</h3>
    {sum === undefined ? null : (
      <span className="tabular-nums">{spentMoney(sum)}</span>
    )}
  </li>
);

/**
 * Rows of the expenses list grouped by day; every row opens its edit popup.
 * Upcoming payments sit among them, marked: not spent yet, so no minus, no
 * row menu and no part in the day totals.
 */
export const ExpenseList = ({
  expenses,
  categories,
  onSelect,
  scope,
  menuScope,
  period,
  sums,
  empty,
  bleed,
}: {
  expenses: Expense[];
  categories: Category[];
  onSelect: (id: ExpenseId) => void;
  /** Changes of the list scope (period, filter) swap rows without animation. */
  scope: string;
  /** Row menus of the card list and of the modal list must not share state. */
  menuScope: string;
  /** Period shown; a moved expense reloads it. */
  period: Period;
  /** Day totals over the whole filtered list, not just the rows shown. */
  sums: Map<string, number>;
  /** Shown once no row is left, after the last one finished leaving. */
  empty?: ReactNode;
  /**
   * Tile the list sits in: rows reach its edges. The card list sits in a clipping
   * wrapper that bleeds itself, so only the modal list bleeds here.
   */
  bleed: ListBleed;
}) => {
  const ctx = useContext();
  const { updateExpense } = ctx;
  // Day headings only make sense while the list follows the dates.
  const byDate = ctx.useFilters().sort === 'date';
  const rows = useListChanges(expenses, expenseKey, scope);
  if (rows.length === 0 && empty)
    return <div className={cn('h-full', LIST_BLEED[bleed].row)}>{empty}</div>;
  return (
    <ul className={bleed === 'modal' ? LIST_BLEED.modal.list : undefined}>
      {rows.map(({ key, item: e, phase }, i) => {
        const category = categoryOf(categories, e.categoryId);
        const upcoming = isUpcoming(e);
        const change = changeProps(phase);
        const day = dayOf(e.date);
        const newDay =
          byDate && (i === 0 || dayOf(rows[i - 1].item.date) !== day);
        return (
          <Fragment key={key}>
            {newDay ? (
              <DayHeading day={day} sum={sums.get(day)} bleed={bleed} />
            ) : null}
            <li
              ref={revealChange(phase)}
              aria-hidden={change['aria-hidden']}
              inert={change.inert}
              className={cn(
                'group flex items-center gap-1 border-b border-line last:border-b-0',
                LIST_BLEED[bleed].row,
                change.className,
              )}
            >
              <Row
                id={e.id}
                onSelect={onSelect}
                data-e2e={
                  upcoming
                    ? `finance:upcoming:${e.id}`
                    : `finance:expense:${e.id}`
                }
              >
                <span className="relative shrink-0">
                  <CategoryAvatar
                    category={category}
                    className={cn('h-10 w-10', upcoming && 'opacity-60')}
                  />
                  {e.recurringId !== null ? (
                    <RecurringMark upcoming={upcoming} />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {e.merchant}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-ink-soft">
                    <span className="truncate">
                      {/* No day heading to carry the date of a payment ahead. */}
                      {upcoming && !byDate
                        ? plainDateLabel(day)
                        : categoryLabel(category.name)}
                    </span>
                    {e.device ? <DeviceBadge device={e.device} /> : null}
                  </span>
                </span>
                {upcoming ? (
                  <span className="text-sm font-semibold text-ink-soft tabular-nums">
                    {money(e.amount)}
                    <span className="sr-only">, nie wliczone do sumy</span>
                  </span>
                ) : (
                  <span className="text-sm font-semibold text-danger tabular-nums">
                    {spentMoney(e.amount)}
                  </span>
                )}
              </Row>
              {upcoming ? (
                // Keeps the amounts of both kinds in one column.
                <span className="w-8 shrink-0" aria-hidden="true" />
              ) : (
                <ExpenseMenu
                  expense={e}
                  scope={menuScope}
                  onMoveToday={(moved) => updateExpense(moved, period)}
                />
              )}
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
};

/**
 * Scope of the list rows: a period or filter switch (and the load it starts)
 * swaps rows silently; only edits within one scope animate.
 */
const useListScope = (period: string, filter: string, loading: boolean) => {
  const [seen, setSeen] = useState(period);
  const [switching, setSwitching] = useState(false);
  const [wasLoading, setWasLoading] = useState(loading);
  if (seen !== period) {
    setSeen(period);
    setSwitching(true);
  }
  if (wasLoading !== loading) {
    setWasLoading(loading);
    if (wasLoading && switching) setSwitching(false);
  }
  return `${filter}|${period}|${switching}`;
};

/** All expenses of the selected period, filterable by category, with upcoming payments among them. */
export const MonthExpenses = ({
  period,
  onSelect,
  preview = false,
}: {
  period: Period;
  onSelect: (id: ExpenseId) => void;
  /** A swipe neighbour: same card, but it opens no dialogs. */
  preview?: boolean;
}) => {
  const ctx = useContext();
  const expenses = ctx.useExpenses();
  const recurring = ctx.useRecurring();
  const categories = ctx.useCategories();
  const filters = ctx.useFilters();
  const narrowed = activeFilterCount(filters) > 0;
  const [filter, setFilter] = useState<CategoryId | null>(null);
  const all = useModal(EXPENSES_MODAL);
  const loading = ctx.useLoading();

  const today = todayDay();
  const inPeriod = sortExpenses(
    expensesInPeriod(expenses, period),
    filters.sort,
    filters.direction,
  );
  const tabs = categoryTabs(inPeriod, categories);
  // The chosen category may have no expenses in another period: show all then.
  const active = tabs.some((t) => t.category.id === filter) ? filter : null;
  const chosen = (e: Expense) =>
    !active || touchesCategory(e, categories, active);
  const visible = inPeriod.filter(chosen);

  // Only the present period looks ahead; a past one is just history.
  const ahead = containsDate(period, today)
    ? applyFilters(
        upcomingCharges(recurring, today).map(toUpcomingRow),
        filters,
      ).filter(chosen)
    : [];
  const sorted = (list: Expense[]) =>
    sortExpenses(list, filters.sort, filters.direction);
  // The card mixes in the nearest payments of the period (`ahead` is latest
  // first); "show all" lists every rule's next one, however far.
  const rows = sorted([
    ...ahead.filter((e) => containsDate(period, e.date)).slice(-UPCOMING_LIMIT),
    ...visible,
  ]).slice(0, MAX_VISIBLE_EXPENSES);
  const everyRow = sorted([...ahead, ...visible]);

  const sums = daySums(visible);
  const scope = useListScope(periodTitle(period), String(active), loading);

  return (
    <Card
      as="section"
      aria-labelledby="month-expenses"
      className="space-y-4 xl:col-span-6 xl:col-start-1 xl:row-start-2"
      data-e2e="finance:expenses"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="month-expenses" className="text-base font-semibold">
          Wydatki
        </h2>
        <p className="ml-auto text-sm text-ink-soft">
          {/* The period total is the hero's: a sum only for a chosen category. */}
          {visible.length < inPeriod.length
            ? `${expenseCount(visible.length)} · ${money(sumAmount(visible))}`
            : expenseCount(visible.length)}
        </p>
      </div>

      {/* Fixed height, always filled: the filter row never leaves a gap or moves the list. */}
      <div className="h-10 md:h-12">
        <div
          role="group"
          aria-label="Filtruj wydatki wg kategorii"
          data-e2e="finance:filter-row"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:pb-1 md:[scrollbar-width:thin]"
        >
          <Chip
            active={active === null}
            onClick={() => setFilter(null)}
            data-e2e="finance:filter:all"
          >
            {`Wszystkie ${inPeriod.length}`}
          </Chip>
          {tabs.map(({ category, count }) => (
            <Chip
              key={category.id}
              active={active === category.id}
              color={category.color}
              onClick={() => setFilter(category.id)}
              data-e2e={`finance:filter:${category.id}`}
            >
              {`${categoryLabel(category.name)} ${count}`}
            </Chip>
          ))}
        </div>
      </div>

      <FoldedList
        overflowing={everyRow.length > rows.length}
        onShowAll={all.open}
        data-e2e="finance:expenses-toggle"
        className={cn(
          LIST_BLEED.card.list,
          CARD_BOTTOM_CORNER,
          EXPENSES_LIST_HEIGHT,
        )}
      >
        {/* Grows with the rows, so the box notices what it cuts off. */}
        <div className="grid min-h-full grid-cols-1">
          <ExpenseList
            expenses={rows}
            categories={categories}
            onSelect={onSelect}
            scope={scope}
            menuScope="card"
            period={period}
            bleed="card"
            sums={sums}
            empty={
              <EmptyState
                variant="card"
                data-e2e="finance:expenses-empty"
                className="h-full"
                icon={Receipt}
                title={
                  narrowed
                    ? `Brak wyników dla ${describeFilters(filters, categories)}`
                    : 'Brak wydatków w tym okresie.'
                }
                description={
                  narrowed
                    ? `Żaden wydatek w okresie „${periodTitle(period)}” nie pasuje do filtrów.`
                    : `Nie dodano jeszcze wydatków: ${periodTitle(period)}.`
                }
                action={
                  narrowed ? (
                    <Button
                      variant="ghost"
                      data-e2e="finance:filters-reset"
                      onClick={() =>
                        ctx.setFilters({
                          ...NO_FILTERS,
                          sort: filters.sort,
                          direction: filters.direction,
                        })
                      }
                      className="w-auto px-3 py-1.5"
                    >
                      Wyczyść filtry
                    </Button>
                  ) : (
                    <Button
                      href={APP_ROUTER.newExpense()}
                      data-e2e="finance:expense-empty-new"
                      className="w-auto px-3 py-1.5"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Dodaj wydatek
                    </Button>
                  )
                }
              />
            }
          />
        </div>
      </FoldedList>
      {!preview && all.isOpen && (
        <DetailDialog
          modal={EXPENSES_MODAL}
          data-e2e="finance:expenses-dialog"
          title="Wydatki"
          description={
            ahead.length > 0
              ? `${periodTitle(period)} · nadchodzące nie są wliczone do sumy`
              : periodTitle(period)
          }
          onClose={all.close}
        >
          <ExpenseList
            expenses={everyRow}
            categories={categories}
            onSelect={onSelect}
            scope={scope}
            menuScope="all"
            period={period}
            bleed="modal"
            sums={sums}
          />
        </DetailDialog>
      )}
    </Card>
  );
};
