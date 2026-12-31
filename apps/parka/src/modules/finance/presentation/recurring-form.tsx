import {
  AmountError,
  amountErrorProps,
} from '@/shared/expense-form/presentation/amount-error';
import { ClearableInput } from '@/shared/ui/clearable';
import { useState, type FormEvent, type ReactNode } from 'react';
import { categoryLabel } from '@/shared/i18n/category-label';
import { Trash2 } from 'lucide-react';
import { Button, Field, Input, Select, inputClass } from '@/shared/ui/controls';
import { NumberInput } from '@/shared/ui/number-input';
import { ProductsSection } from '@/shared/expense-form/presentation/products-section';
import { useProducts } from '@/shared/expense-form/presentation/use-products';
import { defaultCategoryId } from '@/shared/expense-form/domain/products';
import type {
  CategoryId,
  Recurring,
  RecurringInterval,
} from '../domain/models';
import { useContext } from './context';
import { DialogActions } from './detail-dialog';
import { intervalLabel } from './selectors';
import { SUGGESTION_MAX_LENGTH } from '@/shared/form-memory/configuration/constraints';

const INTERVALS: RecurringInterval[] = ['weekly', 'monthly', 'yearly'];

/** Edits the rule `recurring`; it can also be removed. The caller decides what a save reaches. */
export const RecurringForm = ({
  recurring,
  onSave,
  onDone,
  onRemove,
  children,
}: {
  recurring: Recurring;
  /** Gets the edited rule once the form is valid; the caller asks how far it reaches. */
  onSave: (recurring: Recurring) => void;
  onDone: () => void;
  /** Asks to remove the rule; the caller confirms first. */
  onRemove: () => void;
  /** Rendered between the fields and the buttons. */
  children?: ReactNode;
}) => {
  const ctx = useContext();
  const categories = ctx.useCategories();
  const [name, setName] = useState(recurring.name);
  const [cost, setCost] = useState(recurring.cost);
  const [frequency, setFrequency] = useState(recurring.interval);
  const [startDate, setStartDate] = useState(recurring.startDate);
  const [endDate, setEndDate] = useState(recurring.endDate ?? '');
  const [method, setMethod] = useState(recurring.paymentMethod);
  const [categoryId, setCategoryId] = useState<CategoryId | null>(
    recurring.categoryId,
  );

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
    derivedCategoryId,
    derivedCategoryName,
    validate,
  } = useProducts({
    initial: recurring.items,
    categories,
    manualAmount: cost,
    manualCategoryId: selected,
  });

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!selected || !validate()) return;
    const values = {
      name: name.trim(),
      cost: total,
      interval: frequency,
      startDate,
      endDate: endDate || null,
      paymentMethod: method.trim(),
      categoryId: derivedCategoryId,
      items: products,
    };
    onSave({ ...recurring, ...values });
  };

  return (
    <form
      onSubmit={save}
      className="space-y-3"
      data-e2e="finance:recurring-form"
    >
      <Field label="Nazwa" required>
        <ClearableInput
          required
          maxLength={SUGGESTION_MAX_LENGTH}
          value={name}
          placeholder="np. Netflix"
          data-e2e="finance:recurring-form-name"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field
        required
        label="Koszt płatności"
        hint={hasProducts ? 'Suma produktów poniżej.' : undefined}
      >
        <NumberInput
          required
          value={total}
          readOnly={hasProducts}
          data-e2e="finance:recurring-form-cost"
          {...amountErrorProps(amountInvalid)}
          onValueChange={setCost}
        />
      </Field>
      {amountInvalid ? <AmountError /> : null}
      <Field label="Częstotliwość">
        <Select
          value={frequency}
          data-e2e="finance:recurring-form-interval"
          options={INTERVALS.map((value) => ({
            value,
            label: intervalLabel(value),
          }))}
          onValueChange={(value) => setFrequency(value as RecurringInterval)}
        />
      </Field>
      <Field
        required
        label="Pierwsza płatność"
        hint="Wydatek powstaje dopiero, gdy minie dzień płatności. Wcześniej jest tylko nadchodzący i nie liczy się do podsumowania."
      >
        <Input
          type="date"
          required
          value={startDate}
          data-e2e="finance:recurring-form-date"
          onChange={(e) => setStartDate(e.target.value)}
        />
      </Field>
      <Field
        label="Koniec (opcjonalnie)"
        hint="Po tym dniu płatność się nie powtarza. Puste = bez końca."
      >
        <Input
          type="date"
          value={endDate}
          min={startDate}
          data-e2e="finance:recurring-form-end"
          onChange={(e) => setEndDate(e.target.value)}
        />
      </Field>
      <Field
        required={!hasProducts}
        label="Kategoria"
        hint={hasProducts ? 'Wynika z kategorii produktów.' : undefined}
      >
        {hasProducts ? (
          <p className={inputClass} data-e2e="finance:recurring-form-category">
            {derivedCategoryName}
          </p>
        ) : (
          <Select
            required
            value={selected ?? ''}
            data-e2e="finance:recurring-form-category"
            options={categories.map((c) => ({
              value: c.id,
              label: categoryLabel(c.name),
            }))}
            onValueChange={(id) => setCategoryId(id as CategoryId)}
          />
        )}
      </Field>
      <Field label="Metoda płatności">
        <ClearableInput
          maxLength={SUGGESTION_MAX_LENGTH}
          value={method}
          placeholder="np. Karta"
          data-e2e="finance:recurring-form-method"
          onChange={(e) => setMethod(e.target.value)}
        />
      </Field>
      <ProductsSection
        products={products}
        categories={categories}
        newProductCategoryId={selected ?? defaultCategoryId(categories)}
        submitted={submitted}
        onChange={setProducts}
      />
      {children}
      <DialogActions
        danger={
          <Button
            variant="danger"
            className="w-auto"
            data-e2e="finance:recurring-delete"
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Usuń
          </Button>
        }
      >
        <Button variant="ghost" className="w-auto" onClick={onDone}>
          Anuluj
        </Button>
        <Button
          type="submit"
          className="w-auto"
          data-e2e="finance:recurring-form-save"
          disabled={!selected}
        >
          Zapisz zmiany
        </Button>
      </DialogActions>
    </form>
  );
};
