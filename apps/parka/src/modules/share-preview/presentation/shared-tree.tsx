import {
  ChevronRight,
  CircleCheck,
  FolderTree,
  Inbox,
  Play,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { reelViewerModal } from '@/modules/knowledge/presentation/modal-ids';
import { openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { lessonsOf } from '../domain/lessons';
import { countDone } from '../domain/progress';
import type {
  SharedCatalog,
  SharedTopic,
  SharedTree as Tree,
} from '../domain/models';
import type { TopicId } from '@/modules/knowledge/domain/models';
import { useContext } from './context';

/** "3 rolek", or how many of them this visitor finished once any is. */
const ReelCount = ({ topic }: { topic: SharedTopic }) => {
  const { progress } = useContext();
  const total = topic.reels.length;
  const done = countDone(topic.reels, progress.done);
  if (done === 0)
    return (
      <span className="shrink-0 text-xs text-ink-soft">{total} rolek</span>
    );
  return (
    <span
      data-e2e={`share-preview:topic-progress:${topic.id}`}
      className={cn(
        'flex shrink-0 items-center gap-1 text-xs',
        done === total ? 'font-semibold text-brand' : 'text-ink-soft',
      )}
    >
      {done === total ? (
        <CircleCheck className="size-4" aria-hidden="true" />
      ) : null}
      {done} z {total} rolek
    </span>
  );
};

const Topic = ({ topic }: { topic: SharedTopic }) => (
  <li data-e2e={`share-preview:topic:${topic.id}`}>
    <button
      type="button"
      data-e2e={`share-preview:open:${topic.id}`}
      aria-label={`Otwórz lekcję: ${topic.title}`}
      disabled={topic.reels.length === 0}
      onClick={() => openModal(reelViewerModal(topic.id as TopicId))}
      className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-left transition-colors hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {topic.title}
        </span>
        {topic.description ? (
          <span className="block truncate text-xs text-ink-soft">
            {topic.description}
          </span>
        ) : null}
      </span>
      <ReelCount topic={topic} />
      <ChevronRight
        className="size-4 shrink-0 text-ink-soft"
        aria-hidden="true"
      />
    </button>
  </li>
);

const Catalog = ({ catalog }: { catalog: SharedCatalog }) => (
  <section
    data-e2e={`share-preview:catalog:${catalog.id}`}
    aria-labelledby={`catalog-${catalog.id}`}
    className="flex flex-col gap-3"
  >
    <div className="flex items-center gap-2">
      <FolderTree className="size-5 text-brand" aria-hidden="true" />
      <h2 id={`catalog-${catalog.id}`} className="text-lg font-semibold">
        {catalog.name}
      </h2>
    </div>
    {catalog.description ? (
      <p className="text-sm text-ink-soft">{catalog.description}</p>
    ) : null}
    <ul className="flex flex-col gap-2">
      {catalog.topics.map((topic) => (
        <Topic key={topic.id} topic={topic} />
      ))}
    </ul>
  </section>
);

/** Catalogs and lessons exactly as the owner shared them; a lesson opens in the reel player. Content is read only. */
export const SharedTree = ({
  tree,
  className,
}: {
  tree: Tree;
  className?: string;
}) => {
  const first = lessonsOf(tree).find((lesson) => lesson.reelCount > 0);
  return tree.catalogs.length === 0 ? (
    <EmptyState
      data-e2e="share-preview:empty"
      icon={Inbox}
      title="Nic tu nie ma"
      description="Właściciel nie udostępnił już żadnych treści w tym linku."
    />
  ) : (
    <div className={cn('flex flex-col gap-8', className)}>
      {first ? (
        <Button
          data-e2e="share-preview:start"
          className="w-auto self-start px-5 py-2.5"
          onClick={() => openModal(reelViewerModal(first.id))}
        >
          <Play className="size-4" aria-hidden="true" />
          Zacznij od pierwszej lekcji
        </Button>
      ) : null}
      {tree.catalogs.map((catalog) => (
        <Catalog key={catalog.id} catalog={catalog} />
      ))}
    </div>
  );
};
