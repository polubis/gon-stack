import { useEffect, type ReactNode } from 'react';
import { AddEditIcon } from '@/shared/ui/add-edit-icon';
import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { cn } from '@repo/react-kit/cn';
import { ErrorState } from '@/shared/ui/error-state';
import { ScreenHeader } from '@/shared/ui/layout';
import { StatsButton } from '@/shared/ui/stats-button';
import { LoadingBanner } from '@/shared/ui/loading-banner';
import { Toast } from '@/shared/ui/toast';
import { FabRail } from '@/shared/navigation/overlay-nav/presentation/fab-rail';
import { APP_ROUTER } from '@/shared/router/routes';
import { SwipeDeck } from '@/shared/swipe-deck/presentation/swipe-deck';
import { useStaticAfterReveal } from '@/shared/swipe-deck/presentation/use-static-after-reveal';
import { usePeriodSwipe } from '@/shared/period-control/presentation/use-period-swipe';
import {
  containsDay,
  resolvePeriod,
  shiftPeriod,
  type Period,
} from '@/shared/period/period';
import { navigateTo } from '@/shared/router/navigation';
import { openModal, useModal } from '@/shared/router/modal-stack';
import { useShortcut } from '@/shared/keyboard/use-shortcut';
import { useOwnerEyebrow } from '@/modules/settings/presentation/owner-eyebrow';
import { ERROR_CODES, TIME_KINDS } from '../configuration/constraints';
import type { TimeE2eId } from '../configuration/e2e-ids';
import { FILTER_PARAMS } from '../domain/filters';
import type { TimeKind } from '../domain/models';
import { rangeOf } from '../domain/schedule';
import { AddMenu } from './add-menu';
import {
  FILTERS_MODAL,
  NEW_RECURRING_TASK_MODAL,
  NEW_TASK_MODAL,
} from './modal-ids';
import { RangeControl } from './range-control';
import { BacklogButton } from './backlog-button';
import { FiltersButton } from './filters-button';
import { Context, Provider, useContext } from './context';
import { ScreenSkeleton, tasksSpan } from './skeleton';
import { Insights, Summary, usePeriodTotal } from './stats';
import { TaskModals } from './task-modals';

type Props = {
  kind: TimeKind;
  children: ReactNode;
};

const ADD_BUTTON =
  'pressable cta shadow-cta inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/** Day the period is anchored on: today while it is inside, else its start. */
const anchorOf = (period: Period, today: string): string =>
  containsDay(period, today) ? today : period.from;

/** Moves to a period: same kind keeps the route, another kind switches it. */
const usePeriodChange = (kind: TimeKind) => {
  const { setAnchor, setRange, settle, now } = useContext();
  return (period: Period) => {
    const own = period.kind === 'custom';
    const day = own ? period.from : anchorOf(period, now.day);
    if (period.kind === kind) {
      if (own) setRange(period.from, period.to);
      else setAnchor(day);
      return;
    }
    const target = TIME_KINDS.find((item) => item.kind === period.kind);
    if (!target) return;
    settle(day, own ? period.to : undefined);
    const url = new URL(target.href(day, period.to), window.location.origin);
    // Filters follow the user from day to week to month.
    const current = new URLSearchParams(window.location.search);
    Object.values(FILTER_PARAMS).forEach((name) => {
      const value = current.get(name);
      if (value !== null) url.searchParams.set(name, value);
    });
    navigateTo(url.pathname + url.search);
  };
};

/** The three blocks of a period: summary, the view itself, insights. */
const Body = ({ kind, children }: Props) => {
  const total = usePeriodTotal(kind);
  return (
    <>
      <Summary kind={kind} />
      <div className={tasksSpan(kind, total)}>{children}</div>
      <Insights kind={kind} />
    </>
  );
};

/**
 * Neighbour period of a swipe: the same view over the tasks at hand, by
 * showing the store with another anchor. Only a period past the read horizon
 * (rules not yet turned into tasks) has no data yet: skeleton then.
 */
const Neighbour = ({ kind, period, children }: Props & { period: Period }) => {
  const ctx = useContext();
  if (ctx.horizon === null || period.to > ctx.horizon)
    return <ScreenSkeleton kind={kind} anchor={period.from} />;
  return (
    <Context.Provider
      value={{ ...ctx, anchor: period.from, rangeTo: undefined }}
    >
      <Body kind={kind}>{children}</Body>
    </Context.Provider>
  );
};

const Screen = ({ kind, children }: Props) => {
  const {
    anchor,
    rangeTo,
    now,
    initializing,
    isLoading,
    loaded,
    error,
    notice,
    load,
    dismissNotice,
  } = useContext();
  const eyebrow = useOwnerEyebrow('Twój');
  useShortcut('n', () => openModal(NEW_TASK_MODAL));
  useShortcut('c', () => openModal(NEW_RECURRING_TASK_MODAL));
  const filtersOpen = useModal(FILTERS_MODAL).isOpen;
  const period = resolvePeriod(kind, anchor, rangeTo);
  const { gesture, deck, go } = usePeriodSwipe({
    period,
    today: now.day,
    onChange: usePeriodChange(kind),
    allowFuture: true,
  });
  const id: TimeE2eId = `time:${kind}`;
  const { from, to } = rangeOf(kind, anchor, rangeTo);
  const defaultDay =
    kind === 'day' ? anchor : now.day >= from && now.day <= to ? now.day : from;

  const staticProps = useStaticAfterReveal(!initializing && loaded);

  useEffect(() => {
    load(kind, from, to);
  }, [load, kind, from, to]);

  return (
    <div
      data-e2e={id}
      {...staticProps}
      className="relative mx-auto flex w-full max-w-7xl flex-1 animate-view-enter flex-col overflow-x-clip motion-reduce:animate-none"
    >
      {/* Reload over shown data only; on the first load the skeleton says it. */}
      <LoadingBanner active={isLoading && loaded} />
      <div className="px-gutter-inset">
        <ScreenHeader
          title="Czas"
          eyebrow={eyebrow}
          action={
            <>
              <StatsButton />
              <BacklogButton />
              <FiltersButton />
              <AddMenu
                side="bottom"
                data-e2e="time:add-trigger"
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
        className="flex flex-1 flex-col gap-3 px-gutter pb-24 pt-2 md:gap-4 md:pb-6"
      >
        <RangeControl period={period} onChange={go} hostsRange={!filtersOpen} />
        <SwipeDeck
          key={kind}
          lean={deck.lean}
          trackRef={deck.trackRef}
          className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start"
          previous={
            <Neighbour kind={kind} period={shiftPeriod(period, -1)}>
              {children}
            </Neighbour>
          }
          next={
            <Neighbour kind={kind} period={shiftPeriod(period, 1)}>
              {children}
            </Neighbour>
          }
        >
          {error ? (
            <div className="xl:col-span-12">
              <ErrorState
                data-e2e="time:load-error"
                title="Nie udało się wczytać zadań"
                code={ERROR_CODES.load}
                description={error}
                onRetry={() => load(kind, from, to)}
                backHref={APP_ROUTER.finance()}
              />
            </div>
          ) : initializing || (isLoading && !loaded) ? (
            <ScreenSkeleton kind={kind} anchor={anchor} />
          ) : (
            <Body kind={kind}>{children}</Body>
          )}
        </SwipeDeck>
      </main>
      {/* Zero-height rail in the layer above the nav (as in finance): the button
          floats over the content, which scrolls clear of it thanks to <main>
          bottom padding. */}
      <FabRail className="pointer-events-none relative bottom-4 h-0 md:hidden">
        <AddMenu
          side="top"
          aria-label="Dodaj"
          data-e2e="time:add-fab"
          className={cn(
            ADD_BUTTON,
            'pointer-events-auto absolute bottom-0 right-4 h-14 w-14 animate-pop-in rounded-full motion-reduce:animate-none',
          )}
        >
          <AddEditIcon className="h-6 w-6" />
        </AddMenu>
      </FabRail>
      <TaskModals defaultDay={defaultDay} period={period} onPeriodChange={go} />
      {notice ? (
        <Toast
          key={notice.id}
          data-e2e="time:toast"
          notice={notice}
          onClose={dismissNotice}
        />
      ) : null}
    </div>
  );
};

/** Chrome shared by the five views: header, range control, store, toasts. */
export const TimeScreen = ({ kind, children }: Props) => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd widoku Czas"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.finance()}
      />
    )}
  >
    <Provider>
      <Screen kind={kind}>{children}</Screen>
    </Provider>
  </ErrorBoundary>
);
