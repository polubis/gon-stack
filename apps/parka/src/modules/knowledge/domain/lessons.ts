import type { Catalog, Category, Reel, Topic, TopicId } from './models';

/**
 * Lessons in study order: categories by position (uncategorised last), then
 * catalogs, then topics by position. Topics without reels are skipped, except
 * the one in `keep` (the lesson being viewed).
 */
export const lessonOrder = (
  topics: readonly Topic[],
  catalogs: readonly Catalog[],
  categories: readonly Category[],
  keep?: TopicId,
): Topic[] => {
  const categoryRank = (catalog: Catalog | undefined): number => {
    const category = categories.find((c) => c.id === catalog?.categoryId);
    return category ? category.position : Number.MAX_SAFE_INTEGER;
  };
  const rankOf = (topic: Topic) => {
    const catalog = catalogs.find((c) => c.id === topic.catalogId);
    return [categoryRank(catalog), catalog?.position ?? 0, topic.position];
  };
  return topics
    .filter((t) => t.reelCount > 0 || t.id === keep)
    .sort((a, b) => {
      const [ra, rb] = [rankOf(a), rankOf(b)];
      return ra[0]! - rb[0]! || ra[1]! - rb[1]! || ra[2]! - rb[2]!;
    });
};

/** Lessons right before and after `id` in `order`. */
export const neighbourLessons = <T extends { id: TopicId }>(
  order: readonly T[],
  id: TopicId,
): { prev: T | null; next: T | null } => {
  const at = order.findIndex((t) => t.id === id);
  return {
    prev: at > 0 ? order[at - 1]! : null,
    next: at >= 0 && at < order.length - 1 ? order[at + 1]! : null,
  };
};

/** A lesson as the end screen of the player lists it. */
export type OutlineLesson = {
  id: TopicId;
  title: string;
  catalog: { id: string; name: string };
  reelCount: number;
  doneCount: number;
};

/**
 * The plan around `id`: the whole catalog of that lesson and, when a neighbour
 * lesson lives elsewhere, the catalog of the neighbour. `order` is study order.
 */
export const lessonsAround = (
  order: readonly OutlineLesson[],
  id: TopicId,
): { id: string; name: string; lessons: OutlineLesson[] }[] => {
  const { prev, next } = neighbourLessons(order, id);
  const current = order.find((l) => l.id === id);
  const shown = new Map(
    [prev, current, next].flatMap((l) =>
      l ? [[l.catalog.id, l.catalog] as const] : [],
    ),
  );
  return [...shown.values()].map((catalog) => ({
    ...catalog,
    lessons: order.filter((l) => l.catalog.id === catalog.id),
  }));
};

/** Where a viewer resumes: the first reel not done yet, the first one when all are. */
export const resumeIndex = (reels: readonly Reel[]): number => {
  const at = reels.findIndex((r) => !r.done);
  return at < 0 ? 0 : at;
};

/** Short title of a reel: its first non-empty line, markdown marks stripped. */
export const reelTitle = (body: string): string => {
  const line = body
    .split('\n')
    .map((l) =>
      l
        .replace(/^\s*(#{1,6}|[-*+>]|\d+\.)\s+/, '')
        .replace(/[*_`~]/g, '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .trim(),
    )
    .find((l) => l && !l.startsWith('```'));
  return line ?? 'Bez tytułu';
};

/**
 * Number of every lesson inside its catalog, by study position. It never
 * follows filters or sorting, so a lesson can be found again by it.
 */
export const lessonNumbers = (
  topics: readonly Pick<Topic, 'id' | 'catalogId' | 'position' | 'createdAt'>[],
): Map<TopicId, number> => {
  const counts = new Map<string, number>();
  return new Map(
    [...topics]
      .sort(
        (a, b) =>
          a.position - b.position || a.createdAt.localeCompare(b.createdAt),
      )
      .map((topic) => {
        const next = (counts.get(topic.catalogId) ?? 0) + 1;
        counts.set(topic.catalogId, next);
        return [topic.id, next];
      }),
  );
};
