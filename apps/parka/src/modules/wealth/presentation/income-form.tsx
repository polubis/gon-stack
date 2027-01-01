import { useState, type FormEvent } from 'react';
import { closeModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { Button, Field, Input, Select, Toggle } from '@/shared/ui/controls';
import { ClearableInput } from '@/shared/ui/clearable';
import { NumberInput } from '@/shared/ui/number-input';
import { newIncomeId, newIncomeSourceId } from '../domain/ids';
import { INCOME_KIND_LABEL, money } from '../domain/labels';
import type { IncomeKind, IncomeSource } from '../domain/models';
import { useContext } from './context';
import { DialogActions, WealthDialog } from './dialog';

const KINDS = Object.entries(INCOME_KIND_LABEL).map(([value, label]) => ({
  value,
  label,
}));

/**
 * New income. Opened from an expected payment it is pre-filled with the
 * source (only the real amount and day may differ); otherwise it can start
 * a new monthly source, which then shows up as expected every month.
 */
export const IncomeForm = ({
  modal,
  expected,
}: {
  modal: string;
  expected?: { source: IncomeSource; date: string };
}) => {
  const ctx = useContext();
  const today = todayDay();
  const [name, setName] = useState(expected?.source.name ?? '');
  const [amount, setAmount] = useState(expected?.source.amount ?? 0);
  const [date, setDate] = useState(
    expected && expected.date < today ? expected.date : today,
  );
  const [kind, setKind] = useState<IncomeKind>(
    expected?.source.kind ?? 'salary',
  );
  const [monthly, setMonthly] = useState(false);
  const valid =
    name.trim() !== '' && amount > 0 && date !== '' && date <= today;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const source: IncomeSource | null =
      !expected && monthly
        ? {
            id: newIncomeSourceId(),
            name: name.trim(),
            kind,
            amount,
            dayOfMonth: Math.min(28, Number(date.slice(8, 10))),
            startMonth: date.slice(0, 7),
            active: true,
          }
        : null;
    ctx.createIncome(
      {
        id: newIncomeId(),
        name: name.trim(),
        kind,
        amount,
        date,
        sourceId: expected?.source.id ?? source?.id ?? null,
      },
      source,
    );
    closeModal(modal);
  };

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:income-dialog"
      title={expected ? `Wpływ: ${expected.source.name}` : 'Nowy przychód'}
      description={
        expected
          ? `Oczekiwano ${money(expected.source.amount)}. Wpisz, ile faktycznie wpłynęło.`
          : 'Pensja, zlecenie, zwrot podatku albo inny wpływ.'
      }
      onClose={() => closeModal(modal)}
    >
      <form onSubmit={save} className="space-y-3" data-e2e="wealth:income-form">
        {expected ? null : (
          <Field label="Nazwa" required>
            <ClearableInput
              value={name}
              autoComplete="off"
              placeholder="np. Wynagrodzenie"
              data-e2e="wealth:income-name"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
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
          <>
            <Field label="Rodzaj" required>
              <Select
                required
                value={kind}
                options={KINDS}
                data-e2e="wealth:income-kind"
                onValueChange={(value) => setKind(value as IncomeKind)}
              />
            </Field>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-hover-soft px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium">Stały wpływ co miesiąc</p>
                <p className="text-xs text-ink-soft">
                  Będzie oczekiwany co miesiąc tego samego dnia.
                </p>
              </div>
              <Toggle
                checked={monthly}
                onChange={setMonthly}
                label="Stały wpływ co miesiąc"
                data-e2e="wealth:income-monthly"
              />
            </div>
          </>
        )}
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
            data-e2e="wealth:income-save"
          >
            Zapisz
          </Button>
        </DialogActions>
      </form>
    </WealthDialog>
  );
};
