import type { Catalog, Topic } from '../domain/models';
import { useContext } from './context';
import { useListChanges } from '@/shared/ui/list-changes';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import { cn } from '@repo/react-kit/cn';
import { ScrollBox } from '@/shared/ui/scroll-box';
import { TopicRow } from './topic-row';

/** Flat rows of topics. */
const Rows = ({
  topics,
  scope,
  inModal,
}: {
  topics: Topic[];
  scope: string;
  inModal: boolean;
}) => {
  const rows = useListChanges(topics, (t) => t.id, scope);
  return (
    <ul>
      {rows.map((row) => (
        <TopicRow
          key={row.key}
          topic={row.item}
          scope={`${inModal ? 'all' : 'card'}:${scope}`}
          phase={row.phase}
          bleed={inModal ? 'modal' : 'card'}
        />
      ))}
    </ul>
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
  inModal = false,
  grouped = false,
}: {
  topics: Topic[];
  scope: string;
  /** The list is the body of a popup, which scrolls itself; else a card box. */
  inModal?: boolean;
  grouped?: boolean;
}) => {
  const { catalogs } = useContext();
  const bleed: ListBleed = inModal ? 'modal' : 'card';
  if (!grouped) {
    const rows = <Rows topics={topics} scope={scope} inModal={inModal} />;
    return (
      <div
        data-e2e="knowledge:list"
        className={cn('flex flex-col', LIST_BLEED[bleed].list)}
      >
        {inModal ? (
          rows
        ) : (
          <ScrollBox
            size="list"
            label="Lista tematów"
            className="pr-0"
            data-e2e="knowledge:topics-box"
          >
            {rows}
          </ScrollBox>
        )}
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
          <Rows topics={own} scope={scope} inModal={inModal} />
        </section>
      ))}
    </div>
  );
};
