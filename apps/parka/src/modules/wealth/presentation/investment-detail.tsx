import { Coins, LineChart } from 'lucide-react';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { todayDay } from '@/shared/period/period';
import { dayLabel } from '@/shared/date/date';
import { Button } from '@/shared/ui/controls';
import { StatRow } from '@/shared/ui/stats';
import {
  changeProps,
  revealChange,
  useListChanges,
} from '@/shared/ui/list-changes';
import { cn } from '@repo/react-kit/cn';
import { HISTORY_MONTHS } from '../configuration/constraints';
import { INVESTMENT_KIND_LABEL, money, signedMoney } from '../domain/labels';
import type { Investment } from '../domain/models';
import { paidInAt, portfolioHistory, valueAt } from '../domain/portfolio';
import { DialogActions, WealthDialog } from './dialog';
import { Gain } from './gain';
import { operationModal } from './modal-ids';
import { ValueChart, ValueLegend } from './value-chart';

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
      onClose={() => closeModal(modal)}
    >
      <dl className="divide-y divide-line">
        <StatRow label="Wartość">
          <span data-e2e="wealth:detail-value">{money(value)}</span>
        </StatRow>
        <StatRow label="Wpłacono">{money(paidIn)}</StatRow>
        <StatRow label="Wynik">
          <Gain amount={gain} pct={paidIn > 0 ? (gain / paidIn) * 100 : 0} />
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
      <ul className="overflow-hidden rounded-2xl border border-line">
        {rows.map(({ key, item: op, phase }) => {
          const change = changeProps(phase);
          return (
            <li
              key={key}
              ref={revealChange(phase)}
              aria-hidden={change['aria-hidden']}
              inert={change.inert}
              className={cn(
                'flex items-center gap-3 border-b border-line px-3 py-2.5 last:border-0',
                change.className,
              )}
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-hover text-ink-soft"
              >
                {op.type === 'valuation' ? (
                  <LineChart className="h-4 w-4" />
                ) : (
                  <Coins className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {op.type === 'valuation' ? 'Wycena' : 'Wpłata'}
                </p>
                <p className="text-xs text-ink-soft">{dayLabel(op.date)}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {op.type === 'valuation'
                  ? money(op.value)
                  : signedMoney(op.amount)}
              </span>
            </li>
          );
        })}
      </ul>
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
