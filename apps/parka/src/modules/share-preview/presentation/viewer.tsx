import { useEffect, useMemo } from 'react';
import { markSeen } from '@/modules/knowledge/integration/seen-storage';
import { viewedTopicOf } from '@/modules/knowledge/presentation/modal-ids';
import {
  ReelPlayer,
  type ReelSource,
} from '@/modules/knowledge/presentation/reel-player';
import { useModalStack } from '@/shared/router/modal-stack';
import { lessonsOf, reelsOf } from '../domain/lessons';
import type { SharedTree } from '../domain/models';
import { countDone } from '../domain/progress';
import { useContext } from './context';
import { RateButton } from './rate-button';

/** Everything is already in the tree: nothing to load. */
const loaded = () => undefined;

/**
 * The same full-screen reels as in the app: swipe between reels, rate them, mark
 * them finished, past the ends on to the neighbouring lessons. Lives in the URL stack, so Back
 * closes it and a reload restores it. A lesson that is not in the link opens nothing.
 */
export const SharedViewer = ({ tree }: { tree: SharedTree }) => {
  const stack = useModalStack();
  const { slug, password, progress, setProgress, ratings, rate } = useContext();
  const lessons = useMemo(() => lessonsOf(tree), [tree]);
  const source: ReelSource = useMemo(() => {
    // Until the marks are read there are no reels: the player resumes at the
    // first unfinished one, and it decides that once.
    const loading = progress.status === 'loading';
    const reels = reelsOf(tree, progress.done);
    return {
      reels: loading ? {} : reels,
      order: (keep) =>
        lessons
          .filter((lesson) => lesson.reelCount > 0 || lesson.id === keep)
          .map((lesson) => ({
            ...lesson,
            doneCount: countDone(reels[lesson.id] ?? [], progress.done),
          })),
      load: loaded,
      error: null,
      share: { slug: slug ?? undefined, password: password ?? undefined },
      setProgress: loading ? undefined : setProgress,
      completeLesson: loading
        ? undefined
        : (id) =>
            reels[id]
              ?.filter((reel) => !reel.done)
              .forEach((reel) => setProgress(reel.id, true)),
      action: (reel) =>
        reel ? (
          <RateButton
            reelId={reel.id}
            rating={ratings[reel.id]}
            onRate={(category) => rate(reel.id, category)}
          />
        ) : null,
    };
  }, [tree, lessons, slug, password, progress, setProgress, ratings, rate]);

  const modal = stack.find((id) => {
    const topic = viewedTopicOf(id);
    return topic !== null && lessons.some((lesson) => lesson.id === topic);
  });
  const topic = modal ? viewedTopicOf(modal) : null;
  const lesson = lessons.find((l) => l.id === topic);

  // Opening a lesson, also by moving on to the next one, takes its mark off.
  const opened = lesson?.id;
  const reelCount = lesson?.reelCount;
  useEffect(() => {
    if (opened && reelCount !== undefined)
      markSeen(`share:${slug}`, { id: opened, reelCount });
  }, [slug, opened, reelCount]);

  return modal && lesson ? (
    <ReelPlayer key={modal} modal={modal} lesson={lesson} source={source} />
  ) : null;
};
