import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { RotateCcw, X } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { categoryLabel } from '@/shared/i18n/category-label';
import { closeModal, useModalMounted } from '@/shared/router/modal-stack';
import { ClearableInput } from '@/shared/ui/clearable';
import { Button } from '@/shared/ui/controls';
import { SortDirectionRadios } from '@/shared/ui/sort-direction';
import { PeriodControl } from '@/shared/period-control/presentation/period-control';
import { PeriodFilter } from '@/shared/period-control/presentation/period-filter';
import { PeriodRangeDialog } from '@/shared/period-control/presentation/period-range-dialog';
import { todayDay, type Period } from '@/shared/period/period';
import { QUERY_MAX_LENGTH } from '../configuration/constraints';
import {
  activeFilterCount,
  EXPENSE_SORT_DIRECTIONS,
  EXPENSE_SORT_LABELS,
  EXPENSE_SORTS,
  KIND_FILTERS,
  KIND_LABELS,
  NO_FILTERS,
  SOURCE_FILTERS,
  SOURCE_LABELS,
} from '../domain/filters';
import type { FinanceSection } from '../domain/section';
import { useContext } from './context';
import { expensesInPeriod } from './selectors';

const CHIP =
  'pressable inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand';

const chipTone = (on: boolean) =>
  on
    ? 'border-brand bg-brand text-on-brand'
    : 'border-line bg-card text-ink hover:bg-brand-softer';

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <div
    role="group"
    aria-label={label}
    className="flex flex-col gap-2 border-b border-line pb-4"
  >
    <span aria-hidden="true" className="text-sm font-semibold text-ink">
      {label}
    </span>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

/** Single choice that can be switched off again: pressing the chosen chip clears it. */
const Toggle = ({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={pressed}
    onClick={onClick}
    className={cn(CHIP, chipTone(pressed))}
  >
    {children}
  </button>
);

/** Exactly one radio on. */
const Radios = <T extends string>({
  label,
  options,
  labels,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) => (
  <div
    role="radiogroup"
    aria-label={label}
    className="flex flex-col gap-2 border-b border-line pb-4"
  >
    <span aria-hidden="true" className="text-sm font-semibold text-ink">
      {label}
    </span>
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option === value}
          onClick={() => onChange(option)}
          className={cn(CHIP, chipTone(option === value))}
        >
          {labels[option]}
        </button>
      ))}
    </div>
  </div>
);

/**
 * Filters of the finance cards, in the look of the knowledge and time panels.
 * The period field is the one of the main view, so the counter on the apply
 * button counts what the cards show.
 * Lives in the URL modal stack; every choice is written to the query params at
 * once, so the cards change behind it and a link restores the same view.
 * Sections other than expenses are narrowed by the period only.
 */
export const FiltersDrawer = ({
  modal,
  section,
  period,
  onPeriodChange,
}: {
  modal: string;
  section: FinanceSection;
  period: Period;
  onPeriodChange: (period: Period) => void;
}) => {
  const ctx = useContext();
  const filters = ctx.useFilters();
  const categories = ctx.useCategories();
  const methods = ctx.usePaymentMethods();
  const shown = expensesInPeriod(ctx.useExpenses(), period).length;
  const { setFilters } = ctx;
  useModalMounted(modal);
  const onExpenses = section === 'expenses';
  const active = activeFilterCount(filters);
  const dirty =
    active > 0 ||
    filters.sort !== NO_FILTERS.sort ||
    filters.direction !== NO_FILTERS.direction;
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) closeModal(modal);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e="finance:filters-drawer"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (e.target instanceof HTMLElement) e.target.focus();
          }}
          className="fixed inset-y-2 right-2 z-(--z-modal) flex w-[calc(100%-1rem)] max-w-sm animate-drawer-in flex-col overflow-y-auto scroll-in-radius overscroll-contain rounded-4xl border border-line bg-card pt-3 modal-px-3 pb-0 shadow-popover focus:outline-none motion-reduce:animate-none"
        >
          <div className="flex items-start gap-3 px-1 pt-1">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-base font-semibold">
                Filtry
              </Dialog.Title>
              <Dialog.Description className="text-sm text-ink-soft">
                {!onExpenses
                  ? 'Wybierz okres.'
                  : active === 0
                    ? 'Zawęź wydatki i podsumowanie.'
                    : `Aktywne filtry: ${active}.`}
              </Dialog.Description>
            </div>
            <Dialog.Close
              data-e2e="finance:modal-close:filters"
              aria-label="Zamknij"
              className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-brand-softer focus-visible:outline-2 focus-visible:outline-brand"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="flex flex-1 flex-col gap-4 px-1 pt-4">
            <PeriodFilter>
              <PeriodControl
                period={period}
                today={todayDay()}
                onChange={onPeriodChange}
                renderRange={(range) => <PeriodRangeDialog {...range} />}
              />
            </PeriodFilter>
            {onExpenses ? (
              <>
                <ClearableInput
                  type="search"
                  data-e2e="finance:filter-query"
                  aria-label="Szukaj w wydatkach"
                  placeholder="Szukaj w sklepie i produktach"
                  maxLength={QUERY_MAX_LENGTH}
                  value={filters.query}
                  onChange={(e) =>
                    setFilters({ ...filters, query: e.target.value })
                  }
                />
                <Group label="Kategoria">
                  {categories.map((category) => (
                    <Toggle
                      key={category.id}
                      pressed={filters.categoryId === category.id}
                      onClick={() =>
                        setFilters({
                          ...filters,
                          categoryId:
                            filters.categoryId === category.id
                              ? null
                              : category.id,
                        })
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="mr-2 size-2.5 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      {categoryLabel(category.name)}
                    </Toggle>
                  ))}
                </Group>
                {methods.length > 0 ? (
                  <Group label="Metoda płatności">
                    {methods.map((method) => (
                      <Toggle
                        key={method}
                        pressed={filters.paymentMethod === method}
                        onClick={() =>
                          setFilters({
                            ...filters,
                            paymentMethod:
                              filters.paymentMethod === method ? null : method,
                          })
                        }
                      >
                        {method}
                      </Toggle>
                    ))}
                  </Group>
                ) : null}
                <Radios
                  label="Rodzaj"
                  options={KIND_FILTERS}
                  labels={KIND_LABELS}
                  value={filters.kind}
                  onChange={(kind) => setFilters({ ...filters, kind })}
                />
                <Radios
                  label="Źródło"
                  options={SOURCE_FILTERS}
                  labels={SOURCE_LABELS}
                  value={filters.source}
                  onChange={(source) => setFilters({ ...filters, source })}
                />
                <Radios
                  label="Sortuj według"
                  options={EXPENSE_SORTS}
                  labels={EXPENSE_SORT_LABELS}
                  value={filters.sort}
                  onChange={(sort) =>
                    setFilters({
                      ...filters,
                      sort,
                      direction: EXPENSE_SORT_DIRECTIONS[sort],
                    })
                  }
                />
                <SortDirectionRadios
                  data-e2e="finance:filter-direction"
                  value={filters.direction}
                  onChange={(direction) =>
                    setFilters({ ...filters, direction })
                  }
                />
              </>
            ) : null}
          </div>
          <div className="sticky bottom-0 modal-bleed-3 mt-auto flex gap-2 bg-card modal-px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            {onExpenses ? (
              <Button
                variant="ghost"
                data-e2e="finance:filters-clear"
                disabled={!dirty}
                onClick={() => setFilters(NO_FILTERS)}
                className="flex-1 disabled:opacity-50"
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Wyczyść
              </Button>
            ) : null}
            <Button
              data-e2e="finance:filters-apply"
              onClick={() => closeModal(modal)}
              className="flex-1"
            >
              {onExpenses ? `Pokaż wydatki: ${shown}` : 'Gotowe'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
