import {
  CalendarCheck,
  Film,
  Pencil,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import { type ListBleed } from '@/shared/ui/list-bleed';
import {
  changeProps,
  revealChange,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import { progressLabel } from '../domain/learning';
import type { Topic } from '../domain/models';
import { ITEM } from './add-menu';
import { useContext } from './context';
import { CompleteLessonItem, LessonMenu } from './lesson-menu';
import { LessonRow } from './lesson-row';
import {
  deleteModal,
  editModal,
  reelsModal,
  reelViewerModal,
  resetProgressModal,
} from './modal-ids';

/** "More" popover of a topic row: edit, reels, reset progress, delete. */
const TopicMenu = ({ topic, scope }: { topic: Topic; scope: string }) => {
  const {
    open,
    setOpen,
    openModal: replaceWith,
  } = usePopoverOpen(`topic-menu:${scope}:${topic.id}`);
  const { today, updateTopic, completeTopicProgress } = useContext();
  const items: {
    label: string;
    aria: string;
    modal: string;
    icon: LucideIcon;
    id: `knowledge:topic-${'edit' | 'reels' | 'reset' | 'delete'}:${string}`;
    danger?: boolean;
  }[] = [
    {
      label: 'Edytuj',
      aria: `Edytuj temat: ${topic.title}`,
      modal: editModal('topic', topic.id),
      icon: Pencil,
      id: `knowledge:topic-edit:${topic.id}`,
    },
    {
      label: 'Rolki',
      aria: `Rolki tematu: ${topic.title}`,
      modal: reelsModal(topic.id),
      icon: Film,
      id: `knowledge:topic-reels:${topic.id}`,
    },
    ...(topic.doneCount > 0
      ? [
          {
            label: 'Resetuj postęp',
            aria: `Resetuj postęp tematu: ${topic.title}`,
            modal: resetProgressModal(topic.id),
            icon: RotateCcw,
            id: `knowledge:topic-reset:${topic.id}` as const,
          },
        ]
      : []),
    {
      label: 'Usuń',
      aria: `Usuń temat: ${topic.title}`,
      modal: deleteModal('topic', topic.id),
      icon: Trash2,
      id: `knowledge:topic-delete:${topic.id}`,
      danger: true,
    },
  ];
  return (
    <LessonMenu
      title={topic.title}
      open={open}
      onOpenChange={setOpen}
      data-e2e={`knowledge:topic-more:${topic.id}`}
    >
      {topic.studyDay === today ? null : (
        <button
          type="button"
          role="menuitem"
          aria-label={`Przenieś na dzisiaj temat: ${topic.title}`}
          data-e2e={`knowledge:topic-move-today:${topic.id}`}
          onClick={() => {
            setOpen(false);
            updateTopic({ ...topic, studyDay: today, inBacklog: false });
          }}
          className={ITEM}
        >
          <CalendarCheck className="size-4 text-ink-soft" aria-hidden="true" />
          Przenieś na dzisiaj
        </button>
      )}
      {topic.doneCount < topic.reelCount ? (
        <CompleteLessonItem
          title={topic.title}
          data-e2e={`knowledge:topic-complete:${topic.id}`}
          onClick={() => {
            setOpen(false);
            completeTopicProgress(topic.id);
          }}
        />
      ) : null}
      {items.map(({ label: text, aria, modal, icon: Icon, id, danger }) => (
        <button
          key={id}
          type="button"
          role="menuitem"
          aria-label={aria}
          data-e2e={id}
          onClick={() => replaceWith(modal)}
          className={cn(ITEM, danger && 'text-danger')}
        >
          <Icon
            className={cn('size-4', !danger && 'text-ink-soft')}
            aria-hidden="true"
          />
          {text}
        </button>
      ))}
    </LessonMenu>
  );
};

/**
 * Topic line, flush like the finance rows: title, `x/y` reels, study day and
 * a progress bar. Click starts the course (reel viewer); the "more" menu holds
 * the other actions. `scope` keeps menus of the card and modal lists apart.
 */
export const TopicRow = ({
  topic,
  scope,
  bleed,
  phase = 'idle',
}: {
  topic: Topic;
  scope: string;
  bleed: ListBleed;
  phase?: ChangePhase;
}) => {
  const change = changeProps(phase);
  const { lessonNumber, isNew } = useContext();
  return (
    <LessonRow
      data-e2e={`knowledge:topic:${topic.id}`}
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      className={change.className}
      bleed={bleed}
      lesson={topic}
      number={lessonNumber(topic.id)}
      isNew={isNew(topic)}
      open={{
        'aria-label': `${topic.title}, rolki ${progressLabel(topic)}`,
        'data-e2e': `knowledge:topic-play:${topic.id}`,
        onClick: () => openModal(reelViewerModal(topic.id)),
      }}
      actions={<TopicMenu topic={topic} scope={scope} />}
    />
  );
};
