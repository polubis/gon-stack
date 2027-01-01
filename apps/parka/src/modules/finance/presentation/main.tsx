import { memo, useEffect, useMemo, useState } from 'react';
import { AddEditIcon } from '@/shared/ui/add-edit-icon';
import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { ErrorState } from '@/shared/ui/error-state';
import { LoadingBanner } from '@/shared/ui/loading-banner';
import { cn } from '@repo/react-kit/cn';
import { CategoryModals } from '@/modules/categories/presentation/category-modals';
import { Toast } from '@/shared/ui/toast';
import { FabRail } from '@/shared/navigation/overlay-nav/presentation/fab-rail';
import {
  closeModal,
  openModal,
  useModalStack,
} from '@/shared/router/modal-stack';
import {
  navigateTo,
  readQueryParam,
  writeQueryParams,
} from '@/shared/router/navigation';
import {
  clampPeriod,
  shiftPeriod,
  todayDay,
  type Period,
} from '@/shared/period/period';
import { useShortcut } from '@/shared/keyboard/use-shortcut';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES } from '../configuration/constraints';
import { periodFromQuery, periodToQuery } from '../domain/period';
import { AddMenu, ADD_BUTTON } from './add-menu';
import { SwipeDeck } from '@/shared/swipe-deck/presentation/swipe-deck';
import { useStaticAfterReveal } from '@/shared/swipe-deck/presentation/use-static-after-reveal';
import { usePeriodSwipe } from '@/shared/period-control/presentation/use-period-swipe';
import { CategoriesCard } from './categories-card';
import { Provider, useContext } from './context';
import { ExpenseDetail } from './expense-detail';
import { LimitModals } from './limit-modals';
import { LimitsCard } from './limits-card';
import { FiltersDrawer } from './filters-drawer';
import {
  bucketOfModal,
  expenseModal,
  expenseOfModal,
  FILTERS_MODAL,
} from './modal-ids';
import { BucketDialog } from './bucket-dialog';
import { MonthExpenses } from './month-expenses';
import { Header } from './header';
import { PeriodRangeDialog } from '@/shared/period-control/presentation/period-range-dialog';
import { PeriodControl } from '@/shared/period-control/presentation/period-control';
import { TotalHero } from './total-hero';
import { RecurringDetail } from './recurring-detail';
import { upcomingCharges } from './selectors';
import { FinanceSkeleton } from './skeleton';
import { SpendingChart } from './spending-chart';
import { SectionNav, SECTION_PANEL_ID, sectionTabId } from './section-nav';
import { useExpenseFacts } from './expense-facts';
import {
  sectionFromQuery,
  sectionToQuery,
  type FinanceSection,
} from '../domain/section';
import { Provider as WealthProvider } from '@/modules/wealth/presentation/context';
import { WealthSection } from '@/modules/wealth/presentation/main';
import { WealthModals } from '@/modules/wealth/presentation/wealth-modals';

const PERIOD_PARAMS = ['month', 'range', 'from', 'to'] as const;

const initialPeriod = (): Period =>
  periodFromQuery(
    {
      month: readQueryParam('month'),
      range: readQueryParam('range'),
      from: readQueryParam('from'),
      to: readQueryParam('to'),
    },
    todayDay(),
  );

/** The cards of one period; the neighbours of a swipe are the same cards. */
const PeriodCards = memo(
  ({
    period,
    summary,
    preview = false,
  }: {
    period: Period;
    summary: NonNullable<ReturnType<ReturnType<typeof useContext>['useData']>>;
    preview?: boolean;
  }) => (
    <>
      <div className="xl:col-span-6 xl:col-start-1 xl:row-start-1">
        <TotalHero period={period} summary={summary} />
      </div>
      <MonthExpenses
        period={period}
        preview={preview}
        onSelect={(id) => openModal(expenseModal(id))}
      />
      <CategoriesCard period={period} summary={summary} />
      <LimitsCard period={period} />
      <SpendingChart period={period} summary={summary} />
    </>
  ),
);
PeriodCards.displayName = 'PeriodCards';

/** The cards of a wealth section for a period; the overview also needs the expense facts. */
const WealthCards = ({
  section,
  period,
  onOpen,
  preview = false,
}: {
  section: Exclude<FinanceSection, 'expenses'>;
  period: Period;
  onOpen: (section: FinanceSection) => void;
  preview?: boolean;
}) => {
  const expenses = useExpenseFacts(period);
  return (
    <WealthSection
      section={section}
      period={period}
      expenses={expenses}
      onOpen={onOpen}
      preview={preview}
    />
  );
};

const NO_OPEN = () => {};

/** Real cards of the neighbour period (all data is loaded); a skeleton only without data. */
const Neighbour = memo(
  ({ period, section }: { period: Period; section: FinanceSection }) => {
    const summary = useContext().useSummaryOf(period);
    if (section !== 'expenses')
      return (
        <WealthCards
          section={section}
          period={period}
          onOpen={NO_OPEN}
          preview
        />
      );
    return summary ? (
      <PeriodCards period={period} summary={summary} preview />
    ) : (
      <FinanceSkeleton />
    );
  },
);
Neighbour.displayName = 'Neighbour';

const FinanceView = () => {
  const ctx = useContext();
  const [period, setPeriod] = useState(initialPeriod);
  const [section, setSection] = useState(() =>
    sectionFromQuery(readQueryParam('section')),
  );
  const goToSection = (next: FinanceSection) => {
    writeQueryParams({ section: sectionToQuery(next) });
    setSection(next);
  };
  const today = todayDay();
  const modals = useModalStack();
  const initialized = ctx.useInitialized();
  const loading = ctx.useLoading();
  const error = ctx.useError();
  const summary = ctx.useData();
  const recurring = ctx.useRecurring();
  const expenses = ctx.useAllExpenses();
  const notice = ctx.useNotice();

  useShortcut('n', () => navigateTo(APP_ROUTER.newExpense()));
  useShortcut('c', () =>
    navigateTo(APP_ROUTER.newExpense({ type: 'recurring' })),
  );

  useEffect(() => {
    ctx.load(period);
  }, [period, ctx]);

  // Future periods hold nothing, so every move is clamped to the present.
  const goToPeriod = (next: Period) => {
    const target = clampPeriod(next, today);
    writeQueryParams({
      ...Object.fromEntries(PERIOD_PARAMS.map((name) => [name, null])),
      ...periodToQuery(target),
    });
    setPeriod(target);
  };

  const { gesture, deck, go } = usePeriodSwipe({
    period,
    today,
    onChange: goToPeriod,
  });

  // Stable objects: the memoized neighbours skip renders that bring nothing new.
  const previousPeriod = useMemo(() => shiftPeriod(period, -1), [period]);
  const nextPeriod = useMemo(() => shiftPeriod(period, 1), [period]);

  const staticProps = useStaticAfterReveal(initialized && summary !== null);

  const upcoming = upcomingCharges(recurring, today);

  // Detail popups stack in the order they were opened (URL order).
  const details = modals.flatMap((modal) => {
    const id = expenseOfModal(modal);
    if (id === null) return [];
    const expense = expenses.find((e) => e.id === id);
    const projected = upcoming.find((u) => u.id === id);
    return [{ modal, expense, projected }];
  });

  // A popup whose expense is gone (stale link) must not linger in the URL.
  const dangling =
    initialized && summary !== null
      ? details.find((d) => !d.expense && !d.projected)?.modal
      : undefined;
  useEffect(() => {
    if (dangling) closeModal(dangling);
  }, [dangling]);

  // One failure screen for the whole finance: all or nothing.
  if (error) {
    return (
      <div
        data-e2e="finance:main"
        className="flex flex-1 animate-view-enter flex-col motion-reduce:animate-none"
      >
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-gutter pb-6 pt-4 lg:pt-8">
          <ErrorState
            data-e2e="finance:summary-error"
            title="Nie udało się wczytać podsumowania"
            code={ERROR_CODES.load}
            description={error}
            onRetry={() => ctx.load(period)}
            backHref={APP_ROUTER.home()}
          />
        </main>
      </div>
    );
  }

  const ready = initialized && summary !== null;

  const overlays = (
    <>
      {details.map(({ modal, expense, projected }) =>
        projected ? (
          <RecurringDetail
            key={modal}
            modal={modal}
            upcoming={projected}
            period={period}
            onClose={() => closeModal(modal)}
          />
        ) : expense ? (
          <ExpenseDetail
            key={modal}
            modal={modal}
            expense={expense}
            period={period}
            onClose={() => closeModal(modal)}
          />
        ) : null,
      )}
      {modals.flatMap((modal) => {
        const span = bucketOfModal(modal);
        return span
          ? [
              <BucketDialog
                key={modal}
                modal={modal}
                from={span.from}
                to={span.to}
                period={period}
              />,
            ]
          : [];
      })}
      <LimitModals />
      {modals.includes(FILTERS_MODAL) ? (
        <FiltersDrawer
          modal={FILTERS_MODAL}
          period={period}
          onPeriodChange={go}
        />
      ) : null}
      {notice ? (
        <Toast
          key={notice.id}
          data-e2e="finance:toast"
          notice={notice}
          onClose={ctx.dismissNotice}
        />
      ) : null}
    </>
  );

  return (
    <div
      data-e2e="finance:main"
      {...staticProps}
      className="relative mx-auto flex w-full max-w-7xl flex-1 animate-view-enter flex-col overflow-x-clip motion-reduce:animate-none"
    >
      <LoadingBanner active={loading && ready} />
      <Header section={section} onSection={goToSection} />
      <main
        {...gesture}
        className="flex flex-1 flex-col gap-3 px-gutter pb-24 pt-2 md:gap-4 md:pb-6"
      >
        <SectionNav value={section} onChange={goToSection} />
        <PeriodControl
          period={period}
          today={today}
          onChange={go}
          hostsRange={!modals.includes(FILTERS_MODAL)}
          renderRange={(range) => <PeriodRangeDialog {...range} />}
        />

        <div
          key={section}
          role="tabpanel"
          id={SECTION_PANEL_ID}
          aria-labelledby={sectionTabId(section)}
          className="animate-view-enter motion-reduce:animate-none"
        >
          <SwipeDeck
            lean={deck.lean}
            trackRef={deck.trackRef}
            className={
              section === 'expenses'
                ? 'flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start'
                : 'flex flex-col gap-3 md:gap-4 lg:grid lg:grid-cols-12 lg:content-start'
            }
            previous={<Neighbour period={previousPeriod} section={section} />}
            next={<Neighbour period={nextPeriod} section={section} />}
          >
            {section !== 'expenses' ? (
              <WealthCards
                section={section}
                period={period}
                onOpen={goToSection}
              />
            ) : ready ? (
              <PeriodCards period={period} summary={summary} />
            ) : (
              <FinanceSkeleton />
            )}
          </SwipeDeck>
        </div>
        {ready ? overlays : null}
        <WealthModals />
      </main>
      <CategoryModals />
      {/* Zero-height rail in the layer above the nav: the button floats over the
          content, which scrolls clear of it thanks to the bottom padding of
          <main>. */}
      <FabRail className="pointer-events-none relative bottom-4 h-0 md:hidden">
        <AddMenu
          side="top"
          onSection={goToSection}
          data-e2e="finance:expense-fab"
          aria-label="Dodaj"
          className={cn(
            ADD_BUTTON,
            'pointer-events-auto absolute bottom-0 right-4 h-14 w-14 animate-pop-in rounded-full motion-reduce:animate-none',
          )}
        >
          <AddEditIcon className="h-6 w-6" />
        </AddMenu>
      </FabRail>
    </div>
  );
};

export const Main = () => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd widoku podsumowania"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.home()}
      />
    )}
  >
    <Provider>
      <WealthProvider>
        <FinanceView />
      </WealthProvider>
    </Provider>
  </ErrorBoundary>
);
