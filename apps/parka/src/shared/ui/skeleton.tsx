import { cn } from '@repo/react-kit/cn';

/** Placeholder block; size it like the content it stands in for. */
export const Skeleton = ({ className }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      'block animate-pulse rounded-lg bg-track motion-reduce:animate-none',
      className,
    )}
  />
);

/** Donut beside its legend (three rows), as the shared `Donut` lays them out. */
export const DonutSkeleton = () => (
  <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
    <Skeleton className="size-36 shrink-0 rounded-full" />
    <div className="w-full min-w-0 space-y-1.5 sm:flex-1">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-5 w-full" />
      ))}
    </div>
  </div>
);
