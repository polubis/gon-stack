import { useEffect, type ReactNode } from 'react';
import { AddEditIcon } from '@/shared/ui/add-edit-icon';
import { cn } from '@repo/react-kit/cn';
import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { FabRail } from '@/shared/navigation/overlay-nav/presentation/fab-rail';
import { APP_ROUTER } from '@/shared/router/routes';
import { ErrorState } from '@/shared/ui/error-state';
import { Card, ScreenHeader } from '@/shared/ui/layout';
import { StatsButton } from '@/shared/ui/stats-button';
import { LoadingBanner } from '@/shared/ui/loading-banner';
import { Toast } from '@/shared/ui/toast';
import { openModal } from '@/shared/router/modal-stack';
import { useShortcut } from '@/shared/keyboard/use-shortcut';
import { useOwnerEyebrow } from '@/modules/settings/presentation/owner-eyebrow';
import { ERROR_CODES } from '../configuration/constraints';
import { AddMenu } from './add-menu';
import { BacklogButton } from './backlog-button';
import { Provider, useContext } from './context';
import { EmptyCatalog, EmptyKnowledge } from './empty';
import { FiltersButton } from './filters-button';
import { Insights } from './insights';
import { Summary } from './summary';
import { CatalogPicker, cycleCatalog } from './catalog-picker';
import { SwipeDeck } from '@/shared/swipe-deck/presentation/swipe-deck';
import { useStaticAfterReveal } from '@/shared/swipe-deck/presentation/use-static-after-reveal';
import { useSwipeDeck } from '@/shared/swipe-deck/presentation/use-swipe-deck';
import type { CatalogId } from '../domain/models';
import { newModal } from './modal-ids';
import { Modals } from './modals';
import { InsightsSkeleton, ScreenSkeleton } from './skeleton';
import { TopicList } from './topic-list';

const ADD_BUTTON =
  'pressable cta shadow-cta inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/**
 * One catalog as the screen shows it, from its own filtered topics. The
 * picked catalog and its swipe neighbours share it, so the neighbour that
 * slides in is exactly what stays: no duplicate, no swap.
 */
const CatalogView = ({
  id,
  empty,
  scope,
}: {
  id: CatalogId | null;
  empty: ReactNode;
  scope: string;
}) => {
  const { summaryFor, topicsFor } = useContext();
  const topics = topicsFor(id);
  return (
    <div className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start">
      <div className="xl:col-span-5">
        <Summary summary={summaryFor(id)} />
      </div>
      <Card className="flex flex-col gap-4 xl:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-base font-semibold">Tematy</h2>
        </div>
        {topics.length === 0 ? (
          empty
        ) : (
          <TopicList topics={topics} scope={scope} />
        )}
      </Card>
    </div>
  );
};

const Screen = () => {
  const {
    today,
    catalog,
    filters,
    allTopics,
    catalogs,
    initializing,
    isLoading,
    loaded,
    error,
    notice,
    load,
    selectCatalog,
    dismissNotice,
    isNew,
  } = useContext();
  const eyebrow = useOwnerEyebrow('Twoja');
  useShortcut('n', () => openModal(newModal('topic')));
  // The picked catalog is shown from loaded data: switching never reloads.
  const viewFilters = { ...filters, catalogId: null };
  const filtersKey = JSON.stringify(viewFilters);
  const step = (by: 1 | -1) => {
    const id = cycleCatalog(catalogs, catalog?.id ?? null, by);
    if (id) selectCatalog(id);
  };
  const deck = useSwipeDeck({
    canStep: () => catalogs.length > 1,
    onStep: step,
  });
  const { gesture, slide } = deck;

  useEffect(() => {
    load({ filters: viewFilters });
    // `filters` is tracked through its key: equal filters never reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, filtersKey]);

  const staticProps = useStaticAfterReveal(!initializing && loaded);

  const withNew = new Set(
    allTopics.filter(isNew).map((topic) => topic.catalogId),
  );

  const nothing = allTopics.length === 0 && catalogs.length === 0;

  return (
    <div
      data-e2e="knowledge:main"
      {...staticProps}
      className="relative mx-auto flex w-full max-w-7xl flex-1 animate-view-enter flex-col overflow-x-clip motion-reduce:animate-none"
    >
      <LoadingBanner active={isLoading && !initializing} />
      <div className="px-gutter-inset">
        <ScreenHeader
          title="Wiedza"
          eyebrow={eyebrow}
          action={
            <>
              <StatsButton />
              <BacklogButton />
              <FiltersButton />
              <AddMenu
                side="bottom"
                data-e2e="knowledge:add-trigger"
                className={cn(ADD_BUTTON, 'h-11 shrink-0 px-4 max-md:hidden')}
              >
                <AddEditIcon className="h-4 w-4" />
                Dodaj
              </AddMenu>
            </>
          }
        />
      </div>
      <main
        {...gesture}
        className="flex flex-1 flex-col gap-3 px-gutter pb-4 pt-2 md:gap-4 md:pb-6"
      >
        <CatalogPicker
          catalogs={catalogs}
          catalog={catalog}
          loading={initializing}
          failed={error !== null}
          withNew={withNew}
          onStep={(by) => {
            slide(by === 1);
            step(by);
          }}
          onPick={(id) => {
            slide(
              catalogs.findIndex((c) => c.id === id) >
                catalogs.findIndex((c) => c.id === catalog?.id),
            );
            selectCatalog(id);
          }}
        />
        <SwipeDeck
          lean={deck.lean}
          trackRef={deck.trackRef}
          className="flex flex-col gap-3 md:gap-4"
          previous={
            initializing ? null : (
              <CatalogView
                id={cycleCatalog(catalogs, catalog?.id ?? null, -1)}
                empty={<EmptyCatalog />}
                scope={`${cycleCatalog(catalogs, catalog?.id ?? null, -1)}:${filtersKey}`}
              />
            )
          }
          next={
            initializing ? null : (
              <CatalogView
                id={cycleCatalog(catalogs, catalog?.id ?? null, 1)}
                empty={<EmptyCatalog />}
                scope={`${cycleCatalog(catalogs, catalog?.id ?? null, 1)}:${filtersKey}`}
              />
            )
          }
        >
          {error ? (
            <ErrorState
              data-e2e="knowledge:load-error"
              title="Nie udało się wczytać wiedzy"
              code={ERROR_CODES.load}
              description={error}
              onRetry={() => load({ filters: viewFilters })}
              backHref={APP_ROUTER.finance()}
            />
          ) : initializing || (isLoading && !loaded) ? (
            <ScreenSkeleton />
          ) : (
            <CatalogView
              id={catalog?.id ?? null}
              empty={
                nothing && !isLoading ? <EmptyKnowledge /> : <EmptyCatalog />
              }
              scope={`${catalog?.id}:${filtersKey}`}
            />
          )}
        </SwipeDeck>
        {error ? null : initializing || (isLoading && !loaded) ? (
          <InsightsSkeleton />
        ) : (
          <Insights />
        )}
      </main>
      {/* Zero-height rail above the nav; the scroll area ends above the button. */}
      <FabRail className="pointer-events-none relative bottom-4 h-0 md:hidden">
        <AddMenu
          side="top"
          aria-label="Dodaj"
          data-e2e="knowledge:add-fab"
          className={cn(
            ADD_BUTTON,
            'pointer-events-auto absolute bottom-0 right-4 h-14 w-14 animate-pop-in rounded-full motion-reduce:animate-none',
          )}
        >
          <AddEditIcon className="h-6 w-6" />
        </AddMenu>
      </FabRail>
      <Modals defaultDay={today} />
      {notice ? (
        <Toast
          key={notice.id}
          data-e2e="knowledge:toast"
          notice={notice}
          onClose={dismissNotice}
        />
      ) : null}
    </div>
  );
};

export const Main = () => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd widoku Wiedza"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.finance()}
      />
    )}
  >
    <Provider>
      <Screen />
    </Provider>
  </ErrorBoundary>
);
