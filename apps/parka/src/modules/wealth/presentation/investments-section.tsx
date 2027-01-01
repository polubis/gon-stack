import { ChevronRight, Plus, TrendingUp } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import { todayDay, type Period } from '@/shared/period/period';
import { Button } from '@/shared/ui/controls';
import { periodLabel } from '@/shared/period-control/domain/format';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card } from '@/shared/ui/layout';
import { CardTitle } from '@/shared/ui/stats';
import {
  changeProps,
  revealChange,
  useEntrance,
  useListChanges,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { HISTORY_MONTHS } from '../configuration/constraints';
import {
  INVESTMENT_KIND_COLOR,
  INVESTMENT_KIND_LABEL,
  money,
  PERIOD_PHRASE,
  shortDay,
  signedMoney,
  signedPercent,
} from '../domain/labels';
import type { Position } from '../domain/portfolio';
import { useContext } from './context';
import { Gain } from './gain';
import { HeroTrend, SectionHero } from './hero';
import { INVESTMENT_KIND_ICON } from './kind-icons';
import { investmentModal, NEW_INVESTMENT_MODAL } from './modal-ids';
import { ShareBars } from './share-bars';
import { stagger } from './stagger';
import { ValueChart, ValueLegend } from './value-chart';

const PositionRow = ({
  position,
  phase,
  at,
  preview,
}: {
  position: Position;
  phase: ChangePhase;
  at: number;
  preview: boolean;
}) => {
  const change = changeProps(phase);
  const entrance = useEntrance(phase);
  const { investment } = position;
  const Icon = INVESTMENT_KIND_ICON[investment.kind];
  return (
    <li
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      onAnimationEnd={entrance.onAnimationEnd}
      style={entrance.entering ? stagger(at) : undefined}
      className={cn(
        'border-b border-line last:border-0',
        entrance.entering && 'animate-item-in motion-reduce:animate-none',
        change.className,
      )}
    >
      <button
        type="button"
        disabled={preview}
        data-e2e={`wealth:position:${investment.id}`}
        aria-label={`${investment.name}: ${money(position.value)}, wynik ${signedMoney(position.gain)}`}
        onClick={() => openModal(investmentModal(investment.id))}
        className="flex w-full items-center gap-3 rounded-xl px-1 py-3 text-left transition-colors hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-hover"
          style={{ color: INVESTMENT_KIND_COLOR[investment.kind] }}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words text-sm font-medium">
            {investment.name}
          </span>
          <span className="block truncate text-xs text-ink-soft">
            {INVESTMENT_KIND_LABEL[investment.kind]} ·{' '}
            {Math.round(position.share)}% portfela
            <span className="max-[30rem]:hidden">
              {position.valuedOn
                ? ` · wycena ${shortDay(position.valuedOn)}`
                : ' · bez wyceny'}
            </span>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-sm font-semibold tabular-nums">
            {money(position.value)}
          </span>
          <Gain
            amount={position.gain}
            pct={position.gainPct}
            compact
            className="text-xs"
          />
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-ink-soft max-[30rem]:hidden"
          aria-hidden="true"
        />
      </button>
    </li>
  );
};

/**
 * The portfolio at the end of the period: worth vs paid in, how it grew,
 * where it sits and every position (tap one to value or top it up).
 */
export const InvestmentsSection = ({
  period,
  preview = false,
}: {
  period: Period;
  preview?: boolean;
}) => {
  const ctx = useContext();
  const today = todayDay();
  const { investments } = ctx.useData();
  const end = period.to < today ? period.to : today;
  const portfolio = ctx.usePortfolio(period);
  const history = ctx.useHistory(end, HISTORY_MONTHS);
  // Shares shift for every row when one changes: only its own numbers flash it.
  const rows = useListChanges(
    portfolio.positions,
    (p) => p.investment.id,
    '',
    (p) => `${p.value}|${p.paidIn}`,
  );
  const phrase = PERIOD_PHRASE[period.kind];

  if (rows.length === 0)
    return (
      <EmptyState
        data-e2e="wealth:investments-empty"
        className="lg:col-span-12"
        icon={TrendingUp}
        title={
          investments.length === 0
            ? 'Portfel jest pusty'
            : 'Brak pozycji w tym okresie'
        }
        description={
          investments.length === 0
            ? 'Dodaj ETF, obligacje, lokatę albo IKE. Zobaczysz, ile wpłaciłeś, ile to jest warte i jak rośnie.'
            : `Brak pozycji w okresie: ${periodLabel(period)}.`
        }
        action={
          <Button
            className="w-auto px-4 py-2"
            data-e2e="wealth:investment-empty-new"
            onClick={() => openModal(NEW_INVESTMENT_MODAL)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Dodaj inwestycję
          </Button>
        }
      />
    );

  return (
    <>
      <SectionHero
        data-e2e="wealth:portfolio-hero"
        className="lg:col-span-12 xl:col-span-5"
        valueClassName="xl:text-5xl"
        caption={
          period.to < today
            ? 'Wartość portfela na koniec okresu'
            : 'Wartość portfela'
        }
        trend={
          <HeroTrend
            value={portfolio.gainPct}
            label={`${signedPercent(portfolio.gainPct)} łącznie`}
          />
        }
        value={
          <span data-e2e="wealth:portfolio-value">
            {money(portfolio.value)}
          </span>
        }
        stats={[
          { label: 'Wpłacono', value: money(portfolio.paidIn) },
          {
            label: 'Wynik łącznie',
            value: signedMoney(portfolio.gain),
            tone: portfolio.gain >= 0 ? 'gain' : 'loss',
            'data-e2e': 'wealth:portfolio-gain',
          },
          {
            label: `Wynik ${phrase}`,
            value: signedMoney(portfolio.periodResult),
            tone: portfolio.periodResult >= 0 ? 'gain' : 'loss',
          },
          { label: `Dopłacono ${phrase}`, value: money(portfolio.contributed) },
        ]}
      />

      <Card
        as="section"
        aria-labelledby="portfolio-history-title"
        className="flex flex-col gap-3 lg:col-span-12 xl:col-span-7"
      >
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <CardTitle id="portfolio-history-title">Wartość w czasie</CardTitle>
          <ValueLegend />
        </div>
        <ValueChart
          className="flex-1 justify-end"
          points={history}
          caption={`Wartość portfela i wpłaty w ostatnich ${HISTORY_MONTHS} miesiącach`}
        />
      </Card>

      <Card
        as="section"
        aria-labelledby="positions-title"
        data-e2e="wealth:positions"
        className="flex flex-col gap-2 lg:col-span-7"
      >
        <div className="flex min-h-9 items-center justify-between gap-3">
          <CardTitle id="positions-title">Pozycje</CardTitle>
          <Button
            variant="ghost"
            className="w-auto px-3 py-1.5"
            data-e2e="wealth:investment-new"
            disabled={preview}
            onClick={() => openModal(NEW_INVESTMENT_MODAL)}
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Dodaj
          </Button>
        </div>
        <ul className="max-h-112 overflow-y-auto pr-2">
          {rows.map(({ key, item, phase, at }) => (
            <PositionRow
              key={key}
              position={item}
              phase={phase}
              at={at}
              preview={preview}
            />
          ))}
        </ul>
      </Card>

      <Card
        as="section"
        aria-labelledby="allocation-title"
        className="flex flex-col gap-4 lg:col-span-5"
      >
        <CardTitle id="allocation-title">Alokacja</CardTitle>
        <ShareBars
          caption="Podział portfela według rodzaju inwestycji"
          rows={portfolio.allocation.map((a) => ({
            key: a.kind,
            label: INVESTMENT_KIND_LABEL[a.kind],
            amount: a.value,
            color: INVESTMENT_KIND_COLOR[a.kind],
          }))}
        />
        <p className="text-xs text-ink-soft">
          Zysk liczony od wpłat; pozycje bez wyceny liczone po cenie zakupu.
        </p>
      </Card>
    </>
  );
};
