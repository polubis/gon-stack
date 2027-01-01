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

const decimal = (value: number): string =>
  value.toLocaleString('pl-PL', { maximumFractionDigits: 1 });

const percentOf = (part: number, whole: number): number =>
  whole === 0 ? 0 : (part / whole) * 100;

export const StatusCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card data-e2e="knowledge:stats-status" className="space-y-4 xl:col-span-6">
    <CardTitle>Status</CardTitle>
    <Donut
      caption="Podział lekcji wg statusu"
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

const ActivityCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card
    data-e2e="knowledge:stats-activity"
    className="space-y-4 xl:col-span-12"
  >
    <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
      <h2 className="text-base font-semibold">Lekcje w czasie</h2>
      <BucketLegend done="Ukończone" all="Dodane" />
    </div>
    <BucketChart
      buckets={stats.buckets}
      title="Lekcje dodane w ostatnich miesiącach"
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
        description="Otaguj lekcję, a pojawi się tutaj."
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
                label={`Tag ${tag.name}: lekcje ${tag.count}`}
              />
            </li>
          ))}
        </ul>
      </FoldedBox>
    )}
  </Card>
);

const DetailsCard = ({ stats }: { stats: KnowledgeStats }) => (
  <Card data-e2e="knowledge:stats-details" className="space-y-2 xl:col-span-12">
    <CardTitle>Szczegóły</CardTitle>
    <dl className="divide-y divide-line">
      <StatRow label="Rolek na lekcję">{decimal(stats.perTopic)}</StatRow>
      <StatRow label="Zaplanowane">{stats.planned}</StatRow>
      <StatRow label="W backlogu">
        <span data-e2e="knowledge:stats-backlog">{stats.backlog}</span>
      </StatRow>
    </dl>
  </Card>
);

/**
 * Statistics cards of the picked catalog (the filters apply), below the
 * topics: the cards of one grid, laid out like the time module's. Reel
 * progress is not repeated here, the summary card shows it.
 */
export const Insights = () => {
  const { allTopics, catalog, tags, today } = useContext();
  const stats = useMemo(
    () =>
      knowledgeStats({
        topics: allTopics.filter((t) => t.catalogId === catalog?.id),
        tags,
        today,
      }),
    [allTopics, catalog, tags, today],
  );
  if (stats.topics === 0) return null;
  return (
    <div
      data-e2e="knowledge:stats"
      className="flex flex-col gap-3 md:gap-4 xl:grid xl:grid-cols-12 xl:content-start"
    >
      <StatusCard stats={stats} />
      <TagsCard stats={stats} />
      <ActivityCard stats={stats} />
      <DetailsCard stats={stats} />
    </div>
  );
};
