import { BookOpen, Brain, Plus } from 'lucide-react';
import { dayLabel } from '@/shared/date/date';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button, ProgressBar } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Ring } from '@/shared/ui/ring';
import { Skeleton } from '@/shared/ui/skeleton';
import { ERROR_CODES, FOCUS_TOPICS } from '../configuration/constraints';
import { shareOf } from '../domain/format';
import type { FocusTopic, KnowledgeSnapshot } from '../domain/models';
import { useContext } from './context';
import {
  newModal,
  reelsModal,
} from '@/modules/knowledge/presentation/modal-ids';
import type { TopicId } from '@/modules/knowledge/domain/models';
import { Widget } from './widget';

const when = (topic: FocusTopic): string =>
  topic.studyDay === null
    ? 'W trakcie'
    : dayLabel(topic.studyDay, 'short', false);

const Focus = ({ topics }: { topics: FocusTopic[] }) =>
  topics.length === 0 ? null : (
    <div className="flex flex-col gap-2 border-t border-line pt-4">
      <h3 className="text-xs font-medium uppercase tracking-wide text-ink-soft">
        Do nauki
      </h3>
      <ul className="flex flex-col gap-3">
        {topics.map((t) => (
          <li key={t.id}>
            <a
              href={`${APP_ROUTER.knowledge()}?modal=${reelsModal(t.id as TopicId)}`}
              aria-labelledby={`dashboard-focus-${t.id}`}
              className="pressable flex flex-col gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div
                id={`dashboard-focus-${t.id}`}
                className="flex items-baseline gap-2 text-sm"
              >
                <span className="sr-only">Rolki lekcji:</span>{' '}
                <span className="min-w-0 flex-1 truncate font-medium">
                  {t.title}
                </span>{' '}
                <span className="shrink-0 text-xs text-ink-soft">
                  {when(t)}
                </span>
              </div>
              <ProgressBar
                pct={shareOf(t.doneCount, t.reelCount)}
                label={`${t.title}: przerobiono ${t.doneCount} z ${t.reelCount} rolek`}
              />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

const Ready = ({ data }: { data: KnowledgeSnapshot }) => {
  const pct = shareOf(data.doneTopics, data.topics);
  return (
    <>
      <div className="flex items-center gap-4">
        <Ring
          pct={pct}
          label={`Ukończono ${pct}% lekcji (${data.doneTopics} z ${data.topics})`}
          className="size-20"
        />
        <dl className="grid min-w-0 flex-1 grid-cols-2 gap-2">
          <div className="rounded-2xl bg-brand-softer p-3">
            <dt className="text-xs text-ink-soft">Ukończone lekcje</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {data.doneTopics} z {data.topics}
            </dd>
          </div>
          <div className="rounded-2xl bg-brand-softer p-3">
            <dt className="text-xs text-ink-soft">Rolki</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {data.doneReels} z {data.reels}
            </dd>
          </div>
        </dl>
      </div>
      <Focus topics={data.focus} />
    </>
  );
};

const KnowledgeSkeleton = () => (
  <div className="flex flex-col gap-4">
    <div className="flex items-center gap-4">
      <Skeleton className="size-20 shrink-0 rounded-full" />
      <div className="grid flex-1 grid-cols-2 gap-2">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
      </div>
    </div>
    <div className="flex flex-col gap-2 border-t border-transparent pt-4">
      <Skeleton className="h-4 w-24" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: FOCUS_TOPICS }, (_, i) => (
          <Skeleton key={i} className="h-8.5 w-full" />
        ))}
      </div>
    </div>
  </div>
);

export const KnowledgeWidget = ({ className }: { className?: string }) => {
  const ctx = useContext();
  const knowledge = ctx.useKnowledge();
  return (
    <Widget
      data-e2e="dashboard:knowledge"
      title="Wiedza"
      icon={Brain}
      href={APP_ROUTER.knowledge()}
      module="wiedzę"
      order={2}
      className={className}
      resource={knowledge}
      errorTitle="Nie udało się wczytać wiedzy"
      code={ERROR_CODES.knowledge}
      onRetry={() => ctx.load('knowledge')}
      skeleton={<KnowledgeSkeleton />}
      empty={(data) =>
        data.topics === 0 ? (
          <EmptyState
            variant="card"
            icon={BookOpen}
            title="Biblioteka wiedzy jest pusta"
            description="Dodaj pierwszą lekcję, a tu zobaczysz postęp i to, czego uczysz się dalej."
            action={
              <Button
                href={`${APP_ROUTER.knowledge()}?modal=${newModal('topic')}`}
                className="w-auto px-4 py-2"
              >
                <Plus className="size-4" aria-hidden="true" /> Dodaj lekcję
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
