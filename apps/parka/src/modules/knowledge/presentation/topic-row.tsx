import {
  CalendarCheck,
  CalendarDays,
  CheckCheck,
  Ellipsis,
  Film,
  Pencil,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import { cn } from '@repo/react-kit/cn';
import { dayLabel } from '@/shared/date/date';
import { openModal } from '@/shared/router/modal-stack';
import { ProgressBar } from '@/shared/ui/controls';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import {
  changeProps,
  revealChange,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import { progressLabel, topicFill } from '../domain/learning';
import type { Topic } from '../domain/models';
import { ITEM, moveFocus } from './add-menu';
import { useContext } from './context';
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
  const label = `Więcej: ${topic.title}`;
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
    <Popover.Root modal open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-haspopup="menu"
        aria-label={label}
        data-e2e={`knowledge:topic-more:${topic.id}`}
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          open && 'bg-hover',
        )}
      >
        <Ellipsis className="size-5" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={16}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement)
              .querySelector<HTMLElement>('[role="menuitem"]')
              ?.focus();
          }}
          className="z-(--z-popover) w-64 animate-pop-in rounded-2xl border border-line bg-card p-2 shadow-popover focus:outline-none motion-reduce:animate-none"
        >
          <div
            role="menu"
            aria-label={label}
            onKeyDown={moveFocus}
            className="flex flex-col gap-1"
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
                <CalendarCheck
                  className="size-4 text-ink-soft"
                  aria-hidden="true"
                />
                Przenieś na dzisiaj
              </button>
            )}
            {topic.doneCount < topic.reelCount ? (
              <button
                type="button"
                role="menuitem"
                aria-label={`Oznacz jako przeczytane temat: ${topic.title}`}
                data-e2e={`knowledge:topic-complete:${topic.id}`}
                onClick={() => {
                  setOpen(false);
                  completeTopicProgress(topic.id);
                }}
                className={ITEM}
              >
                <CheckCheck
                  className="size-4 text-ink-soft"
                  aria-hidden="true"
                />
                Oznacz jako przeczytane
              </button>
            ) : null}
            {items.map(
              ({ label: text, aria, modal, icon: Icon, id, danger }) => (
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
              ),
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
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
  return (
    <li
      data-e2e={`knowledge:topic:${topic.id}`}
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      className={cn(
        'flex items-center gap-1 border-b border-line last:border-b-0',
        LIST_BLEED[bleed].row,
        change.className,
      )}
    >
      <button
        type="button"
        disabled={topic.reelCount === 0}
        aria-label={`${topic.title}, rolki ${progressLabel(topic)}`}
        data-e2e={`knowledge:topic-play:${topic.id}`}
        onClick={() => openModal(reelViewerModal(topic.id))}
        className="flex min-w-0 flex-1 flex-col gap-1.5 py-2 text-left hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default disabled:hover:bg-transparent"
      >
        <span className="break-words text-sm font-medium">{topic.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
          <span className="font-medium tabular-nums text-ink">
            {progressLabel(topic)} rolek
          </span>
          {topic.studyDay ? (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" aria-hidden="true" />
              <time dateTime={topic.studyDay}>{dayLabel(topic.studyDay)}</time>
            </span>
          ) : null}
        </span>
        <ProgressBar
          pct={topicFill(topic) * 100}
          label={`Postęp tematu: ${topic.title}`}
        />
      </button>
      <TopicMenu topic={topic} scope={scope} />
    </li>
  );
};
