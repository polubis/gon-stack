import type { Status, Task } from '../domain/models';
import { stepName, withStep, workflow, type Step } from '../domain/status';

/** The task standing on `step` and the toast message saying so. */
export const nextStepMessage = (
  task: Task,
  step: Step,
  statuses: Status[],
): { task: Task; message: string } => ({
  task: withStep(task, step),
  message: `Zadanie: ${stepName(step, statuses)}.`,
});

/** The task on the last step of the workflow: what holding does. */
export const finishMessage = (task: Task, statuses: Status[]) =>
  nextStepMessage(task, workflow(statuses).at(-1)!, statuses);
