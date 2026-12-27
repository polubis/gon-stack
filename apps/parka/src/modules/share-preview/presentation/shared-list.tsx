import { reelViewerModal } from '@/modules/knowledge/presentation/modal-ids';
import { LessonRow } from '@/modules/knowledge/presentation/lesson-row';
import type { Topic } from '@/modules/knowledge/domain/models';
import { openModal } from '@/shared/router/modal-stack';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';

/** The app's lesson rows without the owner's menu: a visitor only opens them. */
export const SharedList = ({
  topics,
  bleed,
  numberOf,
  isNew,
}: {
  topics: Topic[];
  bleed: ListBleed;
  numberOf: (topic: Topic) => number | undefined;
  isNew: (topic: Topic) => boolean;
}) => (
  <ul className={LIST_BLEED[bleed].list}>
    {topics.map((topic) => (
      <LessonRow
        key={topic.id}
        data-e2e={`share-preview:topic:${topic.id}`}
        bleed={bleed}
        lesson={topic}
        number={numberOf(topic)}
        isNew={isNew(topic)}
        description={topic.description}
        progressE2e={`share-preview:topic-progress:${topic.id}`}
        open={{
          'aria-label': `Otwórz lekcję: ${topic.title}`,
          'data-e2e': `share-preview:open:${topic.id}`,
          onClick: () => openModal(reelViewerModal(topic.id)),
        }}
      />
    ))}
  </ul>
);
