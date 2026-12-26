import type { Reel, ReelId, TopicId } from '@/modules/knowledge/domain/models';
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
