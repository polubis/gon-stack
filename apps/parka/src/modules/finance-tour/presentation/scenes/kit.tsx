import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@repo/react-kit/cn';
import { Card } from '@/shared/ui/layout';

/*
 * Pieces of the tour demo scenes. A scene is a fake screen built from the
 * app's own UI parts and tokens, with made-up data. It never calls an API.
 *
 * Every element is styled in its END state; a `Beat` only animates it there
 * once, after `at` seconds (CSS `--at`). So reduced motion (`animate-none`)
 * and pause both leave a clear picture, and nothing repeats or flashes.
 * `out`, `swipe` and `tap` end hidden: reduced motion hides them outright.
 */

const BEATS = {
  in: 'animate-demo-in motion-reduce:animate-none',
  pop: 'animate-demo-pop motion-reduce:animate-none',
  grow: 'origin-left animate-demo-grow motion-reduce:animate-none',
  rise: 'origin-bottom animate-demo-rise motion-reduce:animate-none',
  type: 'animate-demo-type motion-reduce:animate-none',
  glow: 'animate-demo-glow motion-reduce:animate-none',
  out: 'animate-demo-out motion-reduce:hidden',
  swipe: 'animate-demo-swipe motion-reduce:hidden',
} as const;

type BeatKind = keyof typeof BEATS;

const atStyle = (at: number): CSSProperties =>
  ({ '--at': `${at}s` }) as CSSProperties;

export const Beat = ({
  kind,
  at = 0,
  as: As = 'div',
  className,
  children,
}: {
  kind: BeatKind;
  /** Seconds from the scene start. */
  at?: number;
  as?: 'div' | 'span' | 'li' | 'p';
  className?: string;
  children?: ReactNode;
}) => (
  // Plain join, not `cn`: tailwind-merge would drop `text-caption` next to
  // a text colour, and beats never clash with the caller's classes.
  <As className={`${BEATS[kind]} ${className ?? ''}`} style={atStyle(at)}>
    {children}
  </As>
);

/** A finger tap on its (relative) parent: a lime ring that fades out. */
export const Tap = ({ at }: { at: number }) => (
  <span
    className="pointer-events-none absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2 animate-demo-tap rounded-full border-2 border-brand bg-accent/60 motion-reduce:hidden"
    style={atStyle(at)}
  />
);

/**
 * Children share one grid cell: a screen swaps for the next in place, and
 * the stack keeps the size of the biggest one (no collapse when one hides).
 */
export const Stack = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn('grid items-start *:[grid-area:1/1]', className)}>
    {children}
  </div>
);

/** Same box on every scene: switching scenes never resizes the dialog. */
export const Frame = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      'relative flex h-64 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-line bg-surface px-3 text-left md:h-72',
      className,
    )}
  >
    {children}
  </div>
);

/** One screen of the app, shrunk. */
export const Screen = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <Card
    className={cn('w-full max-w-72 space-y-2 p-3 shadow-popover', className)}
  >
    {children}
  </Card>
);

export const ScreenTitle = ({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) => (
  <div className="flex items-center justify-between gap-2">
    <p className="text-sm font-bold">{children}</p>
    {aside}
  </div>
);

/** Round tinted icon slot, as in the app's lists. */
export const IconDot = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={cn(
      'grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-brand',
      className,
    )}
  >
    {children}
  </span>
);

/** List row: icon, name, value. */
export const Row = ({
  icon,
  name,
  value,
  className,
}: {
  icon?: ReactNode;
  name: ReactNode;
  value?: ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      'flex items-center gap-2 rounded-xl border border-line bg-card p-2 text-xs',
      className,
    )}
  >
    {icon}
    <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
    {value ? (
      <span className="shrink-0 text-ink-soft tabular-nums">{value}</span>
    ) : null}
  </div>
);

/** Labelled read-only input; its text can be typed in by a `type` beat. */
export const Field = ({
  label,
  children,
  typeAt,
}: {
  label: string;
  children: ReactNode;
  typeAt?: number;
}) => (
  <div>
    <p className="text-micro text-ink-soft">{label}</p>
    <div className="mt-0.5 flex min-h-7 items-center gap-1 rounded-lg border border-line-strong bg-card px-2 text-xs font-medium whitespace-nowrap">
      {typeAt === undefined ? (
        children
      ) : (
        <Beat
          kind="type"
          at={typeAt}
          as="span"
          className="flex items-center gap-1"
        >
          {children}
        </Beat>
      )}
    </div>
  </div>
);

/** Pill like the app's buttons; `relative` so a `Tap` can sit on it. */
export const Pill = ({
  children,
  tone = 'brand',
  className,
}: {
  children: ReactNode;
  tone?: 'brand' | 'ghost' | 'accent';
  className?: string;
}) => (
  <span
    className={`text-caption ${cn(
      'relative inline-flex min-h-7 items-center justify-center gap-1 rounded-full px-3 font-semibold',
      tone === 'brand' && 'bg-brand text-on-brand',
      tone === 'ghost' && 'border border-line-strong bg-card text-ink',
      tone === 'accent' && 'bg-accent text-on-accent',
      className,
    )}`}
  >
    {children}
  </span>
);

/** Bar that fills to `pct` (its end state) by a `grow` beat. */
export const Meter = ({
  pct,
  at,
  tone = 'brand',
}: {
  pct: number;
  at: number;
  tone?: 'brand' | 'warn' | 'danger';
}) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-track">
    <div className="h-full" style={{ width: `${pct}%` }}>
      <Beat
        kind="grow"
        at={at}
        className={cn(
          'h-full rounded-full',
          tone === 'brand' && 'bg-brand',
          tone === 'warn' && 'bg-warn',
          tone === 'danger' && 'bg-danger-strong',
        )}
      />
    </div>
  </div>
);
