import { useId, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  CalendarArrowUp,
  CalendarCheck,
  Copy,
  Ellipsis,
  Inbox,
  ListChecks,
  Pencil,
  Trash2,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import type { BacklogTask, Task } from '../domain/models';
import { workflow } from '../domain/status';
import { moveFocus } from './add-menu';
import { useContext } from './context';
import {
  deleteTaskModal,
  duplicateTaskModal,
  editBacklogModal,
  editTaskModal,
  moveTaskModal,
} from './modal-ids';
import { TaskDeviceBadge } from './task-device';
import { TaskStatusOptions, useHold } from './task-status-options';
import { nextStepMessage } from './task-step';

const ITEM =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** "Zmień status": a click opens the step list, a hold of 1.5 s sends the task to the last step. */
const StatusItem = ({
  task,
  onOpen,
  onFinish,
}: {
  task: Task;
  onOpen: () => void;
  onFinish: () => void;
}) => {
  const hold = useHold(onOpen, onFinish);
  return (
    <button
      type="button"
      role="menuitem"
      aria-label={`Zmień status: ${task.title}`}
      aria-description="Przytrzymaj 1,5 sekundy, aby ustawić ostatni status"
      title="Przytrzymaj, aby ustawić ostatni status"
      data-e2e={`time:task-status:${task.id}`}
      data-holding={hold.holding}
      {...hold.bind}
      className={cn(
        ITEM,
        'relative overflow-hidden select-none touch-manipulation',
      )}
    >
      <span
        aria-hidden="true"
        data-holding={hold.holding}
        className="pointer-events-none absolute inset-y-0 left-0 w-0 bg-brand/15 transition-[width] duration-0 data-[holding=true]:w-full data-[holding=true]:duration-1500 data-[holding=true]:ease-linear motion-reduce:hidden"
      />
      <ListChecks
        className="relative h-4 w-4 text-ink-soft"
        aria-hidden="true"
      />
      <span className="relative">Zmień status</span>
    </button>
  );
};

/** "More" popover of a task row: edit, duplicate, move, backlog, delete and where the task came from. */
export const TaskMenu = ({ task }: { task: Task | BacklogTask }) => {
  const { sendTaskToBacklog, now, updateTask, moveBacklogTask, statuses } =
    useContext();
  const [picking, setPicking] = useState(false);
  // A repeating task shows once per day: each row needs its own popover id.
  const { open, setOpen, openModal } = usePopoverOpen(
    `task-menu:${task.id}:${useId()}`,
  );
  const board = 'day' in task ? task : null;
  return (
    <Popover.Root
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPicking(false);
      }}
    >
      <Popover.Trigger
        aria-haspopup="menu"
        aria-label={`Więcej: ${task.title}`}
        data-e2e={`time:task-more:${task.id}`}
        className={cn(
          'grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          open && 'bg-hover',
        )}
      >
        <Ellipsis className="h-5 w-5" aria-hidden="true" />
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
          {board && picking ? (
            <TaskStatusOptions
              task={board}
              statuses={statuses}
              onBack={() => setPicking(false)}
              onPick={(step) => {
                setOpen(false);
                setPicking(false);
                const next = nextStepMessage(board, step, statuses);
                updateTask(next.task, next.message);
              }}
            />
          ) : (
            <div
              role="menu"
              aria-label={`Więcej: ${task.title}`}
              onKeyDown={moveFocus}
              className="flex flex-col gap-1"
            >
              {board ? (
                <StatusItem
                  task={board}
                  onOpen={() => setPicking(true)}
                  onFinish={() => {
                    setOpen(false);
                    const steps = workflow(statuses);
                    const last = steps[steps.length - 1]!;
                    const next = nextStepMessage(board, last, statuses);
                    updateTask(next.task, next.message);
                  }}
                />
              ) : null}
              <button
                type="button"
                role="menuitem"
                aria-label={
                  board
                    ? `Edytuj zadanie: ${task.title}`
                    : `Edytuj zadanie z backlogu: ${task.title}`
                }
                data-e2e={`time:task-edit:${task.id}`}
                onClick={() =>
                  openModal(
                    board ? editTaskModal(task.id) : editBacklogModal(task.id),
                  )
                }
                className={ITEM}
              >
                <Pencil className="h-4 w-4 text-ink-soft" aria-hidden="true" />
                Edytuj
              </button>
              <button
                type="button"
                role="menuitem"
                aria-label={`Duplikuj: ${task.title}`}
                data-e2e={`time:task-duplicate:${task.id}`}
                onClick={() => openModal(duplicateTaskModal(task.id))}
                className={ITEM}
              >
                <Copy className="h-4 w-4 text-ink-soft" aria-hidden="true" />
                Duplikuj
              </button>
              <button
                type="button"
                role="menuitem"
                aria-label={`Przenieś: ${task.title}`}
                data-e2e={`time:task-move:${task.id}`}
                onClick={() => openModal(moveTaskModal(task.id))}
                className={ITEM}
              >
                <CalendarArrowUp
                  className="h-4 w-4 text-ink-soft"
                  aria-hidden="true"
                />
                Przenieś
              </button>
              {board?.day === now.day ? null : (
                <button
                  type="button"
                  role="menuitem"
                  aria-label={`Przenieś na dzisiaj: ${task.title}`}
                  data-e2e={`time:task-move-today:${task.id}`}
                  onClick={() => {
                    setOpen(false);
                    if (board)
                      updateTask(
                        { ...board, day: now.day },
                        `Przeniesiono „${task.title}” na dzisiaj.`,
                      );
                    else moveBacklogTask(task.id, now.day, 'dzisiaj');
                  }}
                  className={ITEM}
                >
                  <CalendarCheck
                    className="h-4 w-4 text-ink-soft"
                    aria-hidden="true"
                  />
                  Przenieś na dzisiaj
                </button>
              )}
              {board && board.recurringId === null ? (
                <button
                  type="button"
                  role="menuitem"
                  aria-label={`Wrzuć do backlogu: ${task.title}`}
                  data-e2e={`time:task-backlog:${task.id}`}
                  onClick={() => {
                    setOpen(false);
                    sendTaskToBacklog(board.id);
                  }}
                  className={ITEM}
                >
                  <Inbox className="h-4 w-4 text-ink-soft" aria-hidden="true" />
                  Wrzuć do backlogu
                </button>
              ) : null}
              <button
                type="button"
                role="menuitem"
                aria-label={`Usuń: ${task.title}`}
                data-e2e={`time:task-delete:${task.id}`}
                onClick={() => {
                  openModal(deleteTaskModal(task.id));
                }}
                className={ITEM}
              >
                <Trash2 className="h-4 w-4 text-ink-soft" aria-hidden="true" />
                Usuń
              </button>
            </div>
          )}
          {task.device ? (
            <div className="mt-1 border-t border-line px-3 pt-2">
              <TaskDeviceBadge device={task.device} />
            </div>
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
