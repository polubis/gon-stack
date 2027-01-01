import { useState, type FormEvent } from 'react';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { Field, Input, Select } from '@/shared/ui/controls';
import { ClearableInput } from '@/shared/ui/clearable';
import { ManageLink } from '@/shared/ui/manage-link';
import { NumberInput } from '@/shared/ui/number-input';
import { NAME_MAX_LENGTH } from '../configuration/constraints';
import { newIncomeId } from '../domain/ids';
import { INCOME_KIND_LABEL, money } from '../domain/labels';
import type { Income, IncomeKind, IncomeSource } from '../domain/models';
import { useContext } from './context';
import { WealthDialog } from './dialog';
import { FormActions } from './form-actions';
import { incomeDeleteModal, SOURCES_MODAL } from './modal-ids';
import { useSave } from './use-save';

export const INCOME_KINDS = Object.entries(INCOME_KIND_LABEL).map(
  ([value, label]) => ({ value, label }),
);

const NO_SOURCE = 'none';

/**
 * A new income, an edit of one, or the confirmation of an expected payment
 * (pre-filled from its source: only the real amount and day may differ).
 */
export const IncomeForm = ({
  modal,
  income,
  expected,
}: {
  modal: string;
  income?: Income;
  expected?: { source: IncomeSource; date: string };
}) => {
  const ctx = useContext();
  const { sources } = ctx.useData();
  const today = todayDay();
  const [id] = useState(() => income?.id ?? newIncomeId());
  const [name, setName] = useState(income?.name ?? expected?.source.name ?? '');
  const [amount, setAmount] = useState(
    income?.amount ?? expected?.source.amount ?? 0,
  );
  const [date, setDate] = useState(
    income?.date ?? (expected && expected.date < today ? expected.date : today),
  );
  const [kind, setKind] = useState<IncomeKind>(
    income?.kind ?? expected?.source.kind ?? 'salary',
  );
  const [sourceId, setSourceId] = useState<string>(
    income?.sourceId ?? expected?.source.id ?? NO_SOURCE,
  );
  const { saving, save } = useSave(() => closeModal(modal));
  // A source deleted from the list above no longer counts.
  const source = sources.find((s) => s.id === sourceId) ?? null;
  const valid =
    name.trim() !== '' && amount > 0 && date !== '' && date <= today;

  const pickSource = (value: string) => {
    setSourceId(value);
    const picked = sources.find((s) => s.id === value);
    if (!picked) return;
    setKind(picked.kind);
    if (name.trim() === '') setName(picked.name);
    if (amount === 0) setAmount(picked.amount);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    save({
      type: 'save-income',
      isNew: !income,
      income: {
        id,
        name: name.trim(),
        kind,
        amount,
        date,
        sourceId: source?.id ?? null,
      },
    });
  };

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:income-dialog"
      title={
        expected
          ? `Wpływ: ${expected.source.name}`
          : income
            ? 'Edytuj przychód'
            : 'Nowy przychód'
      }
      description={
        expected
          ? `Oczekiwano ${money(expected.source.amount)}. Wpisz, ile faktycznie wpłynęło.`
          : 'Pensja, zlecenie, zwrot podatku albo inny wpływ.'
      }
      onClose={() => closeModal(modal)}
    >
      <form
        onSubmit={submit}
        className="space-y-3"
        data-e2e="wealth:income-form"
      >
        {expected ? null : (
          <>
            <Field
              label="Źródło"
              action={
                <ManageLink
                  aria-label="Zarządzaj źródłami przychodów"
                  data-e2e="wealth:manage-sources"
                  onClick={() => openModal(SOURCES_MODAL)}
                />
              }
            >
              <Select
                value={source?.id ?? NO_SOURCE}
                options={[
                  { value: NO_SOURCE, label: 'Bez źródła (jednorazowy)' },
                  ...sources.map((s) => ({ value: s.id, label: s.name })),
                ]}
                data-e2e="wealth:income-source"
                onValueChange={pickSource}
              />
            </Field>
            <Field label="Nazwa" required>
              <ClearableInput
                value={name}
                autoComplete="off"
                maxLength={NAME_MAX_LENGTH}
                placeholder="np. Wynagrodzenie"
                data-e2e="wealth:income-name"
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          </>
        )}
        <div className="grid gap-3 min-[30rem]:grid-cols-2">
          <Field label="Kwota" required>
            <NumberInput
              required
              value={amount}
              data-e2e="wealth:income-amount"
              onValueChange={setAmount}
            />
          </Field>
          <Field label="Data wpływu" required>
            <Input
              type="date"
              value={date}
              max={today}
              data-e2e="wealth:income-date"
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
        {expected ? null : (
          <Field label="Rodzaj" required>
            <Select
              required
              value={kind}
              options={INCOME_KINDS}
              data-e2e="wealth:income-kind"
              onValueChange={(value) => setKind(value as IncomeKind)}
            />
          </Field>
        )}
        <FormActions
          saving={saving}
          disabled={!valid}
          data-e2e="wealth:income-save"
          onCancel={() => closeModal(modal)}
          onDelete={
            income ? () => openModal(incomeDeleteModal(income.id)) : undefined
          }
          deleteLabel="Usuń przychód"
        />
      </form>
    </WealthDialog>
  );
};
