import { useState, type FormEvent } from 'react';
import { closeModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { Field, Input, Select, Toggle } from '@/shared/ui/controls';
import { ClearableInput } from '@/shared/ui/clearable';
import { NumberInput } from '@/shared/ui/number-input';
import { MAX_PAY_DAY, NAME_MAX_LENGTH } from '../configuration/constraints';
import { newIncomeSourceId } from '../domain/ids';
import type { IncomeKind, IncomeSource } from '../domain/models';
import { WealthDialog } from './dialog';
import { FormActions } from './form-actions';
import { INCOME_KINDS } from './income-form';
import { useSave } from './use-save';

const DAYS = Array.from({ length: MAX_PAY_DAY }, (_, i) => ({
  value: String(i + 1),
  label: String(i + 1),
}));

/** A monthly source, new or edited. */
export const SourceForm = ({
  modal,
  source,
}: {
  modal: string;
  source?: IncomeSource;
}) => {
  const [id] = useState(() => source?.id ?? newIncomeSourceId());
  const [name, setName] = useState(source?.name ?? '');
  const [amount, setAmount] = useState(source?.amount ?? 0);
  const [kind, setKind] = useState<IncomeKind>(source?.kind ?? 'salary');
  const [dayOfMonth, setDayOfMonth] = useState(source?.dayOfMonth ?? 10);
  const [startMonth, setStartMonth] = useState(
    source?.startMonth ?? todayDay().slice(0, 7),
  );
  const [active, setActive] = useState(source?.active ?? true);
  const { saving, save } = useSave(() => closeModal(modal));
  const valid =
    name.trim() !== '' && amount > 0 && /^\d{4}-\d{2}$/.test(startMonth);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    save({
      type: 'save-source',
      isNew: !source,
      source: {
        id,
        name: name.trim(),
        kind,
        amount,
        dayOfMonth,
        startMonth,
        active,
      },
    });
  };

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:source-dialog"
      title={source ? 'Edytuj źródło' : 'Nowe źródło'}
      description="Wpływ oczekiwany co miesiąc tego samego dnia."
      onClose={() => closeModal(modal)}
    >
      <form
        onSubmit={submit}
        className="space-y-3"
        data-e2e="wealth:source-form"
      >
        <Field label="Nazwa" required>
          <ClearableInput
            value={name}
            autoComplete="off"
            maxLength={NAME_MAX_LENGTH}
            placeholder="np. Wynagrodzenie"
            data-e2e="wealth:source-name"
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <div className="grid gap-3 min-[30rem]:grid-cols-2">
          <Field label="Kwota" required>
            <NumberInput
              required
              value={amount}
              data-e2e="wealth:source-amount"
              onValueChange={setAmount}
            />
          </Field>
          <Field label="Rodzaj" required>
            <Select
              required
              value={kind}
              options={INCOME_KINDS}
              data-e2e="wealth:source-kind"
              onValueChange={(value) => setKind(value as IncomeKind)}
            />
          </Field>
          <Field label="Dzień miesiąca" required>
            <Select
              required
              value={String(dayOfMonth)}
              options={DAYS}
              data-e2e="wealth:source-day"
              onValueChange={(value) => setDayOfMonth(Number(value))}
            />
          </Field>
          <Field label="Od miesiąca" required>
            <Input
              type="month"
              value={startMonth}
              data-e2e="wealth:source-start"
              onChange={(e) => setStartMonth(e.target.value)}
            />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-hover-soft px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-medium">Aktywne</p>
            <p className="text-xs text-ink-soft">
              Wyłączone nie jest oczekiwane.
            </p>
          </div>
          <Toggle
            checked={active}
            onChange={setActive}
            label="Aktywne"
            data-e2e="wealth:source-active"
          />
        </div>
        <FormActions
          saving={saving}
          disabled={!valid}
          data-e2e="wealth:source-save"
          onCancel={() => closeModal(modal)}
        />
      </form>
    </WealthDialog>
  );
};
