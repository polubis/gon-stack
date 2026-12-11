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
    notify,
  } = useContext();

  return (
    <ReelPlayer
      modal={modal}
      lesson={topic}
      source={{
        reels,
        order: (keep) => lessonOrder(allTopics, catalogs, categories, keep),
        load: loadReels,
        error:
          notice?.tone === 'error' &&
          notice.code === 'KNOWLEDGE_REELS_LOAD_FAILED'
            ? notice.description
            : null,
        setProgress,
        notify,
        resetLesson: (id) => openModal(resetProgressModal(id)),
      }}
    />
  );
};
