import type { ReactNode } from 'react';
import {
  ChevronRight,
  Receipt,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import type { E2eId } from '@/__e2e__/selectors';
import { todayDay, type Period } from '@/shared/period/period';
import { Card } from '@/shared/ui/layout';
import { CardTitle } from '@/shared/ui/stats';
import { FLOW_MONTHS } from '../configuration/constraints';
import {
  money,
  PERIOD_PHRASE,
  signedMoney,
  signedPercent,
} from '../domain/labels';
import { shiftMonth } from '../domain/portfolio';
import { useContext } from './context';
import { FlowChart, FlowLegend } from './flow-chart';
import { Gain } from './gain';
import { SectionHero } from './hero';

export type OverviewTarget = 'expenses' | 'income' | 'investments';

/** What the finance knows about expenses; the overview only shows it. */
export type ExpenseFacts = {
  /** Spent in the shown period. */
  total: number;
  /** Shown period vs the one before, in percent. */
  change: number;
  /** Spent per `YYYY-MM`. */
  byMonth: Map<string, number>;
};

const Tile = ({
  icon: Icon,
  title,
  value,
  children,
  onOpen,
  'data-e2e': dataE2e,
}: {
  icon: LucideIcon;
  title: string;
  value: string;
  children: ReactNode;
  onOpen: () => void;
  'data-e2e': E2eId;
}) => (
  <button
    type="button"
    data-e2e={dataE2e}
    onClick={onOpen}
    className="pressable group flex min-w-0 items-center gap-3 rounded-3xl border border-line bg-card p-4 text-left shadow-card hover:bg-brand-softer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:flex-col md:items-start lg:flex-row lg:items-center"
  >
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-full bg-hover text-ink"
    >
      <Icon className="h-5 w-5" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-xs text-ink-soft">{title}</span>
      <span className="block truncate text-lg font-semibold tabular-nums">
        {value}
      </span>
      <span className="block truncate text-xs">{children}</span>
    </span>
    <ChevronRight
      className="h-4 w-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none md:hidden lg:block"
      aria-hidden="true"
    />
  </button>
);

type Part = { key: string; label: string; amount: number; className: string };

/** Where the income of the period went, as one bar: shares only, amounts live in the tiles. */
const FlowBar = ({ income, parts }: { income: number; parts: Part[] }) => {
  const whole = Math.max(
    income,
    parts.reduce((t, p) => t + p.amount, 0),
    1,
  );
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-on-hero-soft">Na co poszły przychody</p>
      <div
        role="img"
        aria-label={parts
          .map((p) => `${p.label} ${Math.round((p.amount / whole) * 100)}%`)
          .join(', ')}
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-hero-track"
      >
        {parts.map((p) =>
          p.amount > 0 ? (
            <span
              key={p.key}
              className={cn(
                'h-full origin-left animate-rise motion-reduce:animate-none',
                p.className,
              )}
              style={{ width: `${(p.amount / whole) * 100}%` }}
            />
          ) : null,
        )}
      </div>
      <ul
        aria-hidden="true"
        className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-hero-soft"
      >
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-1.5">
            <span className={cn('size-2 rounded-full', p.className)} />
            {p.label}
            <span className="font-semibold text-on-hero tabular-nums">
              {Math.round((p.amount / whole) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * The three sections in one place: the balance of the period and where the
 * income went, one tile per section (tap to open it) and half a year of
 * income against expenses.
 */
export const OverviewSection = ({
  period,
  expenses,
  onOpen,
}: {
  period: Period;
  expenses: ExpenseFacts;
  onOpen: (target: OverviewTarget) => void;
}) => {
  const ctx = useContext();
  const today = todayDay();
  const income = ctx.useIncomeSummary(period);
  const portfolio = ctx.usePortfolio(period);
  const incomeByMonth = ctx.useIncomeByMonth();
  const phrase = PERIOD_PHRASE[period.kind];
  const net = income.received - expenses.total;
  const left = net - portfolio.contributed;
  const rate = income.received > 0 ? (net / income.received) * 100 : null;
  const lastMonth = (period.to < today ? period.to : today).slice(0, 7);
  const months = Array.from({ length: FLOW_MONTHS }, (_, i) => {
    const month = shiftMonth(lastMonth, i - FLOW_MONTHS + 1);
    return {
      month,
      income: incomeByMonth.get(month) ?? 0,
      expenses: expenses.byMonth.get(month) ?? 0,
    };
  });

  return (
    <>
      <SectionHero
        data-e2e="wealth:overview-hero"
        className="lg:col-span-7"
        caption={`Bilans ${phrase}`}
        trend={
          rate === null ? null : (
            <p className="rounded-full bg-hero-track px-2.5 py-1 text-xs font-medium">
              Oszczędzasz {signedPercent(rate).replace('+', '')} przychodów
            </p>
          )
        }
        value={<span data-e2e="wealth:overview-net">{signedMoney(net)}</span>}
        note={
          portfolio.contributed > 0
            ? `Po odłożeniu ${money(portfolio.contributed)} na inwestycje zostaje ${signedMoney(left)}.`
            : undefined
        }
        stats={[]}
        footer={
          <FlowBar
            income={income.received}
            parts={[
              {
                key: 'expenses',
                label: 'Wydatki',
                amount: expenses.total,
                className: 'bg-on-hero-soft',
              },
              {
                key: 'invested',
                label: 'Inwestycje',
                amount: portfolio.contributed,
                className: 'bg-accent',
              },
              {
                key: 'left',
                label: 'Zostało',
                amount: Math.max(0, left),
                className: 'bg-hero-gain/40',
              },
            ]}
          />
        }
      />

      <div className="grid gap-3 md:grid-cols-3 md:gap-4 lg:col-span-5 lg:grid-cols-1">
        <Tile
          icon={Wallet}
          title="Przychody"
          value={money(income.received)}
          data-e2e="wealth:tile-income"
          onOpen={() => onOpen('income')}
        >
          {income.pending > 0 ? (
            <span className="text-ink-soft">
              Jeszcze {money(income.pending)} do wpływu
            </span>
          ) : (
            <span className="text-gain">Wszystkie stałe wpływy dotarły</span>
          )}
        </Tile>
        <Tile
          icon={Receipt}
          title="Wydatki"
          value={money(expenses.total)}
          data-e2e="wealth:tile-expenses"
          onOpen={() => onOpen('expenses')}
        >
          <span className="text-ink-soft">
            {Math.round(expenses.change) === 0
              ? 'Tyle co w poprzednim okresie'
              : `${signedPercent(expenses.change)} vs poprzedni okres`}
          </span>
        </Tile>
        <Tile
          icon={TrendingUp}
          title="Portfel"
          value={money(portfolio.value)}
          data-e2e="wealth:tile-portfolio"
          onOpen={() => onOpen('investments')}
        >
          <Gain amount={portfolio.gain} pct={portfolio.gainPct} />
        </Tile>
      </div>

      <Card
        as="section"
        aria-labelledby="flow-title"
        className="flex flex-col gap-3 lg:col-span-12"
      >
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <CardTitle id="flow-title">
            Przychody i wydatki, {FLOW_MONTHS} miesięcy
          </CardTitle>
          <FlowLegend />
        </div>
        <FlowChart
          months={months}
          caption={`Przychody i wydatki w ostatnich ${FLOW_MONTHS} miesiącach`}
        />
      </Card>
    </>
  );
};
