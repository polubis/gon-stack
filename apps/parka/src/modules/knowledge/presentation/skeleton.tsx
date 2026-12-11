import { cn } from '@repo/react-kit/cn';
import { Card } from '@/shared/ui/layout';
import { FOLD_BOX, LIST_BOX } from '@/shared/ui/show-all-fade';
import { DonutSkeleton, Skeleton } from '@/shared/ui/skeleton';
import { SKELETON_ROWS } from '../configuration/constraints';

const range = (length: number) => Array.from({ length }, (_, i) => i);

/** Mimics the summary: ring, finished count and the three counters. */
const HeroSkeleton = () => (
  <div
    aria-hidden="true"
    className="hero-card flex flex-col gap-4 rounded-4xl p-5 md:p-7 xl:col-span-5 xl:h-full xl:justify-center"
  >
    <div className="flex items-center gap-5">
      <Skeleton className="size-28 rounded-full bg-hero-track md:size-32" />
      <div className="flex flex-col gap-1">
        <Skeleton className="h-4 w-32 bg-hero-track" />
        <Skeleton className="h-10 w-24 bg-hero-track md:h-12" />
      </div>
    </div>
    <div className="grid grid-cols-3 divide-x divide-hero-line border-t border-hero-line pt-4">
      {range(3).map((i) => (
        <div key={i} className="flex flex-col items-center gap-0.5 px-2">
          <Skeleton className="h-8 w-full bg-hero-track" />
          <Skeleton className="h-6 w-8 bg-hero-track" />
        </div>
      ))}
    </div>
  </div>
);

/** Mimics the list card: heading row, then the same fixed-height box as the loaded list. */
const ListSkeleton = () => (
  <Card aria-hidden="true" className="flex flex-col gap-4 xl:col-span-7">
    <div className="flex h-6 items-center">
      <Skeleton className="h-5 w-24" />
    </div>
    <ul className={cn('flex flex-col overflow-hidden', LIST_BOX)}>
      {range(SKELETON_ROWS).map((i) => (
        <li key={i} className="flex flex-col gap-1.5 p-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-2 w-full rounded-full" />
        </li>
      ))}
    </ul>
  </Card>
);

/** The whole screen as placeholders, in the order and grid of the loaded one. */
export const ScreenSkeleton = () => (
  <div
    data-e2e="knowledge:skeleton"
    className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start"
  >
    <HeroSkeleton />
    <ListSkeleton />
  </div>
);

/** Mimics the statistics cards below the topics: same order, spans and fixed-height bodies. */
export const InsightsSkeleton = () => (
  <div
    aria-hidden="true"
    data-e2e="knowledge:stats-skeleton"
    className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start"
  >
    <Card className="space-y-4 xl:col-span-6">
      <Skeleton className="h-9 w-28" />
      <DonutSkeleton />
    </Card>
    {range(3).map((i) => (
      <Card key={i} className="space-y-4 xl:col-span-6">
        <Skeleton className="h-9 w-28" />
        <Skeleton className={cn('w-full', FOLD_BOX)} />
      </Card>
    ))}
    <Card className="space-y-4 xl:col-span-12">
      <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
        <Skeleton className="h-6 w-40" />
        <div className="flex flex-col gap-1 md:flex-row md:gap-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
      <div>
        <Skeleton className="h-48 w-full md:h-56" />
        <Skeleton className="mt-1 h-4 w-full" />
      </div>
    </Card>
    <Card className="space-y-2 xl:col-span-6">
      <Skeleton className="h-9 w-28" />
      <Skeleton className="h-37 w-full" />
    </Card>
  </div>
);
