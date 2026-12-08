import type { ReactNode } from 'react';
import {
  Plus,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Ring } from '@/shared/ui/ring';
import { Skeleton } from '@/shared/ui/skeleton';
import { ERROR_CODES, WARN_PCT } from '../configuration/constraints';
import { limitTone, money, percent, shareOf } from '../domain/format';
import type { FinanceSnapshot } from '../domain/models';
import { useContext } from './context';
import { Widget } from './widget';

const Stat = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
    <dt className="min-w-0 text-xs text-on-hero-soft md:text-sm">{label}</dt>
    <dd className="shrink-0 text-sm font-semibold tabular-nums md:text-base">
      {children}
    </dd>
  </div>
);

const LimitStat = ({ data }: { data: FinanceSnapshot }) => {
  if (data.monthlyLimit === null)
    return <Stat label="Limit miesięczny">Nie ustawiono</Stat>;
  const left = data.monthlyLimit - data.total;
  return left < 0 ? (
    <Stat label="Ponad limit">
      <span className="text-hero-danger">{money(-left)}</span>
    </Stat>
  ) : (
    <Stat label="Do limitu">{money(left)}</Stat>
  );
};

const Change = ({ change }: { change: number }) => {
  if (Math.round(change) === 0) return null;
  const up = change > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <p className="flex items-center gap-1 rounded-full bg-hero-track px-2.5 py-1 text-xs font-medium">
      <Icon
        className={cn('size-3.5', up ? 'text-hero-danger' : 'text-accent')}
        aria-hidden="true"
      />
      <span className="sr-only">Zmiana względem poprzedniego miesiąca: </span>
      {percent(change)}
    </p>
  );
};

const Categories = ({ data }: { data: FinanceSnapshot }) =>
  data.topCategories.length === 0 ? null : (
    <div className="flex flex-col gap-2 border-t border-hero-line pt-4">
      <h3 className="text-xs font-medium uppercase tracking-wide text-on-hero-soft">
        Najwięcej wydajesz na
      </h3>
      <ul className="flex flex-col gap-2.5">
        {data.topCategories.map((c) => (
          <li key={c.name} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: c.color }}
              />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              <span className="font-semibold tabular-nums">
                {money(c.amount)}
              </span>
              <span className="w-10 text-right text-xs tabular-nums text-on-hero-soft">
                {Math.round(c.pct)}%
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-1.5 overflow-hidden rounded-full bg-hero-track"
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, c.pct)}%`,
                  backgroundColor: c.color,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

const Ready = ({ data }: { data: FinanceSnapshot }) => {
  const pct =
    data.monthlyLimit === null ? null : shareOf(data.total, data.monthlyLimit);
  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <p className="text-sm text-on-hero-soft">Wydatki w tym miesiącu</p>
          <Change change={data.change} />
        </div>
        <p
          data-e2e="dashboard:finance-total"
          className="animate-rise text-4xl font-semibold tracking-tight tabular-nums motion-reduce:animate-none md:text-5xl"
        >
          {money(data.total)}
        </p>
      </div>
      <div className="flex items-center gap-4 md:gap-6">
        {pct === null ? null : (
          <Ring
            surface="hero"
            pct={pct}
            tone={limitTone(pct, WARN_PCT)}
            label={`Wykorzystano ${pct}% limitu miesięcznego`}
            className="size-22 md:size-24"
          />
        )}
        <dl className="min-w-0 flex-1 divide-y divide-hero-line">
          <Stat label="Średnio dziennie">{money(data.dailyAverage)}</Stat>
          <Stat label="Transakcje">{data.transactions}</Stat>
          <LimitStat data={data} />
        </dl>
      </div>
      <Categories data={data} />
    </>
  );
};

/** Mimics the ready hero: label, total, ring with three rows, bars. */
const FinanceSkeleton = () => (
  <div className="flex flex-col gap-4">
    <Skeleton className="h-4 w-40 bg-hero-track" />
    <Skeleton className="h-10 w-56 bg-hero-track md:h-12" />
    <div className="flex items-center gap-4 md:gap-6">
      <Skeleton className="size-22 shrink-0 rounded-full bg-hero-track md:size-24" />
      <div className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-5 w-full bg-hero-track" />
        <Skeleton className="h-5 w-full bg-hero-track" />
        <Skeleton className="h-5 w-full bg-hero-track" />
      </div>
    </div>
    <Skeleton className="h-16 w-full bg-hero-track" />
  </div>
);

export const FinanceWidget = ({ className }: { className?: string }) => {
  const ctx = useContext();
  const finance = ctx.useFinance();
  return (
    <Widget
      data-e2e="dashboard:finance"
      title="Finanse"
      icon={Wallet}
      href={APP_ROUTER.finance()}
      module="finanse"
      surface="hero"
      order={0}
      className={className}
      resource={finance}
      errorTitle="Nie udało się wczytać finansów"
      code={ERROR_CODES.finance}
      onRetry={() => ctx.load('finance')}
      skeleton={<FinanceSkeleton />}
      empty={(data) =>
        data.transactions === 0 && data.total === 0 ? (
          <EmptyState
            variant="card"
            icon={ReceiptText}
            title="Brak wydatków w tym miesiącu"
            description="Dodaj pierwszy wydatek lub zeskanuj paragon, a tu zobaczysz sumę, limit i top kategorie."
            action={
              <Button
                href={APP_ROUTER.newExpense()}
                className="w-auto px-4 py-2"
              >
                <Plus className="size-4" aria-hidden="true" /> Dodaj wydatek
              </Button>
            }
          />
        ) : null
      }
    >
      {(data) => <Ready data={data} />}
    </Widget>
  );
};
