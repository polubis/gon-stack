import { useEffect } from 'react';
import type { Period } from '@/shared/period/period';
import { ErrorState } from '@/shared/ui/error-state';
import { LoadingBanner } from '@/shared/ui/loading-banner';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES } from '../configuration/constraints';
import { useContext } from './context';
import { IncomeSection } from './income-section';
import { InvestmentsSection } from './investments-section';
import type { WealthSectionId } from './section-id';
import { WealthSkeleton } from './skeleton';

/** Banner of a reload: the data on screen stays. */
export const WealthBanner = () => {
  const ctx = useContext();
  const loading = ctx.useLoading();
  const ready = ctx.useReady();
  return <LoadingBanner active={loading && ready} />;
};

/**
 * Public entry of a wealth section inside the finance: reads on first show and
 * on a period change, skeleton until ready, one error screen for a first read.
 */
export const WealthSection = ({
  section,
  period,
  preview = false,
}: {
  section: WealthSectionId;
  period: Period;
  /** Neighbour of a swipe: shows only, reads nothing. */
  preview?: boolean;
}) => {
  const ctx = useContext();
  const ready = ctx.useReady();
  const error = ctx.useError();
  const { kind, from, to } = period;

  useEffect(() => {
    if (!preview) ctx.load();
  }, [ctx, preview, kind, from, to]);

  if (error)
    return preview ? null : (
      <div className="lg:col-span-12">
        <ErrorState
          data-e2e="wealth:error"
          title="Nie udało się wczytać przychodów i inwestycji"
          code={ERROR_CODES.load}
          description={error}
          onRetry={ctx.load}
          backHref={APP_ROUTER.home()}
        />
      </div>
    );

  if (!ready) return <WealthSkeleton section={section} />;

  switch (section) {
    case 'income':
      return <IncomeSection period={period} preview={preview} />;
    case 'investments':
      return <InvestmentsSection period={period} preview={preview} />;
    default: {
      const never: never = section;
      return never;
    }
  }
};
