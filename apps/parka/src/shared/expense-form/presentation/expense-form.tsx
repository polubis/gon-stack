import {
  AmountError,
  amountErrorProps,
} from '@/shared/expense-form/presentation/amount-error';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Check, LoaderCircle } from 'lucide-react';
import { categoryLabel } from '@/shared/i18n/category-label';
import { Button, Field, Input, Select, inputClass } from '@/shared/ui/controls';
import { ManageLink } from '@/shared/ui/manage-link';
import { useRememberedField } from '@/shared/form-memory/presentation/use-remembered-field';
import { useSuggestions } from '@/shared/form-memory/presentation/use-suggestions';
import {
  ManageSuggestions,
  openManageSuggestions,
} from '@/shared/form-memory/presentation/manage-suggestions';
import { Typeahead } from '@/shared/form-memory/presentation/typeahead';
import { topSuggestion } from '@/shared/form-memory/domain/suggestions';
import { Card } from '@/shared/ui/layout';
import { NumberInput } from '@/shared/ui/number-input';
import { money, toTimestamp } from '../domain/format';
import { nowDateTimeInput, toDateTimeInput } from '@/shared/date/date';
import { defaultCategoryId } from '../domain/products';
import type { Category, CategoryId, ExpenseFormValues } from '../domain/models';
import { NoCategories } from './no-categories';
import { ProductsSection } from './products-section';
import { useProducts } from './use-products';
import { ModalFooter } from '@/shared/ui/modal-footer';

type Props = {
  /** Starting values; `null` = a blank new expense. */
  base: ExpenseFormValues | null;
  categories: Category[];
  /** The categories did not load: the error shows, so no "no categories" empty state. */
  categoriesFailed?: boolean;
  saving: boolean;
  submitLabel: string;
  /** Prefill the best remembered shop, payment method and category (adding, not editing). */
  prefill?: boolean;
  /** Extra footer buttons (cancel, delete) shown next to the submit. */
  actions?: ReactNode;
  /** Opens the management of the categories over the form. */
  onManageCategories: () => void;
  onSubmit: (values: ExpenseFormValues) => void;
};

/** The one expense form: shop, date, amount or products. Adds and edits. */
export const ExpenseForm = ({
  base,
  categories,
  categoriesFailed = false,
  saving,
  submitLabel,
  prefill = false,
  actions,
  onManageCategories,
  onSubmit,
}: Props) => {
  const suggestions = useSuggestions();
  // `null` = untouched: shows the form's base, else the best remembered value.
  const [merchantInput, setMerchantInput] = useState<string | null>(null);
  const [methodInput, setMethodInput] = useState<string | null>(null);
  const merchant =
    merchantInput ??
    (base?.merchant ||
      (prefill ? topSuggestion(suggestions.items, 'merchant') : null) ||
      '');
  const method =
    methodInput ??
    (base?.paymentMethod ||
      (prefill ? topSuggestion(suggestions.items, 'paymentMethod') : null) ||
      '');
  const [date, setDate] = useState(
    base?.date ? toDateTimeInput(base.date) : nowDateTimeInput(),
  );
  const categoryMemory = useRememberedField({
    key: 'expense.categoryId',
    enabled: prefill,
    options: categories.map((c) => c.id),
  });
  const [categoryId, setCategoryId] = useState<CategoryId | null>(
    base?.categoryId ?? (categoryMemory.recalled as CategoryId | null),
  );
  const [amount, setAmount] = useState(base?.amount ?? 0);

  const selected = categories.some((c) => c.id === categoryId)
    ? categoryId
    : categories[0]?.id;
  const {
    products,
    setProducts,
    submitted,
    hasProducts,
    total,
    amountInvalid,
    derivedCategoryId: derived,
    derivedCategoryName: derivedName,
    validate,
  } = useProducts({
    initial: base?.items ?? [],
    categories,
    manualAmount: amount,
    manualCategoryId: selected,
  });

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!selected || saving) return;
    if (!validate()) return;
    const timestamp = toTimestamp(date, base?.date);
    if (!timestamp) return;
    suggestions.recordUse([
      { field: 'merchant', value: merchant },
      { field: 'paymentMethod', value: method },
    ]);
    if (!hasProducts) categoryMemory.remember(selected);
    onSubmit({
      merchant: merchant.trim(),
      date: timestamp,
      amount: total,
      categoryId: derived,
      paymentMethod: method.trim(),
      items: products,
    });
  };

  return (
    <>
      <form
        onSubmit={save}
        className="flex flex-1 flex-col"
        data-e2e="expense-form:form"
      >
        <div className="flex flex-1 flex-col gap-4">
          {categories.length === 0 && !categoriesFailed ? (
            <NoCategories
              data-e2e="expense-form:no-categories"
              onManage={onManageCategories}
            />
          ) : null}

          <Card className="space-y-3">
            <Field label="Sklep" required>
              <Typeahead
                required
                field="merchant"
                value={merchant}
                suggestions={suggestions.items}
                placeholder="np. Biedronka"
                onManage={() => openManageSuggestions('merchant')}
                data-e2e="expense-form:merchant"
                onValueChange={setMerchantInput}
              />
            </Field>
            <Field
              required
              label="Kwota"
              hint={hasProducts ? 'Suma produktów poniżej.' : undefined}
            >
              <NumberInput
                required
                value={total}
                readOnly={hasProducts}
                data-e2e="expense-form:amount"
                {...amountErrorProps(amountInvalid)}
                onValueChange={setAmount}
              />
            </Field>
            {amountInvalid ? <AmountError /> : null}
            <Field label="Data i godzina" required>
              <Input
                type="datetime-local"
                required
                value={date}
                data-e2e="expense-form:date"
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            <Field
              required={!hasProducts}
              label="Kategoria"
              action={
                categories.length > 0 && !hasProducts ? (
                  <ManageLink
                    aria-label="Zarządzaj kategoriami"
                    data-e2e="expense-form:category-manage"
                    onClick={onManageCategories}
                  />
                ) : undefined
              }
              hint={hasProducts ? 'Wynika z kategorii produktów.' : undefined}
            >
              {hasProducts ? (
                <p className={inputClass} data-e2e="expense-form:category">
                  {derivedName}
                </p>
              ) : (
                <Select
                  required
                  value={selected ?? ''}
                  data-e2e="expense-form:category"
                  options={categories.map((c) => ({
                    value: c.id,
                    label: categoryLabel(c.name),
                  }))}
                  onValueChange={(id) => setCategoryId(id as CategoryId)}
                />
              )}
            </Field>
            <Field label="Metoda płatności">
              <Typeahead
                field="paymentMethod"
                value={method}
                suggestions={suggestions.items}
                placeholder="np. Karta"
                onManage={() => openManageSuggestions('paymentMethod')}
                data-e2e="expense-form:method"
                onValueChange={setMethodInput}
              />
            </Field>
          </Card>

          <ProductsSection
            products={products}
            categories={categories}
            newProductCategoryId={selected ?? defaultCategoryId(categories)}
            submitted={submitted}
            onChange={setProducts}
          />
        </div>

        <ModalFooter className="flex flex-wrap items-center gap-3">
          <div className="grow">
            <p className="text-xs text-ink-soft">Razem</p>
            <p
              className="text-lg font-bold tabular-nums"
              data-e2e="expense-form:total"
            >
              {money(total)}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {actions}
            <Button
              type="submit"
              className="w-auto px-6"
              data-e2e="expense-form:save"
              disabled={saving || !selected}
            >
              {saving ? (
                <LoaderCircle
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Check className="h-4 w-4" aria-hidden="true" />
              )}{' '}
              {submitLabel}
            </Button>
          </div>
        </ModalFooter>
      </form>
      <ManageSuggestions memory={suggestions} />
    </>
  );
};
