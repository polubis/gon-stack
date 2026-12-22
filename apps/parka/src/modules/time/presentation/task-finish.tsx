import type { ReactNode } from 'react';
import type { BacklogTask, Task } from '../domain/models';
import { useContext } from './context';
import { useHold } from './hold';
import { finishMessage } from './task-step';

/**
 * Hold of 1.5 s on a row icon that finishes the task, the same as holding
 * "Zmień status". A backlog task has no status, so it lands on today as done.
 */
export const useFinishHold = (task: Task | BacklogTask) => {
  const { updateTask, moveBacklogTask, statuses, now } = useContext();
  return useHold(
    () => {},
    () => {
      if (!('day' in task)) {
        moveBacklogTask(task.id, now.day, 'dzisiaj', true);
        return;
      }
      const next = finishMessage(task, statuses);
      updateTask(next.task, next.message);
    },
  );
};

/** Category icon of a row as the hold button. A done task keeps it (focus stays), only without the hold. */
export const FinishButton = ({
  task,
  hold,
  children,
}: {
  task: Task | BacklogTask;
  hold: ReturnType<typeof useFinishHold>;
  children: ReactNode;
}) => {
  const done = 'done' in task && task.done;
  return (
    <button
      type="button"
      aria-label={
        done ? `Zadanie zrobione: ${task.title}` : `Zakończ: ${task.title}`
      }
      aria-description={
        done ? undefined : 'Przytrzymaj 1,5 sekundy, aby ustawić ostatni status'
      }
      aria-disabled={done || undefined}
      tabIndex={done ? -1 : undefined}
      title={done ? undefined : 'Przytrzymaj, aby ustawić ostatni status'}
      data-e2e={`time:task-finish:${task.id}`}
      data-holding={hold.holding}
      {...(done ? undefined : hold.bind)}
      className="block touch-manipulation rounded-full select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
    >
      {children}
    </button>
  );
};
