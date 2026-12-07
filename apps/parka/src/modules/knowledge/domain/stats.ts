import { monthNameLabel } from '@/shared/date/date';
import { stateOf } from './filters';
import type { Catalog, Category, Tag, Topic } from './models';

/** Months shown by the activity chart, the current one last. */
export const ACTIVITY_MONTHS = 6;

export type CategoryShare = {
  /** `null` = catalogs without a category. */
  id: string | null;
  name: string;
  /** `null` = neutral track colour. */
  color: string | null;
  count: number;
};

export type CatalogProgress = {
  id: string;
  name: string;
  topics: number;
  reels: number;
  doneReels: number;
};

export type TagShare = { id: string; name: string; count: number };

export type Bucket = {
  key: string;
  label: string;
  title: string;
  total: number;
  done: number;
};

export type KnowledgeStats = {
  topics: number;
  done: number;
  started: number;
  untouched: number;
  reels: number;
  doneReels: number;
  /** Share of finished reels, whole percent (0 when there are none). */
  completion: number;
  /** Reels per topic, one decimal. */
  perTopic: number;
  planned: number;
  backlog: number;
  byCategory: CategoryShare[];
  byCatalog: CatalogProgress[];
  byTag: TagShare[];
  buckets: Bucket[];
};

export type StatsInput = {
  topics: readonly Topic[];
  catalogs: readonly Catalog[];
  categories: readonly Category[];
  tags: readonly Tag[];
  /** Today, `YYYY-MM-DD`: the activity chart ends with its month. */
  today: string;
};

const share = (part: number, whole: number): number =>
  whole === 0 ? 0 : Math.round((part / whole) * 100);

const byCount = (
  a: { count: number; name: string },
  b: { count: number; name: string },
) => b.count - a.count || a.name.localeCompare(b.name, 'pl');

/** Keys (`YYYY-MM`) of the `ACTIVITY_MONTHS` months ending with today's. */
const lastMonths = (today: string): string[] => {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: ACTIVITY_MONTHS }, (_, i) => {
    const at = new Date(Date.UTC(year, month - (ACTIVITY_MONTHS - 1 - i), 1));
    return `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`;
  });
};

const isDone = (topic: Topic): boolean =>
  topic.reelCount > 0 && stateOf(topic) === 'done';

/** Everything the statistics view shows, derived from the loaded topics. */
export const knowledgeStats = ({
  topics,
  catalogs,
  categories,
  tags,
  today,
}: StatsInput): KnowledgeStats => {
  const done = topics.filter(isDone).length;
  const started = topics.filter((t) => stateOf(t) === 'started').length;
  const reels = topics.reduce((sum, t) => sum + t.reelCount, 0);
  const doneReels = topics.reduce((sum, t) => sum + t.doneCount, 0);

  const categoryOf = (topic: Topic) =>
    catalogs.find((c) => c.id === topic.catalogId)?.categoryId ?? null;
  const byCategory: CategoryShare[] = [
    ...categories.map((c) => ({
      id: c.id as string | null,
      name: c.name,
      color: c.color as string | null,
      count: topics.filter((t) => categoryOf(t) === c.id).length,
    })),
    {
      id: null,
      name: 'Bez kategorii',
      color: null,
      count: topics.filter((t) => categoryOf(t) === null).length,
    },
  ]
    .filter((entry) => entry.count > 0)
    .sort(byCount);

  const byCatalog = catalogs
    .map((catalog) => {
      const own = topics.filter((t) => t.catalogId === catalog.id);
      return {
        id: catalog.id as string,
        name: catalog.name,
        topics: own.length,
        reels: own.reduce((sum, t) => sum + t.reelCount, 0),
        doneReels: own.reduce((sum, t) => sum + t.doneCount, 0),
      };
    })
    .filter((entry) => entry.topics > 0)
    .sort((a, b) => b.topics - a.topics || a.name.localeCompare(b.name, 'pl'));

  const byTag = tags
    .map((tag) => ({
      id: tag.id as string,
      name: tag.name,
      count: topics.filter((t) => t.tagIds.includes(tag.id)).length,
    }))
    .filter((entry) => entry.count > 0)
    .sort(byCount);

  const buckets = lastMonths(today).map((key) => {
    const own = topics.filter((t) => t.createdAt.slice(0, 7) === key);
    const index = Number(key.slice(5)) - 1;
    return {
      key,
      label: `${monthNameLabel(index, 'short')} ${key.slice(2, 4)}`,
      title: `${monthNameLabel(index)} ${key.slice(0, 4)}`,
      total: own.length,
      done: own.filter(isDone).length,
    };
  });

  return {
    topics: topics.length,
    done,
    started,
    untouched: topics.length - done - started,
    reels,
    doneReels,
    completion: share(doneReels, reels),
    perTopic:
      topics.length === 0 ? 0 : Math.round((reels / topics.length) * 10) / 10,
    planned: topics.filter((t) => t.studyDay !== null).length,
    backlog: topics.filter((t) => t.studyDay === null).length,
    byCategory,
    byCatalog,
    byTag,
    buckets,
  };
};
