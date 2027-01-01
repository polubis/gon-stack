import type { ReactNode } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import type { E2eId } from '@/__e2e__/selectors';

export type HeroStatItem = {
  label: string;
  value: string;
  tone?: 'gain' | 'loss';
  'data-e2e'?: E2eId;
};

/** Signed change on the hero: arrow + text, never colour alone. */
export const HeroTrend = ({
  value,
  label,
  positiveIsGood = true,
}: {
  value: number;
  label: string;
  positiveIsGood?: boolean;
}) => {
  if (Math.round(value * 10) === 0) return null;
  const up = value > 0;
  const good = up === positiveIsGood;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <p className="flex shrink-0 items-center gap-1 rounded-full bg-hero-track px-2.5 py-1 text-xs font-medium">
      <Icon
        className={cn(
          'h-3.5 w-3.5',
          good ? 'text-hero-gain' : 'text-hero-danger',
        )}
        aria-hidden="true"
      />
      {label}
    </p>
  );
};

/**
 * Obsidian headline card of a section, same anatomy as the expenses hero:
 * caption + trend, one big number, an optional visual beside counters.
 */
export const SectionHero = ({
  caption,
  trend,
  value,
  visual,
  note,
  stats,
  footer,
  className,
  valueClassName,
  'data-e2e': dataE2e,
}: {
  /** Size steps for a hero that sits in a narrow column. */
  valueClassName?: string;
  caption: string;
  /** One sentence under the big number. */
  note?: string;
  trend?: ReactNode;
  value: ReactNode;
  visual?: ReactNode;
  stats: HeroStatItem[];
  footer?: ReactNode;
  className?: string;
  'data-e2e'?: E2eId;
}) => (
  <section
    aria-label={caption}
    data-e2e={dataE2e}
    className={cn(
      'hero-card flex flex-col gap-5 rounded-4xl p-5 shadow-popover md:p-7 lg:h-full lg:justify-between',
      className,
    )}
  >
    <div className="flex flex-col gap-1">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-sm text-on-hero-soft">{caption}</p>
        {trend}
      </div>
      <p
        className={cn(
          'animate-rise break-words text-4xl font-semibold tracking-tight tabular-nums motion-reduce:animate-none min-[22.5rem]:text-5xl md:text-6xl',
          valueClassName,
        )}
      >
        {value}
      </p>
      {note ? <p className="mt-1 text-sm text-on-hero-soft">{note}</p> : null}
    </div>
    {visual || stats.length > 0 ? (
      <div className="flex items-center gap-4 md:gap-6">
        {visual}
        <dl className="min-w-0 flex-1 divide-y divide-hero-line">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex min-w-0 items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <dt className="min-w-0 text-xs text-on-hero-soft md:text-sm">
                {stat.label}
              </dt>
              <dd
                data-e2e={stat['data-e2e']}
                className={cn(
                  'shrink-0 text-sm font-semibold tabular-nums md:text-base',
                  stat.tone === 'gain' && 'text-hero-gain',
                  stat.tone === 'loss' && 'text-hero-danger',
                )}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    ) : null}
    {footer}
  </section>
);
