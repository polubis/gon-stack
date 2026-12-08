import { useEffect, useState } from 'react';
import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { APP_ROUTER } from '@/shared/router/routes';
import { ErrorState } from '@/shared/ui/error-state';
import { ScreenHeader } from '@/shared/ui/layout';
import { ERROR_CODES } from '../configuration/constraints';
import { greetingAt, todayLabel } from '../domain/format';
import { Provider, useContext } from './context';
import { FinanceWidget } from './finance-widget';
import { KnowledgeWidget } from './knowledge-widget';
import { NotificationsWidget } from './notifications-widget';
import { TimeWidget } from './time-widget';

/** First name once finance knows it; the hello never waits for it. */
const useGreeting = (now: Date): string => {
  const finance = useContext().useFinance();
  const name =
    finance.status === 'ready'
      ? finance.data.userName.trim().split(/\s+/)[0]
      : '';
  const hello = greetingAt(now.getHours());
  return name ? `${hello}, ${name}` : hello;
};

const DashboardView = () => {
  const ctx = useContext();
  const [now] = useState(() => new Date());
  const greeting = useGreeting(now);

  useEffect(() => {
    ctx.loadAll();
  }, [ctx]);

  return (
    <div
      data-e2e="dashboard:main"
      className="relative mx-auto flex w-full max-w-7xl flex-1 animate-view-enter flex-col motion-reduce:animate-none"
    >
      <div className="px-gutter-inset">
        <ScreenHeader title="Pulpit" eyebrow={greeting} />
      </div>
      <main className="flex flex-1 flex-col gap-3 px-gutter pb-24 pt-2 md:grid md:grid-cols-2 md:content-start md:gap-4 md:pb-6 xl:grid-cols-12">
        <p className="text-sm text-ink-soft first-letter:uppercase md:col-span-2 xl:col-span-12">
          {todayLabel(now)}
        </p>
        <FinanceWidget className="md:col-span-2 xl:col-span-7" />
        <TimeWidget className="xl:col-span-5" />
        <KnowledgeWidget className="xl:col-span-5" />
        <NotificationsWidget className="md:col-span-2 xl:col-span-7" />
      </main>
    </div>
  );
};

export const Main = () => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd pulpitu"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.finance()}
      />
    )}
  >
    <Provider>
      <DashboardView />
    </Provider>
  </ErrorBoundary>
);
