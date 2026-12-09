import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { RotateCcw, X } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { closeModal, useModalMounted } from '@/shared/router/modal-stack';
import { ClearableInput } from '@/shared/ui/clearable';
import { Button } from '@/shared/ui/controls';
import { SortDirectionRadios } from '@/shared/ui/sort-direction';
import { QUERY_MAX_LENGTH } from '../configuration/constraints';
import {
  activeFilterCount,
  NO_FILTERS,
  PROGRESS_FILTERS,
  PROGRESS_LABELS,
  SORT_DIRECTIONS_DEFAULT,
  SORT_LABELS,
  SORTS,
} from '../domain/filters';
import { CatalogPicker, cycleCatalog } from './catalog-picker';
import { useContext } from './context';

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
 * Filters and sorting, in the look of the account drawer. Lives in the URL
 * modal stack; every choice is written to the query params at once, so the
 * lists change behind it and a link restores the same view.
 */
export const FiltersDrawer = ({ modal }: { modal: string }) => {
  const {
    filters,
    setFilters,
    categories,
    tags,
    topics,
    catalogs,
    catalog,
    selectCatalog,
  } = useContext();
  useModalMounted(modal);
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
          data-e2e="knowledge:filters-drawer"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (e.target instanceof HTMLElement) e.target.focus();
          }}
          className="fixed inset-y-2 right-2 z-(--z-modal) flex w-[calc(100%-1rem)] max-w-sm animate-drawer-in flex-col overflow-y-auto scroll-in-radius overscroll-contain rounded-4xl border border-line bg-card pt-3 modal-px-3 pb-0 shadow-popover focus:outline-none motion-reduce:animate-none"
        >
          <div className="flex items-start gap-3 px-1 pt-1">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-base font-semibold">
                Filtry i sortowanie
              </Dialog.Title>
              <Dialog.Description className="text-sm text-ink-soft">
                {active === 0
                  ? 'Zawęź listy tematów.'
                  : `Aktywne filtry: ${active}.`}
              </Dialog.Description>
            </div>
            <Dialog.Close
              data-e2e="knowledge:modal-close:filters"
              aria-label="Zamknij"
              className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-brand-softer focus-visible:outline-2 focus-visible:outline-brand"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="flex flex-1 flex-col gap-4 px-1 pt-4">
            <div
              role="group"
              aria-label="Katalog filtrów"
              className="flex flex-col gap-2 border-b border-line pb-4"
            >
              <span
                aria-hidden="true"
                className="text-sm font-semibold text-ink"
              >
                Katalog
              </span>
              <CatalogPicker
                inFilters
                catalogs={catalogs}
                catalog={catalog}
                onStep={(by) => {
                  const id = cycleCatalog(catalogs, catalog?.id ?? null, by);
                  if (id) selectCatalog(id);
                }}
                onPick={selectCatalog}
              />
            </div>
            <ClearableInput
              type="search"
              data-e2e="knowledge:filter-query"
              aria-label="Szukaj w tematach"
              placeholder="Szukaj w tytule i opisie"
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
                        filters.categoryId === category.id ? null : category.id,
                    })
                  }
                >
                  <span
                    aria-hidden="true"
                    className="mr-2 size-2.5 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  {category.name}
                </Toggle>
              ))}
            </Group>
            <Group label="Tag">
              {tags.map((tag) => (
                <Toggle
                  key={tag.id}
                  pressed={filters.tagId === tag.id}
                  onClick={() =>
                    setFilters({
                      ...filters,
                      tagId: filters.tagId === tag.id ? null : tag.id,
                    })
                  }
                >
                  {tag.name}
                </Toggle>
              ))}
            </Group>
            <Radios
              label="Postęp"
              options={PROGRESS_FILTERS}
              labels={PROGRESS_LABELS}
              value={filters.progress}
              onChange={(progress) => setFilters({ ...filters, progress })}
            />
            <Radios
              label="Sortuj według"
              options={SORTS}
              labels={SORT_LABELS}
              value={filters.sort}
              onChange={(sort) =>
                setFilters({
                  ...filters,
                  sort,
                  direction: SORT_DIRECTIONS_DEFAULT[sort],
                })
              }
            />
            <SortDirectionRadios
              data-e2e="knowledge:filter-direction"
              value={filters.direction}
              onChange={(direction) => setFilters({ ...filters, direction })}
            />
          </div>
          <div className="sticky bottom-0 modal-bleed-3 mt-auto flex gap-2 bg-card modal-px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <Button
              variant="ghost"
              data-e2e="knowledge:filters-clear"
              disabled={!dirty}
              onClick={() =>
                setFilters({ ...NO_FILTERS, catalogId: filters.catalogId })
              }
              className="flex-1 disabled:opacity-50"
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Wyczyść
            </Button>
            <Button
              data-e2e="knowledge:filters-apply"
              onClick={() => closeModal(modal)}
              className="flex-1"
            >
              {`Pokaż tematy: ${topics.length}`}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
