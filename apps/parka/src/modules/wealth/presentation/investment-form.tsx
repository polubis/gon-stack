import { useState, type FormEvent } from 'react';
import { closeModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { Button, Field, Input, Select } from '@/shared/ui/controls';
import { ClearableInput } from '@/shared/ui/clearable';
import { NumberInput } from '@/shared/ui/number-input';
import { newInvestmentId, newOperationId } from '../domain/ids';
import { INVESTMENT_KIND_LABEL } from '../domain/labels';
import type { InvestmentKind, Operation } from '../domain/models';
import { useContext } from './context';
import { DialogActions, WealthDialog } from './dialog';

const KINDS = Object.entries(INVESTMENT_KIND_LABEL).map(([value, label]) => ({
  value,
  label,
}));

/** New position: what was paid in, and optionally what it is worth today. */
export const InvestmentForm = ({ modal }: { modal: string }) => {
  const ctx = useContext();
  const today = todayDay();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<InvestmentKind>('etf');
  const [paidIn, setPaidIn] = useState(0);
  const [date, setDate] = useState(today);
  const [value, setValue] = useState(0);
  const valid =
    name.trim() !== '' && paidIn > 0 && date !== '' && date <= today;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const operations: Operation[] = [
      { id: newOperationId(), type: 'contribution', date, amount: paidIn },
      ...(value > 0
        ? [
            {
              id: newOperationId(),
              type: 'valuation' as const,
              date: today,
              value,
            },
          ]
        : []),
    ];
    ctx.createInvestment({
      id: newInvestmentId(),
      name: name.trim(),
      kind,
      operations,
    });
    closeModal(modal);
  };

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:investment-dialog"
      title="Nowa inwestycja"
      description="Pozycja w portfelu: ile wpłaciłeś i ile jest warta."
      onClose={() => closeModal(modal)}
    >
      <form
        onSubmit={save}
        className="space-y-3"
        data-e2e="wealth:investment-form"
      >
        <Field label="Nazwa" required>
          <ClearableInput
            value={name}
            autoComplete="off"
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
            data-e2e="wealth:investment-save"
          >
            Dodaj
          </Button>
        </DialogActions>
      </form>
    </WealthDialog>
  );
};
