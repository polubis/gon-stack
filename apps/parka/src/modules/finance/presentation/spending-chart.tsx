import { ChartColumn } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card } from '@/shared/ui/layout';
import { shiftPeriod, type Period } from '@/shared/period/period';
import { CHART_TICKS } from '../configuration/constraints';
import { money } from '../domain/format';
import type { Summary } from '../domain/models';
import {
  labelledPoints,
  periodTitle,
  pointLabel,
  pointSpan,
  pointTitle,
} from '../domain/period';
import { bucketModal } from './modal-ids';
import { niceStep } from './selectors';
import { useFilteredEmpty } from './use-filtered-empty';

const percentOf = (value: number, top: number): number => (value / top) * 100;

// Same colors as the time and knowledge bar charts.
const SOLID = 'bg-brand';
const GHOST = 'bg-brand/25';

const Legend = ({ period }: { period: Period }) => (
  <ul className="flex flex-col gap-1 text-xs text-ink-soft md:flex-row md:items-center md:gap-4">
    <li className="flex items-center gap-1.5">
      <span className={cn('h-2 w-2 rounded-full', SOLID)} aria-hidden="true" />
      {periodTitle(period)}
    </li>
    <li className="flex items-center gap-1.5">
      <span className={cn('h-2 w-2 rounded-full', GHOST)} aria-hidden="true" />
      {periodTitle(shiftPeriod(period, -1))}
    </li>
  </ul>
);

const Chart = ({ period, summary }: { period: Period; summary: Summary }) => {
  const { series, previousSeries } = summary;
  const step = niceStep(
    Math.max(
      ...series.map((d) => d.total),
      ...previousSeries.map((d) => d.total),
    ),
    CHART_TICKS,
  );
  const top = step * CHART_TICKS;
  const ticks = Array.from({ length: CHART_TICKS + 1 }, (_, i) => i * step);

  return (
    <figure className="m-0">
      <figcaption className="sr-only">
        Wydatki w okresie {periodTitle(period)} na tle poprzedniego okresu
      </figcaption>
      <div className="flex gap-2">
        <ul
          aria-hidden="true"
          className="flex h-48 w-14 shrink-0 flex-col-reverse justify-between text-right text-xs text-ink-soft md:h-56"
        >
          {ticks.map((tick) => (
            <li key={tick} className="-my-1.5 leading-3">
              {tick} zł
            </li>
          ))}
        </ul>

        <div className="min-w-0 flex-1">
          <div className="relative h-48 md:h-56">
            <ul
              aria-hidden="true"
              className="absolute inset-0 flex flex-col-reverse justify-between"
            >
              {ticks.map((tick) => (
                <li key={tick} className="border-t border-line" />
              ))}
            </ul>
            <div className="absolute inset-0 flex items-end gap-px">
              {series.map((d) => (
                <button
                  key={d.index}
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`${pointTitle(period, d.index)}: ${money(d.total)}, pokaż wydatki`}
                  data-e2e={`finance:chart-bucket:${d.index}`}
                  onClick={() => {
                    const { from, to } = pointSpan(period, d.index);
                    openModal(bucketModal(from, to));
                  }}
                  className="group relative h-full min-w-0 flex-1 rounded-t-sm hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {(['previous', 'current'] as const).map((kind) => {
                    const total =
                      kind === 'current'
                        ? d.total
                        : (previousSeries[d.index - 1]?.total ?? 0);
                    return (
                      <div
                        key={kind}
                        className={cn(
                          'absolute bottom-0 left-0 right-0 rounded-t-sm',
                          total > 0 && 'min-h-0.5',
                          kind === 'current' ? SOLID : GHOST,
                          // Emphasised period always sits on top.
                          kind === 'current' ? 'z-(--z-raised)' : 'z-0',
                          series.length <= 12 && 'mx-auto max-w-10',
                        )}
                        style={{ height: `${percentOf(total, top)}%` }}
                      />
                    );
                  })}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute bottom-full z-(--z-tooltip) mb-1 hidden whitespace-nowrap rounded-lg bg-card px-2 py-1 text-left text-xs shadow-popover group-hover:block group-focus-visible:block',
                      // Edge bars keep the tooltip inside the card.
                      d.index <= series.length / 4
                        ? 'left-0'
                        : d.index > (series.length * 3) / 4
                          ? 'right-0'
                          : 'left-1/2 -translate-x-1/2',
                    )}
                  >
                    <span className="block text-ink-soft">
                      {pointTitle(period, d.index)}
                    </span>
                    <span className="font-semibold">{money(d.total)}</span>
                    <span className="block text-ink-soft">
                      Poprzedni:{' '}
                      {money(previousSeries[d.index - 1]?.total ?? 0)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <ul className="relative mt-1 h-4 text-xs text-ink-soft">
            {labelledPoints(period.kind, series.length).map((index, i) => (
              <li
                key={index}
                className={cn(
                  'absolute -translate-x-1/2 whitespace-nowrap',
                  // Narrow screens keep every other label so none touch.
                  i % 2 === 1 && 'max-sm:hidden',
                )}
                style={{ left: `${percentOf(index - 0.5, series.length)}%` }}
              >
                {pointLabel(period, index)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="sr-only">
        <table>
          <caption>Wydatki w czasie</caption>
          <thead>
            <tr>
              <th scope="col">Okres</th>
              <th scope="col">Wydatki</th>
              <th scope="col">Poprzedni okres</th>
            </tr>
          </thead>
          <tbody>
            {series.map((d) => (
              <tr key={d.index}>
                <th scope="row">{pointTitle(period, d.index)}</th>
                <td>{money(d.total)}</td>
                <td>{money(previousSeries[d.index - 1]?.total ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
};

export const SpendingChart = ({
  period,
  summary,
}: {
  period: Period;
  summary: Summary;
}) => {
  const filtered = useFilteredEmpty(period);
  const empty = [...summary.series, ...summary.previousSeries].every(
    (d) => d.total === 0,
  );
  return (
    <Card className="space-y-4 xl:col-span-12 xl:row-start-3">
      <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
        <h2 className="text-base font-semibold">Wydatki w czasie</h2>
        <Legend period={period} />
      </div>
      {empty ? (
        // Same height as the chart with its labels: the card never jumps.
        <EmptyState
          variant="card"
          data-e2e="finance:chart-empty"
          className="h-57 md:h-61"
          icon={ChartColumn}
          title="Brak danych do wykresu"
          description={
            filtered ??
            `Wykres pojawi się po dodaniu wydatków: ${periodTitle(period)}.`
          }
          action={
            <Button
              href={APP_ROUTER.newExpense()}
              className="w-auto px-3 py-1.5"
            >
              Dodaj wydatek
            </Button>
          }
        />
      ) : (
        <Chart period={period} summary={summary} />
      )}
    </Card>
  );
};
