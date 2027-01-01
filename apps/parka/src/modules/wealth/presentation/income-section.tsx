import {
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Clock,
  Pause,
  Plus,
  Wallet,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import { daysBetween, todayDay, type Period } from '@/shared/period/period';
import { dayLabel } from '@/shared/date/date';
import { countLabel } from '@/shared/i18n/plural';
import { Button } from '@/shared/ui/controls';
import { ManageLink } from '@/shared/ui/manage-link';
import { periodLabel } from '@/shared/period-control/domain/format';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card } from '@/shared/ui/layout';
import { CardTitle } from '@/shared/ui/stats';
import { Ring } from '@/shared/ui/ring';
import {
  changeProps,
  revealChange,
  useEntrance,
  useListChanges,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import {
  INCOME_KIND_COLOR,
  INCOME_KIND_LABEL,
  money,
  PERIOD_PHRASE,
  signedMoney,
  signedPercent,
} from '../domain/labels';
import type { Expected, Income } from '../domain/models';
import { useContext } from './context';
import { HeroTrend, SectionHero } from './hero';
import { INCOME_KIND_ICON } from './kind-icons';
import {
  incomeModal,
  NEW_INCOME_MODAL,
  receiveModal,
  SOURCES_MODAL,
} from './modal-ids';
import { ShareBars } from './share-bars';
import { stagger } from './stagger';

const when = (date: string, today: string): string => {
  const days = daysBetween(today, date);
  if (days === 0) return 'Dziś';
  if (days === 1) return 'Jutro';
  return `Za ${days} dni`;
};

const StatusPill = ({
  expected,
  today,
}: {
  expected: Expected;
  today: string;
}) => {
  const { status } = expected;
  const Icon =
    status === 'received'
      ? CircleCheck
      : status === 'overdue'
        ? CircleAlert
        : Clock;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs',
        status === 'received' && 'text-gain',
        status === 'overdue' && 'text-danger',
        status === 'upcoming' && 'text-ink-soft',
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {status === 'received' ? (
        'Wpłynęło'
      ) : status === 'overdue' ? (
        'Spóźnione'
      ) : (
        <>
          <span className="sr-only">Oczekiwane </span>
          {when(expected.date, today)}
        </>
      )}
    </span>
  );
};

const Avatar = ({ kind }: { kind: Income['kind'] }) => {
  const Icon = INCOME_KIND_ICON[kind];
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-full bg-hover"
      style={{ color: INCOME_KIND_COLOR[kind] }}
    >
      <Icon className="h-5 w-5" />
    </span>
  );
};

const ExpectedRow = ({
  expected,
  today,
  preview,
}: {
  expected: Expected;
  today: string;
  preview: boolean;
}) => {
  const { source, received } = expected;
  const differs = received && received.amount !== source.amount;
  return (
    <li
      data-e2e={`wealth:expected:${source.id}`}
      className="flex items-center gap-3 border-b border-line py-3 last:border-0"
    >
      <Avatar kind={source.kind} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-sm font-medium">
          {source.name}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
          <span>{dayLabel(expected.date, 'short', false)}</span>
          <StatusPill expected={expected} today={today} />
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-sm font-semibold tabular-nums">
          {money(received?.amount ?? source.amount)}
        </span>
        {differs ? (
          <span className="text-xs text-ink-soft tabular-nums">
            oczek. {money(source.amount)}
          </span>
        ) : null}
        {received || preview ? null : (
          <Button
            variant="ghost"
            className="w-auto px-3 py-1 text-xs"
            aria-label={`Oznacz jako otrzymane: ${source.name}`}
            data-e2e={`wealth:receive:${source.id}`}
            onClick={() => openModal(receiveModal(source.id, expected.date))}
          >
            Otrzymane
          </Button>
        )}
      </div>
    </li>
  );
};

const IncomeRow = ({
  income,
  phase,
  at,
  preview,
}: {
  income: Income;
  phase: ChangePhase;
  at: number;
  preview: boolean;
}) => {
  const change = changeProps(phase);
  const entrance = useEntrance(phase);
  return (
    <li
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      onAnimationEnd={entrance.onAnimationEnd}
      style={entrance.entering ? stagger(at) : undefined}
      data-e2e={`wealth:income:${income.id}`}
      className={cn(
        'border-b border-line last:border-0',
        entrance.entering && 'animate-item-in motion-reduce:animate-none',
        change.className,
      )}
    >
      <button
        type="button"
        disabled={preview}
        aria-label={`Edytuj przychód: ${income.name}, ${money(income.amount)}, ${dayLabel(income.date, 'short', false)}`}
        onClick={() => openModal(incomeModal(income.id))}
        className="flex w-full items-center gap-3 rounded-xl px-1 py-3 text-left transition-colors hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
      >
        <Avatar kind={income.kind} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words text-sm font-medium">
            {income.name}
          </span>
          <span className="block truncate text-xs text-ink-soft">
            {dayLabel(income.date, 'short', false)} ·{' '}
            {INCOME_KIND_LABEL[income.kind]}
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-gain tabular-nums">
          {signedMoney(income.amount)}
        </span>
      </button>
    </li>
  );
};

const addSource = (
  <Button
    className="w-auto px-3 py-1.5"
    onClick={() => openModal(SOURCES_MODAL)}
  >
    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
    Dodaj źródło
  </Button>
);

const addIncome = (
  <Button
    className="w-auto px-3 py-1.5"
    data-e2e="wealth:income-empty-new"
    onClick={() => openModal(NEW_INCOME_MODAL)}
  >
    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
    Dodaj przychód
  </Button>
);

/**
 * Income of the period: how much came, what the monthly sources still owe,
 * every payment that landed and where the money comes from.
 */
export const IncomeSection = ({
  period,
  preview = false,
}: {
  period: Period;
  preview?: boolean;
}) => {
  const ctx = useContext();
  const today = todayDay();
  const summary = ctx.useIncomeSummary(period);
  const expected = ctx.useExpected(period);
  const { sources, incomes: all } = ctx.useData();
  const incomes = ctx.useIncomesIn(period);
  const paused = sources.filter((s) => !s.active).length;
  const sorted = [...incomes].sort((a, b) => b.date.localeCompare(a.date));
  const rows = useListChanges(
    sorted,
    (i) => i.id,
    `${period.from}|${period.to}`,
  );
  const named = periodLabel(period);
  const phrase = PERIOD_PHRASE[period.kind];
  const pct =
    summary.expected > 0
      ? (summary.expectedReceived / summary.expected) * 100
      : null;

  return (
    <>
      <SectionHero
        data-e2e="wealth:income-hero"
        className="lg:col-span-7"
        caption={`Przychody ${phrase}`}
        trend={
          summary.previousReceived > 0 ? (
            <HeroTrend
              value={summary.change}
              label={`${signedPercent(summary.change)} vs poprzedni okres`}
            />
          ) : null
        }
        value={
          <span data-e2e="wealth:income-total">{money(summary.received)}</span>
        }
        visual={
          pct === null ? null : (
            <Ring
              surface="hero"
              pct={pct}
              label={`Wpłynęło ${Math.round(pct)}% oczekiwanych wpływów`}
              className="size-16 min-[22.5rem]:size-22 md:size-28"
            />
          )
        }
        stats={[
          { label: 'Oczekiwane', value: money(summary.expected) },
          {
            label: 'Wpłynęło z oczekiwanych',
            value: money(summary.expectedReceived),
            tone: 'gain',
          },
          {
            label: 'Jeszcze do wpływu',
            value: money(summary.pending),
            'data-e2e': 'wealth:income-pending',
          },
        ]}
      />

      <Card
        as="section"
        aria-labelledby="income-kinds-title"
        className="flex flex-col gap-4 lg:col-span-5"
      >
        <CardTitle id="income-kinds-title">Skąd są pieniądze</CardTitle>
        {summary.byKind.length === 0 ? (
          <EmptyState
            variant="card"
            className="flex-1"
            icon={Wallet}
            title="Brak wpływów"
            description={`Brak wpływów: ${named}.`}
          />
        ) : (
          <ShareBars
            caption={`Przychody ${phrase} według rodzaju`}
            rows={summary.byKind.map((k) => ({
              key: k.kind,
              label: INCOME_KIND_LABEL[k.kind],
              amount: k.amount,
              color: INCOME_KIND_COLOR[k.kind],
            }))}
          />
        )}
      </Card>

      <Card
        as="section"
        aria-labelledby="income-expected-title"
        data-e2e="wealth:expected-list"
        className="flex flex-col gap-2 lg:col-span-6"
      >
        <div className="flex min-h-9 items-center justify-between gap-3">
          <CardTitle id="income-expected-title">Stałe wpływy</CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-soft">
              {countLabel(sources.length, ['źródło', 'źródła', 'źródeł'])}
            </span>
            {preview ? null : (
              <ManageLink
                aria-label="Zarządzaj źródłami przychodów"
                data-e2e="wealth:manage-sources"
                onClick={() => openModal(SOURCES_MODAL)}
              />
            )}
          </div>
        </div>
        {sources.length === 0 ? (
          <EmptyState
            variant="card"
            icon={CalendarClock}
            title="Brak stałych wpływów"
            description="Dodaj pensję lub najem jako źródło, a zobaczysz, czego się spodziewać i co już przyszło."
            action={addSource}
          />
        ) : expected.length === 0 ? (
          <EmptyState
            variant="card"
            icon={CalendarClock}
            title="Nic nie jest oczekiwane"
            description={
              paused === sources.length
                ? 'Wszystkie źródła są wstrzymane.'
                : `Żaden stały wpływ nie przypada w okresie: ${named}.`
            }
            action={
              paused === sources.length ? (
                <Button
                  variant="ghost"
                  className="w-auto px-3 py-1.5"
                  onClick={() => openModal(SOURCES_MODAL)}
                >
                  <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Pokaż źródła
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="max-h-96 overflow-y-auto pr-2">
            {expected.map((e) => (
              <ExpectedRow
                key={`${e.source.id}|${e.date}`}
                expected={e}
                today={today}
                preview={preview}
              />
            ))}
          </ul>
        )}
      </Card>

      <Card
        as="section"
        aria-labelledby="income-history-title"
        data-e2e="wealth:income-list"
        className="flex flex-col gap-2 lg:col-span-6"
      >
        <div className="flex min-h-9 items-center justify-between gap-3">
          <CardTitle id="income-history-title">Wpływy</CardTitle>
          <span className="text-xs text-ink-soft">
            {countLabel(incomes.length, ['wpływ', 'wpływy', 'wpływów'])}
          </span>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            variant="card"
            icon={Wallet}
            data-e2e="wealth:income-empty"
            title={
              all.length === 0 ? 'Nie masz jeszcze wpływów' : 'Brak wpływów'
            }
            description={
              all.length === 0
                ? 'Dodaj pensję, zlecenie albo zwrot.'
                : `Brak wpływów w okresie: ${named}.`
            }
            action={addIncome}
          />
        ) : (
          <ul className="max-h-96 overflow-y-auto pr-2">
            {rows.map(({ key, item, phase, at }) => (
              <IncomeRow
                key={key}
                income={item}
                phase={phase}
                at={at}
                preview={preview}
              />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
};
