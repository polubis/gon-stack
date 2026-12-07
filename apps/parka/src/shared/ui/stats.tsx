import type { ReactNode } from 'react';
import { cn } from '@repo/react-kit/cn';

/** One bar of a `BucketChart`: its own value (`done`) inside the whole (`total`). */
export type ChartBucket = {
  key: string;
  label: string;
  title: string;
  total: number;
  done: number;
};

const percentOf = (value: number, top: number): number => (value / top) * 100;

/** Counter of the hero card (`dl`), on the hero surface. */
export const HeroStat = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex min-w-0 flex-col items-center gap-0.5 px-2">
    <dt className="flex min-h-8 items-end text-center text-xs text-on-hero-soft">
      {label}
    </dt>
    <dd className="text-sm font-semibold tabular-nums md:text-base">
      {children}
    </dd>
  </div>
);

/** Label and value line of a details card (`dl`). */
export const StatRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex items-baseline justify-between gap-3 py-2 text-sm">
    <dt className="text-ink-soft">{label}</dt>
    <dd className="text-right font-medium tabular-nums">{children}</dd>
  </div>
);

/** Heading of a statistics card. */
export const CardTitle = ({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) => (
  <h2 id={id} className="flex min-h-9 items-center text-base font-semibold">
    {children}
  </h2>
);

/** Bars of a whole per bucket, the done part drawn over the rest. */
export const BucketChart = ({
  buckets,
  title,
  doneLabel,
}: {
  buckets: ChartBucket[];
  title: string;
  /** Word of the accessible name, e.g. `zrobione`. */
  doneLabel: string;
}) => {
  const top = Math.max(1, ...buckets.map((b) => b.total));
  const crowded = buckets.length > 12;
  return (
    <figure className="m-0">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="flex gap-2">
        <ul
          aria-hidden="true"
          className="flex h-48 w-6 shrink-0 flex-col-reverse justify-between text-right text-xs leading-3 text-ink-soft md:h-56"
        >
          {[0, top].map((tick) => (
            <li key={tick}>{tick}</li>
          ))}
        </ul>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-48 items-end gap-px border-b border-t border-line md:h-56">
            {buckets.map((b) => (
              <div
                key={b.key}
                tabIndex={0}
                role="img"
                aria-label={`${b.title}: ${doneLabel} ${b.done} z ${b.total}`}
                className="group relative flex h-full flex-1 items-end rounded-t-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <div
                  className={cn(
                    'relative flex w-full items-end overflow-hidden rounded-t-sm bg-brand/25',
                    b.total > 0 && 'min-h-0.5',
                    !crowded && 'mx-auto max-w-10',
                  )}
                  style={{ height: `${percentOf(b.total, top)}%` }}
                >
                  <div
                    className="w-full bg-brand"
                    style={{ height: `${percentOf(b.done, b.total || 1)}%` }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full left-1/2 z-(--z-tooltip) mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-card px-2 py-1 text-xs shadow-popover group-focus-within:block group-hover:block"
                >
                  <span className="block text-ink-soft">{b.title}</span>
                  <span className="font-semibold">
                    {b.done} z {b.total}
                  </span>
                </span>
              </div>
            ))}
          </div>
          <ul
            aria-hidden="true"
            className="mt-1 flex gap-px text-xs text-ink-soft"
          >
            {buckets.map((b, index) => (
              <li
                key={b.key}
                className={cn(
                  'relative h-4 min-w-0 flex-1',
                  crowded &&
                    index !== 0 &&
                    (index + 1) % 5 !== 0 &&
                    'invisible',
                )}
              >
                {/* Centred on its bar, never clipped by a narrow column. */}
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                  {b.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </figure>
  );
};

/** Legend of a `BucketChart`. */
export const BucketLegend = ({ done, all }: { done: string; all: string }) => (
  <ul className="flex flex-col gap-1 text-xs text-ink-soft md:flex-row md:items-center md:gap-4">
    <li className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
      {done}
    </li>
    <li className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full bg-brand/25" aria-hidden="true" />
      {all}
    </li>
  </ul>
);
