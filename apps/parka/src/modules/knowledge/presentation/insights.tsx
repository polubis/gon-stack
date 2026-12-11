import { useMemo } from 'react';
import { Tags } from 'lucide-react';
import { Donut } from '@/shared/ui/charts';
import { ProgressBar } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { FoldedBox } from '@/shared/ui/folded-box';
import { Card } from '@/shared/ui/layout';
import {
  BucketChart,
  BucketLegend,
  CardTitle,
  StatRow,
} from '@/shared/ui/stats';
import { knowledgeStats, type KnowledgeStats } from '../domain/stats';
import { useContext } from './context';

/** Tags the card lists: the most used ones. */
const TOP_TAGS = 5;

/** Legend/list rows that surely overflow the folded box. */
const FOLD_ROWS = 6;

const decimal = (value: number): string =>
  value.toLocaleString('pl-PL', { maximumFractionDigits: 1 });

const percentOf = (part: number, whole: number): number =>
  whole === 0 ? 0 : (part / whole) * 100;

const StatusCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card data-e2e="knowledge:stats-status" className="space-y-4 xl:col-span-6">
    <CardTitle>Status</CardTitle>
    <Donut
      caption="Podział tematów wg statusu"
      format={(value) => String(value)}
      slices={[
        { label: 'Ukończone', value: stats.done, color: 'var(--brand)' },
        { label: 'Rozpoczęte', value: stats.started, color: 'var(--warn)' },
        {
          label: 'Nieruszone',
          value: stats.untouched,
          color: 'var(--track-strong)',
        },
      ]}
    />
  </Card>
);

const CategoriesCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card
    data-e2e="knowledge:stats-categories"
    className="space-y-4 xl:col-span-6"
  >
    <CardTitle>Kategorie</CardTitle>
    <FoldedBox
      modal="stats-categories"
      title="Kategorie"
      overflowing={stats.byCategory.length > FOLD_ROWS}
    >
      <Donut
        caption="Podział tematów wg kategorii"
        format={(value) => String(value)}
        slices={stats.byCategory.map((c) => ({
          label: c.name,
          value: c.count,
          color: c.color ?? 'var(--track-strong)',
        }))}
      />
    </FoldedBox>
  </Card>
);

const CatalogsCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card data-e2e="knowledge:stats-catalogs" className="space-y-4 xl:col-span-6">
    <CardTitle>Katalogi</CardTitle>
    <FoldedBox
      modal="stats-catalogs"
      title="Katalogi"
      overflowing={stats.byCatalog.length > FOLD_ROWS}
    >
      <ul className="space-y-4">
        {stats.byCatalog.map((entry) => (
          <li key={entry.id} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span
                className="min-w-0 truncate text-ink-soft"
                title={entry.name}
              >
                {entry.name}
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {entry.doneReels} z {entry.reels}
              </span>
            </div>
            <ProgressBar
              pct={percentOf(entry.doneReels, entry.reels)}
              label={`Katalog ${entry.name}: ukończone rolki ${entry.doneReels} z ${entry.reels}`}
            />
          </li>
        ))}
      </ul>
    </FoldedBox>
  </Card>
);

const ActivityCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card
    data-e2e="knowledge:stats-activity"
    className="space-y-4 xl:col-span-12"
  >
    <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
      <h2 className="text-base font-semibold">Tematy w czasie</h2>
      <BucketLegend done="Ukończone" all="Dodane" />
    </div>
    <BucketChart
      buckets={stats.buckets}
      title="Tematy dodane w ostatnich miesiącach"
      doneLabel="ukończone"
    />
  </Card>
);

const TagsCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card
    as="section"
    aria-labelledby="knowledge-stats-tags"
    className="space-y-4 xl:col-span-6"
  >
    <CardTitle id="knowledge-stats-tags">Tagi</CardTitle>
    {stats.byTag.length === 0 ? (
      <EmptyState
        variant="card"
        data-e2e="knowledge:stats-tags-empty"
        className="h-(--fold-h)"
        icon={Tags}
        title="Brak tagów"
        description="Otaguj temat, a pojawi się tutaj."
      />
    ) : (
      <FoldedBox modal="stats-tags" title="Tagi">
        <ul data-e2e="knowledge:stats-tags" className="space-y-4">
          {stats.byTag.slice(0, TOP_TAGS).map((tag) => (
            <li key={tag.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span
                  className="min-w-0 truncate text-ink-soft"
                  title={tag.name}
                >
                  {tag.name}
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  {tag.count}
                </span>
              </div>
              <ProgressBar
                pct={percentOf(tag.count, stats.byTag[0].count)}
                label={`Tag ${tag.name}: tematy ${tag.count}`}
              />
            </li>
          ))}
        </ul>
      </FoldedBox>
    )}
  </Card>
);

const DetailsCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card data-e2e="knowledge:stats-details" className="space-y-2 xl:col-span-6">
    <CardTitle>Szczegóły</CardTitle>
    <dl className="divide-y divide-line">
      <StatRow label="Ukończone rolki">
        <span data-e2e="knowledge:stats-reels">
          {stats.doneReels} z {stats.reels} ({stats.completion}%)
        </span>
      </StatRow>
      <StatRow label="Rolek na temat">{decimal(stats.perTopic)}</StatRow>
      <StatRow label="Zaplanowane">{stats.planned}</StatRow>
      <StatRow label="W backlogu">
        <span data-e2e="knowledge:stats-backlog">{stats.backlog}</span>
      </StatRow>
    </dl>
  </Card>
);

/**
 * Statistics cards of the whole library (the filters apply), below the topics:
 * the cards of one grid, laid out like the time module's.
 */
export const Insights = () => {
  const { allTopics, catalogs, categories, tags, today } = useContext();
  const stats = useMemo(
    () =>
      knowledgeStats({ topics: allTopics, catalogs, categories, tags, today }),
    [allTopics, catalogs, categories, tags, today],
  );
  if (stats.topics === 0) return null;
  return (
    <div
      data-e2e="knowledge:stats"
      className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start"
    >
      <StatusCard stats={stats} />
      <CategoriesCard stats={stats} />
      <CatalogsCard stats={stats} />
      <TagsCard stats={stats} />
      <ActivityCard stats={stats} />
      <DetailsCard stats={stats} />
    </div>
  );
};
