import { useEffect, useState } from 'react';
import { cn } from '@repo/react-kit/cn';
import { openModal } from '@/shared/router/modal-stack';
import {
  changeProps,
  revealChange,
  useEntrance,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import type { BacklogTask, Task } from '../domain/models';
import { progress, progressShare, stepName, stepOf } from '../domain/status';
import { useContext } from './context';
import { HoldFill } from './hold';
import { viewTaskModal } from './modal-ids';
import { RecurringMark } from './recurring-mark';
import { stagger } from './stagger';
import { TaskAvatar } from './task-avatar';
import { FinishButton, useFinishHold } from './task-finish';
import { TaskKey } from './task-key';
import { TaskMenu } from './task-menu';

type Props = {
  task: Task | BacklogTask;
  /** Highlights the row of the current time. */
  now?: boolean;
  /** Entrance step; omit when a parent already animates the row. */
  step?: number;
  /** What just happened to the row: created, updated or leaving. */
  phase?: ChangePhase;
  /** Tile the list sits in: the row reaches its edges, divided by lines. */
  bleed?: ListBleed;
};

const MIN_GAP_MS = 4000;
const MAX_GAP_MS = 12000;

/** While `active`, flips to true after a random 4-12 s gap; call `done` when the sweep ends to wait for the next. */
const useShimmer = (active: boolean, random = Math.random) => {
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!active || running) return;
    const timer = setTimeout(
      () => setRunning(true),
      MIN_GAP_MS + random() * (MAX_GAP_MS - MIN_GAP_MS),
    );
    return () => clearTimeout(timer);
  }, [active, running, random]);
  return {
    shimmering: active && running,
    done: () => setRunning(false),
  };
};

/** Task line: category icon (progress fill, dashed priority border), title (opens details), key and time stacked on the right and a "more" menu with the status choice and edit. Backlog tasks have no status. */
export const TaskRow = ({ task, now, step, phase = 'idle', bleed }: Props) => {
  const { categories, priorities, statuses } = useContext();
  const board = 'day' in task ? task : null;
  const category = categories.find((item) => item.id === task.categoryId);
  const priority = priorities.find((item) => item.id === task.priorityId);
  const change = changeProps(phase);
  const entrance = useEntrance(phase, step !== undefined);
  const current = board ? stepOf(board) : null;
  const position = current ? progress(current, statuses) : null;
  const started = current !== null && current !== 'open' && current !== 'done';
  const shimmer = useShimmer(started);
  const finish = useFinishHold(task);
  return (
    <li
      aria-current={now ? 'time' : undefined}
      data-started={started ? '' : undefined}
      data-shimmering={shimmer.shimmering ? '' : undefined}
      data-e2e={`time:task:${task.id}`}
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      onAnimationEnd={entrance.onAnimationEnd}
      style={
        entrance.entering && step !== undefined ? stagger(step) : undefined
      }
      className={cn(
        'relative flex items-center gap-3 transition-colors duration-200 hover:bg-hover-soft motion-reduce:transition-none',
        bleed
          ? cn('border-b border-line last:border-b-0', LIST_BLEED[bleed].row)
          : 'rounded-2xl',
        entrance.entering && 'animate-item-in motion-reduce:animate-none',
        change.className,
        now && 'bg-accent-soft',
      )}
    >
      {shimmer.shimmering ? (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden',
            !bleed && 'rounded-2xl',
          )}
        >
          <span
            onAnimationEnd={(event) => {
              event.stopPropagation();
              shimmer.done();
            }}
            className="block h-full w-full animate-shimmer bg-linear-to-r from-transparent via-brand/20 to-transparent"
          />
        </span>
      ) : null}
      <HoldFill
        holding={finish.holding}
        className={cn(!bleed && 'rounded-l-2xl')}
      />
      {category ? (
        <span className={cn('relative shrink-0', !bleed && 'ml-3')}>
          <FinishButton task={task} hold={finish}>
            <TaskAvatar
              category={category}
              progress={position ? progressShare(position) : null}
              priority={priority?.value ?? null}
            />
          </FinishButton>
          {board?.recurringId != null ? <RecurringMark /> : null}
          {current && position ? (
            <span data-e2e={`time:task-step:${task.id}`} className="sr-only">
              Status: {position.at}/{position.total}{' '}
              {stepName(current, statuses)}
            </span>
          ) : null}
          {priority ? (
            <span className="sr-only">
              Priorytet: {priority.name}, {priority.value} z 10
            </span>
          ) : null}
        </span>
      ) : null}
      <div className="relative flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2">
        <button
          type="button"
          aria-label={`Szczegóły zadania: ${task.title}`}
          data-e2e={`time:task-info:${task.id}`}
          onClick={() => openModal(viewTaskModal(task.id))}
          className={cn(
            'rounded-md text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
            board?.done && 'text-ink-soft line-through',
          )}
        >
          <span className="line-clamp-2 break-words">{task.title}</span>
        </button>
        {board?.recurringId != null && !category ? (
          <RecurringMark labelled />
        ) : null}
      </div>
      <div
        className={cn('relative flex items-center gap-1', !bleed && 'pr-0.5')}
      >
        <div className="flex shrink-0 flex-col items-end gap-0.5 py-2">
          <TaskKey
            taskKey={task.key}
            data-e2e={`time:task-key:${task.id}`}
            className="text-sm font-semibold text-ink-soft"
          />
          {board?.at != null ? (
            <time className="text-xs tabular-nums text-ink-soft">
              {board.at}
            </time>
          ) : null}
        </div>
        <TaskMenu task={task} />
      </div>
    </li>
  );
};
