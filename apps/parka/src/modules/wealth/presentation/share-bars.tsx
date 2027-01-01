import { money } from '../domain/labels';

type Row = { key: string; label: string; amount: number; color: string };

/**
 * Ranked shares as labelled bars: reads at any card width, unlike a donut
 * whose legend gets squeezed beside it.
 */
export const ShareBars = ({
  rows,
  caption,
}: {
  rows: Row[];
  caption: string;
}) => {
  const whole = Math.max(
    1,
    rows.reduce((t, r) => t + r.amount, 0),
  );
  return (
    <ul aria-label={caption} className="flex flex-col gap-3">
      {rows.map((r) => {
        const pct = (r.amount / whole) * 100;
        return (
          <li key={r.key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-ink-soft">{r.label}</span>
              <span className="shrink-0 font-medium tabular-nums">
                {money(r.amount)}
                <span className="ml-2 inline-block w-10 text-right text-ink-soft">
                  {Math.round(pct)}%
                </span>
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-2 overflow-hidden rounded-full bg-track"
            >
              <div
                className="h-full origin-left animate-rise rounded-full motion-reduce:animate-none"
                style={{ width: `${pct}%`, backgroundColor: r.color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
};
