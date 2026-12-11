import { useMemo } from 'react';
import { viewedTopicOf } from '@/modules/knowledge/presentation/modal-ids';
import {
  ReelPlayer,
  type PlayerLesson,
  type ReelSource,
} from '@/modules/knowledge/presentation/reel-player';
import { useModalStack } from '@/shared/router/modal-stack';
import { lessonsOf, reelsOf } from '../domain/lessons';
import type { SharedTree } from '../domain/models';
import { useContext } from './context';

/** Everything is already in the tree: nothing to load. */
const loaded = () => undefined;

/**
 * The same full-screen reels as in the app, read only: swipe between reels,
 * past the ends on to the neighbouring lessons. Lives in the URL stack, so Back
 * closes it and a reload restores it. A lesson that is not in the link opens nothing.
 */
export const SharedViewer = ({ tree }: { tree: SharedTree }) => {
  const stack = useModalStack();
  const { slug, password } = useContext();
  const lessons = useMemo(() => lessonsOf(tree), [tree]);
  const source: ReelSource = useMemo(() => {
    const reels = reelsOf(tree);
    return {
      reels,
      order: (keep) =>
        lessons.filter((lesson) => lesson.reelCount > 0 || lesson.id === keep),
      load: loaded,
      error: null,
      share: { slug: slug ?? undefined, password: password ?? undefined },
    };
  }, [tree, lessons, slug, password]);

  const modal = stack.find((id) => {
    const topic = viewedTopicOf(id);
    return topic !== null && lessons.some((lesson) => lesson.id === topic);
  });
  const topic = modal ? viewedTopicOf(modal) : null;
  const lesson: PlayerLesson | undefined = lessons.find((l) => l.id === topic);

  return modal && lesson ? (
    <ReelPlayer key={modal} modal={modal} lesson={lesson} source={source} />
  ) : null;
};
