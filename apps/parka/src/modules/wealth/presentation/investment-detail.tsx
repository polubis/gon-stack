import {
  ArrowUpFromLine,
  ChevronRight,
  Coins,
  LineChart,
  Pencil,
  Trash2,
} from 'lucide-react';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { dayLabel } from '@/shared/date/date';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { StatRow } from '@/shared/ui/stats';
import {
  changeProps,
  revealChange,
  useListChanges,
} from '@/shared/ui/list-changes';
import { cn } from '@repo/react-kit/cn';
import { HISTORY_MONTHS } from '../configuration/constraints';
import {
  INVESTMENT_KIND_LABEL,
  money,
  OPERATION_LABEL,
  signedMoney,
} from '../domain/labels';
import type { Investment, Operation } from '../domain/models';
import {
  gainPctOf,
  paidInAt,
  portfolioHistory,
  valueAt,
} from '../domain/portfolio';
import { DialogActions, ICON_BUTTON, WealthDialog } from './dialog';
import { Gain } from './gain';
import {
  investmentDeleteModal,
  investmentEditModal,
  operationEditModal,
  operationModal,
} from './modal-ids';
import { ValueChart, ValueLegend } from './value-chart';

const OPERATION_ICON = {
  valuation: LineChart,
  contribution: Coins,
  withdrawal: ArrowUpFromLine,
} as const;

const operationAmount = (op: Operation): string =>
  op.type === 'valuation'
    ? money(op.value)
    : signedMoney(op.type === 'contribution' ? op.amount : -op.amount);

/** One position: its numbers, its value over time and every operation. */
export const InvestmentDetail = ({
  modal,
  investment,
}: {
  modal: string;
  investment: Investment;
}) => {
  const today = todayDay();
  const value = valueAt(investment, today);
  const paidIn = paidInAt(investment, today);
  const gain = value - paidIn;
  const history = portfolioHistory([investment], today, HISTORY_MONTHS);
  const operations = [...investment.operations].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const rows = useListChanges(operations, (op) => op.id);

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:investment-detail"
      title={investment.name}
      badge={
        <span className="rounded-full bg-hover px-2 py-0.5 font-medium text-ink">
          {INVESTMENT_KIND_LABEL[investment.kind]}
        </span>
      }
      description="Wartość, wpłaty i historia operacji."
      actions={
        <>
          <button
            type="button"
            aria-label="Edytuj inwestycję"
            data-e2e="wealth:detail-edit"
            className={ICON_BUTTON}
            onClick={() => openModal(investmentEditModal(investment.id))}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Usuń inwestycję"
            data-e2e="wealth:detail-delete"
            className={cn(ICON_BUTTON, 'text-danger')}
            onClick={() => openModal(investmentDeleteModal(investment.id))}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      }
      onClose={() => closeModal(modal)}
    >
      <dl className="divide-y divide-line">
        <StatRow label="Wartość">
          <span data-e2e="wealth:detail-value">{money(value)}</span>
        </StatRow>
        <StatRow label="Wpłacono">{money(paidIn)}</StatRow>
        <StatRow label="Wynik">
          <Gain amount={gain} pct={gainPctOf(gain, paidIn)} />
        </StatRow>
      </dl>
      <div className="mt-4 space-y-2">
        <ValueChart
          points={history}
          caption={`Wartość pozycji ${investment.name} w ostatnich ${HISTORY_MONTHS} miesiącach`}
        />
        <ValueLegend />
      </div>
      <h3 className="mb-2 mt-5 text-sm font-semibold">Operacje</h3>
      {rows.length === 0 ? (
        <EmptyState
          variant="card"
          icon={Coins}
          title="Brak operacji"
          description="Dodaj dopłatę albo wycenę przyciskami poniżej."
        />
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-line">
          {rows.map(({ key, item: op, phase }) => {
            const change = changeProps(phase);
            const Icon = OPERATION_ICON[op.type];
            return (
              <li
                key={key}
                ref={revealChange(phase)}
                aria-hidden={change['aria-hidden']}
                inert={change.inert}
                className={cn(
                  'border-b border-line last:border-0',
                  change.className,
                )}
              >
                <button
                  type="button"
                  data-e2e={`wealth:operation:${op.id}`}
                  aria-label={`Edytuj: ${OPERATION_LABEL[op.type]} ${dayLabel(op.date)}, ${operationAmount(op)}`}
                  onClick={() =>
                    openModal(operationEditModal(investment.id, op.id))
                  }
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-hover text-ink-soft"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {OPERATION_LABEL[op.type]}
                    </span>
                    <span className="block text-xs text-ink-soft">
                      {dayLabel(op.date)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {operationAmount(op)}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-ink-soft max-[30rem]:hidden"
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <DialogActions>
        <Button
          variant="ghost"
          className="w-auto px-4"
          data-e2e="wealth:detail-contribute"
          onClick={() =>
            openModal(operationModal(investment.id, 'contribution'))
          }
        >
          Dopłata
        </Button>
        <Button
          variant="ghost"
          className="w-auto px-4"
          data-e2e="wealth:detail-withdraw"
          onClick={() => openModal(operationModal(investment.id, 'withdrawal'))}
        >
          Wypłata
        </Button>
        <Button
          className="w-auto px-4"
          data-e2e="wealth:detail-revalue"
          onClick={() => openModal(operationModal(investment.id, 'valuation'))}
        >
          Aktualizuj wycenę
        </Button>
      </DialogActions>
    </WealthDialog>
  );
};
