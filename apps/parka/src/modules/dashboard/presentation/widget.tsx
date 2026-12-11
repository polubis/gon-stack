import { useId, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import type { E2eId } from '@/__e2e__/selectors';
import { ErrorState } from '@/shared/ui/error-state';
import type { Resource } from '../domain/models';

type Surface = 'hero' | 'card';

type Props<T> = {
  title: string;
  icon: LucideIcon;
  href: string;
  /** Module name for the link's accessible name, e.g. `finanse`. */
  module: string;
  resource: Resource<T>;
  errorTitle: string;
  code: string;
  onRetry: () => void;
  skeleton: ReactNode;
  /** Shown instead of `children` when the data holds nothing yet. */
  empty: (data: T) => ReactNode | null;
  /** Ready look; error and empty always sit on the plain card. */
  surface?: Surface;
  /** Entry stagger slot. */
  order: number;
  className?: string;
  'data-e2e': E2eId;
  children: (data: T) => ReactNode;
};

const FRAME: Record<Surface, string> = {
  hero: 'hero-card rounded-4xl shadow-popover',
  card: 'rounded-3xl border border-line bg-card shadow-card',
};

const CHIP: Record<Surface, string> = {
  hero: 'bg-hero-track text-accent',
  card: 'bg-brand-soft text-brand',
};

const LINK: Record<Surface, string> = {
  hero: 'text-on-hero-soft hover:bg-hero-track hover:text-on-hero focus-visible:ring-accent',
  card: 'text-ink-soft hover:bg-hover hover:text-ink focus-visible:ring-brand',
};

/**
 * One bento tile. Own load state: skeleton, error (retry/back), empty or data.
 * Never waits for nor breaks the other tiles.
 */
export const Widget = <T,>({
  title,
  icon: Icon,
  href,
  module,
  resource,
  errorTitle,
  code,
  onRetry,
  skeleton,
  empty,
  surface = 'card',
  order,
  className,
  'data-e2e': dataE2e,
  children,
}: Props<T>) => {
  const headingId = useId();
  const emptyView = resource.status === 'ready' ? empty(resource.data) : null;
  const look: Surface =
    resource.status === 'error' || emptyView !== null ? 'card' : surface;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={resource.status === 'loading'}
      data-e2e={dataE2e}
      style={{ animationDelay: `${order * 70}ms` } as CSSProperties}
      className={cn(
        'flex min-w-0 animate-item-in flex-col gap-4 p-4 motion-reduce:animate-none md:p-5',
        FRAME[look],
        className,
      )}
    >
      <header className="flex min-h-9 items-center gap-3">
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-full',
            CHIP[look],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <h2
          id={headingId}
          className="min-w-0 flex-1 truncate text-base font-semibold"
        >
          {title}
        </h2>
        <a
          href={href}
          aria-label={`Otwórz ${module}`}
          className={cn(
            'pressable flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2',
            LINK[look],
          )}
        >
          Otwórz
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </header>
      {/* One grid cell holds the skeleton and the real state on top of each other:
          the tile keeps the height of the skeleton (the ready look), so data,
          an error or an empty state arriving never moves the tiles below. */}
      <div className="grid min-w-0 flex-1 *:col-start-1 *:row-start-1">
        <div
          aria-hidden="true"
          className={cn(
            'flex min-w-0 flex-col',
            resource.status !== 'loading' && 'invisible',
          )}
        >
          {skeleton}
        </div>
        {resource.status === 'loading' ? null : (
          <div className="flex min-w-0 flex-col gap-4">
            {resource.status === 'error' ? (
              <ErrorState
                title={errorTitle}
                code={code}
                description={resource.message}
                onRetry={onRetry}
                backHref={href}
              />
            ) : (
              (emptyView ?? children(resource.data))
            )}
          </div>
        )}
      </div>
    </section>
  );
};
