import { useState, type FormEvent } from 'react';
import { closeModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { dayLabel } from '@/shared/date/date';
import { Button, Field, Input, Segmented } from '@/shared/ui/controls';
import { NumberInput } from '@/shared/ui/number-input';
import { newOperationId } from '../domain/ids';
import { money, signedMoney, signedPercent } from '../domain/labels';
import type { Investment } from '../domain/models';
import { paidInAt, valueAt, valuedOn } from '../domain/portfolio';
import { useContext } from './context';
import { DialogActions, WealthDialog } from './dialog';
import type { OperationType } from './modal-ids';

/**
 * New valuation (what the whole position is worth) or contribution (money
 * put in), stacked over the position. A valuation previews the gain it means.
 */
export const OperationForm = ({
  modal,
  investment,
  initialType,
}: {
  modal: string;
  investment: Investment;
  initialType: OperationType;
}) => {
  const ctx = useContext();
  const today = todayDay();
  const [type, setType] = useState<OperationType>(initialType);
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(today);
  const current = valueAt(investment, today);
  const lastValued = valuedOn(investment, today);
  const paidIn = paidInAt(investment, date || today);
  const valid = amount > 0 && date !== '' && date <= today;
  const gain = amount - paidIn;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    ctx.addOperation(
      investment.id,
      type === 'valuation'
        ? { id: newOperationId(), type, date, value: amount }
        : { id: newOperationId(), type, date, amount },
    );
    closeModal(modal);
  };

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:operation-dialog"
      title={investment.name}
      description={
        lastValued
          ? `Ostatnia wycena ${dayLabel(lastValued, 'short', false)}: ${money(current)}`
          : `Bez wyceny, liczone po cenie zakupu: ${money(current)}`
      }
      onClose={() => closeModal(modal)}
    >
      <form
        onSubmit={save}
        className="space-y-3"
        data-e2e="wealth:operation-form"
      >
        <Segmented
          label="Rodzaj operacji"
          value={type}
          onChange={setType}
          options={[
            {
              value: 'valuation',
              label: 'Nowa wycena',
              'data-e2e': 'wealth:operation-valuation',
            },
            {
              value: 'contribution',
              label: 'Dopłata',
              'data-e2e': 'wealth:operation-contribution',
            },
          ]}
        />
        <div className="grid gap-3 min-[30rem]:grid-cols-2">
          <Field
            label={
              type === 'valuation' ? 'Wartość całej pozycji' : 'Kwota dopłaty'
            }
            required
          >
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
          className="min-h-10 rounded-2xl bg-hover-soft px-3 py-2.5 text-sm text-ink-soft"
        >
          {type === 'valuation'
            ? amount > 0
              ? `Wpłacono ${money(paidIn)}, wynik po tej wycenie: ${signedMoney(gain)}${paidIn > 0 ? ` (${signedPercent((gain / paidIn) * 100)})` : ''}.`
              : `Wpłacono dotąd ${money(paidIn)}. Wpisz wartość z konta maklerskiego lub banku.`
            : `Dopłata zwiększy wpłaty i wartość pozycji o tę samą kwotę.`}
        </p>
        <DialogActions>
          <Button
            variant="ghost"
            className="w-auto"
            onClick={() => closeModal(modal)}
          >
            Anuluj
          </Button>
          <Button
            type="submit"
            className="w-auto"
            disabled={!valid}
            data-e2e="wealth:operation-save"
          >
            Zapisz
          </Button>
        </DialogActions>
      </form>
    </WealthDialog>
  );
};
