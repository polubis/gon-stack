import { cn } from '@repo/react-kit/cn';
import { monthNameLabel } from '@/shared/date/date';
import type { HistoryPoint } from '../domain/portfolio';
import { money, wholeMoney } from '../domain/labels';

const W = 100;
const H = 40;

const monthShort = (day: string): string =>
  monthNameLabel(Number(day.slice(5, 7)) - 1, 'short');

/**
 * Worth of the portfolio over time (solid, filled) against what was paid in
 * (dashed): the gap between the lines is the gain. Strokes keep their width
 * at any size; the data is also a table for screen readers.
 */
export const ValueChart = ({
  points,
  caption,
  className,
}: {
  points: HistoryPoint[];
  caption: string;
  className?: string;
}) => {
  const values = points.flatMap((p) => [p.value, p.paidIn]);
  const top = Math.max(1, ...values) * 1.04;
  const floor = Math.min(...values) * 0.9;
  const span = Math.max(1, top - floor);
  const x = (i: number) =>
    points.length < 2 ? W / 2 : (i / (points.length - 1)) * W;
  const y = (v: number) => H - ((v - floor) / span) * H;
  const line = (pick: (p: HistoryPoint) => number) =>
    points
      .map((p, i) => `${x(i).toFixed(2)},${y(pick(p)).toFixed(2)}`)
      .join(' ');
  const last = points.at(-1);
  const ticks = [top, floor + span / 2, floor];

  return (
    <figure className={cn('m-0 flex flex-col gap-2', className)}>
      <figcaption className="sr-only">{caption}</figcaption>
      <div className="relative h-40 md:h-48">
        {ticks.map((tick, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="absolute inset-x-0 border-t border-dashed border-line-strong"
            style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
          >
            <span className="absolute left-0 top-0 bg-card pr-1 text-micro leading-none text-ink-soft">
              {wholeMoney(tick)}
            </span>
          </div>
        ))}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <polygon
            points={`0,${H} ${line((p) => p.value)} ${W},${H}`}
            className="fill-brand/8"
          />
          <polyline
            points={line((p) => p.paidIn)}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="4 4"
            className="stroke-ink-soft"
            strokeWidth="1.5"
          />
          <polyline
            points={line((p) => p.value)}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            className="stroke-brand"
            strokeWidth="2.5"
          />
        </svg>
        {last ? (
          <span
            aria-hidden="true"
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-accent shadow-card"
            style={{ left: '100%', top: `${(y(last.value) / H) * 100}%` }}
          />
        ) : null}
      </div>
      <div aria-hidden="true" className="@container flex justify-between gap-1">
        {points.map((p, i) => (
          <span
            key={p.day}
            className={cn(
              'min-w-0 flex-1 text-center text-micro text-ink-soft first:text-left last:text-right',
              // Every other month in a narrow card or popup keeps the labels readable.
              i % 2 === 1 && i !== points.length - 1 && '@max-md:hidden',
            )}
          >
            {monthShort(p.day)}
          </span>
        ))}
      </div>
      {/* A table ignores the 1px of `sr-only` and would scroll a popup sideways: its box is hidden instead. */}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Dzień</th>
              <th scope="col">Wartość</th>
              <th scope="col">Wpłacono</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.day}>
                <th scope="row">{p.day}</th>
                <td>{money(p.value)}</td>
                <td>{money(p.paidIn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
};

/** Legend of the value chart: what each line means. */
export const ValueLegend = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-brand" />
      Wartość
    </li>
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="w-4 border-t-2 border-dashed border-ink-soft"
      />
      Wpłacono
    </li>
  </ul>
);
