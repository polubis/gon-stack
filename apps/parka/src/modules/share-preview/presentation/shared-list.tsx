import { useRef } from 'react';
import {
  CompleteLessonItem,
  LessonMenu,
} from '@/modules/knowledge/presentation/lesson-menu';
import { reelViewerModal } from '@/modules/knowledge/presentation/modal-ids';
import { LessonRow } from '@/modules/knowledge/presentation/lesson-row';
import type { Topic } from '@/modules/knowledge/domain/models';
import { openModal } from '@/shared/router/modal-stack';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import {
  changeProps,
  revealChange,
  useListChanges,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import { useContext } from './context';

/**
 * The only menu of a visitor. Its one action uses up the reason to have it, so
 * the menu goes away with it and `onDone` takes over the focus.
 */
const SharedLessonMenu = ({
  topic,
  scope,
  onDone,
}: {
  topic: Topic;
  scope: ListBleed;
  onDone: () => void;
}) => {
  const { open, setOpen } = usePopoverOpen(
    `share-topic-menu:${scope}:${topic.id}`,
  );
  const { completeLesson } = useContext();
  const completed = useRef(false);
  return (
    <LessonMenu
      title={topic.title}
      open={open}
      onOpenChange={setOpen}
      data-e2e={`share-preview:more:${topic.id}`}
      onCloseAutoFocus={(event) => {
        if (!completed.current) return;
        event.preventDefault();
        onDone();
      }}
    >
      <CompleteLessonItem
        title={topic.title}
        data-e2e={`share-preview:complete:${topic.id}`}
        onClick={() => {
          completed.current = true;
          setOpen(false);
          completeLesson(topic.id);
        }}
      />
    </LessonMenu>
  );
};

const SharedRow = ({
  topic,
  bleed,
  number,
  isNew,
  phase,
  onLeft,
}: {
  topic: Topic;
  bleed: ListBleed;
  number: number | undefined;
  isNew: boolean;
  phase: ChangePhase;
  /** Takes the focus when marking the lesson took it off the list. */
  onLeft: () => void;
}) => {
  const { progress } = useContext();
  const openButton = useRef<HTMLButtonElement>(null);
  const change = changeProps(phase);
  // Until the marks are read, what is left to mark is not known.
  // A leaving row still holds the lesson as it was.
  const unread =
    phase !== 'out' &&
    progress.status !== 'loading' &&
    topic.doneCount < topic.reelCount;
  return (
    <LessonRow
      data-e2e={`share-preview:topic:${topic.id}`}
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      className={change.className}
      bleed={bleed}
      lesson={topic}
      number={number}
      isNew={isNew}
      description={topic.description}
      progressE2e={`share-preview:topic-progress:${topic.id}`}
      open={{
        ref: openButton,
        'aria-label': `Otwórz lekcję: ${topic.title}`,
        'data-e2e': `share-preview:open:${topic.id}`,
        onClick: () => openModal(reelViewerModal(topic.id)),
      }}
      actions={
        unread ? (
          <SharedLessonMenu
            topic={topic}
            scope={bleed}
            onDone={() => {
              const own = openButton.current;
              if (own && !own.closest('[inert]')) own.focus();
              else onLeft();
            }}
          />
        ) : null
      }
    />
  );
};

/**
 * The app's lesson rows without the owner's actions: a visitor opens a lesson
 * or marks it as read.
 */
export const SharedList = ({
  topics,
  scope,
  limit,
  bleed,
  numberOf,
  isNew,
}: {
  topics: Topic[];
  /** Catalog and filters: another view of the lessons is not a change. */
  scope: string;
  /** How many lessons the folded card holds; leaving rows come on top. */
  limit?: number;
  bleed: ListBleed;
  numberOf: (topic: Topic) => number | undefined;
  isNew: (topic: Topic) => boolean;
}) => {
  const { progress } = useContext();
  const list = useRef<HTMLUListElement>(null);
  // The first read of the marks is not a change either.
  const rows = useListChanges(
    topics,
    (topic) => topic.id,
    `${progress.status}:${scope}`,
  );
  const fold = new Set(
    rows
      .filter((row) => row.phase !== 'out')
      .slice(0, limit)
      .map((row) => row.key),
  );
  const shown = rows.filter((row) => row.phase === 'out' || fold.has(row.key));
  return (
    <ul ref={list} className={LIST_BLEED[bleed].list}>
      {shown.map((row) => (
        <SharedRow
          key={row.key}
          topic={row.item}
          bleed={bleed}
          number={numberOf(row.item)}
          isNew={isNew(row.item)}
          phase={row.phase}
          onLeft={() =>
            list.current
              ?.querySelector<HTMLElement>('li:not([inert]) button')
              ?.focus()
          }
        />
      ))}
    </ul>
  );
};
