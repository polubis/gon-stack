import { ChevronDown, FolderTree, Inbox } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { EmptyState } from '@/shared/ui/empty-state';
import { Markdown } from '@/modules/knowledge/presentation/markdown';
import type { SharedCatalog, SharedTopic } from '../domain/models';

const Topic = ({ topic, open }: { topic: SharedTopic; open: boolean }) => (
  <details
    open={open}
    data-e2e={`share-preview:topic:${topic.id}`}
    className="group rounded-2xl border border-line bg-card"
  >
    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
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
      <span className="shrink-0 text-xs text-ink-soft">
        {topic.reels.length} rolek
      </span>
      <ChevronDown
        className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </summary>
    <ol className="flex flex-col gap-3 px-4 pb-4">
      {topic.reels.map((reel) => (
        <li
          key={reel.id}
          data-e2e={`share-preview:reel:${reel.id}`}
          className="rounded-xl border border-line bg-surface p-4"
        >
          <Markdown source={reel.body} />
        </li>
      ))}
      {topic.reels.length === 0 ? (
        <li className="text-sm text-ink-soft">Ta lekcja nie ma rolek.</li>
      ) : null}
    </ol>
  </details>
);

const Catalog = ({
  catalog,
  openFirst,
}: {
  catalog: SharedCatalog;
  openFirst: boolean;
}) => (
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
    <div className="flex flex-col gap-2">
      {catalog.topics.map((topic, at) => (
        <Topic
          key={topic.id}
          topic={topic}
          open={openFirst && at === 0 && catalog.topics.length === 1}
        />
      ))}
    </div>
  </section>
);

/** Catalogs, lessons and reels exactly as the owner shared them; read only. */
export const SharedTree = ({
  catalogs,
  className,
}: {
  catalogs: SharedCatalog[];
  className?: string;
}) =>
  catalogs.length === 0 ? (
    <EmptyState
      data-e2e="share-preview:empty"
      icon={Inbox}
      title="Nic tu nie ma"
      description="Właściciel nie udostępnił już żadnych treści w tym linku."
    />
  ) : (
    <div className={cn('flex flex-col gap-8', className)}>
      {catalogs.map((catalog, at) => (
        <Catalog key={catalog.id} catalog={catalog} openFirst={at === 0} />
      ))}
    </div>
  );
