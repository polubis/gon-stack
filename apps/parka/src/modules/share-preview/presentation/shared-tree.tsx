import { useMemo, type ReactNode } from 'react';
import { FilterX, Inbox, Play, SlidersHorizontal } from 'lucide-react';
import {
  activeFilterCount,
  describeFilters,
  matchesFilters,
  NO_FILTERS,
  sortTopics,
  type Sort,
} from '@/modules/knowledge/domain/filters';
import { summaryOf } from '@/modules/knowledge/domain/learning';
import { lessonNumbers } from '@/modules/knowledge/domain/lessons';
import type { CatalogId, Topic } from '@/modules/knowledge/domain/models';
import { knowledgeStats } from '@/modules/knowledge/domain/stats';
import { TOPICS_PREVIEW } from '@/modules/knowledge/configuration/constraints';
import {
  CatalogPicker,
  cycleCatalog,
} from '@/modules/knowledge/presentation/catalog-picker';
import { FiltersTrigger } from '@/modules/knowledge/presentation/filters-button';
import {
  CatalogField,
  FiltersPanel,
} from '@/modules/knowledge/presentation/filters-panel';
import { StatusCard } from '@/modules/knowledge/presentation/insights';
import { ModalShell } from '@/modules/knowledge/presentation/modal-shell';
import {
  FILTERS_MODAL,
  reelViewerModal,
  TOPICS_MODAL,
} from '@/modules/knowledge/presentation/modal-ids';
import { useSeenLessons } from '@/modules/knowledge/presentation/use-seen-lessons';
import { openModal, useModalStack } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card } from '@/shared/ui/layout';
import { CARD_BOTTOM_CORNER, FoldedList } from '@/shared/ui/show-all-fade';
import { CardTitle, StatRow } from '@/shared/ui/stats';
import { catalogsOf, lessonsOf, topicsOf } from '../domain/lessons';
import type { SharedTree as Tree } from '../domain/models';
import { useContext } from './context';
import { ProgressSummary } from './progress-summary';
import { SharedList } from './shared-list';
import { useShareFilters } from './use-share-filters';

/** A link carries no dates, so there is nothing to sort by "newest". */
const SHARE_SORTS: readonly Sort[] = ['position', 'title'];

const decimal = (value: number): string =>
  value.toLocaleString('pl-PL', { maximumFractionDigits: 1 });

/**
 * Everything the link holds, listed like the knowledge screen of the app:
 * catalog picker, filters, progress card, numbered lessons and statistics.
 * Only reading: a lesson opens in the reel player, nothing can be edited.
 */
export const SharedTree = ({
  tree,
  header,
}: {
  tree: Tree;
  header: ReactNode;
}) => {
  const { slug, progress } = useContext();
  const [filters, setFilters] = useShareFilters();
  const stack = useModalStack();
  const catalogs = useMemo(() => catalogsOf(tree), [tree]);
  const all = useMemo(
    () => topicsOf(tree, progress.done),
    [tree, progress.done],
  );
  const numbers = useMemo(() => lessonNumbers(all), [all]);
  const { isNew } = useSeenLessons(`share:${slug}`, all);

  const catalog =
    catalogs.find((c) => c.id === filters.catalogId) ?? catalogs[0] ?? null;
  const own = all.filter((t) => t.catalogId === catalog?.id);
  // The catalog is picked above the list, not one of the narrowing filters.
  const listed = sortTopics(
    own.filter((t) =>
      matchesFilters(t, { ...filters, catalogId: null }, catalogs),
    ),
    filters.sort,
    filters.direction,
  );
  const stats = knowledgeStats({ topics: own, tags: [], today: '1970-01-01' });
  const active = activeFilterCount(filters);
  const first = lessonsOf(tree).find((lesson) => lesson.reelCount > 0);
  const withNew = new Set(all.filter(isNew).map((t) => t.catalogId));
  const numberOf = (topic: Topic) => numbers.get(topic.id);

  const pick = (catalogId: CatalogId) => setFilters({ ...filters, catalogId });
  const picker = (inFilters: boolean) => (
    <CatalogPicker
      inFilters={inFilters}
      catalogs={catalogs}
      catalog={catalog}
      withNew={withNew}
      onStep={(by) => {
        const id = cycleCatalog(catalogs, catalog?.id ?? null, by);
        if (id) pick(id);
      }}
      onPick={pick}
    />
  );

  const list = (folded: boolean) => (
    <SharedList
      topics={listed}
      scope={`${catalog?.id}:${JSON.stringify(filters)}`}
      limit={folded ? TOPICS_PREVIEW : undefined}
      bleed={folded ? 'card' : 'modal'}
      numberOf={numberOf}
      isNew={isNew}
    />
  );

  if (catalogs.length === 0)
    return (
      <>
        {header}
        <EmptyState
          data-e2e="share-preview:empty"
          icon={Inbox}
          title="Nic tu nie ma"
          description="Właściciel nie udostępnił już żadnych treści w tym linku."
        />
      </>
    );

  return (
    <>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">{header}</div>
        <FiltersTrigger count={active} />
      </div>
      {picker(false)}
      <div className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start">
        <div className="xl:col-span-5">
          <ProgressSummary tree={tree} summary={summaryOf(own)} />
        </div>
        <Card
          as="section"
          data-e2e={`share-preview:catalog:${catalog?.id}`}
          aria-labelledby="share-topics"
          className="flex flex-col gap-3 xl:col-span-7"
        >
          <h2 id="share-topics" className="text-base font-semibold">
            Tematy
          </h2>
          {catalog?.description ? (
            <p className="text-sm text-ink-soft">{catalog.description}</p>
          ) : null}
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
          {listed.length > 0 ? (
            <FoldedList
              size="list"
              className={CARD_BOTTOM_CORNER}
              overflowing={listed.length > TOPICS_PREVIEW}
              onShowAll={() => openModal(TOPICS_MODAL)}
              data-e2e="knowledge:topics-toggle"
            >
              {list(true)}
            </FoldedList>
          ) : active > 0 ? (
            <EmptyState
              data-e2e="knowledge:empty-filters"
              icon={FilterX}
              title={`Brak wyników dla ${describeFilters(filters, [], catalogs, [])}`}
              description={`Nic nie pasuje do filtrów w katalogu: ${catalog?.name}.`}
              action={
                <Button
                  variant="ghost"
                  data-e2e="knowledge:empty-clear-filters"
                  onClick={() =>
                    setFilters({ ...NO_FILTERS, catalogId: filters.catalogId })
                  }
                  className="w-auto px-3 py-2"
                >
                  <SlidersHorizontal className="size-4" aria-hidden="true" />{' '}
                  Wyczyść filtry
                </Button>
              }
            />
          ) : (
            <EmptyState
              data-e2e="knowledge:empty-catalog"
              icon={Inbox}
              title="Brak tematów w tym katalogu"
              description={`Katalog jest pusty: ${catalog?.name}.`}
            />
          )}
        </Card>
      </div>
      {stats.topics > 0 ? (
        <div
          data-e2e="knowledge:stats"
          className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start"
        >
          <StatusCard stats={stats} />
          <Card
            data-e2e="knowledge:stats-details"
            className="space-y-2 xl:col-span-6"
          >
            <CardTitle>Szczegóły</CardTitle>
            <dl className="divide-y divide-line">
              <StatRow label="Tematy">{stats.topics}</StatRow>
              <StatRow label="Rolek na temat">
                {decimal(stats.perTopic)}
              </StatRow>
            </dl>
          </Card>
        </div>
      ) : null}
      {stack.includes(FILTERS_MODAL) ? (
        <FiltersPanel
          modal={FILTERS_MODAL}
          filters={filters}
          onChange={setFilters}
          shown={listed.length}
          sorts={SHARE_SORTS}
          picker={
            catalogs.length > 1 ? (
              <CatalogField>{picker(true)}</CatalogField>
            ) : null
          }
        />
      ) : null}
      {stack.includes(TOPICS_MODAL) ? (
        <ModalShell
          modal={TOPICS_MODAL}
          data-e2e="knowledge:topics-dialog"
          title="Tematy"
          description={catalog?.name ?? ''}
        >
          {list(false)}
        </ModalShell>
      ) : null}
    </>
  );
};
