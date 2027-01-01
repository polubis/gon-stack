import { cn } from '@repo/react-kit/cn';
import { Card } from '@/shared/ui/layout';
import { Skeleton } from '@/shared/ui/skeleton';

const HeroSkeleton = ({
  className,
  rows = 3,
}: {
  className: string;
  rows?: number;
}) => (
  <div
    aria-hidden="true"
    className={cn(
      'hero-card flex flex-col gap-5 rounded-4xl p-5 md:p-7 lg:h-full lg:justify-between',
      className,
    )}
  >
    <div className="flex flex-col gap-1">
      <div className="flex min-h-7 items-center">
        <Skeleton className="h-4 w-40 bg-hero-track" />
      </div>
      <Skeleton className="h-10 w-56 bg-hero-track min-[22.5rem]:h-12 md:h-15" />
    </div>
    <div className="min-w-0 divide-y divide-hero-line">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
        >
          <Skeleton className="h-4 w-24 bg-hero-track md:h-5" />
          <Skeleton className="h-5 w-16 bg-hero-track md:h-6" />
        </div>
      ))}
    </div>
  </div>
);

const ListSkeleton = ({ className }: { className: string }) => (
  <Card aria-hidden="true" className={cn('flex flex-col gap-2', className)}>
    <div className="flex min-h-9 items-center">
      <Skeleton className="h-5 w-32" />
    </div>
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="flex items-center gap-3 py-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-4 w-20" />
      </div>
    ))}
  </Card>
);

const ChartSkeleton = ({ className }: { className: string }) => (
  <Card aria-hidden="true" className={cn('flex flex-col gap-3', className)}>
    <div className="flex min-h-9 items-center">
      <Skeleton className="h-5 w-40" />
    </div>
    <Skeleton className="h-40 w-full md:h-48" />
  </Card>
);

const SharesSkeleton = ({ className }: { className: string }) => (
  <Card aria-hidden="true" className={cn('flex flex-col gap-4', className)}>
    <div className="flex min-h-9 items-center">
      <Skeleton className="h-5 w-36" />
    </div>
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="flex justify-between gap-3">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-24" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  </Card>
);

/** Placeholders shaped like the section they stand in for: nothing jumps on load. */
export const WealthSkeleton = ({
  section,
}: {
  section: 'overview' | 'income' | 'investments';
}) => {
  if (section === 'income')
    return (
      <>
        <HeroSkeleton className="lg:col-span-7" />
        <SharesSkeleton className="lg:col-span-5" />
        <ListSkeleton className="lg:col-span-6" />
        <ListSkeleton className="lg:col-span-6" />
      </>
    );
  if (section === 'investments')
    return (
      <>
        <HeroSkeleton className="lg:col-span-12 xl:col-span-5" rows={4} />
        <ChartSkeleton className="lg:col-span-12 xl:col-span-7" />
        <ListSkeleton className="lg:col-span-7" />
        <SharesSkeleton className="lg:col-span-5" />
      </>
    );
  return (
    <>
      <HeroSkeleton className="lg:col-span-7" rows={2} />
      <div className="grid gap-3 md:grid-cols-3 md:gap-4 lg:col-span-5 lg:grid-cols-1">
        {[0, 1, 2].map((i) => (
          <Card key={i} aria-hidden="true" className="flex items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-3 w-24" />
            </div>
          </Card>
        ))}
      </div>
      <ChartSkeleton className="lg:col-span-12" />
    </>
  );
};
