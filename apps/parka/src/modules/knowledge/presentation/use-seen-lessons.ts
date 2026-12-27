import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { isNewLesson, visitSeen } from '../domain/seen';
import {
  markSeen,
  readSeen,
  subscribeSeen,
  writeSeen,
  type SeenScope,
} from '../integration/seen-storage';

type Lesson = { id: string; reelCount: number };

/**
 * "New" marks of a lesson list. `lessons` is `null` until they are read; the
 * first read of the visit sets what counts as already seen.
 */
export const useSeenLessons = (
  scope: SeenScope,
  lessons: readonly Lesson[] | null,
) => {
  const seen = useSyncExternalStore(subscribeSeen, () => readSeen(scope));
  const visited = useRef(false);
  useEffect(() => {
    if (!lessons || visited.current) return;
    visited.current = true;
    writeSeen(scope, visitSeen(readSeen(scope), lessons));
  }, [scope, lessons]);
  return {
    isNew: useCallback((lesson: Lesson) => isNewLesson(seen, lesson), [seen]),
    markSeen: useCallback((lesson: Lesson) => markSeen(scope, lesson), [scope]),
  };
};
