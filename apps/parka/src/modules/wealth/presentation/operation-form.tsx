import { useState, type FormEvent } from 'react';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { dayLabel } from '@/shared/date/date';
import { Field, Input, Segmented } from '@/shared/ui/controls';
import { NumberInput } from '@/shared/ui/number-input';
import { newOperationId } from '../domain/ids';
import {
  money,
  OPERATION_LABEL,
  signedMoney,
  signedPercent,
} from '../domain/labels';
import type { Investment, Operation } from '../domain/models';
import { paidInAt, valueAt, valuedOn } from '../domain/portfolio';
import { WealthDialog } from './dialog';
import { FormActions } from './form-actions';
import { operationDeleteModal, type OperationType } from './modal-ids';
import { useSave } from './use-save';

const TYPES = [
  {
    value: 'valuation',
    label: 'Wycena',
    'data-e2e': 'wealth:operation-valuation',
  },
  {
    value: 'contribution',
    label: 'Dopłata',
    'data-e2e': 'wealth:operation-contribution',
  },
  {
    value: 'withdrawal',
    label: 'Wypłata',
    'data-e2e': 'wealth:operation-withdrawal',
  },
] as const;

const AMOUNT_LABEL: Record<OperationType, string> = {
  valuation: 'Wartość całej pozycji',
  contribution: 'Kwota dopłaty',
  withdrawal: 'Kwota wypłaty',
};

const amountOf = (op: Operation): number =>
  op.type === 'valuation' ? op.value : op.amount;

/**
 * A valuation (what the whole position is worth), a contribution (money put
 * in) or a withdrawal (money taken out), new or edited, over the position.
 */
export const OperationForm = ({
  modal,
  investment,
  operation,
  initialType,
}: {
  modal: string;
  investment: Investment;
  operation?: Operation;
  initialType: OperationType;
}) => {
  const today = todayDay();
  const [id] = useState(() => operation?.id ?? newOperationId());
  const [type, setType] = useState<OperationType>(initialType);
  const [amount, setAmount] = useState(operation ? amountOf(operation) : 0);
  const [date, setDate] = useState(operation?.date ?? today);
  const { saving, save } = useSave(() => closeModal(modal));
  // The position without the edited operation, so it never counts twice.
  const others: Investment = {
    ...investment,
    operations: investment.operations.filter((op) => op.id !== id),
  };
  const current = valueAt(investment, today);
  const lastValued = valuedOn(investment, today);
  const paidIn = paidInAt(investment, date || today);
  const available = valueAt(others, date || today);
  const tooMuch = type === 'withdrawal' && amount > available;
  const valid = amount > 0 && date !== '' && date <= today && !tooMuch;
  const gain = amount - paidIn;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    save({
      type: 'save-operation',
      isNew: !operation,
      investmentId: investment.id,
      operation:
        type === 'valuation'
          ? { id, type, date, value: amount }
          : { id, type, date, amount },
    });
  };

  const preview = tooMuch
    ? `Wypłata nie może przekroczyć wartości pozycji: ${money(available)}.`
    : type === 'valuation'
      ? amount > 0
        ? `Wpłacono ${money(paidIn)}, wynik po tej wycenie: ${signedMoney(gain)}${paidIn > 0 ? ` (${signedPercent((gain / paidIn) * 100)})` : ''}.`
        : `Wpłacono dotąd ${money(paidIn)}. Wpisz wartość z konta maklerskiego lub banku.`
      : type === 'contribution'
        ? 'Dopłata zwiększy wpłaty i wartość pozycji o tę samą kwotę.'
        : `Wypłata zmniejszy wpłaty i wartość pozycji. Dostępne: ${money(available)}.`;

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:operation-dialog"
      title={
        operation
          ? `Edytuj: ${OPERATION_LABEL[operation.type].toLowerCase()}`
          : investment.name
      }
      description={
        operation
          ? investment.name
          : lastValued
            ? `Ostatnia wycena ${dayLabel(lastValued, 'short', false)}, teraz: ${money(current)}`
            : `Bez wyceny, liczone po cenie zakupu: ${money(current)}`
      }
      onClose={() => closeModal(modal)}
    >
      <form
        onSubmit={submit}
        className="space-y-3"
        data-e2e="wealth:operation-form"
      >
        {operation ? null : (
          <Segmented<OperationType>
            label="Rodzaj operacji"
            value={type}
            onChange={setType}
            options={[...TYPES]}
          />
        )}
        <div className="grid gap-3 min-[30rem]:grid-cols-2">
          <Field label={AMOUNT_LABEL[type]} required>
            <NumberInput
              required
              value={amount}
              data-e2e="wealth:operation-amount"
              onValueChange={setAmount}
            />
          </Field>
          <Field label="Na dzień" required>
            <Input
              type="date"
              value={date}
              max={today}
              data-e2e="wealth:operation-date"
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
        <p
          aria-live="polite"
          data-e2e="wealth:operation-preview"
          className={`min-h-10 rounded-2xl bg-hover-soft px-3 py-2.5 text-sm ${tooMuch ? 'text-danger' : 'text-ink-soft'}`}
        >
          {preview}
        </p>
        <FormActions
          saving={saving}
          disabled={!valid}
          data-e2e="wealth:operation-save"
          onCancel={() => closeModal(modal)}
          onDelete={
            operation
              ? () =>
                  openModal(operationDeleteModal(investment.id, operation.id))
              : undefined
          }
          deleteLabel="Usuń operację"
        />
      </form>
    </WealthDialog>
  );
};
