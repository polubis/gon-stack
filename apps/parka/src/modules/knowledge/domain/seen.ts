import { isTempId } from './ids';

/** Lessons this device already showed: lesson id -> reels it had then. */
export type Seen = Readonly<Record<string, number>>;

type Lesson = { id: string; reelCount: number };

/** A lesson, or new reels of one, that appeared since it was last seen. */
export const isNewLesson = (seen: Seen | null, lesson: Lesson): boolean =>
  seen !== null &&
  !isTempId(lesson.id) &&
  lesson.reelCount > (seen[lesson.id] ?? 0);

export const withSeen = (seen: Seen, lesson: Lesson): Seen => ({
  ...seen,
  [lesson.id]: lesson.reelCount,
});

/**
 * What a visit starts from. A first visit (or a memory of somebody else: no
 * lesson in common) takes everything as seen; later ones only lower the bar of
 * lessons that lost reels, so reels added afterwards count again.
 */
export const visitSeen = (
  seen: Seen | null,
  lessons: readonly Lesson[],
): Seen => {
  const known =
    seen !== null &&
    (Object.keys(seen).length === 0 ||
      lessons.some((lesson) => lesson.id in seen));
  return lessons.reduce<Seen>(
    (next, lesson) =>
      known && !(lesson.reelCount < (next[lesson.id] ?? 0))
        ? next
        : withSeen(next, lesson),
    known ? seen : {},
  );
};
