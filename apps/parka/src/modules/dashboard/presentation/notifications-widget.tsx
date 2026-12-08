import { Bell, BellOff, Settings } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { instantDateTimeLabel } from '@/shared/date/date';
import { todayDay } from '@/shared/period/period';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  ERROR_CODES,
  RECENT_NOTIFICATIONS,
} from '../configuration/constraints';
import { whenLabel } from '../domain/format';
import type { NotificationsSnapshot } from '../domain/models';
import { useContext } from './context';
import { Widget } from './widget';

const Ready = ({ data }: { data: NotificationsSnapshot }) => (
  <>
    <p
      className={cn(
        'w-fit rounded-full px-3 py-1 text-xs font-medium',
        data.unread > 0 ? 'cta' : 'bg-brand-softer text-ink-soft',
      )}
    >
      {data.unread > 0
        ? `Nieprzeczytane: ${data.unread}`
        : 'Wszystko przeczytane'}
    </p>
    <ul aria-label="Ostatnie powiadomienia" className="flex flex-col gap-1">
      {data.recent.map((n) => (
        <li
          key={n.id}
          className="flex items-start gap-3 rounded-2xl px-3 py-2.5 odd:bg-brand-softer"
        >
          <span
            aria-hidden="true"
            className={cn(
              'mt-1.5 size-2 shrink-0 rounded-full',
              n.read ? 'bg-track' : 'bg-brand',
            )}
          />
          <div className="min-w-0 flex-1">
            <p className={cn('truncate text-sm', !n.read && 'font-semibold')}>
              {!n.read ? (
                <span className="sr-only">Nieprzeczytane: </span>
              ) : null}
              {n.title}
            </p>
            <p className="truncate text-xs text-ink-soft">{n.body}</p>
          </div>
          <time
            dateTime={n.createdAt}
            title={instantDateTimeLabel(n.createdAt)}
            className="shrink-0 text-xs tabular-nums text-ink-soft"
          >
            {whenLabel(n.createdAt, todayDay())}
          </time>
        </li>
      ))}
    </ul>
  </>
);

const NotificationsSkeleton = () => (
  <div className="flex flex-col gap-3">
    <Skeleton className="h-6 w-36 rounded-full" />
    {Array.from({ length: RECENT_NOTIFICATIONS }, (_, i) => (
      <Skeleton key={i} className="h-14 w-full rounded-2xl" />
    ))}
  </div>
);

export const NotificationsWidget = ({ className }: { className?: string }) => {
  const ctx = useContext();
  const notifications = ctx.useNotifications();
  return (
    <Widget
      data-e2e="dashboard:notifications"
      title="Powiadomienia"
      icon={Bell}
      href={APP_ROUTER.notifications()}
      module="powiadomienia"
      order={3}
      className={className}
      resource={notifications}
      errorTitle="Nie udało się wczytać powiadomień"
      code={ERROR_CODES.notifications}
      onRetry={() => ctx.load('notifications')}
      skeleton={<NotificationsSkeleton />}
      empty={(data) =>
        data.recent.length === 0 ? (
          <EmptyState
            variant="card"
            icon={BellOff}
            title="Brak powiadomień"
            description="Alerty o limitach, paragonach i niedokończonych zadaniach pojawią się tutaj."
            action={
              <Button href={APP_ROUTER.settings()} className="w-auto px-4 py-2">
                <Settings className="size-4" aria-hidden="true" /> Ustawienia
                powiadomień
              </Button>
            }
          />
        ) : null
      }
    >
      {(data) => <Ready data={data} />}
    </Widget>
  );
};
