import { useEffect } from 'react';
import { openModal } from '@/shared/router/modal-stack';
import { lessonOrder } from '../domain/lessons';
import type { Topic } from '../domain/models';
import { useContext } from './context';
import { resetProgressModal } from './modal-ids';
import { ReelPlayer } from './reel-player';

/** The reels of a lesson of the app: the player fed from the knowledge store, with progress. */
export const ReelViewer = ({
  modal,
  topic,
}: {
  modal: string;
  topic: Topic;
}) => {
  const {
    reels,
    allTopics,
    catalogs,
    categories,
    notice,
    loadReels,
    setProgress,
    completeTopicProgress,
    notify,
    markSeen,
  } = useContext();
  // Opening a lesson, also by moving on to the next one, takes its mark off.
  const { id, reelCount } = topic;
  useEffect(() => markSeen({ id, reelCount }), [markSeen, id, reelCount]);

  return (
    <ReelPlayer
      modal={modal}
      lesson={topic}
      source={{
        reels,
        order: (keep) =>
          lessonOrder(allTopics, catalogs, categories, keep).map((t) => ({
            id: t.id,
            title: t.title,
            catalog: {
              id: t.catalogId,
              name: catalogs.find((c) => c.id === t.catalogId)?.name ?? '',
            },
            reelCount: t.reelCount,
            doneCount: t.doneCount,
          })),
        load: loadReels,
        error:
          notice?.tone === 'error' &&
          notice.code === 'KNOWLEDGE_REELS_LOAD_FAILED'
            ? notice.description
            : null,
        setProgress,
        completeLesson: completeTopicProgress,
        notify,
        resetLesson: (id) => openModal(resetProgressModal(id)),
      }}
    />
  );
};
