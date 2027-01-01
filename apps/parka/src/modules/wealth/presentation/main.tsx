import { useEffect } from 'react';
import type { Period } from '@/shared/period/period';
import { ErrorState } from '@/shared/ui/error-state';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES } from '../configuration/constraints';
import { useContext } from './context';
import { IncomeSection } from './income-section';
import { InvestmentsSection } from './investments-section';
import {
  OverviewSection,
  type ExpenseFacts,
  type OverviewTarget,
} from './overview-section';
import { WealthSkeleton } from './skeleton';

export type WealthSectionId = 'overview' | 'income' | 'investments';

/**
 * Public entry of a wealth section inside the finance: reads on first show,
 * skeleton until ready, one error screen for all of it.
 */
export const WealthSection = ({
  section,
  period,
  expenses,
  onOpen,
  preview = false,
}: {
  section: WealthSectionId;
  period: Period;
  expenses: ExpenseFacts;
  onOpen: (target: OverviewTarget) => void;
  preview?: boolean;
}) => {
  const ctx = useContext();
  const ready = ctx.useReady();
  const error = ctx.useError();

  useEffect(() => {
    ctx.load();
  }, [ctx]);

  if (error && !preview)
    return (
      <div className="lg:col-span-12">
        <ErrorState
          data-e2e="wealth:error"
          title="Nie udało się wczytać przychodów i inwestycji"
          code={ERROR_CODES.load}
          description={error}
          onRetry={ctx.reload}
          backHref={APP_ROUTER.finance()}
          backLabel="Do wydatków"
        />
      </div>
    );

  if (!ready) return <WealthSkeleton section={section} />;

  switch (section) {
    case 'overview':
      return (
        <OverviewSection period={period} expenses={expenses} onOpen={onOpen} />
      );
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
