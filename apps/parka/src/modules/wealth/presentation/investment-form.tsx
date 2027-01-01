import { useState, type FormEvent } from 'react';
import { closeModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { Field, Input, Select } from '@/shared/ui/controls';
import { ClearableInput } from '@/shared/ui/clearable';
import { NumberInput } from '@/shared/ui/number-input';
import { NAME_MAX_LENGTH } from '../configuration/constraints';
import { newInvestmentId, newOperationId } from '../domain/ids';
import { INVESTMENT_KIND_LABEL } from '../domain/labels';
import type { Investment, InvestmentKind, Operation } from '../domain/models';
import { WealthDialog } from './dialog';
import { FormActions } from './form-actions';
import { useSave } from './use-save';

const KINDS = Object.entries(INVESTMENT_KIND_LABEL).map(([value, label]) => ({
  value,
  label,
}));

/**
 * A new position (what was paid in, optionally what it is worth today), or the
 * name and kind of an existing one: its money is edited operation by operation.
 */
export const InvestmentForm = ({
  modal,
  investment,
}: {
  modal: string;
  investment?: Investment;
}) => {
  const today = todayDay();
  const [ids] = useState(() => ({
    investment: investment?.id ?? newInvestmentId(),
    contribution: newOperationId(),
    valuation: newOperationId(),
  }));
  const [name, setName] = useState(investment?.name ?? '');
  const [kind, setKind] = useState<InvestmentKind>(investment?.kind ?? 'etf');
  const [paidIn, setPaidIn] = useState(0);
  const [date, setDate] = useState(today);
  const [value, setValue] = useState(0);
  const { saving, save } = useSave(() => closeModal(modal));
  const valid =
    name.trim() !== '' &&
    (investment ? true : paidIn > 0 && date !== '' && date <= today);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const operations: Operation[] = investment
      ? investment.operations
      : [
          { id: ids.contribution, type: 'contribution', date, amount: paidIn },
          ...(value > 0
            ? [
                {
                  id: ids.valuation,
                  type: 'valuation' as const,
                  date: today,
                  value,
                },
              ]
            : []),
        ];
    save({
      type: 'save-investment',
      isNew: !investment,
      investment: { id: ids.investment, name: name.trim(), kind, operations },
    });
  };

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:investment-dialog"
      title={investment ? 'Edytuj inwestycję' : 'Nowa inwestycja'}
      description={
        investment
          ? 'Nazwa i rodzaj pozycji. Kwoty zmienisz w operacjach.'
          : 'Pozycja w portfelu: ile wpłaciłeś i ile jest warta.'
      }
      onClose={() => closeModal(modal)}
    >
      <form
        onSubmit={submit}
        className="space-y-3"
        data-e2e="wealth:investment-form"
      >
        <Field label="Nazwa" required>
          <ClearableInput
            value={name}
            autoComplete="off"
            maxLength={NAME_MAX_LENGTH}
            placeholder="np. ETF MSCI World"
            data-e2e="wealth:investment-name"
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Rodzaj" required>
          <Select
            required
            value={kind}
            options={KINDS}
            data-e2e="wealth:investment-kind"
            onValueChange={(next) => setKind(next as InvestmentKind)}
          />
        </Field>
        {investment ? null : (
          <>
            <div className="grid gap-3 min-[30rem]:grid-cols-2">
              <Field label="Wpłacona kwota" required>
                <NumberInput
                  required
                  value={paidIn}
                  data-e2e="wealth:investment-paid-in"
                  onValueChange={setPaidIn}
                />
              </Field>
              <Field label="Data wpłaty" required>
                <Input
                  type="date"
                  value={date}
                  max={today}
                  data-e2e="wealth:investment-date"
                  onChange={(e) => setDate(e.target.value)}
                />
              </Field>
            </div>
            <Field
              label="Aktualna wartość"
              hint="Puste pole: liczymy po cenie zakupu, wycenę dodasz później."
            >
              <NumberInput
                value={value}
                data-e2e="wealth:investment-value"
                onValueChange={setValue}
              />
            </Field>
          </>
        )}
        <FormActions
          saving={saving}
          disabled={!valid}
          submitLabel={investment ? 'Zapisz' : 'Dodaj'}
          data-e2e="wealth:investment-save"
          onCancel={() => closeModal(modal)}
        />
      </form>
    </WealthDialog>
  );
};
