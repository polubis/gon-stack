import { TOPICS_PREVIEW } from '../configuration/constraints';
import type { Catalog, Topic } from '../domain/models';
import { useContext } from './context';
import { useListChanges } from '@/shared/ui/list-changes';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import { cn } from '@repo/react-kit/cn';
import { Button } from '@/shared/ui/controls';
import { TOPICS_MODAL } from './modal-ids';
import { TopicRow } from './topic-row';
import { openModal } from '@/shared/router/modal-stack';

/** Flat rows; a long list folds behind a centered "Pokaż więcej" that opens all in a modal. */
const Rows = ({
  topics,
  scope,
  folded,
  bleed,
}: {
  topics: Topic[];
  scope: string;
  folded: boolean;
  bleed: ListBleed;
}) => {
  const rows = useListChanges(topics, (t) => t.id, scope);
  const live = rows.filter((row) => row.phase !== 'out');
  const shown = folded ? live.slice(0, TOPICS_PREVIEW).map((r) => r.key) : null;
  const hidden = shown ? live.length - shown.length : 0;
  return (
    <>
      <ul>
        {rows
          .filter(
            (row) =>
              shown === null || row.phase === 'out' || shown.includes(row.key),
          )
          .map((row) => (
            <TopicRow
              key={row.key}
              topic={row.item}
              scope={`${folded ? 'card' : 'all'}:${scope}`}
              phase={row.phase}
              bleed={bleed}
            />
          ))}
      </ul>
      {hidden > 0 ? (
        <div className="flex justify-center pt-1">
          <Button
            variant="ghost"
            className="w-auto px-3 py-1.5"
            data-e2e="knowledge:topics-toggle"
            onClick={() => openModal(TOPICS_MODAL)}
          >
            Pokaż więcej ({hidden})
          </Button>
        </div>
      ) : null}
    </>
  );
};

/**
 * Topics as one flat list. `grouped` (topics of many catalogs, f.e. backlog)
 * adds a plain catalog heading per group, like the finance lists.
 * `scope` resets the change animations.
 */
export const TopicList = ({
  topics,
  scope,
  folded = true,
  grouped = false,
}: {
  topics: Topic[];
  scope: string;
  folded?: boolean;
  grouped?: boolean;
}) => {
  const { catalogs } = useContext();
  // The folded list is the card on the screen; unfolded ones live in a modal.
  const bleed: ListBleed = folded ? 'card' : 'modal';
  if (!grouped) {
    return (
      <div
        data-e2e="knowledge:list"
        className={cn('flex flex-col', LIST_BLEED[bleed].list)}
      >
        <Rows topics={topics} scope={scope} folded={folded} bleed={bleed} />
      </div>
    );
  }
  const groups = catalogs
    .map((catalog) => ({
      catalog,
      own: topics.filter((t) => t.catalogId === catalog.id),
    }))
    .filter(
      (group): group is { catalog: Catalog; own: Topic[] } =>
        group.own.length > 0,
    );
  return (
    <div
      data-e2e="knowledge:list"
      className={cn('flex flex-col gap-4', LIST_BLEED[bleed].list)}
    >
      {groups.map(({ catalog, own }) => (
        <section
          key={catalog.id}
          aria-label={`Katalog: ${catalog.name}`}
          data-e2e={`knowledge:catalog:${catalog.id}`}
          className="flex flex-col gap-1"
        >
          <h3
            className={cn(
              'truncate text-xs font-semibold uppercase tracking-wide text-ink-soft',
              LIST_BLEED[bleed].row,
            )}
          >
            {catalog.name}
          </h3>
          <Rows topics={own} scope={scope} folded={folded} bleed={bleed} />
        </section>
      ))}
    </div>
  );
};
