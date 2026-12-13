import { Fragment, useState, type ReactNode } from 'react';
import { Plus, Receipt } from 'lucide-react';
import { useModal } from '@/shared/router/modal-stack';
import { categoryLabel } from '@/shared/i18n/category-label';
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
  Upcoming,
} from '../domain/models';
import { DetailDialog } from './detail-dialog';
import { DeviceBadge } from './device-badge';
import { useContext } from './context';
import { ExpenseMenu } from './expense-menu';
import { EXPENSES_MODAL, UPCOMING_MODAL } from './modal-ids';
import { RecurringMark, UpcomingBadge } from './recurring-badge';
import { CARD_BOTTOM_CORNER, ShowAllFade } from '@/shared/ui/show-all-fade';
import {
  categoryOf,
  categoryTabs,
  expensesInPeriod,
  sumAmount,
  touchesCategory,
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

const ROW_CLASS =
  'flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left';

/** Expense rows sit flush: the day heading above carries the list's alignment. */
const EXPENSE_ROW_CLASS = 'flex w-full items-center gap-3 py-2 text-left';

/** Every row, stored or recurring, opens its edit popup. */
const Row = ({
  id,
  onSelect,
  children,
}: {
  id: ExpenseId;
  onSelect: (id: ExpenseId) => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={() => onSelect(id)}
    data-e2e={`finance:expense:${id}`}
    className={cn(EXPENSE_ROW_CLASS, 'min-w-0 flex-1 hover:bg-hover-soft')}
  >
    {children}
  </button>
);

const expenseKey = (e: Expense) => e.id;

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

/** Rows of the expenses list grouped by day; every row opens its edit popup. */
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
              <Row id={e.id} onSelect={onSelect}>
                <span className="relative shrink-0">
                  <CategoryAvatar category={category} className="h-10 w-10" />
                  {e.recurringId !== null ? <RecurringMark /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {e.merchant}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-ink-soft">
                    <span className="truncate">
                      {categoryLabel(category.name)}
                    </span>
                    {e.device ? <DeviceBadge device={e.device} /> : null}
                  </span>
                </span>
                <span className="text-sm font-semibold text-danger tabular-nums">
                  {spentMoney(e.amount)}
                </span>
              </Row>
              <ExpenseMenu
                expense={e}
                scope={menuScope}
                onMoveToday={(moved) => updateExpense(moved, period)}
              />
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
};

/** Rows of upcoming payments; every row opens the popup of its rule. */
const UpcomingRows = ({
  upcoming,
  categories,
  onSelect,
}: {
  upcoming: Upcoming[];
  categories: Category[];
  onSelect: (id: ExpenseId) => void;
}) => (
  <ul className="divide-y divide-line">
    {upcoming.map(({ id, recurring, date }) => {
      const category = categoryOf(categories, recurring.categoryId);
      return (
        <li key={id}>
          <button
            type="button"
            onClick={() => onSelect(id)}
            data-e2e={`finance:upcoming:${id}`}
            className={cn(ROW_CLASS, 'hover:bg-hover-soft')}
          >
            <span className="relative shrink-0">
              <CategoryAvatar category={category} className="h-10 w-10" />
              <RecurringMark />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                {recurring.name}
              </span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                <span className="shrink-0">{plainDateLabel(date)}</span>
                <UpcomingBadge />
              </span>
            </span>
            <span className="text-sm font-semibold tabular-nums text-ink-soft">
              {money(recurring.cost)}
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);

/**
 * Payments the recurring rules will charge next: a projection, not expenses,
 * so they sit apart from the list and never reach a sum. Shows the nearest
 * few; `onShowAll` opens the rest.
 */
const UpcomingList = ({
  upcoming,
  categories,
  onSelect,
  onShowAll,
}: {
  upcoming: Upcoming[];
  categories: Category[];
  onSelect: (id: ExpenseId) => void;
  /** Present when more payments exist than the panel shows. */
  onShowAll?: () => void;
}) => (
  <section
    aria-labelledby="upcoming-expenses"
    className="rounded-xl border border-dashed border-line-strong p-2"
    data-e2e="finance:upcoming"
  >
    <h3
      id="upcoming-expenses"
      className="px-2 pb-1 text-xs font-semibold text-ink-soft"
    >
      Nadchodzące · nie wliczone do podsumowania
    </h3>
    <UpcomingRows
      upcoming={upcoming}
      categories={categories}
      onSelect={onSelect}
    />
    {onShowAll ? (
      <div className="flex justify-center pt-1">
        <Button
          variant="ghost"
          className="w-auto px-3 py-1.5"
          onClick={onShowAll}
          data-e2e="finance:upcoming-toggle"
        >
          Pokaż wszystkie
        </Button>
      </div>
    ) : null}
  </section>
);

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

/** All expenses of the selected period, filterable by category; upcoming payments announced apart. */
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
  const allUpcoming = useModal(UPCOMING_MODAL);
  const loading = ctx.useLoading();

  const today = todayDay();
  // Only the present period looks ahead; a past one is just history.
  const upcoming = containsDate(period, today)
    ? upcomingCharges(recurring, today, period, UPCOMING_LIMIT)
    : [];
  // The modal lists every rule, however far its next payment is.
  const everyUpcoming = upcomingCharges(recurring, today);
  const inPeriod = sortExpenses(
    expensesInPeriod(expenses, period),
    filters.sort,
    filters.direction,
  );
  const tabs = categoryTabs(inPeriod, categories);
  // The chosen category may have no expenses in another period: show all then.
  const active = tabs.some((t) => t.category.id === filter) ? filter : null;
  const visible = active
    ? inPeriod.filter((e) => touchesCategory(e, categories, active))
    : inPeriod;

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
          {`${visible.length} · ${money(sumAmount(visible))}`}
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

      {/* Stable wrapper owns the gap: the conditional widget adds no spacing of its own. */}
      <div className="space-y-3">
        {upcoming.length > 0 ? (
          <UpcomingList
            upcoming={upcoming}
            categories={categories}
            onSelect={onSelect}
            onShowAll={
              everyUpcoming.length > upcoming.length
                ? allUpcoming.open
                : undefined
            }
          />
        ) : null}

        <div
          className={cn(
            'relative overflow-hidden',
            LIST_BLEED.card.list,
            CARD_BOTTOM_CORNER,
            EXPENSES_LIST_HEIGHT,
          )}
        >
          <ExpenseList
            expenses={visible.slice(0, MAX_VISIBLE_EXPENSES)}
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
                    ? `Żaden wydatek ${periodTitle(period)} nie pasuje do filtrów.`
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
          {visible.length > MAX_VISIBLE_EXPENSES && (
            <ShowAllFade
              onClick={all.open}
              data-e2e="finance:expenses-toggle"
            />
          )}
        </div>
      </div>
      {!preview && allUpcoming.isOpen && (
        <DetailDialog
          modal={UPCOMING_MODAL}
          data-e2e="finance:upcoming-dialog"
          title="Nadchodzące"
          description="Następna płatność każdej reguły · nie wliczone do podsumowania"
          onClose={allUpcoming.close}
        >
          <UpcomingRows
            upcoming={everyUpcoming}
            categories={categories}
            onSelect={onSelect}
          />
        </DetailDialog>
      )}
      {!preview && all.isOpen && (
        <DetailDialog
          modal={EXPENSES_MODAL}
          data-e2e="finance:expenses-dialog"
          title="Wydatki"
          description={periodTitle(period)}
          onClose={all.close}
        >
          <ExpenseList
            expenses={visible}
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
