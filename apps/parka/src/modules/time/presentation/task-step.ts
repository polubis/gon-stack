import type { Status, Task } from '../domain/models';
import { stepName, withStep, type Step } from '../domain/status';

/** The task standing on `step` and the toast message saying so. */
export const nextStepMessage = (
  task: Task,
  step: Step,
  statuses: Status[],
): { task: Task; message: string } => ({
  task: withStep(task, step),
  message: `Zadanie: ${stepName(step, statuses)}.`,
});
