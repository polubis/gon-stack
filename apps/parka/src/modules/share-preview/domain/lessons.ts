import type {
  Catalog,
  CatalogId,
  Reel,
  ReelId,
  Topic,
  TopicId,
} from '@/modules/knowledge/domain/models';
import type { SharedTree } from './models';

/** A shared lesson in the order a visitor studies it: catalogs as served, lessons inside them. */
export type SharedLesson = {
  id: TopicId;
  title: string;
  catalog: { id: string; name: string };
  reelCount: number;
};

export const lessonsOf = (tree: SharedTree): SharedLesson[] =>
  tree.catalogs.flatMap((catalog) =>
    catalog.topics.map((topic) => ({
      id: topic.id as TopicId,
      title: topic.title,
      catalog: { id: catalog.id, name: catalog.name },
      reelCount: topic.reels.length,
    })),
  );

/**
 * Reels of every shared lesson in the shape the app's reel player reads.
 * Pictures and clips stay private; `done` are the reels this visitor finished.
 */
export const reelsOf = (
  tree: SharedTree,
  done: ReadonlySet<ReelId> = new Set(),
): Record<TopicId, Reel[]> =>
  Object.fromEntries(
    tree.catalogs.flatMap((catalog) =>
      catalog.topics.map((topic) => [
        topic.id,
        topic.reels.map((reel, position): Reel => ({
          id: reel.id as ReelId,
          topicId: topic.id as TopicId,
          body: reel.body,
          position,
          media: null,
          done: done.has(reel.id as ReelId),
        })),
      ]),
    ),
  );

/** Shared catalogs in the shape the app's listing reads; no category is public. */
export const catalogsOf = (tree: SharedTree): Catalog[] =>
  tree.catalogs.map((catalog, position) => ({
    id: catalog.id as CatalogId,
    categoryId: null,
    name: catalog.name,
    description: catalog.description,
    position,
  }));

/**
 * Shared lessons as the app's topics, so filters, sorting and statistics are
 * the app's own. A link says nothing about days, tags or dates: left empty.
 */
export const topicsOf = (
  tree: SharedTree,
  done: ReadonlySet<ReelId>,
): Topic[] =>
  tree.catalogs.flatMap((catalog) =>
    catalog.topics.map((topic, position) => ({
      id: topic.id as TopicId,
      catalogId: catalog.id as CatalogId,
      title: topic.title,
      description: topic.description,
      position,
      studyDay: null,
      inBacklog: false,
      tagIds: [],
      reelCount: topic.reels.length,
      doneCount: topic.reels.filter((reel) => done.has(reel.id as ReelId))
        .length,
      createdAt: '',
    })),
  );
